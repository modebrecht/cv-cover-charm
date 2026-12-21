"""Verify Gallery's title page across Main, Standalone, PDF, and editable DOCX."""
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
samples = ((2, 2), (180, 24), (10, 46), (130, 115), (3, 128),
           (190, 128), (10, 203), (6, 227), (6, 280), (100, 294))
labels = ("Gallery Titelblatt Test", "Lea Müller", "Lehrbeginn",
          "Dorfstrasse 12", "Zeugnis", "BEWERBUNG")


def colors_match(colors, context):
    assert max(max(c) - min(c) for c in zip(*colors)) <= 8, (context, colors)


for mode in ("photo", "none"):
    name = f"gallery-{mode}"
    with (
        fitz.open(root / f"{name}-print.pdf") as web,
        fitz.open(root / f"{name}.pdf") as direct,
        fitz.open(root / "render" / f"{name}.pdf") as native,
        fitz.open(root / "reopened" / f"{name}.pdf") as reopened,
    ):
        assert all(len(doc) == 3 for doc in (web, direct, native, reopened))
        assert native[0].get_text("words") == reopened[0].get_text("words")
        anchors = {}
        for label in labels:
            clip = fitz.Rect(0, 0, 210/mm, 68/mm) if label == "BEWERBUNG" else None
            a, b = [doc[0].search_for(label, clip=clip) for doc in (web, native)]
            assert len(a) == len(b) == 1, label
            anchors[label] = round(math.dist(a[0].tl, b[0].tl) * mm, 2)
        # Wide tracking may cause PDF text extraction to split characters.
        for label in ("HUBERSDORF,", "15.11.2026"):
            boxes = [
                [line["bbox"] for block in doc[0].get_text("dict")["blocks"]
                 for line in block.get("lines", [])
                 if "".join("".join(span["text"].split()) for span in line["spans"]).upper() == label]
                for doc in (web, native)
            ]
            assert all(len(box) == 1 for box in boxes), label
            anchors[label] = round(math.dist(boxes[0][0][:2], boxes[1][0][:2]) * mm, 2)
        assert max(anchors.values()) <= 2, anchors
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, native))
        assert any(abs(item["bbox"][0] * mm - 144) <= .2 and
                   abs(item["bbox"][1] * mm - 65) <= .2
                   for item in native[0].get_image_info()) == (mode == "photo")
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (web, direct, native)]
        for x, y in samples:
            colors_match([p.pixel(round(4*x/mm), round(4*y/mm)) for p in pixmaps], (mode, x, y))
        print(f"Gallery {mode}: {len(anchors)}/{len(anchors)} editable anchors, max {max(anchors.values())} mm, three pages.")

for width in (390, 1280):
    with (Image.open(root / f"compare-main-{width}-sheet.png") as main,
          Image.open(root / f"compare-standalone-{width}-sheet.png") as static):
        for x, y in samples:
            colors_match([doc.convert("RGB").getpixel((round(x/210*doc.width), round(y/297*doc.height)))
                          for doc in (main, static)], (width, x, y))
print("Gallery: ten colour samples match on mobile, desktop, and exports.")
