"""Gera tools/prompts-imagens.html: um prompt por exercício para criar as ilustrações no ChatGPT.

Uso:  python tools/gerar_prompts.py

Cada prompt tem um número (01, 02, …). Salve a imagem gerada com esse número
(ex.: 07.png) na pasta imagens-chatgpt/ e depois rode tools/importar_imagens.py.
A correspondência número → exercício fica em tools/prompts-imagens.json.
"""
from __future__ import annotations

import html
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_HTML = ROOT / "tools" / "prompts-imagens.html"
OUT_JSON = ROOT / "tools" / "prompts-imagens.json"

spec = importlib.util.spec_from_file_location("gerar_imagens", ROOT / "tools" / "gerar_imagens.py")
gi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gi)


def prompt_pt(it: dict) -> str:
    equip = it["equip"].replace(" + ", " e ")
    dicas = "; ".join(d.rstrip(".") for d in it["dicas"])
    return (
        "Crie uma ilustração vertical (proporção 3:4) no estilo desenho à mão com lápis de cor, "
        "em fundo de papel pergaminho bege com uma borda fina arredondada.\n"
        "Personagem (sempre o mesmo em todas as imagens): homem jovem, atlético e simpático, "
        "cabelo escuro curto, sem camisa, short verde-limão e tênis cinza.\n"
        f"Cena: ele está fazendo o exercício de academia \"{it['nome']}\" usando {equip}, com a técnica correta, "
        "corpo inteiro e equipamento bem visíveis, em vista lateral ou 3/4, no meio do movimento.\n"
        f"Pontos da execução: {dicas}.\n"
        f"Destaque o músculo trabalhado ({it['musc']}) em vermelho vivo, com as fibras musculares desenhadas; "
        "o resto do corpo em tom de pele natural.\n"
        "Não escreva nenhum texto, letra, número, logotipo ou marca d'água na imagem."
    )


def main() -> None:
    principais = gi.load_items(False)
    todos = gi.load_items(True)
    nomes_principais = {it["nome"] for it in principais}
    derivacoes = [it for it in todos if it["nome"] not in nomes_principais]
    itens = principais + derivacoes

    mapa = []
    cards = []
    for n, it in enumerate(itens, 1):
        num = f"{n:03d}" if len(itens) > 99 else f"{n:02d}"
        mapa.append({"numero": num, "nome": it["nome"], "slug": gi.slug(it["nome"]), "derivacao": it in derivacoes})
        if n == len(principais) + 1:
            cards.append('<h2 class="sec">Opcional — derivações (trocas)</h2>'
                         '<p class="lead">Só se quiser imagem também para os exercícios alternativos.</p>')
        cards.append(f"""
<article class="card" data-n="{num}">
  <header>
    <span class="num">{num}</span>
    <div class="t"><b>{html.escape(it['nome'])}</b><small>{html.escape(it['musc'])} · {html.escape(it['equip'])}</small></div>
    <label class="done"><input type="checkbox" data-done="{num}"> Feito</label>
  </header>
  <p class="save">Salvar como: <code>{num}.png</code></p>
  <pre>{html.escape(prompt_pt(it))}</pre>
  <button class="copy" data-copy>Copiar prompt</button>
</article>""")

    OUT_JSON.write_text(json.dumps(mapa, ensure_ascii=False, indent=1), encoding="utf-8")
    OUT_HTML.write_text(PAGE.replace("{{N_PRINC}}", str(len(principais)))
                        .replace("{{N_TOTAL}}", str(len(itens)))
                        .replace("{{CARDS}}", "".join(cards)), encoding="utf-8")
    print(f"{len(principais)} principais + {len(derivacoes)} derivações → {OUT_HTML.relative_to(ROOT)}")


PAGE = """<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prompts das ilustrações — Treino Hipertrofia</title>
<style>
 :root{--bg:#0b0d10;--card:#14181e;--line:#252b34;--text:#f3f5f8;--muted:#8d97a5;--accent:#c8f03c;--ink:#151b00}
 *{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 -apple-system,"Segoe UI",Roboto,sans-serif}
 main{max-width:860px;margin:0 auto;padding:24px 16px 80px}
 h1{font-size:28px;margin:0 0 6px} .lead{color:var(--muted);margin:0 0 16px}
 .how{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin-bottom:18px}
 .how ol{margin:6px 0 0;padding-left:20px} .how li{margin:5px 0} code{background:#000;padding:1px 6px;border-radius:6px;color:var(--accent)}
 .bar{position:sticky;top:0;z-index:2;background:rgba(11,13,16,.92);backdrop-filter:blur(8px);padding:10px 0;margin-bottom:8px;
      display:flex;gap:12px;align-items:center;border-bottom:1px solid var(--line)}
 .bar b{color:var(--accent)} .bar label{margin-left:auto;color:var(--muted);font-size:14px}
 .sec{margin:30px 0 4px;font-size:20px}
 .card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:12px 0}
 .card.is-done{opacity:.45} .card header{display:flex;gap:12px;align-items:center}
 .num{flex:none;min-width:44px;height:34px;border-radius:10px;background:var(--accent);color:var(--ink);font-weight:900;display:grid;place-items:center;padding:0 6px}
 .t{flex:1;min-width:0;display:flex;flex-direction:column} .t small{color:var(--muted);font-size:13px}
 .done{color:var(--muted);font-size:14px;white-space:nowrap;cursor:pointer}
 .save{margin:10px 0 6px;color:var(--muted);font-size:14px}
 pre{white-space:pre-wrap;background:#07090b;border:1px solid var(--line);border-radius:12px;padding:12px;margin:0;font:13.5px/1.5 ui-monospace,Consolas,monospace;color:#d4dae2}
 .copy{margin-top:10px;padding:10px 16px;border:0;border-radius:12px;background:var(--accent);color:var(--ink);font-weight:800;font-size:15px;cursor:pointer}
 .copy.ok{background:#fff}
 body.hide-done .card.is-done{display:none}
</style></head>
<body><main>
<h1>Prompts das ilustrações</h1>
<p class="lead">{{N_PRINC}} exercícios principais + derivações opcionais ({{N_TOTAL}} no total).</p>
<section class="how">
 <b>Como fazer</b>
 <ol>
  <li>Abra o ChatGPT. De preferência, faça tudo <b>na mesma conversa</b>, para o personagem ficar parecido entre as imagens.</li>
  <li>Clique em <b>Copiar prompt</b>, cole no ChatGPT e envie.</li>
  <li>Baixe a imagem e renomeie com o número do cartão, por exemplo <code>07.png</code>. Pode ser .png, .jpg ou .webp.</li>
  <li>Coloque as imagens na pasta <code>D:\\Projetos\\selfit\\imagens-chatgpt</code>.</li>
  <li>Marque <b>Feito</b> (fica salvo neste navegador) e siga para o próximo.</li>
  <li>Pode entregar aos poucos: me avise quando tiver algumas, que eu já coloco no app.</li>
 </ol>
 <p class="lead" style="margin:10px 0 0">Dica: se o personagem mudar muito, escreva no ChatGPT “mantenha o mesmo personagem e estilo da primeira imagem”.</p>
</section>
<div class="bar"><span>Feitos: <b id="count">0</b> / {{N_TOTAL}}</span>
 <label><input type="checkbox" id="hide"> Esconder os feitos</label></div>
{{CARDS}}
</main>
<script>
 const KEY = 'prompts-imagens-feitos';
 const done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
 const sync = () => {
   document.querySelectorAll('.card').forEach(c => {
     const on = done.has(c.dataset.n);
     c.classList.toggle('is-done', on);
     c.querySelector('[data-done]').checked = on;
   });
   document.getElementById('count').textContent = done.size;
   localStorage.setItem(KEY, JSON.stringify([...done]));
 };
 document.addEventListener('change', e => {
   if (e.target.dataset.done) { e.target.checked ? done.add(e.target.dataset.done) : done.delete(e.target.dataset.done); sync(); }
   if (e.target.id === 'hide') document.body.classList.toggle('hide-done', e.target.checked);
 });
 async function copy(text) {
   try { await navigator.clipboard.writeText(text); return true; } catch {}
   const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
   const ok = document.execCommand('copy'); ta.remove(); return ok;
 }
 document.addEventListener('click', async e => {
   const b = e.target.closest('[data-copy]'); if (!b) return;
   const ok = await copy(b.closest('.card').querySelector('pre').textContent);
   b.textContent = ok ? 'Copiado ✓' : 'Selecione o texto e copie'; b.classList.toggle('ok', ok);
   setTimeout(() => { b.textContent = 'Copiar prompt'; b.classList.remove('ok'); }, 1800);
 });
 sync();
</script>
</body></html>
"""

if __name__ == "__main__":
    main()
