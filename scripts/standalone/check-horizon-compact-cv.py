"""Verify the synchronized compact Horizon CV stays editable and paginates."""
from pathlib import Path
import math
import sys

import fitz

directory = Path(sys.argv[1])
for name, pages in (("compact-shared", 3), ("compact-long-cv", 4)):
    with (
        fitz.open(directory / f"{name}-print.pdf") as browser,
        fitz.open(directory / f"{name}.pdf") as direct,
        fitz.open(directory / "render" / f"{name}.pdf") as native,
    ):
        assert len(browser) == len(direct) == len(native) == pages
        web_cv, docx_cv = list(browser)[1:-1], list(native)[2:]
        if pages == 4:
            for label in [f"Praxisstation {i:02}" for i in range(1, 15)]:
                assert all(sum(len(page.search_for(label)) for page in cv) == 1
                           for cv in (web_cv, docx_cv)), label
        else:
            offsets = {}
            for label in ("14.03.2010", "Schulbildung", "Praktika & Schnuppertage",
                          "Sprachen", "Hobbys & Interessen", "Referenzen", "079 555 12 34"):
                a, b = web_cv[0].search_for(label), docx_cv[0].search_for(label)
                assert len(a) == len(b) == 1, (label, len(a), len(b))
                offsets[label] = round(math.dist(a[0].tl, b[0].tl) * 25.4 / 72, 2)
            assert all(mm <= (3 if label == "079 555 12 34" else 2)
                       for label, mm in offsets.items()), offsets
            px = [p.get_pixmap() for p in (web_cv[0], direct[2], docx_cv[0])]
            for x, y in ((10, 4), (190, 4), (180, 280), (10, 295)):
                rgb = [img.pixel(round(x * 72/25.4), round(y * 72/25.4)) for img in px]
                assert max(max(c) - min(c) for c in zip(*rgb)) <= 8, (x, y, rgb)
            print(f"{sum(mm <= 2 for mm in offsets.values())}/{len(offsets)} within 2 mm: {offsets}")
        print(f"{name}: {pages} pages in Web print, PDF and editable DOCX")
