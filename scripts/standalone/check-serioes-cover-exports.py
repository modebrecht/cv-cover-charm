"""Verify the standard Seriös title page across the three standalone outputs."""
import math
import sys
import fitz

prefix, writer_path = sys.argv[1:]
scale = 25.4 / 72
with fitz.open(prefix + "-print.pdf") as browser, fitz.open(writer_path) as writer, fitz.open(prefix + ".pdf") as direct:
    assert len(browser) == len(writer) == len(direct) == 3
    offsets = {}
    for label in ("Seriös Titelblatt Test", "Lea Müller", "Lehrbeginn August 2028",
                  "Dorfstrasse 12", "Zeugnis"):
        ref, actual = (doc[0].search_for(label) for doc in (browser, writer))
        assert len(ref) == len(actual) == 1, label
        offsets[label] = math.dist(ref[0].tl, actual[0].tl) * scale
    assert max(offsets.values()) <= 2, offsets
    samples = [doc[0].get_pixmap() for doc in (browser, writer, direct)]
    for x, y, color in ((10, 3, (30, 58, 95)), (50, 295, (30, 58, 95)),
                        (10, 60, (255, 255, 255)), (140, 200, (255, 255, 255))):
        for pix in samples:
            actual = pix.pixel(round(x/scale), round(y/scale))
            assert max(abs(a-b) for a, b in zip(actual, color)) <= 8, (x, y, actual)
    print(f"{len(offsets)}/{len(offsets)} editable title-page text positions within 2 mm (max {max(offsets.values()):.2f} mm). Navy bands and paper colour match in all three outputs.")
