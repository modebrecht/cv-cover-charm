"""Compare Ribbon's title page with Main and both offline exports."""
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
samples = ((1, 1), (40, 200), (47, 270), (50, 230), (58, 30), (100, 32),
           (168, 44), (189, 53), (193, 82), (24, 290), (200, 270))
labels = ("Ribbon Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12",
          "Zeugnis", "BEWERBUNG", "Hubersdorf")


def color_match(colors, context):
    assert max(max(channel) - min(channel) for channel in zip(*colors)) <= 8, (context, colors)


for mode in ("photo", "none"):
    name = f"ribbon-{mode}"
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
                clip = fitz.Rect(0, 10 / mm, 52 / mm, 27 / mm) if label == "BEWERBUNG" else None
                return page.search_for(label, clip=clip)
            a, b = bounds(browser[0]), bounds(native[0])
            assert len(a) == len(b) == 1, label
            anchors[label] = round(math.dist(a[0].tl, b[0].tl) * mm, 2)
        assert max(anchors.values()) <= 2, anchors
        assert all(bool(doc[0].search_for("LM")) == (mode == "none") for doc in (browser, native))
        assert any(24.8 <= item["bbox"][0] * mm <= 25.2 and
                   32.8 <= item["bbox"][1] * mm <= 33.2
                   for item in native[0].get_image_info()) == (mode == "photo")
        pixmaps = [doc[0].get_pixmap() for doc in (browser, direct, native)]
        for x, y in samples:
            color_match([pix.pixel(round(x / mm), round(y / mm)) for pix in pixmaps], (mode, x, y))
        print(f"Ribbon {mode}: {len(anchors)} editable anchors, max {max(anchors.values())} mm; three pages.")

for width in (390, 1280):
    with Image.open(root / f"compare-main-{width}-sheet.png") as main,          Image.open(root / f"compare-standalone-{width}-sheet.png") as standalone:
        images = [doc.convert("RGB") for doc in (main, standalone)]
        for x, y in samples:
            color_match([im.getpixel((round(x / 210 * im.width), round(y / 297 * im.height)))
                         for im in images], (width, x, y))
print("Ribbon: eleven colour samples match on mobile, desktop, and exports.")
