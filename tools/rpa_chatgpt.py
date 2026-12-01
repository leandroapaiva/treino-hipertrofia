"""RPA: gera as ilustrações no ChatGPT, um cartão de prompts-imagens.html por vez.

Para cada cartão (a partir do 035, por padrão):
  1. copia o prompt do cartão na página de prompts;
  2. cola na conversa aberta do ChatGPT e envia;
  3. espera a imagem ficar pronta e salva em imagens-chatgpt/NNN.png;
  4. marca "Feito" no cartão e segue para o próximo.

Uso (na pasta do projeto):
  python tools/rpa_chatgpt.py                     # do 035 até o último
  python tools/rpa_chatgpt.py --inicio 40 --fim 60
  python tools/rpa_chatgpt.py --so 37 --so 52     # só estes
  python tools/rpa_chatgpt.py --refazer --so 37   # gera de novo mesmo se 037.png já existir

Na primeira vez abre um Chrome separado (perfil próprio do robô, o seu Chrome normal não é tocado).
Faça login no ChatGPT nessa janela, abra a conversa onde quer gerar (a mesma das primeiras imagens,
para manter o personagem) e aperte Enter no terminal. O login fica salvo para as próximas vezes.
Cartões que já têm imagem na pasta são pulados; rode de novo para continuar de onde parou.
Não minimize a janela do robô enquanto ele trabalha (pode deixá-la atrás das outras).
"""
from __future__ import annotations

import argparse
import base64
import html
import io
import os
import re
import subprocess
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

from PIL import Image
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "imagens-chatgpt"
LOCAL_HTML = ROOT / "tools" / "prompts-imagens.html"
LOG = OUT / "rpa.log"

PROMPTS_URL = "https://leandroapaiva.github.io/treino-hipertrofia/tools/prompts-imagens.html"
CHATGPT_URL = "https://chatgpt.com/"
PORT = 9333
PROFILE = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "selfit-rpa-chrome"

# Seletores do ChatGPT (se a OpenAI mudar a página, é aqui que se ajusta)
COMPOSER = '#prompt-textarea, div.ProseMirror[contenteditable="true"]'
STOP = ('[data-testid="stop-button"], button[aria-label*="Parar"], button[aria-label*="Interromper"], '
        'button[aria-label*="Stop"]')

GEN_TIMEOUT = 8 * 60        # tempo máximo para uma imagem ficar pronta (s)
STABLE_SECS = 6             # a imagem precisa ficar igual por este tempo para contar como pronta
LIMIT_WAIT_DEFAULT = 20     # min de espera quando o ChatGPT avisa limite sem dizer quanto tempo
MAX_FALHAS_SEGUIDAS = 3

LIMIT_RE = re.compile(r"\blimite\b|\blimit\b|aguarde|espere|try again|tente novamente|mais tarde|\blater\b", re.I)
WAIT_RE = re.compile(r"(\d+)\s*(h|hora|hour|min|minuto|minute)", re.I)
NUDGE = "Pode gerar a imagem agora, seguindo exatamente o prompt anterior, sem perguntas."

# A conversa é "virtualizada" (só as mensagens perto do fim ficam na página) e cada mensagem tem um
# data-turn-key. Guardamos as chaves antes de enviar; a última chave nova é a resposta ao prompt.
KEYS_JS = r"""() => [...document.querySelectorAll('[data-turn-key]')].map(t => t.getAttribute('data-turn-key'))"""
STATE_JS = r"""([before, stopSel]) => {
  const seen = new Set(before);
  const fresh = [...document.querySelectorAll('[data-turn-key]')].filter(t => !seen.has(t.getAttribute('data-turn-key')));
  const turn = fresh[fresh.length - 1];
  const res = {fresh: fresh.length, state: null, imgs: [], last: '', stop: !!document.querySelector(stopSel)};
  if (!turn) return res;
  const st = turn.querySelector('[data-talvt-turn-state]');
  res.state = st ? st.getAttribute('data-talvt-turn-state') : null;
  for (const img of turn.querySelectorAll('[data-testid="generated-image-gallery"] img, [data-testid="generated-image-preview"] img')) {
    const src = img.currentSrc || img.getAttribute('src') || '';
    if (!src || src.startsWith('data:')) continue;
    if (!img.complete || img.naturalWidth < 512) continue;
    if ((getComputedStyle(img).filter || '').includes('blur')) continue;
    res.imgs.push({src, w: img.naturalWidth, h: img.naturalHeight});
  }
  // o bloco traz o prompt enviado + a resposta; fica só a resposta
  const parts = (turn.innerText || '').split(/ChatGPT (?:disse|said):/);
  res.last = parts.length > 1 ? parts[parts.length - 1].slice(-600) : '';
  return res;
}"""
WORKING_RE = re.compile(r"\d{1,3}\s?%|criando|gerando|creating|generating|rascunho|draft", re.I)

FETCH_JS = r"""async (src) => {
  const r = await fetch(src, {credentials: 'include'});
  if (!r.ok) return {error: 'HTTP ' + r.status};
  const b = new Uint8Array(await r.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return {b64: btoa(s)};
}"""


# ───────────────────────── utilidades ─────────────────────────
def log(msg: str) -> None:
    line = f"{datetime.now():%H:%M:%S} {msg}"
    print(line, flush=True)
    OUT.mkdir(exist_ok=True)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{datetime.now():%Y-%m-%d} {line}\n")


def existing_image(num: str) -> Path | None:
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        for name in (num, num.lstrip("0") or "0"):
            p = OUT / f"{name}{ext}"
            if p.exists():
                return p
    return None


def find_chrome() -> str:
    for base in (os.environ.get("PROGRAMFILES"), os.environ.get("PROGRAMFILES(X86)"), os.environ.get("LOCALAPPDATA")):
        if base:
            p = Path(base) / "Google" / "Chrome" / "Application" / "chrome.exe"
            if p.exists():
                return str(p)
    sys.exit("Chrome não encontrado.")


def port_open(port: int) -> bool:
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1).read()
        return True
    except Exception:  # noqa: BLE001
        return False


def start_chrome(port: int) -> None:
    if port_open(port):
        return
    log("Abrindo o Chrome do robô…")
    subprocess.Popen([
        find_chrome(), f"--remote-debugging-port={port}", f"--user-data-dir={PROFILE}",
        "--no-first-run", "--no-default-browser-check",
        # continua renderizando mesmo com a janela atrás das outras
        "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
        "--disable-background-timer-throttling",
        CHATGPT_URL, PROMPTS_URL,
    ])
    for _ in range(60):
        if port_open(port):
            return
        time.sleep(0.5)
    sys.exit("O Chrome do robô não respondeu. Feche as janelas dele e rode de novo.")


def get_page(context, url_part: str, url: str) -> Page:
    for p in context.pages:
        if url_part in p.url:
            return p
    p = context.new_page()
    p.goto(url, wait_until="domcontentloaded")
    return p


# ───────────────────────── página de prompts ─────────────────────────
def load_cards(prompts: Page) -> list[dict]:
    try:
        prompts.wait_for_selector(".card pre", state="attached", timeout=15000)
        cards = prompts.evaluate("""() => [...document.querySelectorAll('.card')].map(c => ({
            n: c.dataset.n, nome: c.querySelector('.t b')?.textContent || '',
            prompt: c.querySelector('pre')?.textContent || ''}))""")
        if cards:
            return cards
    except Exception as e:  # noqa: BLE001
        log(f"Página de prompts não carregou ({e}); usando {LOCAL_HTML.name}.")
    text = LOCAL_HTML.read_text(encoding="utf-8")
    pat = re.compile(r'<article class="card" data-n="(\d+)">.*?<b>(.*?)</b>.*?<pre>(.*?)</pre>', re.S)
    return [{"n": n, "nome": html.unescape(nome), "prompt": html.unescape(pre)} for n, nome, pre in pat.findall(text)]


def mark_done(prompts: Page, nums: list[str]) -> str:
    try:
        return prompts.evaluate("""(nums) => {
            for (const n of nums) {
              const el = document.querySelector(`input[data-done="${n}"]`);
              if (el && !el.checked) el.click();
            }
            const hide = document.getElementById('hide');
            if (hide && !hide.checked) hide.click();
            return document.getElementById('count')?.textContent || '?';
        }""", nums)
    except Exception as e:  # noqa: BLE001
        log(f"   não consegui marcar Feito ({e})")
        return "?"


# ───────────────────────── ChatGPT ─────────────────────────
def send_message(chat: Page, text: str, before: list[str]) -> None:
    box = chat.locator(COMPOSER).first
    box.wait_for(state="visible", timeout=30000)
    box.click()
    chat.keyboard.press("Control+A")
    chat.keyboard.press("Delete")
    for i, line in enumerate(text.split("\n")):
        if i:
            chat.keyboard.press("Shift+Enter")
        if line:
            chat.keyboard.insert_text(line)
    time.sleep(1)
    chat.keyboard.press("Enter")
    # confirma que a mensagem saiu (o campo esvazia / aparece mensagem nova); senão tenta de novo
    for attempt in range(3):
        for _ in range(20):
            time.sleep(0.5)
            if chat.evaluate(STATE_JS, [before, STOP])["fresh"] or not box.inner_text().strip():
                return
        box.click()
        chat.keyboard.press("End")
        chat.keyboard.press("Enter")
    raise RuntimeError("a mensagem não foi enviada")


def wait_image(chat: Page, before: list[str], debug: bool = False) -> tuple[dict | None, str]:
    """Espera a resposta terminar. Devolve (imagem nova ou None, texto da resposta)."""
    start = time.time()
    seen_busy = False
    idle_since = None
    stable_key, stable_since = None, None
    state: dict = {"last": ""}
    prev = None
    while time.time() - start < GEN_TIMEOUT:
        time.sleep(2)
        try:
            state = chat.evaluate(STATE_JS, [before, STOP])
        except Exception:  # noqa: BLE001 — página recarregando
            continue
        busy = (state["stop"] or (state["state"] not in (None, "complete"))
                or bool(WORKING_RE.search(state["last"])))
        if debug:
            cur = (state["fresh"], state["state"], state["stop"], len(state["imgs"]), busy, state["last"][-60:])
            if cur != prev:
                log(f"   [debug {time.time() - start:5.0f}s] novas={cur[0]} estado={cur[1]} parar={cur[2]} "
                    f"imgs={cur[3]} ocupado={cur[4]} texto={cur[5]!r}")
                prev = cur
        seen_busy |= busy
        imgs = state["imgs"]
        if imgs and not busy:
            key = imgs[0]["src"]
            if key != stable_key:
                stable_key, stable_since = key, time.time()
            elif time.time() - stable_since >= STABLE_SECS:
                return imgs[0], state["last"]
            continue
        stable_key = None
        if busy or not state["fresh"]:
            idle_since = None
            continue
        idle_since = idle_since or time.time()
        # a resposta terminou e nenhuma imagem apareceu
        if time.time() - idle_since > (25 if seen_busy else 60):
            return None, state["last"]
    return None, state.get("last", "")


def download(chat: Page, src: str) -> bytes:
    # as imagens são blob: da própria página — só dá para ler de dentro dela
    try:
        r = chat.evaluate(FETCH_JS, src)
        if r.get("b64"):
            return base64.b64decode(r["b64"])
        err = r.get("error")
    except Exception as e:  # noqa: BLE001
        err = str(e)
    if src.startswith("http"):
        resp = chat.context.request.get(src)
        if resp.ok:
            return resp.body()
        err = f"{err}; HTTP {resp.status}"
    raise RuntimeError(f"não consegui baixar a imagem ({err})")


def save_png(data: bytes, dest: Path) -> tuple[int, int]:
    img = Image.open(io.BytesIO(data))
    img.load()
    if img.width < 512:
        raise RuntimeError(f"imagem pequena demais ({img.width}x{img.height})")
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    tmp = dest.with_suffix(".tmp")
    img.save(tmp, "PNG")
    tmp.replace(dest)
    return img.size


def limit_wait_minutes(text: str) -> int | None:
    if not LIMIT_RE.search(text or ""):
        return None
    m = WAIT_RE.search(text)
    if not m:
        return LIMIT_WAIT_DEFAULT
    n = int(m.group(1))
    return n * 60 + 2 if m.group(2).lower().startswith("h") else n + 2


def generate_card(chat: Page, card: dict, debug: bool = False) -> Path | None:
    dest = OUT / f"{card['n']}.png"
    text, nudged = card["prompt"], False
    while True:
        before = chat.evaluate(KEYS_JS)
        send_message(chat, text, before)
        img, reply = wait_image(chat, before, debug)
        if img:
            w, h = save_png(download(chat, img["src"]), dest)
            log(f"   salvo {dest.name} ({w}x{h}, {dest.stat().st_size // 1024} KB)")
            return dest
        wait = limit_wait_minutes(reply)
        if wait:
            log(f"   ChatGPT avisou limite: “{reply.strip()[:160]}” — esperando {wait} min")
            time.sleep(wait * 60)
            text = card["prompt"]
            continue
        if not nudged:
            log(f"   veio sem imagem (“{reply.strip()[:160]}”) — pedindo de novo")
            text, nudged = NUDGE, True
            continue
        log(f"   FALHOU: o ChatGPT não gerou a imagem (“{reply.strip()[:160]}”)")
        return None


# ───────────────────────── principal ─────────────────────────
def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--inicio", type=int, default=35, help="primeiro cartão (padrão 35)")
    ap.add_argument("--fim", type=int, default=None, help="último cartão (padrão: o último da página)")
    ap.add_argument("--so", type=int, action="append", default=[], help="só este cartão (pode repetir)")
    ap.add_argument("--refazer", action="store_true", help="gera mesmo se a imagem já existir")
    ap.add_argument("--intervalo", type=int, default=5, help="pausa entre cartões, em segundos")
    ap.add_argument("--sem-pausa", action="store_true", help="não espera o Enter no início")
    ap.add_argument("--porta", type=int, default=PORT)
    ap.add_argument("--debug", action="store_true", help="mostra o estado da página enquanto espera")
    args = ap.parse_args()

    OUT.mkdir(exist_ok=True)
    start_chrome(args.porta)
    with sync_playwright() as pw:
        browser = pw.chromium.connect_over_cdp(f"http://127.0.0.1:{args.porta}")
        context = browser.contexts[0]
        prompts = get_page(context, "prompts-imagens", PROMPTS_URL)
        chat = get_page(context, "chatgpt.com", CHATGPT_URL)
        chat.bring_to_front()

        cards = load_cards(prompts)
        if not cards:
            sys.exit("Nenhum cartão encontrado na página de prompts.")
        # o que já tem imagem na pasta fica marcado como Feito também neste navegador
        ja_feitos = [c["n"] for c in cards if existing_image(c["n"])]
        mark_done(prompts, ja_feitos)

        nums = set(args.so)
        fim = args.fim or max(int(c["n"]) for c in cards)
        if nums:
            alvo = [c for c in cards if int(c["n"]) in nums]
        else:
            alvo = [c for c in cards if args.inicio <= int(c["n"]) <= fim]
        todo = [c for c in alvo if args.refazer or not existing_image(c["n"])]
        log(f"{len(todo)} cartão(ões) para gerar: {', '.join(c['n'] for c in todo[:12])}"
            f"{' …' if len(todo) > 12 else ''}")
        if not todo:
            return

        if not args.sem_pausa:
            print("\nNa janela do Chrome do robô: faça login no ChatGPT (se pedir) e abra a conversa onde")
            print("as imagens devem ser geradas (a mesma das anteriores mantém o personagem).")
            input("Depois aperte Enter aqui para começar… ")
        chat = get_page(context, "chatgpt.com", CHATGPT_URL)
        chat.bring_to_front()
        try:
            chat.locator(COMPOSER).first.wait_for(state="visible", timeout=60000)
        except Exception:  # noqa: BLE001
            sys.exit("Não achei o campo de mensagem do ChatGPT. Está logado?")
        if "/c/" not in chat.url:
            log("Aviso: nenhuma conversa aberta — vai começar uma conversa nova.")

        ok = falhas = seguidas = 0
        for i, card in enumerate(todo, 1):
            log(f"[{i}/{len(todo)}] {card['n']} — {card['nome']}")
            try:
                saved = generate_card(chat, card, args.debug)
            except Exception as e:  # noqa: BLE001
                log(f"   ERRO: {e}")
                saved = None
            if saved:
                ok += 1
                seguidas = 0
                log(f"   Feito marcado ({mark_done(prompts, [card['n']])} / {len(cards)})")
            else:
                falhas += 1
                seguidas += 1
                if seguidas >= MAX_FALHAS_SEGUIDAS:
                    log(f"Parando: {seguidas} falhas seguidas. Confira a janela do ChatGPT.")
                    break
            time.sleep(args.intervalo)
        log(f"Fim: {ok} imagem(ns) salva(s), {falhas} falha(s). Pasta: {OUT}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrompido. Rode de novo para continuar de onde parou.")
