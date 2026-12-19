"""Check representative Citrus cover anchors in browser-print and Writer PDFs."""
import argparse
import math
import fitz

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("web", help="*-mixed-print.pdf from test-package-docx.mjs")
parser.add_argument("writer", help="PDF rendered from the same *-mixed.docx")
args = parser.parse_args()

with fitz.open(args.web) as web, fitz.open(args.writer) as writer:
    if len(web) != 3 or len(writer) != 3:
        raise SystemExit(f"Expected three pages in both exports, saw {len(web)} and {len(writer)}")
    for label in ("Citrus Titelblatt Test", "Dorfstrasse 12", "Motivationsschreiben", "LM"):
        a, b = (doc[0].search_for(label) for doc in (web, writer))
        if len(a) != 1 or len(b) != 1:
            raise SystemExit(f"Expected one cover anchor in both PDFs: {label}")
        dx = (b[0].x0 - a[0].x0) * 25.4 / 72
        dy = (b[0].y0 - a[0].y0) * 25.4 / 72
        print(f"{label}: x {dx:+.2f} mm, y {dy:+.2f} mm, 2D {math.hypot(dx, dy):.2f} mm")
        if math.hypot(dx, dy) > 2:
            raise SystemExit(f"Position exceeds 2 mm: {label}")
