"""Check the five Citrus CV contact lines, excluding duplicates in the body."""
import argparse
from math import hypot

import fitz

PT_TO_MM = 25.4 / 72
HEADER_MM = 32
POINTS = ("Lea Müller", "Dorfstrasse 12", "4535 Hubersdorf",
          "079 123 45 67", "lea.mueller@example.ch")

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("browser_pdf")
parser.add_argument("writer_pdf")
parser.add_argument("--pages", type=int, default=1, choices=(1, 2))
args = parser.parse_args()


def point(page, value):
    matches = [r for r in page.search_for(value) if 0 <= r.y0 * PT_TO_MM < HEADER_MM]
    return (matches[0].x0, matches[0].y0) if len(matches) == 1 else None


passed = 0
with fitz.open(args.browser_pdf) as browser, fitz.open(args.writer_pdf) as writer:
    for index in range(args.pages):
        if len(browser) <= index + 1 or len(writer) <= index + 2:
            parser.error("Expected CV page missing.")
        for value in POINTS:
            web, word = point(browser[index + 1], value), point(writer[index + 2], value)
            if web is None or word is None:
                print(f"CV {index + 1}, {value}: missing or ambiguous in contact band")
                continue
            delta = hypot(word[0] - web[0], word[1] - web[1]) * PT_TO_MM
            print(f"CV {index + 1}, {value}: {delta:.2f} mm")
            passed += delta <= 2
print(f"Citrus CV contact band: {passed}/{len(POINTS) * args.pages} within 2 mm")
raise SystemExit(passed != len(POINTS) * args.pages)
