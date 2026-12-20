"""Check editable text and sampled paint in a mixed Human or Warm 2 dossier."""
from pathlib import Path
import math
import sys
import fitz

directory = Path(sys.argv[1])
scale = 25.4 / 72
template = sys.argv[2] if len(sys.argv) > 2 else "human"
assert template in ("human", "warm2"), template
name = {"human": "Human", "warm2": "Warm 2"}[template]
modes = tuple(sys.argv[3:]) or (template, "compact")
for mode in modes:
    with fitz.open(directory / f"{mode}-print.pdf") as browser, \
         fitz.open(directory / "render" / f"{mode}.pdf") as writer, \
         fitz.open(directory / f"{mode}.pdf") as pdf:
        assert len(browser) == len(writer) == len(pdf) == 3
        web, word, direct = browser[2], writer[1], pdf[1]
        anchors = ("Dorfstrasse 12", "Industriestrasse 8", "15.11.2026",
                   name + " Motivationsschreiben Test", "Guten Tag Herr Weber",
                   "Die Informatik", "Freundliche Grüsse", "Beilagen")
        offsets = {}
        for label in anchors:
            a, b = web.search_for(label), word.search_for(label)
            # Justified body rows can yield one rectangle per word.
            if label == "Die Informatik":
                assert all(matches and len({round(r.y0, 1) for r in matches}) == 1
                           for matches in (a, b)), (label, a, b)
            else:
                assert len(a) == len(b) == 1, (label, a, b)
            offsets[label] = math.dist(min(a, key=lambda r: r.x0).tl,
                                       min(b, key=lambda r: r.x0).tl) * scale
        assert max(offsets.values()) <= 2, offsets
        web_pixels = web.get_pixmap()
        for candidate in (word, direct):
            pixels = candidate.get_pixmap()
            for x, y in ((14, 3), (195, 4), (195, 26), (100, 240), (12, 244), (60, 256), (10, 295), (190, 295)):
                x, y = round(x / scale), round(y / scale)
                original, actual = web_pixels.pixel(x, y), pixels.pixel(x, y)
                assert max(abs(a - b) for a, b in zip(original, actual)) <= 8, (x, y, original, actual)
        print(f"{mode}: {len(offsets)}/{len(offsets)} editable anchors within 2 mm (max {max(offsets.values()):.2f} mm); matching sampled paper, bands and decoration.")
