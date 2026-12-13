"""Checks dev/data/kscent-descriptions.json against the product list and the copy rules
(docs/superpowers/specs/2026-12-13-product-page-layout-design.md):
every product has all six fields; taglines are one line under 70 characters; no entry names the original
perfume or its house; no percentages, concentrations or longevity claims.
Usage: python -X utf8 dev/check-kscent-descriptions.py   (exit code 1 on any problem)"""
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).parent / 'data'
products = json.loads((DATA / 'kscent-products.json').read_text(encoding='utf-8'))['products']
copy = json.loads((DATA / 'kscent-descriptions.json').read_text(encoding='utf-8'))
FIELDS = ['tagline_en', 'overview_en', 'how_en', 'tagline_ar', 'overview_ar', 'how_ar']
BANNED = re.compile(r'%|eau de|extrait|\bparfum\b|\bedp\b|\bedt\b|cologne|\bhours?\b|all[- ]day|long[- ]lasting|ساعة|ساعات|طول اليوم|تركيز|أو دو', re.I)

problems = []
skus = {p['sku'] for p in products}
entries = copy.get('products', {})
for sku in sorted(skus - set(entries)):
    problems.append(f'{sku}: missing')
for sku in sorted(set(entries) - skus):
    problems.append(f'{sku}: not in kscent-products.json')
for p in products:
    e = entries.get(p['sku'])
    if not e:
        continue
    for f in FIELDS:
        v = e.get(f)
        if not v or (isinstance(v, list) and not all(s.strip() for s in v)):
            problems.append(f"{p['sku']}: {f} empty")
    for f in ('overview_en', 'overview_ar'):
        if not isinstance(e.get(f), list):
            problems.append(f"{p['sku']}: {f} must be a list of paragraphs")
    for f in ('tagline_en', 'tagline_ar'):
        t = e.get(f) or ''
        if len(t) >= 70 or '\n' in t:
            problems.append(f"{p['sku']}: {f} {len(t)} characters")
    text = ' '.join(' '.join(e.get(f)) if isinstance(e.get(f), list) else str(e.get(f) or '') for f in FIELDS)
    ref = p.get('reference', {})
    for name in (ref.get('name'), ref.get('brand'), ref.get('brand_ar')):
        if name and name.lower() in text.lower():
            problems.append(f"{p['sku']}: names the original ({name})")
    m = BANNED.search(text)
    if m:
        problems.append(f"{p['sku']}: banned wording ({m.group(0)})")
    sentences = len(re.findall(r'[.!?](\s|$)', ' '.join(e.get('overview_en') or [])))
    if not 2 <= sentences <= 3:
        problems.append(f"{p['sku']}: overview_en has {sentences} sentences")

print(f'{len(entries)} of {len(products)} products written; {len(problems)} problem(s), {sum(p.endswith(": missing") for p in problems)} of them missing entries')
for line in [p for p in problems if not p.endswith(": missing")][:60]:
    print('  ' + line)
sys.exit(1 if problems else 0)
