"""Verify Neon letter art, editable text positions and LibreOffice round-trip."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
labels = ("Lea Müller", "Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8", "15.11.2026",
          "Neon Motivationsschreiben Test", "Guten Tag Herr Weber", "Die Informatik",
          "Freundliche Grüsse", "Beilagen", "Zeugnis")
# Header, untouched white sheet, and lower plum strip.
paint = ((4,4), (120,8), (195,24), (19,150), (195,275), (8,294), (196,295))


def close(colors, tol, context):
    assert max(max(c) - min(c) for c in zip(*colors)) <= tol, (context, colors)


for mode in ("contact", "compact"):
    name = f"neon-{mode}"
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
        for page in (web,word,saved):
            subject = next(s for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
                           for s in l["spans"] if s["text"] == "Neon Motivationsschreiben Test")
            assert abs(subject["size"] - 13) <= .2
            color = tuple((subject["color"] >> n) & 255 for n in (16,8,0))
            close([color,(85,36,140)],7,(mode,"violet subject"))
        pixmaps = [p.get_pixmap(matrix=fitz.Matrix(3,3)) for p in (web,download,word,saved)]
        def pixel(p,x,y):
            return p.pixel(round(x*3/mm),round(y*3/mm))
        for x,y in paint:
            close([pixel(p,x,y) for p in pixmaps], 12, (mode,x,y))
        print(mode, f"{len(deltas)}/{len(deltas)} text anchors within 2 mm (max {max(deltas.values()):.2f} mm), three pages.")
