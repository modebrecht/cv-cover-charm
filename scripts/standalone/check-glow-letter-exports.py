"""Verify Glow letter art, editable text positions and LibreOffice round-trip."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
labels = ("Lea Müller", "Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8", "15.11.2026",
          "Glow Motivationsschreiben Test", "Guten Tag Herr Weber", "Die Informatik",
          "Freundliche Grüsse", "Beilagen")
paint = ((4,4), (120,8), (176,8), (195,8), (206,13), (5,17), (195,17),
         (5,25), (105,31), (195,30), (10,39), (195,275), (196,295))


def close(colors, tol, context):
    assert max(max(c) - min(c) for c in zip(*colors)) <= tol, (context, colors)


def assert_trace(pixel, mode):
    mid = pixel(176, 27)
    # The 0.7 mm trace can round to a single row in the mobile capture.
    peaks = [pixel(176, 28.7 + i / 10) for i in range(14)]
    assert (max(rgb[0] - mid[0] for rgb in peaks) > 5) == (mode == "compact")


for mode in ("contact", "compact"):
    name = f"glow-{mode}"
    prefix = f"compare-{mode}"
    rows = [json.loads(line) for line in (root / f"{prefix}.log").read_text().splitlines()
            if line.startswith('{"variant":')]
    assert {row["width"] for row in rows} == {390, 1280}
    assert all(row["within2mm"] == (9 if mode == "contact" else 7) for row in rows)
    for width in (390, 1280):
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as static):
            images = [im.convert("RGB") for im in (main, static)]
            def pixel(im, x, y):
                return im.getpixel((round(x * im.width / 210), round(y * im.height / 297)))
            for x,y in paint:
                close([pixel(im,x,y) for im in images], 7, (mode,width,x,y))
            for im in images:
                assert_trace(lambda x,y:pixel(im,x,y),mode)
    with (fitz.open(root / f"{name}-print.pdf") as browser,
          fitz.open(root / f"{name}.pdf") as direct,
          fitz.open(root / "render" / f"{name}.pdf") as docx,
          fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
        assert all(len(doc) == 3 for doc in (browser,direct,docx,reopened))
        web, download, word, saved = browser[2], direct[1], docx[1], reopened[1]
        assert word.get_text("words") == saved.get_text("words")
        deltas = {}
        for label in labels:
            matches = [p.search_for(label) for p in (web,word)]
            assert all(matches), (mode,label,matches)
            starts = [min(found,key=lambda r:(r.y0,r.x0)).tl for found in matches]
            deltas[label] = math.dist(*starts) * mm
        assert max(deltas.values()) <= 2, deltas
        pixmaps = [p.get_pixmap(matrix=fitz.Matrix(3,3)) for p in (web,download,word,saved)]
        def pixel(p,x,y):
            return p.pixel(round(x*3/mm),round(y*3/mm))
        for x,y in paint:
            close([pixel(p,x,y) for p in pixmaps], 12, (mode,x,y))
        for p in pixmaps:
            assert_trace(lambda x,y:pixel(p,x,y),mode)
        print(mode, f"10/10 text anchors within 2 mm (max {max(deltas.values()):.2f} mm), three pages.")
