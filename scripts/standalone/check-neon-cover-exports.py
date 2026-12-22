"""Verify Neon's A4 visual signature and editable DOCX text on both widths."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
# Sample the three separate gradients and the unpainted dark paper.
paint = ((5, 5), (65, 25), (78, 70), (110, 90), (185, 148), (152, 199), (195, 237), (37, 214), (24, 160), (8, 280))
labels = ("Neon Titelblatt Test", "Lea Müller", "Lehrbeginn August",
          "Dorfstrasse 12", "Zeugnis", "KONTAKT", "BEWERBUNG UM EINE LEHRSTELLE ALS",
          "BEILAGEN", "Hubersdorf, 15.11.2026", "14.03.2010")

def close_colors(colors, context, tolerance=8):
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

    name = f"neon-{mode}"
    with (fitz.open(root / f"{name}-print.pdf") as web,
          fitz.open(root / f"{name}.pdf") as direct,
          fitz.open(root / "render" / f"{name}.pdf") as docx,
          fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
        assert all(len(doc) == 3 for doc in (web, direct, docx, reopened))
        assert docx[0].get_text("words") == reopened[0].get_text("words")
        offsets = {}
        for label in (*labels, "LM") if mode == "none" else labels:
            a, b = [doc[0].search_for(label) for doc in (web, docx)]
            assert len(a) == len(b) == 1, (label, a, b)
            offsets[label] = math.dist(a[0].tl, b[0].tl) * mm
        print({k: round(v, 2) for k, v in offsets.items()})
        assert max(offsets.values()) <= 2, offsets
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, docx))
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (web, direct, docx, reopened)]
        for x, y in paint:
            close_colors([pix.pixel(round(x * 4 / mm), round(y * 4 / mm)) for pix in pixmaps],
                         (mode, x, y))
        for pix in pixmaps:
            # A stock photo contains strong colour around the centre;
            # the same region is dark/neutral with the initials placeholder.
            colors = [pix.pixel(round(x * 4 / mm), round(y * 4 / mm))
                      for x, y in ((143, 42), (150, 44), (164, 52), (174, 54))]
            chromatic = max(max(c)-min(c) for c in colors)
            assert (chromatic > 88) == (mode == "photo"), (mode, colors)
            if mode == "photo":
                # The thin ring is outside the photo, not part of the fixture.
                ring_ink = [pix.pixel(x, y)
                            for x in range(round(155 * 4 / mm), round(159 * 4 / mm))
                            for y in range(round(24.8 * 4 / mm), round(25.5 * 4 / mm))]
                assert sum(min(rgb) > 135 for rgb in ring_ink) >= 12, "missing photo ring"

        print(f"{mode}: {len(offsets)}/{len(offsets)} anchors inside 2 mm; three pages after save/reopen.")
