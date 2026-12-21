"""Verify Mono Luxe letter paint, text placement and editable save/reopen."""
import json
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
common = ("Dorfstrasse 12", "079 123 45 67", "Industriestrasse 8", "15.11.2026",
          "Mono Luxe Motivationsschreiben Test", "Guten Tag Herr Weber",
          "Die Informatik", "Freundliche Grüsse", "Beilagen", "Lea Müller")
solid = ((5, 2), (195, 5), (160, 10), (175, 30), (185, 20), (3, 40),
         (195, 80), (10, 200), (10, 290), (195, 295))


def match_colors(colors, context, tolerance=8):
    assert max(max(c)-min(c) for c in zip(*colors)) <= tolerance, (context, colors)


def check_rules(pixel, contact, context):
    # Scan around the two subpixel rules to avoid rounding the whole stroke away.
    for x, y in ((150, 13.25), (195, 24.8)):
        if contact and y < 20:
            assert max(pixel(x, y)) < 35, context
            continue
        points = [pixel(x, y+offset/10) for offset in range(-5, 6)]
        assert max(r-b for r, g, b in points) >= 11, (context, x, y, points)


def sample_pic(pic, x, y):
    return pic.getpixel((int(x/210*pic.width), int(y/297*pic.height)))


for mode in ("contact", "compact"):
    contact = mode == "contact"
    name = f"monoLuxe-{mode}"
    prefix = f"compare-{mode}"
    comparisons = []
    for line in (root / f"{prefix}.log").read_text().splitlines():
        if line.startswith('{"variant":'):
            comparisons.append(json.loads(line))
    assert {entry["width"] for entry in comparisons} == {390, 1280}
    assert all(entry["within2mm"] == (9 if contact else 7) for entry in comparisons)
    for width in (390, 1280):
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as reference,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as standalone):
            images = [reference.convert("RGB"), standalone.convert("RGB")]
            for x, y in solid:
                match_colors([sample_pic(im, x, y) for im in images], (mode, width, x, y))
            for im in images:
                check_rules(lambda x,y: sample_pic(im,x,y), contact, (mode,width))
    with (
        fitz.open(root / f"{name}-print.pdf") as browser,
        fitz.open(root / f"{name}.pdf") as direct,
        fitz.open(root / "render" / f"{name}.pdf") as writer,
        fitz.open(root / "reopened" / f"{name}.pdf") as reopened,
    ):
        assert all(len(doc) == 3 for doc in (browser, direct, writer, reopened))
        web, download, word, saved = browser[2], direct[1], writer[1], reopened[1]
        assert word.get_text("words") == saved.get_text("words")
        deltas = {}
        for label in common:
            positions = [p.search_for(label) for p in (web, word)]
            assert all(positions), (label, positions)
            starts = [min(found, key=lambda q: (round(q.y0, 1), q.x0)).tl for found in positions]
            deltas[label] = math.dist(*starts)*mm
        assert max(deltas.values()) <= 2, deltas
        if contact:
            for page in (web, word):
                name_spans = [span for block in page.get_text("dict")["blocks"]
                              for line in block.get("lines", [])
                              for span in line["spans"] if span["text"] == "Lea Müller"
                              and span["bbox"][1] * mm < 32]
                assert len(name_spans) == 1 and name_spans[0]["color"] == 0xFFFFFF
        samples = [p.get_pixmap(matrix=fitz.Matrix(3, 3)) for p in (web, download, word, saved)]
        def pixel(p,x,y):
            return p.pixel(round(3*x/mm), round(3*y/mm))
        for x, y in solid:
            match_colors([pixel(p,x,y) for p in samples], (mode,x,y))
        for p in samples:
            check_rules(lambda x,y: pixel(p,x,y), contact, mode)
        print(mode, f"{len(deltas)}/{len(deltas)} editable anchors, max {max(deltas.values()):.2f} mm, 3 pages.")
