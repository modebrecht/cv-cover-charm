"""Verify editable Warm 2 cover geometry and two-colour paint."""
import math
import sys

import fitz

prefix, writer_path, mode = sys.argv[1:]
scale = 25.4 / 72
with (fitz.open(prefix + "-print.pdf") as web, fitz.open(prefix + ".pdf") as pdf,
      fitz.open(writer_path) as docx):
    assert len(web) == len(pdf) == len(docx) == 3
    offsets = {}
    for label in ("Warm 2 Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12", "Zeugnis"):
        a, b = web[0].search_for(label), docx[0].search_for(label)
        assert len(a) == len(b) == 1, label
        offsets[label] = round(math.dist(a[0].tl, b[0].tl) * scale, 2)
    assert max(offsets.values()) <= 2, offsets

    for page in (web[0], docx[0]):
        assert bool(page.search_for("LM")) == (mode != "photo")
    if mode == "photo":
        assert docx[0].get_image_info(), "The photograph is missing from DOCX"
    renders = [d[0].get_pixmap() for d in (web, pdf, docx)]
    for x, y, expected in ((5, 5, (31, 126, 118)), (170, 10, (221, 172, 84)),
                           (108, 60, (15, 119, 110)), (191, 85, (255, 250, 242)),
                           (150, 150, (255, 250, 242)), (5, 100, (255, 250, 242))):
        pixels = [img.pixel(round(x/scale), round(y/scale)) for img in renders]
        assert all(max(abs(a - b) for a, b in zip(pixel, expected)) <= 10 for pixel in pixels), (x, y, pixels)
    print(f"Warm 2 ({mode}): 5/5 text positions within 2 mm, max {max(offsets.values()):.2f} mm. Three pages and six paint checks passed.")
