"""Compare Mono Luxe with Main on both widths, and verify saved editable exports."""
import json
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
samples = ((5, 5), (195, 25), (26, 31.48), (60, 31.48), (150, 31.48),
           (25, 20), (60, 32.8), (80, 77), (5, 295), (150, 230))
labels = ("Mono Luxe Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12",
          "Zeugnis", "KONTAKT", "Bewerbung um eine Lehrstelle als", "BEILAGEN")


def check_colors(colors, context, tolerance=8):
    assert max(max(c) - min(c) for c in zip(*colors)) <= tolerance, (context, colors)


for mode in ("photo", "none"):
    name = f"monoLuxe-{mode}"
    prefix = f"compare-{mode}"
    lines = (root / f"{prefix}.log").read_text().splitlines()
    comparisons = [json.loads(line) for line in lines if line.startswith('{"width":')]
    assert {entry["width"] for entry in comparisons} == {390, 1280}
    for entry in comparisons:
        fields = [key for key, val in entry["main"]["cover"].items() if val is not None]
        assert len(fields) == 8
        diffs = [abs(a-b) for field in fields for a, b in
                 zip(entry["main"]["cover"][field], entry["standalone"]["cover"][field])]
        assert max(diffs) < .2, diffs
        width = entry["width"]
        print(f"{mode} / {width}px: 8/8 field frames, max {max(diffs):.2f} mm per axis.")
        with (Image.open(root / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(root / f"{prefix}-standalone-{width}-sheet.png") as static):
            for x, y in samples:
                def coords(img):
                    return int(x / 210 * img.width), int(y / 297 * img.height)
                # Align the sub-pixel hairline by taking the strongest brass
                # pixel in the two nearest rows; page edges round differently.
                def color(img):
                    img = img.convert("RGB")
                    px, py = coords(img)
                    if y == 31.48 and x > 28:
                        return max((img.getpixel((px, py+dy)) for dy in (-1, 0, 1)),
                                   key=lambda rgb: rgb[0]-rgb[2])
                    return img.getpixel((px, py))
                colors = [color(main), color(static)]
                if y == 31.48 and x > 28:
                    # Sub-pixel blending affects brightness. Require the same
                    # brass hue and a visible chroma above the neutral cap.
                    ratios = [(r-g)/(r-b) for r,g,b in colors if r-b > 35]
                    assert len(ratios) == 2 and abs(ratios[0]-ratios[1]) < .08, colors
                elif y == 31.48:
                    assert all(r-b < 10 for r,g,b in colors), colors
                else:
                    check_colors(colors, (mode, width, x, y))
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
            a, b = [doc[0].search_for(label) for doc in (web, native)]
            assert len(a) == len(b) == 1, (label, a, b)
            anchors[label] = math.dist(a[0].tl, b[0].tl) * mm
        assert max(anchors.values()) <= 2, anchors
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (web, native))
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (web, direct, native, reopened)]
        for pixmap in pixmaps:
            portrait_pixel = pixmap.pixel(round(4*140/mm), round(4*95/mm))
            assert (portrait_pixel[0]-portrait_pixel[2] > 55) == (mode == "photo"), portrait_pixel
        for x, y in samples:
            check_colors([p.pixel(round(4*x/mm), round(4*y/mm)) for p in pixmaps], (mode, x, y))
        print(f"{mode}: {len(anchors)}/{len(anchors)} editable anchors, max {max(anchors.values()):.2f} mm, three pages.")
