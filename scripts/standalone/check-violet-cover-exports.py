"""Verify the Violet Pulse title sheet against the original and both file exports."""
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

directory = Path(sys.argv[1])
for mode in ("photo", "none"):
    name = f"violet-{mode}"
    with (
        fitz.open(directory / f"{name}-print.pdf") as browser,
        fitz.open(directory / f"{name}.pdf") as direct,
        fitz.open(directory / "render" / f"{name}.pdf") as native,
    ):
        assert len(browser) == len(direct) == len(native) == 3
        with fitz.open(directory / "reopened" / f"{name}.pdf") as reopened:
            assert len(reopened) == 3
            assert reopened[0].get_text("words") == native[0].get_text("words")
        offsets = {}
        for label in ("Violet Pulse Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12", "Zeugnis", "BEWERBUNG UM EINE LEHRSTELLE ALS"):
            a, b = browser[0].search_for(label), native[0].search_for(label)
            assert len(a) == len(b) == 1, label
            offsets[label] = round(math.dist(a[0].tl, b[0].tl) * 25.4 / 72, 2)
        assert max(offsets.values()) <= 2, offsets
        assert all(bool(d[0].search_for("LM")) == (mode == "none") for d in (browser, native))
        assert any(124*72/25.4 <= item["bbox"][0] <= 126*72/25.4 and
                   61*72/25.4 <= item["bbox"][1] <= 63*72/25.4
                   for item in native[0].get_image_info()) == (mode == "photo")
        for x,y in ((5,5),(85,28),(130,30),(185,20),(33,96),(85,95),(118,67),(190,92),(30,200)):
            pixels = [d[0].get_pixmap().pixel(round(x*72/25.4),round(y*72/25.4))
                      for d in (browser,direct,native)]
            assert max(max(c) - min(c) for c in zip(*pixels)) <= 8, (mode,x,y,pixels)
        print(f"Violet Pulse ({mode}): 6/6 editable anchors, max {max(offsets.values())} mm; "
              "three pages and nine colour samples match.")
for width in (390,1280):
    with Image.open(directory / f"compare-main-{width}-sheet.png") as original, \
         Image.open(directory / f"compare-standalone-{width}-sheet.png") as candidate:
        images = [image.convert("RGB") for image in (original,candidate)]
        for x,y in ((.025,.018),(.4,.095),(.62,.10),(.88,.07),(.16,.32),(.4,.32),(.56,.226),(.90,.31),(.14,.67)):
            pixels = [image.getpixel((int(x*image.width),int(y*image.height))) for image in images]
            assert max(max(c)-min(c) for c in zip(*pixels)) <= 8, (width,x,y,pixels)
print("Main ↔ Standalone: nine matching screenshot colour samples at both widths.")
