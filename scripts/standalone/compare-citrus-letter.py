"""Compare six fixed Citrus letter text starts in browser print and Writer.

Usage: python compare-citrus-letter.py browser-print.pdf writer.pdf
The browser prints cover/CV/letter; editable export uses cover/letter/CV.
"""
import argparse
import math

import fitz

ANCHORS = (
    "Industriestrasse 8", "15.11.2026", "Guten Tag Herr Weber",
    "begeistert", "In der Schule arbeite ich", "Freundliche Grüsse",
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("web_print")
parser.add_argument("writer_pdf")
parser.add_argument("--verify-opening", action="store_true")
parser.add_argument("--verify-flow", action="store_true")
args = parser.parse_args()
scale = 25.4 / 72
with fitz.open(args.web_print) as browser, fitz.open(args.writer_pdf) as writer:
    assert len(browser) == len(writer) == 3, "Expected a standard three-page dossier"
    browser_letter, writer_letter = browser[2], writer[1]
    passed = 0
    for anchor in ANCHORS:
        a, b = browser_letter.search_for(anchor), writer_letter.search_for(anchor)
        assert len(a) == len(b) == 1, (anchor, len(a), len(b))
        dx, dy = (b[0].x0 - a[0].x0) * scale, (b[0].y0 - a[0].y0) * scale
        delta = math.hypot(dx, dy)
        print(f"{anchor}: {delta:.2f} mm (x {dx:+.2f}, y {dy:+.2f})")
        if (args.verify_opening or args.verify_flow) and anchor == ANCHORS[0]:
            assert delta <= 2, "The recipient address should sit within 2 mm of browser print"
            header = writer_letter.search_for("lea.mueller@example.ch")
            recipient = writer_letter.search_for("Herr Thomas Weber")
            assert len(header) == len(recipient) == 1
            assert (recipient[0].y0 - header[0].y1) * scale > 4, "The recipient must clear the header"
        passed += delta <= 2
    print(f"{passed}/{len(ANCHORS)} letter anchors within 2 mm")
    if args.verify_flow:
        assert passed == len(ANCHORS), "All standard letter anchors must be within 2 mm"
