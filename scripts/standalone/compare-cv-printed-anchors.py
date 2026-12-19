"""Compare CV text starts in browser-print PDF and DOCX rendered by Writer.

The PDF order is not the same in both exporters. Supply the one-based CV
start pages and the browser test's CV anchor list. Ambiguous matches never
count as passes; this is a text-position check, not an image comparison.
"""
import argparse
import json
import math
from pathlib import Path

import fitz

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("browser_print")
p.add_argument("writer_pdf")
p.add_argument("web_anchor_json")
p.add_argument("--browser-start", type=int, default=2)
p.add_argument("--writer-start", type=int, default=3)
p.add_argument("--cv-pages", type=int, default=1)
p.add_argument("--tolerance-mm", type=float, default=2)
args = p.parse_args()
if min(args.browser_start, args.writer_start, args.cv_pages) < 1 or args.tolerance_mm < 0:
    p.error("Page numbers/count must be positive and tolerance nonnegative.")

cv = json.loads(Path(args.web_anchor_json).read_text())["cv"]
anchors = cv["matches"]
if cv["pages"] != args.cv_pages:
    p.error("The browser anchor report and requested CV page count do not agree.")

def locate(pdf, start, text):
    matches = []
    for index in range(args.cv_pages):
        for rect in pdf[start + index - 1].search_for(text):
            matches.append((index + 1, rect.x0 * 25.4 / 72, rect.y0 * 25.4 / 72))
    return matches

passed = 0
with fitz.open(args.browser_print) as web, fitz.open(args.writer_pdf) as word:
    if args.browser_start + args.cv_pages - 1 > len(web) or args.writer_start + args.cv_pages - 1 > len(word):
        p.error("One input PDF does not contain the requested CV page range.")
    for text, dom in anchors.items():
        a, b = locate(web, args.browser_start, text), locate(word, args.writer_start, text)
        if len(dom) != 1 or len(a) != 1 or len(b) != 1:
            print(f"{text}: unresolved ({len(dom)} DOM, {len(a)} Browser PDF, {len(b)} Writer PDF)")
            continue
        if a[0][0] != b[0][0]:
            print(f"{text}: on CV page {a[0][0]} in browser, page {b[0][0]} in Writer")
            continue
        dx, dy = b[0][1] - a[0][1], b[0][2] - a[0][2]
        delta = math.hypot(dx, dy)
        passed += delta <= args.tolerance_mm
        print(f"{text}: {delta:.2f} mm (x {dx:+.2f}, y {dy:+.2f})")
print(f"Within {args.tolerance_mm:.2f} mm on the same CV page: {passed}/{len(anchors)}")
