"""Verify Glow CV pagination, position, paint, and editable round-trip."""
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
anchors = ("14.03.2010", "Familie", "Schulbildung", "Sekundarschule, Niveau A",
           "Praktika & Schnuppertage", "Sprachen", "Muttersprache", "Hobbys & Interessen", "Referenzen")


def anchor(page, text):
    # Prefer an exact run: “Familie” can also occur within a longer
    # editable example on the same page.
    return next((fitz.Rect(s["bbox"]) for b in page.get_text("dict")["blocks"]
                 for l in b.get("lines", []) for s in l["spans"] if s["text"].strip() == text),
                next(iter(page.search_for(text)), None))


def color(im, x, y):
    return im.convert("RGB").getpixel((round(im.width * x / 210), round(im.height * y / 297)))


for mode in ("contact", "compact"):
    for width in (390, 1280):
        with (Image.open(root / f"compare-{mode}-main-{width}-sheet.png") as original,
              Image.open(root / f"compare-{mode}-standalone-{width}-sheet.png") as static):
            for x, y in ((5, 5), (195, 13), (156, 24), (196, 40), (5, 275), (105, 294)):
                a, b = color(original, x, y), color(static, x, y)
                assert max(abs(u - v) for u, v in zip(a, b)) <= 12, (mode, width, x, y, a, b)
    for case, pages in (("standard", 3), ("long", 4)):
        name = f"glow-{mode}-{case}"
        with (fitz.open(root / f"{name}-print.pdf") as web,
              fitz.open(root / f"{name}.pdf") as direct,
              fitz.open(root / "render" / f"{name}.pdf") as docx,
              fitz.open(root / "reopened" / f"{name}.pdf") as reopened):
            assert len(web) == len(direct) == len(docx) == len(reopened) == pages
            for left, right in zip(docx, reopened):
                normalize = lambda s: s.replace("• ", "").replace("\uf0b7", "")
                assert normalize(left.get_text()) == normalize(right.get_text()), name
            for group in (list(web)[1:-1], list(docx)[2:], list(reopened)[2:]):
                if case == "long":
                    for i in range(1, 15):
                        assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in group) == 1
                else:
                    for label in anchors:
                        assert anchor(group[0], label) is not None, label
            for page in (web[1], direct[2], docx[2], reopened[2]):
                pix = page.get_pixmap(matrix=fitz.Matrix(3, 3))
                for x,y in ((5, 5), (195, 13), (196, 40), (5, 275), (105, 294)):
                    other = web[1].get_pixmap(matrix=fitz.Matrix(3, 3))
                    coord = (round(x * 3 / mm), round(y * 3 / mm))
                    a, b = pix.pixel(*coord), other.pixel(*coord)
                    assert max(abs(u-v) for u,v in zip(a,b)) <= 14, (name,x,y,a,b)
            if case == "standard":
                offsets = {label: math.dist(anchor(web[1], label).tl, anchor(docx[2], label).tl) * mm
                           for label in anchors}
                print(name, {k: round(v, 2) for k,v in offsets.items()}, flush=True)
                outside = {label: value for label, value in offsets.items() if value > 2}
                print(f"{len(offsets) - len(outside)}/{len(offsets)} within 2 mm; outside: {outside}")
                allowed = {"Muttersprache"} if mode == "compact" else set()
                assert set(outside) <= allowed and max(outside.values(), default=0) <= 2.1, offsets
            print(f"{name}: {pages} pages; PDF and editable DOCX verified after save/reopen", flush=True)
