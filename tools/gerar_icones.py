"""Gera os ícones do app (halter verde-limão sobre fundo escuro).

Uso:  python tools/gerar_icones.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

BG = (11, 13, 16)
ACCENT = (200, 240, 60)
OUT = Path(__file__).resolve().parent.parent / "icons"
S = 1024  # desenha grande e reduz (antialiasing)


def draw_icon(size: int, pad_ratio: float) -> Image.Image:
    img = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(img)

    # leve brilho radial no centro
    for r, a in ((520, 10), (420, 14), (320, 18)):
        c = tuple(min(255, BG[i] + a) for i in range(3))
        d.ellipse((S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r), fill=c)

    scale = 1 - pad_ratio * 2
    cx, cy = S / 2, S / 2

    def rr(x0, y0, x1, y1, rad):
        # coordenadas relativas ao centro, em unidades de 1024, escaladas
        box = [cx + x0 * scale, cy + y0 * scale, cx + x1 * scale, cy + y1 * scale]
        d.rounded_rectangle(box, radius=rad * scale, fill=ACCENT)

    # barra
    rr(-300, -34, 300, 34, 20)
    # anilhas grandes
    rr(-300, -200, -205, 200, 40)
    rr(205, -200, 300, 200, 40)
    # anilhas menores
    rr(-395, -140, -315, 140, 34)
    rr(315, -140, 395, 140, 34)
    # pontas
    rr(-440, -40, -405, 40, 14)
    rr(405, -40, 440, 40, 14)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(exist_ok=True)
    draw_icon(180, 0.10).save(OUT / "apple-touch-icon.png")
    draw_icon(192, 0.10).save(OUT / "icon-192.png")
    draw_icon(512, 0.10).save(OUT / "icon-512.png")
    # maskable: mais margem (zona segura de 80%)
    draw_icon(512, 0.18).save(OUT / "icon-maskable-512.png")
    print("Ícones gerados em", OUT)


if __name__ == "__main__":
    main()
