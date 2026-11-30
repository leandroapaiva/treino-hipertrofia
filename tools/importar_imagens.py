"""Importa as ilustrações feitas no ChatGPT para o app.

1. Salve cada imagem em imagens-chatgpt/ com o número do prompt (ex.: 007.png ou 7.png).
2. Rode:  python tools/importar_imagens.py
   As imagens são convertidas para WebP (600 px de largura) em imagens/<exercicio>.webp
   e a lista imagens.js é atualizada. Rodar de novo substitui as que mudaram.
"""
from __future__ import annotations

import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "imagens-chatgpt"
MAP = ROOT / "tools" / "prompts-imagens.json"

spec = importlib.util.spec_from_file_location("gerar_imagens", ROOT / "tools" / "gerar_imagens.py")
gi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gi)


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    por_numero = {int(m["numero"]): m for m in json.loads(MAP.read_text(encoding="utf-8"))}
    files = sorted(p for p in SRC.glob("*") if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}) if SRC.exists() else []
    if not files:
        sys.exit(f"Nenhuma imagem em {SRC}")
    ok, ignoradas = 0, []
    for f in files:
        m = re.fullmatch(r"0*(\d+)", f.stem.strip())
        item = por_numero.get(int(m.group(1))) if m else None
        if not item:
            ignoradas.append(f.name)
            continue
        dest = gi.OUT / f"{item['slug']}.webp"
        size = gi.save_webp(f.read_bytes(), dest)
        print(f"{f.name:>10} → {item['nome']} ({size // 1024} KB)")
        ok += 1
    total = gi.write_manifest()
    print(f"\n{ok} importada(s). {total} imagens no app.")
    if ignoradas:
        print("Ignoradas (nome não é um número de prompt):", ", ".join(ignoradas))


if __name__ == "__main__":
    main()
