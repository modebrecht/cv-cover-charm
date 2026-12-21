"""Verify the Forest Flow letter against Main and both static export paths."""
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
base_anchors = ("Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8",
                "15.11.2026", "Forest Flow Motivationsschreiben Test",
                "Guten Tag Herr Weber", "Die Informatik", "Freundliche Grüsse", "Beilagen")
sample_mm = ((2, 2), (105, 2), (207, 2), (15, 10), (180, 10), (182, 16), (191, 17), (201, 10), (8, 22), (15, 26), (35, 2), (186, 2), (188, 2), (5, 170), (11, 155), (100, 290), (100, 295), (50, 280), (205, 290))


def assert_color(a, b, at):
    assert max(abs(x - y) for x, y in zip(a, b)) <= 8, (at, a, b)


for mode, prefix in (("contact", "compare"), ("compact", "compare-compact")):
    with fitz.open(root / f"forestFlow-{mode}-print.pdf") as browser, \
         fitz.open(root / f"forestFlow-{mode}.pdf") as direct, \
         fitz.open(root / "render" / f"forestFlow-{mode}.pdf") as writer, \
         fitz.open(root / "reopened" / f"forestFlow-{mode}.pdf") as reopened:
        assert list(map(len, (browser, direct, writer, reopened))) == [3] * 4
        web, download, word, reopened_word = browser[2], direct[1], writer[1], reopened[1]
        assert word.get_text("words") == reopened_word.get_text("words")
        anchors = base_anchors + ("Lea Müller",)
        deltas = {}
        for name in anchors:
            positions = [p.search_for(name, quads=False) for p in (web, word)]
            # Sender name is repeated in the signature, and justified body text
            # can be split into individual word rectangles.
            if name not in ("Lea Müller", "Die Informatik"):
                assert all(len(found) == 1 for found in positions), (name, positions)
            first = [min(found, key=lambda q: (round(q.y0, 1), q.x0)).tl for found in positions]
            deltas[name] = round(math.dist(*first) * mm, 2)
        assert max(deltas.values()) <= 2, deltas
        pix = [p.get_pixmap() for p in (web, download, word)]
        for x, y in sample_mm:
            paint = [p.pixel(round(x / mm), round(y / mm)) for p in pix]
            for color in paint[1:]:
                assert_color(paint[0], color, (mode, x, y))
        print(mode, "editable deltas (mm):", deltas)
    for width in (390, 1280):
        main, standalone = [
            Image.open(root / f"{prefix}-{kind}-{width}-sheet.png").convert("RGB")
            for kind in ("main", "standalone")
        ]
        for x, y in sample_mm:
            paint = [im.getpixel((int(x / 210 * im.width), int(y / 297 * im.height)))
                     for im in (main, standalone)]
            assert_color(*paint, (mode, width, x, y))
        print(mode, width, "screenshot colour samples matched")
