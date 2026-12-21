"""Check the Studio 3 gradient, portrait, and editable cover text across exports."""
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
samples = ((5, 5), (65, 35), (112, 60), (188, 22), (200, 65), (190, 87),
           (5, 104), (133, 119), (5, 123), (5, 290))
labels = ("Studio 3 Titelblatt Test", "Lea Müller", "Lehrbeginn",
          "Dorfstrasse 12", "Zeugnis", "KONTAKT", "HUBERSDORF, 15.11.2026")


def colors_match(colors, context):
    assert max(max(c) - min(c) for c in zip(*colors)) <= 8, (context, colors)


for mode in ("photo", "none"):
    name = f"studio3-{mode}"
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
            if label in ("KONTAKT", "HUBERSDORF, 15.11.2026"):
                needle="".join(label.split())
                a, b = [[fitz.Rect(line["bbox"]) for block in doc[0].get_text("dict")["blocks"]
                           for line in block.get("lines", [])
                           if "".join("".join(span["text"].split()) for span in line["spans"]).upper() == needle]
                        for doc in (web,native)]
            else:
                a, b = [doc[0].search_for(label) for doc in (web, native)]
            assert len(a) == len(b) == 1, (label, a, b)
            anchors[label] = round(math.dist(a[0].tl, b[0].tl) * mm, 2)
        assert max(anchors.values()) <= 2, anchors
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, native))
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (web, direct, native)]
        for pixmap in pixmaps:
            portrait_pixel = pixmap.pixel(round(4*159/mm), round(4*79/mm))
            assert (max(portrait_pixel) - min(portrait_pixel) > 40) == (mode == "photo"), portrait_pixel
        for x, y in samples:
            colors_match([p.pixel(round(4*x/mm), round(4*y/mm)) for p in pixmaps], (mode, x, y))
        print(f"Studio 3 {mode}: {len(anchors)}/{len(anchors)} editable anchors, max {max(anchors.values())} mm, three pages.")

for mode in ("photo", "none"):
    for width in (390, 1280):
        prefix = "compare" if mode == "photo" else "compare-none"
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as static):
            for x, y in samples:
                colors_match([doc.convert("RGB").getpixel((round(x/210*doc.width), round(y/297*doc.height)))
                              for doc in (main, static)], (mode, width, x, y))
print("Studio 3: ten colour samples match on mobile, desktop, and exports.")
