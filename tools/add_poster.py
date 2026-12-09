"""Add a poster to the store, or swap a poster's picture for a better file.

New poster:
    python3 tools/add_poster.py ~/Downloads/stay-hungry.png --title "Stay Hungry" --quote "Stay hungry. Stay humble."
Better picture for a poster that's already in the store (same title, quote and number):
    python3 tools/add_poster.py ~/Downloads/feel-it-original.png --slug feel-it --replace

From one square picture it writes everything the site needs:
    public/img/<slug>.webp (1400 px) and <slug>-sm.webp (700 px)   pictures on the pages
    public/img/<slug>-sm.jpg (600 px)                               picture on the Stripe checkout page
    public/print/<key>/<slug>.jpg (full size)                       file the printer downloads
and, for a new poster, adds it to public/products.json.
Afterwards redraw the share pictures (needs the preview running):
    node tools/share_images.js http://localhost:8000

Needs Pillow:  pip3 install pillow
"""
import argparse
import json
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow isn't installed. Run: pip3 install pillow")

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
CATALOG = PUB / "products.json"
PRINT_DIR = PUB / "print" / "327963e66b2dab89"  # same key as api/stripe-webhook.js; keeps print files hard to guess
SHARP_PX = 3543  # 30 cm at 300 dpi
SOFT_PX = 1772   # 30 cm at 150 dpi: below this the print looks soft


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower().replace("'", "").replace("’", "")).strip("-")


def square(im):
    w, h = im.size
    if w == h:
        return im
    side = min(w, h)
    print(f"Note: the picture is {w} x {h}, so the middle {side} x {side} square was kept.")
    left, top = (w - side) // 2, (h - side) // 2
    return im.crop((left, top, left + side, top + side))


def main():
    ap = argparse.ArgumentParser(description="Add a poster to the KAMI store, or replace a poster's picture.")
    ap.add_argument("image", help="the poster picture (jpg, png or webp), ideally square")
    ap.add_argument("--title", help="name of a new poster, e.g. \"Stay Hungry\"")
    ap.add_argument("--quote", help="the poster's quote, shown in its speech bubble")
    ap.add_argument("--slug", help="short web name; made from the title if left out")
    ap.add_argument("--replace", action="store_true", help="only swap the picture of an existing poster")
    ap.add_argument("--hidden", action="store_true", help="add it to the catalog but keep it off the site for now")
    a = ap.parse_args()

    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    posters = data["posters"]

    if a.replace:
        if not a.slug:
            sys.exit("--replace needs --slug, the poster's name in public/products.json (for example feel-it)")
        if not any(p["slug"] == a.slug for p in posters):
            sys.exit(f"There's no poster called {a.slug} in public/products.json")
        slug = a.slug
    else:
        if not a.title or not a.quote:
            sys.exit("A new poster needs --title and --quote")
        slug = a.slug or slugify(a.title)
        if any(p["slug"] == slug for p in posters):
            sys.exit(f"{slug} is already in the store. Use --replace to swap its picture, or choose another --slug")

    im = square(ImageOps.exif_transpose(Image.open(a.image)).convert("RGB"))
    side = im.size[0]
    if side < SOFT_PX:
        print(f"Warning: {side} px is small for a 30 cm print and will look soft. Aim for {SHARP_PX} px or more.")
    elif side < SHARP_PX:
        print(f"Note: {side} px prints fine; {SHARP_PX} px or more is sharpest.")

    img = PUB / "img"
    img.mkdir(exist_ok=True)
    PRINT_DIR.mkdir(parents=True, exist_ok=True)

    def sized(px):
        return im if side <= px else im.resize((px, px), Image.LANCZOS)

    sized(1400).save(img / f"{slug}.webp", "WEBP", quality=84, method=6)
    sized(700).save(img / f"{slug}-sm.webp", "WEBP", quality=80, method=6)
    sized(600).save(img / f"{slug}-sm.jpg", "JPEG", quality=85, optimize=True, progressive=True)
    im.save(PRINT_DIR / f"{slug}.jpg", "JPEG", quality=95, subsampling=0)

    if not a.replace:
        shown = [p for p in posters if not p.get("hidden")]
        entry = {"slug": slug, "no": "" if a.hidden else f"{len(shown) + 1:02d}", "title": a.title, "quote": a.quote}
        if a.hidden:
            entry["hidden"] = True
            posters.append(entry)
        else:
            # keep shown posters in number order, ahead of hidden ones
            last_shown = max((i for i, p in enumerate(posters) if not p.get("hidden")), default=-1)
            posters.insert(last_shown + 1, entry)
        CATALOG.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Done: {slug} ({side} px). Next: node tools/share_images.js http://localhost:8000")


if __name__ == "__main__":
    main()
