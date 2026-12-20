"""Verify the Orbit title sheet against the original and both file exports."""
import math
from pathlib import Path
import sys

import fitz
from PIL import Image

directory = Path(sys.argv[1])
for mode in ("photo", "none"):
    name = f"orbit-{mode}"
    with (
        fitz.open(directory / f"{name}-print.pdf") as browser,
        fitz.open(directory / f"{name}.pdf") as direct,
        fitz.open(directory / "render" / f"{name}.pdf") as native,
    ):
        assert len(browser) == len(direct) == len(native) == 3
        offsets = {}
        for label in ("Orbit Titelblatt Test", "Lea Müller", "Lehrbeginn", "Dorfstrasse 12", "Zeugnis"):
            a, b = browser[0].search_for(label), native[0].search_for(label)
            assert len(a) == len(b) == 1, label
            offsets[label] = round(math.dist(a[0].tl, b[0].tl) * 25.4 / 72, 2)
        assert max(offsets.values()) <= 2, offsets
        assert not browser[0].search_for("LM") and not native[0].search_for("LM")
        assert (len(native[0].get_image_info()) >= 2) == (mode == "photo")
        for x,y in ((5,5),(175,9),(160,113),(5,172),(190,230),(12,291)):
            pixels = [d[0].get_pixmap().pixel(round(x*72/25.4),round(y*72/25.4))
                      for d in (browser,direct,native)]
            assert max(max(c) - min(c) for c in zip(*pixels)) <= 8, (mode,x,y,pixels)
        print(f"Orbit ({mode}): 5/5 editable anchors, max {max(offsets.values())} mm; "
              "three pages and six colour samples match.")
for width in (390,1280):
    with Image.open(directory / f"compare-main-{width}-sheet.png") as original, \
         Image.open(directory / f"compare-standalone-{width}-sheet.png") as candidate:
        images = [image.convert("RGB") for image in (original,candidate)]
        for x,y in ((.05,.03),(.85,.03),(.80,.41),(.05,.57),(.93,.74),(.10,.99)):
            pixels = [image.getpixel((int(x*image.width),int(y*image.height))) for image in images]
            assert max(max(c)-min(c) for c in zip(*pixels)) <= 8, (width,x,y,pixels)
print("Main ↔ Standalone: six matching screenshot colour samples at both widths.")
