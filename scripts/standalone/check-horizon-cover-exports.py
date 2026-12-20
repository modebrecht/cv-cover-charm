"""Check Horizon's palette and editable cover in the static export."""
import math
import sys

import fitz

prefix, writer_path, mode = sys.argv[1:]
scale = 25.4 / 72
with (fitz.open(prefix + "-print.pdf") as web, fitz.open(prefix + ".pdf") as pdf,
      fitz.open(writer_path) as docx):
    assert len(web) == len(pdf) == len(docx) == 3
    offsets = {}
    for label in ("Horizon Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12", "Zeugnis"):
        a, b = web[0].search_for(label), docx[0].search_for(label)
        assert len(a) == len(b) == 1, label
        offsets[label] = round(math.dist(a[0].tl, b[0].tl) * scale, 2)
    assert max(offsets.values()) <= 2, offsets
    for page in (web[0], docx[0]):
        assert bool(page.search_for("LM")) == (mode != "photo")
    if mode == "photo":
        # Word's separate editable portrait and its background art both render.
        assert len(docx[0].get_image_info()) >= 2
    renders = [d[0].get_pixmap() for d in (web, pdf, docx)]
    # Avoid blurred antialiased boundaries, and check blue, navy and the paper.
    for x, y, expected in ((5, 5, (21, 39, 66)), (170, 10, (46, 100, 224)),
                           (108, 60, (61, 113, 202)), (200, 95, (246, 249, 255)),
                           (150, 150, (246, 249, 255)), (5, 100, (33, 50, 76))):
        pixels = [img.pixel(round(x/scale), round(y/scale)) for img in renders]
        assert all(max(abs(a - b) for a, b in zip(pixel, expected)) <= 10 for pixel in pixels), (x, y, pixels)
    print(f"Horizon ({mode}): 5/5 text positions within 2 mm, max {max(offsets.values()):.2f} mm. Three pages and six paint checks passed.")
