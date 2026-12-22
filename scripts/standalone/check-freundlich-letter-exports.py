"""Check Warm letter with real saved Sans and optional Cabin font substitute.

The Cabin control runs the Trebuchet-named DOCX with the shipped Cabin font
aliased in the QA process only; it does not certify real Word/Trebuchet.
"""
import collections
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
labels = ("Lea Müller", "Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8", "15.11.2026",
          "Warm Motivationsschreiben Test", "Guten Tag Herr Weber", "Die Informatik",
          "Freundliche Grüsse", "Beilagen", "Zeugnis")
paint = ((4, 4), (120, 8), (195, 24), (4, 86), (205, 150),
         (18, 288), (19, 150), (195, 275), (8, 294), (196, 295))
mm = 25.4 / 72


def color_delta(colors):
    return max(max(channel) - min(channel) for channel in zip(*colors))


def anchor_dist(a, b, label):
    starts = [min(p.search_for(label), key=lambda r: (r.y0, r.x0)).tl for p in (a, b)]
    return math.dist(*starts) * mm


for directory, cabin in ((root, False), (root / "cabin", True)):
    for mode in ("contact", "compact"):
        name = f"freundlich-{mode}"
        prefix = f"compare-{mode}"
        rows = [json.loads(line) for line in (directory / f"{prefix}.log").read_text().splitlines()
                if line.startswith("{")]
        assert {row["width"] for row in rows} == {390, 1280}
        for row in rows:
            a, b = row["main"], row["standalone"]
            assert len(a) == 10 and a.keys() == b.keys()
            deltas = [math.dist(value, b[key]) for key, value in a.items()]
            assert max(deltas) <= 2, deltas
            width = row["width"]
            with (Image.open(directory / f"{prefix}-main-{width}-sheet.png") as main,
                  Image.open(directory / f"{prefix}-standalone-{width}-sheet.png") as static):
                def pixel(im, x, y):
                    return im.convert("RGB").getpixel((round(x * im.width / 210), round(y * im.height / 297)))
                samples = [color_delta([pixel(main, x, y), pixel(static, x, y)]) for x, y in paint]
                assert max(samples) <= 7, samples
            print(f'{"Cabin" if cabin else "Sans"} {mode}, {width}px: '
                  f'{len(deltas)}/{len(deltas)} web anchors, max {max(deltas):.2f} mm; RGB <= {max(samples)}.')

        with (fitz.open(directory / f"{name}-print.pdf") as browser,
              fitz.open(directory / f"{name}.pdf") as direct,
              fitz.open(directory / "render" / f"{name}.pdf") as native,
              fitz.open(directory / "reopened" / f"{name}.pdf") as reopened,
              fitz.open(directory / ("same-font" if cabin else "render") / f"{name}.pdf") as same):
            assert all(len(doc) == 3 for doc in (browser, direct, native, reopened, same))
            web, download, word, saved, matched = browser[2], direct[1], native[1], reopened[1], same[1]
            assert collections.Counter(word.get_text().split()) == collections.Counter(saved.get_text().split())
            # Writer may return text frames in a different extraction order
            # after saving. Check words and page count, not PDF object order.
            deltas = [anchor_dist(web, matched, label) for label in labels]
            assert max(deltas) <= 2, deltas
            actual = [anchor_dist(web, word, label) for label in labels]
            pixmaps = [p.get_pixmap(matrix=fitz.Matrix(3, 3)) for p in (web, download, word, saved, matched)]
            samples = [color_delta([p.pixel(round(x * 3 / mm), round(y * 3 / mm)) for p in pixmaps])
                       for x, y in paint]
            assert max(samples) <= 7, samples
            print(f'{"Cabin same-font control" if cabin else "Sans"} {mode}: '
                  f'{len(deltas)}/{len(deltas)} anchors <=2 mm, max {max(deltas):.2f} mm; RGB <= {max(samples)}; '
                  f'3 pages after save/reopen. Ordinary Writer: {sum(x<=2 for x in actual)}/{len(actual)}, max {max(actual):.2f} mm.')
