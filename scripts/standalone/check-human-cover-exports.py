"""Verify the Human cover's editable text anchors and clipped organic colour fields."""
import math
import sys

import fitz

prefix, writer_path = sys.argv[1:]
scale = 25.4 / 72
with fitz.open(prefix + "-print.pdf") as web, fitz.open(writer_path) as docx, fitz.open(prefix + ".pdf") as direct:
    assert len(web) == len(docx) == len(direct) == 3
    offsets = {}
    for label in ("Human Titelblatt Test", "Lea Müller", "Lehrbeginn August 2028",
                  "Dorfstrasse 12", "Zeugnis"):
        ref, actual = (doc[0].search_for(label) for doc in (web, docx))
        assert len(ref) == len(actual) == 1, label
        offsets[label] = math.dist(ref[0].tl, actual[0].tl) * scale
    assert max(offsets.values()) <= 2, offsets
    renders = [doc[0].get_pixmap() for doc in (web, docx, direct)]
    for x, y, color in ((11, 10, (234, 217, 203)), (12, 60, (234, 217, 203)),
                        (150, 150, (253, 246, 240)), (185, 120, (253, 246, 240)),
                        (190, 280, (239, 225, 214)), (140, 265, (239, 225, 214))):
        for img in renders:
            actual = img.pixel(round(x/scale), round(y/scale))
            assert max(abs(a-b) for a, b in zip(actual, color)) <= 5, (x, y, actual)
    print(f"Human: {len(offsets)}/{len(offsets)} editable cover anchors within 2 mm, max {max(offsets.values()):.2f} mm. Both clipped colour fields and paper matched in PDF and DOCX.")
