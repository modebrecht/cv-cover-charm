"""Verify the actual Main CoverCanvas and local A4 exports of Verlauf 2."""
import json
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
paint = ((5, 5), (65, 25), (181, 35), (110, 110), (152, 199),
         (195, 237), (37, 214), (8, 280))
labels = ("Lea Müller", "Verlauf 2 Titelblatt Test", "Lehrbeginn",
          "Dorfstrasse 12", "Zeugnis", "14.03.2010",
          "Bewerbung um eine Lehrstelle als", "079 123 45 67",
          "KONTAKT", "BEILAGEN")


def color_delta(colors):
    return max(max(channel) - min(channel) for channel in zip(*colors))


for mode in ("photo", "none"):
    prefix = f"compare-{mode}"
    runs = [json.loads(line) for line in (root / f"{prefix}.log").read_text().splitlines()]
    assert {r["width"] for r in runs} == {390, 1280}
    for run in runs:
        width = run["width"]
        fields = run["main"]
        assert len(fields) == 8 and all(fields.values())
        deltas = [abs(a - b) for key, values in fields.items()
                  for a, b in zip(values, run["standalone"][key])]
        assert max(deltas) <= 2, deltas
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as a,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as b):
            samples = [color_delta([im.convert("RGB").getpixel(
                (int(im.width * x / 210), int(im.height * y / 297))) for im in (a, b)])
                       for x, y in paint]
            assert max(samples) <= 8, samples
        print(f"{mode}, {width}px: 8/8 frames; max {max(deltas):.2f} mm per axis; RGB channel delta <= {max(samples)}.")

    name = f"verlauf2-{mode}"
    with (fitz.open(root / f"{name}-print.pdf") as web,
          fitz.open(root / f"{name}.pdf") as direct,
          fitz.open(root / "accepted-render" / f"{name}.pdf") as docx,
          fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
        assert all(len(doc) == 3 for doc in (web, direct, docx, reopened))
        assert docx[0].get_text("words") == reopened[0].get_text("words")
        offsets = {}
        for label in (*labels, "LM") if mode == "none" else labels:
            a, b = [doc[0].search_for(label) for doc in (web, docx)]
            assert len(a) == len(b) == 1, (label, a, b)
            offsets[label] = math.dist(a[0].tl, b[0].tl) * mm
        assert max(offsets.values()) <= 2, offsets
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, docx))
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(2, 2)) for doc in (web, direct, docx, reopened)]
        samples = [color_delta([pix.pixel(round(x * 2 / mm), round(y * 2 / mm))
                                for pix in pixmaps]) for x, y in paint]
        assert max(samples) <= 8, samples
        # Main forces both title lines to white; this catches a rich-run color
        # leaking from saved template colors into the editable native document.
        for doc in (web, docx, reopened):
            colors = [s["color"] for block in doc[0].get_text("dict")["blocks"]
                      for line in block.get("lines", []) for s in line["spans"]
                      if "Verlauf 2 Titelblatt Test" in s["text"]]
            assert len(colors) == 1 and min((colors[0] >> n) & 255 for n in (0, 8, 16)) >= 225, colors
        print(f"{mode}: {len(offsets)}/{len(offsets)} anchors <= 2 mm, max {max(offsets.values()):.2f} mm;"
              f" exported RGB channel delta <= {max(samples)}, three pages after LibreOffice save/reopen.")
