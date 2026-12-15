"""Macht aus rohen Gemini-Bildern spielfertige Sprites.

Aufruf (aus dem Ordner jungle-trooper):
  python tools/prep_sprites.py soldier_run --height 46 roh/lauf1.png roh/lauf2.png roh/lauf3.png roh/lauf4.png
  python tools/prep_sprites.py soldier_jump --height 46 roh/sprung.png
  python tools/prep_sprites.py soldier_duck --height 34 roh/ducken.png
  python tools/prep_sprites.py bat --height 24 roh/bat1.png roh/bat2.png
  python tools/prep_sprites.py snake --height 18 roh/snake1.png roh/snake2.png

Was passiert: Hintergrund (Farbe der Bildecken) wird durchsichtig, das Bild auf die Figur zugeschnitten, alle Bilder
einer Animation auf gleiche Größe gebracht (Füße unten, gleicher Maßstab), auf die Spielgröße verkleinert und in
assets/ gespeichert. Danach wird assets/manifest.js neu geschrieben, das Spiel nimmt die Bilder beim nächsten Laden.
"""
import argparse, glob, os, re
from collections import deque
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
ASSETS = os.path.join(ROOT, "assets")


def remove_background(img, tol):
    """Flutet von den Bildrändern aus alle Pixel, die der Eckfarbe ähneln, und macht sie durchsichtig."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))
    close = lambda p: sum(abs(p[i] - bg[i]) for i in range(3)) <= tol
    seen = [[False] * h for _ in range(w)]
    queue = deque((x, y) for x in range(w) for y in (0, h - 1))
    queue.extend((x, y) for y in range(h) for x in (0, w - 1))
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[x][y] or not close(px[x, y]):
            continue
        seen[x][y] = True
        px[x, y] = (0, 0, 0, 0)
        queue.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    # Eingeschlossene Reste (z. B. zwischen Arm und Körper) erreicht das Fluten nicht: ebenfalls entfernen.
    for y in range(h):
        for x in range(w):
            if px[x, y][3] and close(px[x, y]):
                px[x, y] = (0, 0, 0, 0)
    return img


def defringe(img):
    """Entfernt magenta/violette Leuchtränder (Pixel, bei denen Rot und Blau deutlich über Grün liegen)."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if a and r - g > 45 and b - g > 45:
                px[x, y] = (0, 0, 0, 0)
    return img


def desaturate_tint(img):
    """Nach dem Verkleinern: restliche violette Randpixel grau färben (Rot und Blau auf den Grünwert)."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if a and r - g > 10 and b - g > 10 and b > r * 0.6:  # b nahe r = violett; Rot (Stirnband) bleibt
                px[x, y] = (g, g, g, a)
    return img


def hard_alpha(img, cut=128):
    """Entfernt halbtransparente Ränder, damit nichts verschwommen wirkt (Pixel-Look)."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255 if a >= cut else 0)
    return img


def write_manifest():
    files = sorted(os.path.basename(f) for f in glob.glob(os.path.join(ASSETS, "*.png")))
    with open(os.path.join(ASSETS, "manifest.js"), "w", encoding="utf-8") as f:
        f.write("// Liste der fertigen Bilder in assets/. Wird von tools/prep_sprites.py aktualisiert.\n")
        f.write("const ASSET_FILES = " + str(files).replace("'", '"') + ";\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name", help="soldier_run, soldier_jump, soldier_duck, bat oder snake")
    ap.add_argument("--height", type=int, help="Zielhöhe in Spielpixeln (höchstes Bild)")
    ap.add_argument("--scale", type=float, help="stattdessen fester Maßstab Spielpixel pro Bildpixel (für gleiche Figurgröße über mehrere Posen)")
    ap.add_argument("--align", choices=["bottom", "center"], default="bottom", help="bottom = Füße unten (Standard), center = mittig (z. B. Fledermaus)")
    ap.add_argument("--tol", type=int, default=60, help="Toleranz für die Hintergrundfarbe (Standard 60)")
    ap.add_argument("--split", type=int, default=1, help="ein Streifenbild in N gleich breite Einzelbilder schneiden")
    ap.add_argument("--flip", action="store_true", help="Bilder waagrecht spiegeln (z. B. wenn die Figur nach rechts statt nach links blickt)")
    ap.add_argument("--defringe", action="store_true", help="magenta/violetten Leuchtrand um die Figur entfernen")
    ap.add_argument("--alpha", type=int, default=128, help="ab welcher Deckkraft ein Randpixel bleibt (kleiner = dünne Linien bleiben erhalten)")
    ap.add_argument("images", nargs="+")
    a = ap.parse_args()

    sources = []
    for path in a.images:
        img = Image.open(path).convert("RGBA")
        if a.split > 1:
            step = img.width // a.split
            sources += [img.crop((i * step, 0, (i + 1) * step, img.height)) for i in range(a.split)]
        else:
            sources.append(img)
    cleaned = [remove_background(img, a.tol) for img in sources]
    if a.defringe:
        cleaned = [defringe(im) for im in cleaned]
    if len({im.size for im in cleaned}) == 1 and len(cleaned) > 1:
        # Gleich große Bilder (Streifen): alle am gemeinsamen Rahmen zuschneiden, damit die Figur zwischen den Bildern nicht springt.
        boxes = [im.getbbox() for im in cleaned]
        union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        frames = [im.crop(union) for im in cleaned]
    else:
        frames = [im.crop(im.getbbox()) for im in cleaned]
    if a.flip:
        frames = [ImageOps.mirror(f) for f in frames]
    # Gemeinsamer Maßstab: das höchste Bild wird genau a.height hoch, alle anderen im gleichen Verhältnis.
    scale = a.scale or a.height / max(f.height for f in frames)
    print("Maßstab:", round(scale, 5))
    scaled = [f.resize((max(1, round(f.width * scale)), max(1, round(f.height * scale))), Image.LANCZOS) for f in frames]
    cw, ch = max(f.width for f in scaled), max(f.height for f in scaled)
    os.makedirs(ASSETS, exist_ok=True)
    multi = len(scaled) > 1
    for i, f in enumerate(scaled):
        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        top = (ch - f.height) // 2 if a.align == "center" else ch - f.height
        canvas.paste(f, ((cw - f.width) // 2, top), f)  # mittig, Füße unten (oder ganz mittig)
        name = f"{a.name}_{i}.png" if multi else f"{a.name}.png"
        (desaturate_tint(hard_alpha(canvas, a.alpha)) if a.defringe else hard_alpha(canvas, a.alpha)).save(os.path.join(ASSETS, name))
        print("geschrieben:", name, canvas.size)
    write_manifest()


if __name__ == "__main__":
    main()
