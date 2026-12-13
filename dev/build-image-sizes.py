"""Smaller copies of the theme's cover pictures, for srcset (inc: the cover image filter in functions.php).

For each picture used in a cover block, writes <name>-<width>w.webp at 800, 1200 and 1600 px wide (only widths
smaller than the original). Run again after replacing a picture:  python dev/build-image-sizes.py
"""
import pathlib
from PIL import Image

DIR = pathlib.Path(__file__).resolve().parent.parent / 'wp-content/themes/kdar/assets/images'
NAMES = ['hero', 'banner-perfumes', 'banner-house', 'creations', 'gift-box', 'story']
WIDTHS = (800, 1200, 1600)

for old in DIR.glob('*-*w.webp'):
    old.unlink()
for name in NAMES:
    im = Image.open(DIR / f'{name}.webp')
    w0, h0 = im.size
    for w in WIDTHS:
        if w >= w0:
            continue
        out = DIR / f'{name}-{w}w.webp'
        im.resize((w, round(h0 * w / w0)), Image.LANCZOS).save(out, 'WEBP', quality=80, method=6)
        print(out.name, out.stat().st_size // 1024, 'KB')
