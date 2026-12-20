"""Check page count, editable text, sample paint and measure Horizon CV positions."""
import math
import sys

import fitz

prefix, rendered, count = sys.argv[1:]
count = int(count)
scale = 25.4 / 72
with (fitz.open(prefix + "-print.pdf") as web, fitz.open(prefix + ".pdf") as pdf,
      fitz.open(rendered) as docx):
    assert len(web) == len(pdf) == len(docx) == count, [len(web), len(pdf), len(docx)]
    w, p, d = list(web)[1:-1], list(pdf)[2:], list(docx)[2:]
    for pages in (w, d):
        for label in ("14.03.2010", "Schulbildung", "Referenzen", "Klassenlehrer"):
            assert any(page.search_for(label) for page in pages), label
        if count == 4:
            for i in range(1, 15):
                assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in pages) == 1, i

    for pages in zip(w, p, d):
        pixmaps = [page.get_pixmap() for page in pages]
        for x, y, expected in ((10,4,(18,38,71)),(190,4,(44,102,236)),(180,49,(246,249,255)),
                               (203,200,(246,249,255)),(180,280,(246,249,255)),(10,295,(246,249,255))):
            pixels = [pix.pixel(round(x / scale), round(y / scale)) for pix in pixmaps]
            assert all(max(abs(a-b) for a,b in zip(px,expected))<=10 for px in pixels), (x,y,pixels)

    if count == 3:
        labels = ("14.03.2010", "Schulbildung", "Praktika & Schnuppertage", "Sprachen",
                  "Hobbys & Interessen", "Referenzen")
        offsets = {}
        for label in labels:
            source, actual = w[0].search_for(label), d[0].search_for(label)
            assert len(source) == len(actual) == 1, label
            offsets[label] = round(math.dist(source[0].tl, actual[0].tl) * scale, 2)
        assert all(mm <= 2 for mm in offsets.values()), offsets
        print(f"{sum(mm <= 2 for mm in offsets.values())}/{len(offsets)} within 2 mm: {offsets}")
    print(f"{count} pages and sampled paint match; required editable content present.")
