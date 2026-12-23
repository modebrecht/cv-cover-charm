"""Check Edel Dark letter geometry, colors, editable text and LO reopening."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
labels = ("Lea Müller", "Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8", "15.11.2026",
          "Edel Dark Motivationsschreiben Test", "Guten Tag Herr Weber", "Die Informatik",
          "Freundliche Grüsse", "Beilagen", "Zeugnis")
paint = ((5, 5), (120, 8), (195, 24), (4, 86), (205, 150), (18, 289),
         (19, 150), (195, 275), (8, 295.8), (196, 296))


def color_delta(colors):
    return max(max(channel) - min(channel) for channel in zip(*colors))


base = root
for root in (base, base / "times"):
  for mode in ("contact", "compact"):
    name = f"edelDark-{mode}"
    prefix = f"compare-{mode}"
    rows = [json.loads(line) for line in (root / f"{prefix}.log").read_text().splitlines() if line.startswith("{")]
    assert {row["width"] for row in rows} == {390, 1280}
    for row in rows:
        a, b = row["main"], row["standalone"]
        assert len(a) == (9 if mode == "contact" else 7) and a.keys() == b.keys()
        deltas = [math.dist(value, b[key]) for key, value in a.items()]
        assert max(deltas) <= 2, deltas
        width = row["width"]
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as static):
            def pixel(im, x, y):
                return im.convert("RGB").getpixel((round(x * im.width / 210), round(y * im.height / 297)))
            samples = [color_delta([pixel(main, x, y), pixel(static, x, y)]) for x, y in paint]
            assert max(samples) <= 7, samples
        print(f"{root.name} {mode}, {width}px: {len(deltas)}/{len(deltas)} web anchors, max {max(deltas):.2f} mm; RGB <= {max(samples)}.")

    with (fitz.open(root / f"{name}-print.pdf") as browser,
          fitz.open(root / f"{name}.pdf") as direct,
          fitz.open(root / "render" / f"{name}.pdf") as docx,
          fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
        assert all(len(doc) == 3 for doc in (browser, direct, docx, reopened))
        web, download, word, saved = browser[2], direct[1], docx[1], reopened[1]
        assert word.get_text("words") == saved.get_text("words")
        deltas = {}
        for label in labels:
            matches = [p.search_for(label) for p in (web, word)]
            assert all(matches), (mode, label, matches)
            starts = [min(found, key=lambda r: (r.y0, r.x0)).tl for found in matches]
            deltas[label] = math.dist(*starts) * mm
        assert max(deltas.values()) <= 2, deltas
        pixmaps = [p.get_pixmap(matrix=fitz.Matrix(3, 3)) for p in (web, download, word, saved)]
        def pixel(p, x, y):
            return p.pixel(round(x * 3 / mm), round(y * 3 / mm))
        samples = [color_delta([pixel(p, x, y) for p in pixmaps]) for x, y in paint]
        assert max(samples) <= 2, (mode, samples)
        for edge in (9,12):
            peaks=[]
            for p in pixmaps:
                cols=range(round((edge-.5)*3/mm),round((edge+.5)*3/mm))
                color,x=max((p.pixel(i,round(150*3/mm)),i) for i in cols)
                assert color[0]>34 and color[0]>color[2],(edge,color)
                assert abs(x*mm/3-edge)<.5
                peaks.append(color)
            assert color_delta(peaks)<=10,(edge,peaks)
        for p in pixmaps:
            assert max(abs(a-b) for a,b in zip(pixel(p,4,86),(23,23,22))) <= 7
        print(f"{root.name} {mode}: {len(deltas)}/{len(deltas)} native anchors <=2 mm, max {max(deltas.values()):.2f} mm;"
              f" exported RGB channel delta <= {max(samples)}, three pages after save/reopen.")
