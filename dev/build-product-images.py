"""Builds the product photo list (dev/data/product-images.json) from the owner's Google Drive folder, and with
--download also fetches and shrinks the photos into dev/data/product-images/ (git-ignored) for the local site.

Drive layout (owner, 2026-12-07): one folder per perfume, named after the original perfume; inside,
"1 - Full notes.png" (the product's main photo), "2 - Simple.png" (not used) and "3 - Bottle and box.jpg"
(the second photo: hover in the grid, second in the product page gallery).
Second folder (owner, 2026-12-13, the 17 products that had no photo): same three files, folders named
"NN - Inspired by <brand> <name>"; the number and "Inspired by" are dropped before matching, and a folder also
matches "<brand> <name>".
A folder is matched to a product by the product's reference name (dev/data/kscent-products.json). Folders with
no product are listed and skipped; products with no folder keep the placeholder.

Usage: python dev/build-product-images.py [--download]
"""
import concurrent.futures as cf, html, io, json, re, sys, unicodedata, urllib.request
from pathlib import Path

ROOT_FOLDERS = ['1z2L-RW5SgQ2acx86_6dZAN4Eud2eLNkU', '1Ihobw6mtGbXnlHqf2-OTHR5Qi91CxEMa']
HERE = Path(__file__).parent
OUT_JSON = HERE / 'data' / 'product-images.json'
OUT_DIR = HERE / 'data' / 'product-images'
MAX_SIDE, QUALITY = 1200, 84
# Folder names that are a shorter form of the product's reference name (checked by hand, 2026-12-07).
ALIASES = {
    'Invictus Elixir': 'Invictus Victory Elixir',
    'Tease Sugar': 'Tease Sugar Fleur Eau de Parfum',
    'Paradigme Prada': 'Paradigme Eau de Parfum',
    'Baccarat Rouge 540': 'Baccarat Rouge 540 Extrait de Parfum',
    'Burberry Goddess': 'Burberry Goddess Eau de Parfum',
    'Enigma Pour Homme': 'Enigma Pour Homme EDP',
    'Bath & Body Works Dark Kiss Eau de Parfum': 'Dark Kiss Eau de Parfum · 2014',  # checked by hand, 2026-12-13
}

def listing(folder_id):
    page = urllib.request.urlopen(f'https://drive.google.com/embeddedfolderview?id={folder_id}', timeout=60).read().decode('utf-8')
    return [(i, html.unescape(t).strip()) for i, t in re.findall(r'<div class="flip-entry" id="entry-([^"]+)".*?flip-entry-title">([^<]*)', page, re.S)]

def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('&', ' and ').replace("'", '')
    return ' '.join(re.findall(r'[a-z0-9]+', s))

def main():
    products = json.loads((HERE / 'data' / 'kscent-products.json').read_text(encoding='utf-8'))['products']
    by_ref = {norm(p['reference']['name']): p for p in products}
    for p in products:
        by_ref.setdefault(norm(p['reference']['brand'] + ' ' + p['reference']['name']), p)
    folders = [f for root in ROOT_FOLDERS for f in listing(root)]
    with cf.ThreadPoolExecutor(8) as ex:
        contents = dict(zip([f[0] for f in folders], ex.map(lambda f: listing(f[0]), folders)))
    rows, unmatched = [], []
    for fid, name in folders:
        name = re.sub(r'^\d+\s*-\s*Inspired by\s+', '', name)
        p = by_ref.get(norm(ALIASES.get(name, name)))
        files = {n.split(' - ', 1)[-1].rsplit('.', 1)[0].lower(): i for i, n in contents[fid]}
        if not p:
            unmatched.append(name)
            continue
        if 'full notes' not in files or 'bottle and box' not in files:
            print(f'skip {name}: missing a photo ({sorted(files)})')
            continue
        rows.append({'sku': p['sku'], 'folder': name, 'notes': files['full notes'], 'box': files['bottle and box']})
    rows.sort(key=lambda r: r['sku'])
    skus = [r['sku'] for r in rows]
    assert len(skus) == len(set(skus)), 'two folders matched one product'
    OUT_JSON.write_text(json.dumps({'sources': [f'https://drive.google.com/drive/folders/{r}' for r in ROOT_FOLDERS], 'products': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    have = set(skus)
    print(f'{len(rows)} products matched; {len(unmatched)} folders without a product: {", ".join(sorted(unmatched))}')
    print('products without a folder:', ', '.join(p['sku'] + ' ' + p['reference']['name'] for p in products if p['sku'] not in have))
    if '--download' in sys.argv:
        from PIL import Image
        OUT_DIR.mkdir(exist_ok=True)
        def fetch(job):
            sku, kind, file_id = job
            dest = OUT_DIR / f'{sku}-{kind}.jpg'
            if dest.exists():
                return 0
            data = urllib.request.urlopen(f'https://drive.usercontent.google.com/download?id={file_id}&export=download', timeout=180).read()
            im = Image.open(io.BytesIO(data)).convert('RGB')
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
            im.save(dest, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
            return dest.stat().st_size
        jobs = [(r['sku'], k, r[k]) for r in rows for k in ('notes', 'box')]
        with cf.ThreadPoolExecutor(8) as ex:
            sizes = list(ex.map(fetch, jobs))
        print(f'downloaded {sum(1 for s in sizes if s)} photos, {sum(sizes) / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
