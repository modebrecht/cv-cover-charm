"""Enforce 99.99% per template on the existing, unchanged 2-mm scorer output.

Usage: python check-per-template-triads.py compact/score.json contact/score.json
"""
import json
import sys
from collections import Counter
from pathlib import Path

TEMPLATES = set("""edelDark modern citrus brief serioes human warm2 horizon orbit diagonal
violetPulse ribbon cove sunrise ledger prism gallery edge colorful studio3 studio2 forestFlow
aurora monoLuxe glow terracotta neon verlauf verlauf2 verlauf3 klassisch freundlich edel
blockig welle pastell sonne studio""".split())
KEYS = ("web_pdf", "web_docx", "pdf_docx")
EXPECTED = {"cover": 13, "letter": 14, "cv": 24}
TARGET = 99.99
if len(sys.argv) != 3:
    raise SystemExit(__doc__)
sets = []
for path in sys.argv[1:]:
    reports = [r for r in json.loads(Path(path).read_text()) if r["version"] == "standalone"]
    if len(reports) != len(TEMPLATES) or {r["id"] for r in reports} != TEMPLATES:
        raise SystemExit(f"Incomplete or duplicate template set: {path}")
    sets.append({r["id"]: r for r in reports})

print("| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |")
print("|---|---:|---:|---:|---:|")
failures = []
for template in sorted(TEMPLATES):
    counts = [0, 0, 0]
    max_mm = 0
    for report in (s[template] for s in sets):
        rows = report["rows"]
        if (Counter(r["part"] for r in rows) != EXPECTED or
            len({(r["part"], r["label"]) for r in rows}) != sum(EXPECTED.values()) or
            not report["webPages"] == report["pdfPages"] == report["docxPages"] or
            not report["webPages"] or report.get("error")):
            failures.append(f"{template}: incomplete anchors, page counts or export")
        for i, key in enumerate(KEYS):
            counts[i] += sum(r[key] is not None and 0 <= r[key] <= 2 for r in rows)
            max_mm = max(max_mm, *(r[key] for r in rows if r[key] is not None), 0)
    denominator = 2 * sum(EXPECTED.values())
    cells = [f"{n}/{denominator} ({100*n/denominator:.2f}%)" for n in counts]
    print(f"| {template} | {' | '.join(cells)} | {max_mm:.3f} |")
    if any(100*n/denominator < TARGET for n in counts):
        failures.append(f"{template}: below {TARGET}%")
if failures:
    print("\nFAIL:", *failures, sep="\n", file=sys.stderr)
    raise SystemExit(1)
print(f"\nPASS: {len(TEMPLATES)}/{len(TEMPLATES)} templates, both canonical fixtures, all three comparisons.")
