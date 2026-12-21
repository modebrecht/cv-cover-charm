"""Check Aurora's classic CV across Web, direct PDF and LibreOffice DOCX."""
import math
import sys
from pathlib import Path

import fitz
from PIL import Image

directory = Path(sys.argv[1])
to_mm = 25.4 / 72
anchors = ("14.03.2010", "Familie", "Schulbildung", "Praktika & Schnuppertage", "Sprachen",
           "Hobbys & Interessen", "Referenzen", "Sekundarschule, Niveau A", "Muttersprache")

for variant, count in (("contact", 3), ("long", 4), ("compact", 3)):
    with (fitz.open(directory / f"aurora-{variant}-print.pdf") as web,
          fitz.open(directory / f"aurora-{variant}.pdf") as direct,
          fitz.open(directory / "render" / f"aurora-{variant}.pdf") as word,
          fitz.open(directory / "reopened" / f"aurora-{variant}.pdf") as reopened):
        assert len(web) == len(direct) == len(word) == len(reopened) == count
        w, pdf, docx = list(web)[1:-1], list(direct)[2:], list(word)[2:]
        for a, b in zip(docx, list(reopened)[2:]):
            normalize = lambda s: s.replace("• ", "").replace("\uf0b7", "")
            assert normalize(a.get_text()) == normalize(b.get_text())
        for pages in (w, docx, list(reopened)[2:]):
            for label in ("14.03.2010", "Familie", "Schulbildung", "Referenzen", "Klassenlehrer", "Französisch"):
                assert any(page.search_for(label) for page in pages), label
            if variant == "long":
                for i in range(1, 15):
                    assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in pages) == 1, i

        for pages in zip(w, pdf, docx):
            pixels = [page.get_pixmap(matrix=fitz.Matrix(4, 4)) for page in pages]
            for x, y in ((2,2), (15,10), (100,8), (180,6), (3,144), (105,291), (205,253), (180,47), (190,287)):
                colors = [pix.pixel(round(4*x / to_mm), round(4*y / to_mm)) for pix in pixels]
                assert all(max(abs(a-b) for a,b in zip(colors[0], c)) <= 9
                           for c in colors[1:]), (variant, x, y, colors)
        print(f"{variant}: {count} pages, sampled paint and editable text retained after save/reopen")
        if variant != "long":
            # A line must follow the editable heading in every paint path,
            # including reopened DOCX. Read it where no heading text reaches.
            heading_y = w[0].search_for("Schulbildung")[0].y0 * to_mm
            rule_ys = []
            for page in (w[0], pdf[0], docx[0], reopened[2]):
                pix = page.get_pixmap(matrix=fitz.Matrix(3, 3))
                line = [y * to_mm / 3 for y in range(round((heading_y - 1) * 3 / to_mm),
                        round((heading_y + 5) * 3 / to_mm))
                        if max(pix.pixel(round(165 * 3 / to_mm), y)) < 214]
                assert line, (variant, "missing horizontal rubric rule")
                rule_ys.append(sum(line) / len(line))
            assert max(rule_ys) - min(rule_ys) <= 2, (variant, rule_ys)
            offsets = {}
            for label in anchors:
                a, b = w[0].search_for(label), docx[0].search_for(label)
                assert len(a) == len(b) == 1, label
                offsets[label] = math.dist(a[0].tl, b[0].tl) * to_mm
            print(f"{sum(x <= 2 for x in offsets.values())}/{len(offsets)} within 2 mm", {k: round(v, 2) for k,v in offsets.items()})
            assert max(offsets.values()) <= 2, offsets

for prefix in ("compare-contact", "compare-compact"):
    for width in (390, 1280):
        with (Image.open(directory / f"{prefix}-main-{width}-sheet.png") as main,
              Image.open(directory / f"{prefix}-standalone-{width}-sheet.png") as static):
            for x, y in ((.01,.006),(.07,.033),(.46,.027),(.85,.02),(.97,.13),(.012,.48),(.5,.98),(.5,.995),(.99,.995),(.86,.158),(.69,.15)):
                a, b = [im.convert("RGB").getpixel((int(x*im.width), int(y*im.height))) for im in (main, static)]
                assert max(abs(c-d) for c,d in zip(a,b)) <= 10, (prefix,width,x,y,a,b)
print("Main Web ↔ Standalone Web: colour samples, including the header gradient and footer, match on mobile and desktop.")
