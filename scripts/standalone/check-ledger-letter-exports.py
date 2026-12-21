"""Verify the Ledger letter against Main and both static export paths."""
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
base_anchors = ("Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8",
                "15.11.2026", "Ledger Motivationsschreiben Test",
                "Guten Tag Herr Weber", "Die Informatik", "Freundliche Grüsse", "Beilagen")
sample_mm = ((2, 2), (8, 7), (10, 4), (184, 4), (205, 22),
             (100, 250), (208, 295), (186, 295), (10, 295))


def assert_color(a, b, at):
    assert max(abs(x - y) for x, y in zip(a, b)) <= 8, (at, a, b)


for mode, prefix in (("contact", "compare"), ("compact", "compare-compact")):
    sand, charcoal, paper = (216, 201, 178), (31, 41, 51), (247, 244, 238)
    expected = ((sand,) * 2 if mode == "compact" else (charcoal,) * 2) + (charcoal,) * 3 + (paper,) * 4
    with fitz.open(root / f"{mode}-print.pdf") as browser, \
         fitz.open(root / f"{mode}.pdf") as direct, \
         fitz.open(root / "render" / f"{mode}.pdf") as writer, \
         fitz.open(root / "reopened" / f"{mode}.pdf") as reopened:
        assert list(map(len, (browser, direct, writer, reopened))) == [3] * 4
        web, download, word, reopened_word = browser[2], direct[1], writer[1], reopened[1]
        assert word.get_text("words") == reopened_word.get_text("words")
        anchors = base_anchors + (("Lea Müller",) if mode == "contact" else ())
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
        for (x, y), target in zip(sample_mm, expected):
            paint = [p.pixel(round(x / mm), round(y / mm)) for p in pix]
            for color in paint:
                assert_color(target, color, (mode, x, y))
        print(mode, "editable deltas (mm):", deltas)
    for width in (390, 1280):
        main, standalone = [
            Image.open(root / f"{prefix}-{kind}-{width}-sheet.png").convert("RGB")
            for kind in ("main", "standalone")
        ]
        for (x, y), target in zip(sample_mm, expected):
            paint = [im.getpixel((int(x / 210 * im.width), int(y / 297 * im.height)))
                     for im in (main, standalone)]
            for color in paint:
                assert_color(target, color, (mode, width, x, y))
        print(mode, width, "nine screenshot colour samples matched")
