"""Verify editable content, band colours and sample positions in Seriös dossiers."""
import math
import sys
import fitz

prefix, writer_path, expected = sys.argv[1:]
expected = int(expected)
scale = 25.4 / 72
with fitz.open(prefix + "-print.pdf") as web, fitz.open(prefix + ".pdf") as pdf, fitz.open(writer_path) as writer:
    assert len(web) == len(pdf) == len(writer) == expected
    # Browser print is cover/CV/letter; direct exports are cover/letter/CV.
    web_cv, pdf_cv, word_cv = list(web)[1:-1], list(pdf)[2:], list(writer)[2:]
    for pages in (web_cv, word_cv):
        text = "".join("".join(page.get_text().split()) for page in pages).casefold()
        for label in ("Seriös Lebenslauf Test", "14.03.2010", "Schulbildung", "Referenzen", "Klassenlehrer"):
            assert label.replace(" ", "").casefold() in text, label
        if expected == 4:
            for i in range(1, 15):
                assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in pages) == 1, i
    for ref, rendered, doc in zip(web_cv, pdf_cv, word_cv):
        renders = [page.get_pixmap() for page in (ref, rendered, doc)]
        for x, y, expected_rgb in ((10, 4, (30, 58, 95)), (190, 4, (30, 58, 95)),
                                   (180, 49, (255, 255, 255)), (180, 280, (255, 255, 255)),
                                   (10, 295, (148, 163, 184))):
            for image in renders:
                actual = image.pixel(round(x/scale), round(y/scale))
                assert max(abs(a-b) for a,b in zip(actual, expected_rgb)) <= 8, (x, y, actual)
    if expected == 3:
        anchors = ("14.03.2010", "Familie", "Schulbildung", "Praktika & Schnuppertage",
                   "Sprachen", "Hobbys & Interessen", "Referenzen")
        offsets = {}
        for label in anchors:
            source, actual = (pages[0].search_for(label) for pages in (web_cv, word_cv))
            assert len(source) == len(actual) == 1, label
            offsets[label] = round(math.dist(source[0].tl, actual[0].tl)*scale, 2)
        assert all(offsets[label] <= 2 for label in anchors[:-1]), offsets
        assert offsets["Referenzen"] <= 3, offsets
        print(f"{sum(delta <= 2 for delta in offsets.values())}/{len(offsets)} positions within 2 mm; deltas: {offsets}")
    print(f"{expected} pages in all outputs; editable content and matching paper/navy/footer samples.")
