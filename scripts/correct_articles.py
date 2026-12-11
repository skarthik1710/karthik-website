"""Apply reviewed corrections to already-published newsletter items.

    CORRECTIONS_FILE=content/corrections/<issue>.json [APPLY=true] python scripts/correct_articles.py

Dry run unless APPLY=true. Every replacement must match its old text exactly once, and the
run stops before writing anything if any correction cannot be applied. A corrected item gets
corrected_at, so a second run finds nothing to do instead of applying a correction twice.
"""
import json
import os
import sys

import firebase_admin
from firebase_admin import credentials, firestore

APPLY = os.environ.get("APPLY", "").lower() == "true"
spec = json.load(open(os.environ["CORRECTIONS_FILE"], encoding="utf-8"))

firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["FIREBASE_SERVICE_ACCOUNT"])))
db = firestore.client()

docs = [s for s in db.collection("newsletter_articles").where("issue_id", "==", spec["issue_id"]).stream()
        if s.to_dict().get("status") == "approved"]
plan, problems = [], []
for c in spec["corrections"]:
    hits = [s for s in docs if s.to_dict().get("type", "article") == c["type"] and s.to_dict().get("title") == c["title"]]
    if len(hits) != 1:
        problems.append(f'{c["title"]!r}: expected 1 published item, found {len(hits)}')
        continue
    snap, d, upd = hits[0], hits[0].to_dict(), {}
    if d.get("corrected_at"):
        print(f'SKIP  {c["title"][:60]} — already corrected')
        continue
    for r in c.get("replace", []):
        cur = upd.get(r["field"], d.get(r["field"]) or "")
        if cur.count(r["old"]) != 1:
            problems.append(f'{c["title"]!r}.{r["field"]}: old text found {cur.count(r["old"])} time(s), need exactly 1')
            continue
        upd[r["field"]] = cur.replace(r["old"], r["new"])
    if c.get("append_body"):
        upd["body"] = upd.get("body", d.get("body") or "").rstrip() + "\n\n" + c["append_body"]
    if c.get("prefix_item_take"):
        items = [dict(i) for i in d.get("items") or []]
        for p in c["prefix_item_take"]:
            match = [i for i in items if i.get("url") == p["url"]]
            if len(match) != 1:
                problems.append(f'{c["title"]!r}: link {p["url"]} found {len(match)} time(s)')
                continue
            if not match[0].get("take", "").startswith(p["prefix"]):
                match[0]["take"] = p["prefix"] + match[0].get("take", "")
        upd["items"] = items
    plan.append((snap, c["title"], upd))

if problems:
    print("NOT APPLIED — fix these first:")
    for p in problems:
        print("  -", p)
    sys.exit(1)

for snap, title, upd in plan:
    print(f'{"APPLY" if APPLY else "DRY  "} {title[:60]} — fields: {", ".join(sorted(upd))}')
    if APPLY:
        snap.reference.update({**upd, "corrected_at": firestore.SERVER_TIMESTAMP})
print(f'{len(plan)} item(s) {"corrected" if APPLY else "would be corrected (dry run)"}.')
