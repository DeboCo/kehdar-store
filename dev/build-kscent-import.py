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

# ---------------------------------------------------------------------------------------------------------------
# Find Your Scent (plan docs/superpowers/plans/2026-12-01-find-your-scent.md, Task 1): the matching profiles for the
# same 150 products, and the question definitions. Evidence is kept as yes/no flags only; no source URLs leave here.
AXES = ["freshness", "sweetness", "warmth", "darkness", "elegance", "romance", "professional", "intensity",
        "versatility", "uniqueness", "mass_appeal", "spring_fit", "summer_fit", "autumn_fit", "winter_fit",
        "high_heat_fit", "humid_fit", "cold_fit", "day_fit", "night_fit"]


def https(urls):
    return any(isinstance(u, str) and u.startswith("https://") for u in (urls or []))


def write_profiles():
    skus = {p["sku"] for p in products}
    ctx_rows = {r["product_id"]: r for r in jsonl("model_recommendation_context_evidence.jsonl")}
    axis_ev = {}
    for r in jsonl("model_axis_evidence_index.jsonl"):
        if https(r.get("source_urls")):
            axis_ev.setdefault(r["product_id"], set()).add(r["axis"])
    note_ev = {r["product_id"]: r for r in jsonl("note_evidence.jsonl")}
    profiles, problems = [], []
    for sku in sorted(skus):
        fp = fingerprints.get(sku)
        if not fp:
            problems.append(f"{sku}: no fingerprint")
            continue
        missing_axes = [a for a in AXES if not isinstance(fp.get(a), (int, float))]
        if missing_axes:
            problems.append(f"{sku}: axes {missing_axes}")
            continue
        supported, evidenced = set(), set()
        for code, ctx in (ctx_rows.get(sku, {}).get("contexts") or {}).items():
            if ctx.get("state") != "DRAFT_CONTEXT_SUPPORTED":
                continue
            supported.add(code)
            if any(e.get("signal_state") in ("AFFIRMATIVE", "RECORDED_TAG") and https(e.get("source_urls")) for e in ctx.get("evidence") or []):
                evidenced.add(code)
        ne = note_ev.get(sku) or {}
        fam = labels.get(fp.get("primary_family_id")) or ("", "")
        acc = labels.get(fp.get("primary_accord_id")) or ("", "")
        profiles.append({
            "sku": sku,
            "axes": {a: int(round(fp[a])) for a in AXES},
            "notes": {"top": fp.get("top_note_ids") or [], "heart": fp.get("heart_note_ids") or [], "base": fp.get("base_note_ids") or []},
            "family_en": fam[0], "family_ar": fam[1], "accord_en": acc[0], "accord_ar": acc[1],
            "contexts": sorted(supported),
            "evidence": {
                "axes": sorted(axis_ev.get(sku, set()) & set(AXES)),
                "contexts": sorted(evidenced),
                "notes": ne.get("publication_status") == "PUBLISHED" and https([ne.get("source_url")]),
            },
        })
    note_labels = {}
    for r in jsonl("model_note_display_ar.jsonl"):
        note_labels[r["note_id"]] = {"en": r["english_name"], "ar": r.get("display_name_ar") or r["english_name"], "aliases_ar": r.get("search_aliases_ar") or []}
    if problems or len(profiles) != len(skus):
        sys.exit("profiles incomplete: " + "; ".join(problems))
    io.open(os.path.join("dev", "data", "kscent-profiles.json"), "w", encoding="utf-8", newline="\n").write(
        json.dumps({"source": "K_Scent_Mohannad_Handoff v2.309", "profiles": profiles, "note_labels": note_labels}, ensure_ascii=False, indent=1) + "\n")
    print(f"profiles: {len(profiles)} (with evidenced axes: {sum(bool(p['evidence']['axes']) for p in profiles)}, "
          f"evidenced contexts: {sum(bool(p['evidence']['contexts']) for p in profiles)}, note evidence: {sum(p['evidence']['notes'] for p in profiles)}); note labels: {len(note_labels)}")


QUICK = ["Q-0002", "Q-0001", "Q-0015", "Q-0017", "Q-0016"]
DEEP = ["Q-0004", "Q-0019", "Q-0009", "Q-0010", "Q-0011", "Q-0012", "Q-0013", "Q-0024", "Q-0022", "Q-0023", "Q-0039"]
SLIDERS = {"Q-0015", "Q-0009", "Q-0010", "Q-0011", "Q-0012", "Q-0013"}
MULTIPLE = {"Q-0017": 2, "Q-0016": 2, "Q-0019": 2, "Q-0022": 3, "Q-0023": 3}


# The website's own wording for a question where it differs from the kiosk handoff (owner, 2026-12-13: the first
# question reads as a perfume question). The kiosk keeps its wording; options and ids are unchanged.
WEBSITE_TEXT = {
    "Q-0002": {"en": "Which occasion is it for?", "ar": "العطر ده لأي مناسبة؟"},
}


def write_questions():
    src = json.load(io.open(os.path.join(root, "backend", "questionnaire_source.json"), encoding="utf-8"))
    out = {"version": src.get("source_revision", "1.0.0"), "quick": QUICK, "deep": DEEP, "questions": {}}
    problems = []
    for qid in QUICK + DEEP:
        q = src["questions"].get(qid)
        if not q:
            problems.append(f"{qid}: missing")
            continue
        if qid in SLIDERS:
            kind = "slider"
        elif q["type"] == "autocomplete":
            kind = "autocomplete"
        elif qid in MULTIPLE:
            kind = "multiple_choice"
        else:
            kind = "single_choice"
        item = {"type": kind, "en": q.get("english", "").strip(), "ar": q.get("prompt", "").strip()}
        if qid in WEBSITE_TEXT:
            item.update(WEBSITE_TEXT[qid])
        if qid in MULTIPLE:
            item["max"] = MULTIPLE[qid]
        if kind == "slider":
            # Prototype labels (Arabic); the English ends are agent wording for owner confirmation.
            item["ends"] = {"en": ["Light", "Strong"] if qid == "Q-0015" else ["Less", "More"],
                            "ar": ["خفيف", "واضح"] if qid == "Q-0015" else ["أقل", "أعلى"]}
        if kind in ("single_choice", "multiple_choice"):
            item["options"] = [{"id": o["id"], "value": o["value"], "en": (o.get("english") or "").strip(), "ar": (o.get("label") or "").strip()}
                               for o in q.get("options") or [] if o.get("active", True)]
            if not item["options"]:
                problems.append(f"{qid}: no options")
            for o in item["options"]:
                if not o["en"] or not o["ar"]:
                    problems.append(f"{qid}/{o['id']}: missing label")
        if not item["en"] or not item["ar"]:
            problems.append(f"{qid}: missing text")
        out["questions"][qid] = item
    if problems:
        sys.exit("questions incomplete: " + "; ".join(problems))
    path = os.path.join("wp-content", "themes", "kdar", "inc", "scent")
    os.makedirs(path, exist_ok=True)
    io.open(os.path.join(path, "questions.json"), "w", encoding="utf-8", newline="\n").write(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(f"questions: {len(out['questions'])} (quick {len(QUICK)}, deep {len(DEEP)}); missing: none")


write_profiles()
write_questions()
