"""Build dev/data/kscent-products.json from the owner's K. Scent handoff (v2.309) for the WooCommerce import.

Usage (from the repo root; the handoff folder is read only):
    python -I dev/build-kscent-import.py <path to K_Scent_Mohannad_Handoff>

Owner decisions 2026-12-01: every approved reference fragrance (150) becomes a product named "Inspired by <name>"
(brand added when the name lacks it), price EGP 1,000; body mists go to Body Mists, everything else to Perfumes. The
handoff's product id (PRD-...) is the SKU so Find Your Scent can link its results to the store. The Arabic name and
labels are kept for the Arabic site.
"""
import io
import json
import os
import re
import sys
import zipfile

root = sys.argv[1]
db = os.path.join(root, "database")


def dollar_json(path, tag):
    text = io.open(path, encoding="utf-8").read()
    m = re.search(r"\$" + tag + r"\$(\[.*?\])\$" + tag + r"\$", text, re.S)
    return json.loads(m.group(1))


catalog = dollar_json(os.path.join(db, "migrations", "20_model_catalog.sql"), "kscent_b723907a916fd270")

# Fingerprints: one JSON object per VALUES row in 10_approved_fingerprints.sql.
fp_text = io.open(os.path.join(db, "migrations", "10_approved_fingerprints.sql"), encoding="utf-8").read()
fingerprints = {}
for m in re.finditer(r"\$(kscent_[0-9a-f]+)\$(\{.*?\})\$\1\$", fp_text, re.S):
    row = json.loads(m.group(2))
    if "product_id" in row and "top_note_ids" in row:
        fingerprints[row["product_id"]] = row

z = zipfile.ZipFile(os.path.join(db, "source", "K_Scent_Model_Approval_Handoff_v2.309.zip"))


def jsonl(name):
    return [json.loads(line) for line in z.read(name).decode("utf-8").splitlines() if line.strip()]


notes = {r["note_id"]: (r["english_name"], r.get("display_name_ar") or r["english_name"]) for r in jsonl("model_note_display_ar.jsonl")}
labels = {r["canonical_id"]: (r["label_en"], r.get("display_ar") or r["label_en"]) for r in jsonl("model_primary_display_labels_ar.jsonl")}
for r in jsonl("model_runtime_context_display_ar.jsonl"):
    labels.setdefault(r["canonical_id"], (r["canonical_name"], r.get("display_ar") or r["canonical_name"]))
names_ar = {r["record_id"]: r for r in jsonl("model_reference_names_ar.jsonl")}

missing = {"fingerprint": [], "note": set(), "family": set(), "occasion": set()}
products = []
for c in catalog:
    pid = c["product_id"]
    fp = fingerprints.get(pid)
    if not fp:
        missing["fingerprint"].append(pid)
        continue
    brand = (c["reference_brand"] or "").split("|")[0].strip()
    name = c["reference_name"].strip()
    shown = name if (not brand or brand.lower() in name.lower()) else f"{brand} {name}"
    edition = re.split(r"\s+·\s+", c["reference_edition"].strip())[0]
    mist = bool(re.search(r"\bmist\b", c["reference_edition"] + " " + name, re.I))

    def note_names(ids):
        out = []
        for i in ids:
            if i in notes:
                out.append(notes[i][0])
            else:
                missing["note"].add(i)
        return out

    fam = labels.get(fp.get("primary_family_id"))
    occ = labels.get(fp.get("primary_occasion_id"))
    if fp.get("primary_family_id") and not fam:
        missing["family"].add(fp["primary_family_id"])
    if fp.get("primary_occasion_id") and not occ:
        missing["occasion"].add(fp["primary_occasion_id"])
    ar = names_ar.get(pid, {})
    products.append({
        "sku": pid,
        "name": "Inspired by " + shown,
        "name_ar": "مستوحى من " + (c["reference_name_ar"] or shown),
        "reference": {"name": name, "brand": brand, "edition": c["reference_edition"], "brand_ar": ar.get("brand_display_ar")},
        "category": "body-mists" if mist else "perfumes",
        "price": "1000",
        "concentration": edition,
        "top": note_names(fp.get("top_note_ids") or []),
        "heart": note_names(fp.get("heart_note_ids") or []),
        "base": note_names(fp.get("base_note_ids") or []),
        "family": fam[0] if fam else None,
        "family_ar": fam[1] if fam else None,
        "occasion": occ[0] if occ else None,
        "occasion_ar": occ[1] if occ else None,
    })

os.makedirs(os.path.join("dev", "data"), exist_ok=True)
io.open(os.path.join("dev", "data", "kscent-products.json"), "w", encoding="utf-8", newline="\n").write(
    json.dumps({"source": "K_Scent_Mohannad_Handoff v2.309", "products": products}, ensure_ascii=False, indent=1) + "\n")
fams = sorted({p["family"] for p in products if p["family"]})
occs = sorted({p["occasion"] for p in products if p["occasion"]})
print(f"products: {len(products)} (body mists: {sum(p['category'] == 'body-mists' for p in products)})")
print(f"families ({len(fams)}): {', '.join(fams)}")
print(f"occasions ({len(occs)}): {', '.join(occs)}")
print(f"without notes: {sum(not (p['top'] or p['heart'] or p['base']) for p in products)}; without family: {sum(not p['family'] for p in products)}; without occasion: {sum(not p['occasion'] for p in products)}")
print("missing:", {k: (sorted(v) if isinstance(v, set) else v) for k, v in missing.items()})
