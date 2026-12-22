"""Verify Verlauf CV pagination, position, paint, and editable round-trip."""
import math
import json
import sys
from pathlib import Path

import fitz
from PIL import Image

root = Path(sys.argv[1])
mm = 25.4 / 72
anchors = ("14.03.2010", "Dorfstrasse 12", "Familie", "Schulbildung", "Sekundarschule, Niveau A",
           "Praktika & Schnuppertage", "Sprachen", "Muttersprache", "Hobbys & Interessen", "Referenzen")


def anchor(page, text):
    # Prefer an exact run: “Familie” can also occur within a longer
    # editable example on the same page.
    return next((fitz.Rect(s["bbox"]) for b in page.get_text("dict")["blocks"]
                 for l in b.get("lines", []) for s in l["spans"] if s["text"].strip().casefold() == text.casefold()),
                next(iter(page.search_for(text)), None))


def color(im, x, y):
    return im.convert("RGB").getpixel((round(im.width * x / 210), round(im.height * y / 297)))


paint=((5,5),(60,8),(110,12),(170,8),(205,25),(5,40),(6,100),(195,100),(205,200),(195,250),(5,275),(105,294))
for mode in ("contact", "compact"):
    rows=[json.loads(line) for line in (root/f"compare-{mode}.log").read_text().splitlines()
          if line.startswith('{"variant":')]
    assert {row["width"] for row in rows}=={390,1280}
    assert all(row["within2mm"]==6 for row in rows)
    for width in (390, 1280):
        with (Image.open(root / f"compare-{mode}-main-{width}-sheet.png") as original,
              Image.open(root / f"compare-{mode}-standalone-{width}-sheet.png") as static):
            for x, y in paint:
                a, b = color(original, x, y), color(static, x, y)
                assert max(abs(u - v) for u, v in zip(a, b)) <= 12, (mode, width, x, y, a, b)
    for case, pages in (("standard", 3), ("long", 4)):
        name = f"verlauf-{mode}-{case}"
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
            other = web[1].get_pixmap(matrix=fitz.Matrix(3, 3))
            for page in (web[1], direct[2], docx[2], reopened[2]):
                pix = page.get_pixmap(matrix=fitz.Matrix(3, 3))
                for x,y in paint:
                    coord = (round(x * 3 / mm), round(y * 3 / mm))
                    a, b = pix.pixel(*coord), other.pixel(*coord)
                    assert max(abs(u-v) for u,v in zip(a,b)) <= (18 if mode=="contact" and y<32 else 8), (name,x,y,a,b)
            if case == "standard":
                offsets = {label: math.dist(anchor(web[1], label).tl, anchor(docx[2], label).tl) * mm
                           for label in anchors}
                print(name, {k: round(v, 2) for k,v in offsets.items()}, flush=True)
                outside = {label: value for label, value in offsets.items() if value > 2}
                print(f"{len(offsets) - len(outside)}/{len(offsets)} within 2 mm; outside: {outside}")
                assert not outside, offsets
                # The wash fades into solid paper. Check two samples clear of
                # the editable heading text and its far edge.
                for page in (web[1], direct[2], docx[2], reopened[2]):
                    raster=page.get_pixmap(matrix=fitz.Matrix(3,3))
                    # The direct PDF is raster-only: use Web's same page origin.
                    heading=anchor(page,"Familie")
                    y=(heading.tl.y*mm if heading else anchor(web[1],"Familie").tl.y*mm)+1.0
                    start=raster.pixel(round(45*3/mm),round(y*3/mm))
                    end=raster.pixel(round(117*3/mm),round(y*3/mm))
                    assert min(start)<250 and min(end)>=250,(name,start,end)
                for group in (web[1], docx[2], reopened[2]):
                    assert len(group.search_for("Dorfstrasse 12")) == 1
                    assert len(group.search_for("079 555 12 34")) == 1
            if case=="long":
                # The second CV page uses the full-width reading plane, not
                # a repeated floating card.
                for page in (web[2],direct[3],docx[3],reopened[3]):
                    pix=page.get_pixmap(matrix=fitz.Matrix(2,2))
                    for x,y in ((5,55),(5,150),(205,200)):
                        assert min(pix.pixel(round(x*2/mm),round(y*2/mm)))>=250,(name,"continuation",x,y)
            print(f"{name}: {pages} pages; PDF and editable DOCX verified after save/reopen", flush=True)
