"""Compare Sunrise's title page with Main and both offline exports."""
from collections import Counter
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
samples = ((2, 2), (80, 15), (155, 4), (194, 38), (26, 58), (185, 78),
           (13, 162), (18, 237), (96, 225), (150, 267), (202, 291))
labels = ("Sunrise Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12",
          "Zeugnis", "BEWERBUNG", "Hubersdorf")


def color_match(colors, context):
    assert max(max(channel) - min(channel) for channel in zip(*colors)) <= 9, (context, colors)


for mode in ("photo", "none"):
    name = f"sunrise-{mode}"
    with (
        fitz.open(root / f"{name}-print.pdf") as browser,
        fitz.open(root / f"{name}.pdf") as direct,
        fitz.open(root / "render" / f"{name}.pdf") as native,
        fitz.open(root / "reopened" / f"{name}.pdf") as reopened,
    ):
        assert all(len(doc) == 3 for doc in (browser, direct, native, reopened))
        assert reopened[0].get_text("words") == native[0].get_text("words")
        anchors = {}
        for label in labels:
            def bounds(page):
                clip = fitz.Rect(0, 8 / mm, 78 / mm, 20 / mm) if label == "BEWERBUNG" else None
                return page.search_for(label, clip=clip)
            a, b = bounds(browser[0]), bounds(native[0])
            assert len(a) == len(b) == 1, label
            anchors[label] = round(math.dist(a[0].tl, b[0].tl) * mm, 2)
        assert max(anchors.values()) <= 2, anchors
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (browser, native))
        assert any(126.8 <= item["bbox"][0] * mm <= 127.2 and
                   61.8 <= item["bbox"][1] * mm <= 62.2
                   for item in native[0].get_image_info()) == (mode == "photo")
        pixmaps = [doc[0].get_pixmap(matrix=fitz.Matrix(4, 4)) for doc in (browser, direct, native)]
        for x, y in samples:
            color_match([pix.pixel(round(4 * x / mm), round(4 * y / mm)) for pix in pixmaps], (mode, x, y))
        print(f"Sunrise {mode}: {len(anchors)} editable anchors, max {max(anchors.values())} mm; three pages.")

for width in (390, 1280):
    with Image.open(root / f"compare-main-{width}-sheet.png") as main,          Image.open(root / f"compare-standalone-{width}-sheet.png") as standalone:
        images = [doc.convert("RGB") for doc in (main, standalone)]
        for x, y in samples:
            color_match([im.getpixel((round(x / 210 * im.width), round(y / 297 * im.height)))
                         for im in images], (width, x, y))
        # The unbadged start date uses Main's muted ink.
        def dark_ink(im):
            crop = im.crop((round(75 / 210 * im.width), round(169 / 297 * im.height),
                            round(138 / 210 * im.width), round(177 / 297 * im.height)))
            colors = Counter(px for px in (crop.get_flattened_data() if hasattr(crop, "get_flattened_data") else crop.getdata()) if max(px) <= 150)
            assert colors, "Start-date ink is missing"
            return colors.most_common(1)[0][0]
        color_match([dark_ink(image) for image in images], (width, "start-date ink"))
print("Sunrise: eleven colour samples within nine RGB levels on mobile, desktop, and exports.")
