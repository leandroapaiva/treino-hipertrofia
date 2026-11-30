"""Gera uma ilustração original para cada exercício usando a API de imagens do Gemini.

Uso (na pasta do projeto):
  python tools/gerar_imagens.py --listar-modelos     # mostra os modelos de imagem da sua conta
  python tools/gerar_imagens.py --teste              # gera 3 imagens de exemplo
  python tools/gerar_imagens.py                      # exercícios principais do plano
  python tools/gerar_imagens.py --derivacoes         # inclui também as derivações
  python tools/gerar_imagens.py --refazer "Supino reto com barra"

A chave fica no arquivo .env (GEMINI_API_KEY=...), que está no .gitignore e NÃO vai para o GitHub.
Imagens já geradas são puladas; rode de novo para continuar de onde parou.
Saída: imagens/<nome>.webp e imagens.js (lista usada pelo app).
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "imagens"
MANIFEST = ROOT / "imagens.js"
API = "https://generativelanguage.googleapis.com/v1beta"
PREFERRED_MODEL = "gemini-2.5-flash-image"
WIDTH = 600  # largura final (px) — suficiente para a tela do iPhone e leve para o offline
TEST_NAMES = ["Supino reto com barra", "Puxada frontal aberta", "Agachamento livre com barra"]

STYLE = (
    "Hand-drawn cartoon illustration in a colored-pencil style, on a warm parchment-textured "
    "background with a thin rounded dark border. The character is a friendly, cheerful, athletic "
    "young man with short dark hair, shirtless, wearing lime-green shorts and gray sneakers. "
    "Clean, educational fitness-guide look, consistent character in every image."
)


# ───────────────────────── utilidades ─────────────────────────
def slug(name: str) -> str:
    """Mesmo algoritmo do app.js (para o app achar a imagem pelo nome do exercício)."""
    nfd = unicodedata.normalize("NFD", name)
    no_accents = "".join(c for c in nfd if not "̀" <= c <= "ͯ")
    return re.sub(r"[^a-z0-9]+", "-", no_accents.lower()).strip("-")


def load_key() -> str:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    env = ROOT / ".env"
    if not key and env.exists():
        for line in env.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if line.startswith("GEMINI_API_KEY="):
                key = line.split("=", 1)[1].strip().strip("\"'")
    if not key:
        sys.exit("Chave não encontrada. Crie o arquivo .env na pasta do projeto com a linha:\nGEMINI_API_KEY=sua-chave")
    return key


def api(key: str, path: str, body: dict | None = None, timeout: int = 180) -> dict:
    req = urllib.request.Request(
        f"{API}/{path}",
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST" if body is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def http_error_text(e: urllib.error.HTTPError) -> str:
    try:
        msg = json.loads(e.read().decode("utf-8", "replace")).get("error", {}).get("message", "")
    except Exception:  # noqa: BLE001
        msg = ""
    return f"HTTP {e.code} {msg}".strip()


def image_models(key: str) -> list[str]:
    data = api(key, "models?pageSize=200")
    return [
        m["name"].removeprefix("models/")
        for m in data.get("models", [])
        if "image" in m["name"] and "imagen" not in m["name"]
        and "generateContent" in m.get("supportedGenerationMethods", [])
    ]


def pick_model(key: str, wanted: str | None) -> str:
    models = image_models(key)
    if wanted:
        return wanted
    if PREFERRED_MODEL in models:
        return PREFERRED_MODEL
    for m in models:
        if "flash-image" in m:
            return m
    if models:
        return models[0]
    sys.exit("Nenhum modelo de imagem disponível para esta chave. Rode com --listar-modelos para conferir.")


# ───────────────────────── plano ─────────────────────────
def load_items(include_alts: bool) -> list[dict]:
    js = ("global.window={};require('./plano.js');require('./equipamento.js');"
          "console.log(JSON.stringify({p:window.PLANO,e:window.EQUIPAMENTO}))")
    raw = subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, check=True).stdout.decode("utf-8")
    data = json.loads(raw)
    equip = data["e"]
    items: dict[str, dict] = {}
    for t in data["p"]["treinos"]:
        for ex in (t.get("exercicios") or []) + (t.get("abdomen") or []):
            entries = [(ex["nome"], ex["dicas"])]
            if include_alts:
                entries += [(a["nome"], [a["nota"]]) for a in ex["alts"]]
            for nome, dicas in entries:
                items.setdefault(slug(nome), {
                    "nome": nome, "musc": ex["musc"], "dicas": dicas, "equip": equip.get(nome, ""),
                })
    return list(items.values())


def prompt_for(it: dict) -> str:
    return (
        f"{STYLE}\n\n"
        f"Show him performing the gym exercise \"{it['nome']}\" (Brazilian Portuguese name) "
        f"using: {it['equip']}. Show correct technique with the full body and the equipment clearly visible, "
        f"side or three-quarter view, mid-movement. Technique cues: {'; '.join(it['dicas'])}.\n"
        f"Highlight the target muscle ({it['musc']}) in bright red with visible muscle-fiber lines; "
        f"the rest of the body in natural warm skin tones.\n"
        "Portrait 3:4 composition. Absolutely no text, letters, numbers, labels, logos or watermarks."
    )


# ───────────────────────── geração ─────────────────────────
def generate(key: str, model: str, text: str) -> bytes:
    body = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": "3:4"}},
    }
    try:
        data = api(key, f"models/{model}:generateContent", body)
    except urllib.error.HTTPError as e:
        if e.code != 400:
            raise
        # modelo sem suporte a imageConfig: tenta sem a proporção
        body["generationConfig"].pop("imageConfig")
        data = api(key, f"models/{model}:generateContent", body)
    for cand in data.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"])
    reason = (data.get("candidates") or [{}])[0].get("finishReason") or data.get("promptFeedback")
    raise RuntimeError(f"a resposta veio sem imagem ({reason})")


def save_webp(png: bytes, dest: Path) -> int:
    img = Image.open(io.BytesIO(png)).convert("RGB")
    if img.width > WIDTH:
        img = img.resize((WIDTH, round(img.height * WIDTH / img.width)), Image.LANCZOS)
    dest.parent.mkdir(exist_ok=True)
    img.save(dest, "WEBP", quality=82, method=6)
    return dest.stat().st_size


def write_manifest() -> int:
    files = sorted(OUT.glob("*.webp")) if OUT.exists() else []
    entries = ",\n".join(f'  "{f.stem}": "imagens/{f.name}"' for f in files)
    MANIFEST.write_text(
        "/* Gerado por tools/gerar_imagens.py — ilustração de cada exercício (chave = nome sem acentos).\n"
        " * Usa self (= window na página) para o service worker também conseguir ler a lista. */\n"
        f"self.IMAGENS = {{\n{entries}\n}};\n",
        encoding="utf-8",
    )
    return len(files)


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--teste", action="store_true", help="gera só 3 imagens de exemplo")
    ap.add_argument("--derivacoes", action="store_true", help="inclui as derivações (trocas)")
    ap.add_argument("--refazer", metavar="NOME", action="append", default=[], help="gera de novo este exercício")
    ap.add_argument("--modelo", help="força um modelo específico")
    ap.add_argument("--listar-modelos", action="store_true")
    args = ap.parse_args()

    key = load_key()
    try:
        if args.listar_modelos:
            print("\n".join(image_models(key)) or "(nenhum modelo de imagem)")
            return
        model = pick_model(key, args.modelo or os.environ.get("GEMINI_IMAGE_MODEL"))
    except urllib.error.HTTPError as e:
        sys.exit(f"Erro ao acessar a API: {http_error_text(e)}")

    items = load_items(args.derivacoes or bool(args.refazer))
    if args.refazer:
        wanted = {slug(n) for n in args.refazer}
        items = [it for it in items if slug(it["nome"]) in wanted]
        for it in items:
            (OUT / f"{slug(it['nome'])}.webp").unlink(missing_ok=True)
    elif args.teste:
        items = [it for it in items if it["nome"] in TEST_NAMES]

    todo = [it for it in items if not (OUT / f"{slug(it['nome'])}.webp").exists()]
    print(f"Modelo: {model} — {len(todo)} imagem(ns) para gerar ({len(items) - len(todo)} já existem).")
    ok = fail = 0
    for n, it in enumerate(todo, 1):
        dest = OUT / f"{slug(it['nome'])}.webp"
        for attempt in range(4):
            try:
                size = save_webp(generate(key, model, prompt_for(it)), dest)
                print(f"[{n}/{len(todo)}] {it['nome']} — ok ({size // 1024} KB)", flush=True)
                ok += 1
                break
            except urllib.error.HTTPError as e:
                msg = http_error_text(e)
                if e.code in (401, 403):
                    write_manifest()
                    sys.exit(f"Chave recusada pela API: {msg}")
                if e.code == 429 and ("limit: 0" in msg or "per day" in msg):
                    write_manifest()
                    sys.exit(f"SEM COTA no modelo {model}: o plano da chave não permite gerar imagens "
                             f"(ou a cota do dia acabou). {ok} geradas até aqui.")
                if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                    wait = 15 * (attempt + 1)
                    print(f"   {msg} — tentando de novo em {wait}s", flush=True)
                    time.sleep(wait)
                    continue
                print(f"[{n}/{len(todo)}] {it['nome']} — FALHOU: {msg}", flush=True)
                fail += 1
                break
            except Exception as e:  # noqa: BLE001
                if attempt < 3:
                    time.sleep(5)
                    continue
                print(f"[{n}/{len(todo)}] {it['nome']} — FALHOU: {e}", flush=True)
                fail += 1
        time.sleep(2)

    total = write_manifest()
    print(f"Pronto: {ok} geradas, {fail} falharam. {total} imagens no total em imagens/.")


if __name__ == "__main__":
    main()
