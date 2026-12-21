"""Verify Glow's A4 visual signature and editable DOCX text on both widths."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
# Use paper/paint samples away from text. The two samples at y=29
# straddle the rounded corner of the masthead.
paint = ((5, 5), (100, 7), (176, 8), (198, 15), (205, 29),
         (190, 29), (50, 32), (4, 80), (150, 230))
labels = ("Glow Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12",
          "Zeugnis", "KONTAKT", "Bewerbung um eine Lehrstelle als", "BEILAGEN",
          "H U B E R S D O R F ,", "1 5 . 1 1 . 2 0 2 6")


def close_colors(colors, context, tolerance=7):
    assert max(max(channel) - min(channel) for channel in zip(*colors)) <= tolerance, (context, colors)


for mode in ("photo", "none"):
    prefix = f"compare-{mode}"
    runs = [json.loads(line) for line in (root / f"{prefix}.log").read_text().splitlines()
            if line.startswith('{"width":')]
    assert {run["width"] for run in runs} == {390, 1280}
    for run in runs:
        width = run["width"]
        fields = {k: v for k, v in run["main"]["cover"].items() if v is not None}
        assert len(fields) == 8
        deltas = [abs(expected - actual) for key, values in fields.items()
                  for expected, actual in zip(values, run["standalone"]["cover"][key])]
        assert max(deltas) < .2, deltas
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as static):
            for x, y in paint:
                close_colors([im.convert("RGB").getpixel((int(im.width * x / 210), int(im.height * y / 297)))
                              for im in (main, static)], (mode, width, x, y))
        print(f"{mode} / {width}px: 8/8 frames, max {max(deltas):.2f} mm per axis.")

    name = f"glow-{mode}"
    with (fitz.open(root / f"{name}-print.pdf") as web,
          fitz.open(root / f"{name}.pdf") as direct,
          fitz.open(root / "render" / f"{name}.pdf") as docx,
          fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
        assert all(len(doc) == 3 for doc in (web, direct, docx, reopened))
        assert docx[0].get_text("words") == reopened[0].get_text("words")
        offsets = {}
        for label in labels:
            a, b = [doc[0].search_for(label) for doc in (web, docx)]
            assert len(a) == len(b) == 1, (label, a, b)
            offsets[label] = math.dist(a[0].tl, b[0].tl) * mm
        print({k: round(v, 2) for k, v in offsets.items()})
        assert max(offsets.values()) <= 2, offsets
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, docx))
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (web, direct, docx, reopened)]
        for x, y in (*paint, (22, 185)):
            close_colors([pix.pixel(round(x * 4 / mm), round(y * 4 / mm)) for pix in pixmaps],
                         (mode, x, y))
        for pix in pixmaps:
            r, g, b = pix.pixel(round(146 * 4 / mm), round(94 * 4 / mm))
            assert (g - b > 45) == (mode == "photo"), (mode, r, g, b)
        print(f"{mode}: {len(offsets)}/{len(offsets)} anchors inside 2 mm; three pages after save/reopen.")
