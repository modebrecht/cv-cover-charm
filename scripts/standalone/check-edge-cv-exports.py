"""Check Edge's classic CV across Web, direct PDF and LibreOffice DOCX."""
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

directory = Path(sys.argv[1])
to_mm = 25.4 / 72
anchors = ("14.03.2010", "Schulbildung", "Praktika & Schnuppertage", "Sprachen",
           "Hobbys & Interessen", "Referenzen", "Sekundarschule, Niveau A", "Muttersprache")

for variant, count in (("standard", 3), ("long", 4), ("compact", 3)):
    with (fitz.open(directory / f"{variant}-print.pdf") as web,
          fitz.open(directory / f"{variant}.pdf") as direct,
          fitz.open(directory / "render" / f"{variant}.pdf") as word,
          fitz.open(directory / "reopened" / f"{variant}.pdf") as reopened):
        assert len(web) == len(direct) == len(word) == len(reopened) == count
        w, pdf, docx = list(web)[1:-1], list(direct)[2:], list(word)[2:]
        for a, b in zip(docx, list(reopened)[2:]):
            normalize = lambda s: s.replace("• ", "").replace("\uf0b7", "")
            assert normalize(a.get_text()) == normalize(b.get_text())
        for pages in (w, docx, list(reopened)[2:]):
            for label in ("14.03.2010", "Schulbildung", "Referenzen", "Klassenlehrer", "Französisch"):
                assert any(page.search_for(label) for page in pages), label
            if variant == "long":
                for i in range(1, 15):
                    assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in pages) == 1, i

        for pages in zip(w, pdf, docx):
            pixels = [page.get_pixmap(matrix=fitz.Matrix(4, 4)) for page in pages]
            if variant == "compact":
                for x, y in ((10,31.45), (16,31.45)):
                    colors = [pix.pixel(round(4*x/to_mm), round(4*y/to_mm)) for pix in pixels]
                    assert all(max(abs(a-b) for a,b in zip(colors[0], c)) <= 9 for c in colors[1:]), colors
            for x, y in ((2,2), (7.6,6), (100,8), (112,18), (160,6), (205,6), (208,22), (3,144), (105,295), (206,253), (8,294)):
                colors = [pix.pixel(round(4*x / to_mm), round(4*y / to_mm)) for pix in pixels]
                assert all(max(abs(a-b) for a,b in zip(colors[0], c)) <= 9
                           for c in colors[1:]), (variant, x, y, colors)
        print(f"{variant}: {count} pages, sampled paint and editable text retained after save/reopen")
        if variant != "long":
            offsets = {}
            for label in anchors:
                a, b = w[0].search_for(label), docx[0].search_for(label)
                assert len(a) == len(b) == 1, label
                offsets[label] = round(math.dist(a[0].tl, b[0].tl) * to_mm, 2)
            print(f"{sum(x <= 2 for x in offsets.values())}/{len(offsets)} within 2 mm", offsets)
            assert max(offsets.values()) <= 2, offsets

for prefix in ("compare-contact", "compare-compact"):
    for width in (390, 1280):
        with (Image.open(directory / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(directory / f"{prefix}-standalone-{width}-sheet.png") as static):
            if prefix == "compare-compact":
                for x, y in ((10,31.45), (16,31.45)):
                    a, b = [im.convert("RGB").getpixel((int(x/210*im.width), int(y/297*im.height))) for im in (main, static)]
                    assert max(abs(c-d) for c,d in zip(a,b)) <= 10, (prefix,width,x,y,a,b)
            for x, y in ((.01,.006),(.0365,.018),(.46,.027),(.77,.02),(.98,.022),(.97,.13),(.012,.48),(.5,.995),(.99,.995)):
                a, b = [im.convert("RGB").getpixel((int(x*im.width), int(y*im.height))) for im in (main, static)]
                assert max(abs(c-d) for c,d in zip(a,b)) <= 10, (prefix,width,x,y,a,b)
print("Main Web ↔ Standalone Web: colour samples, including the compact corner accents, match on mobile and desktop.")
