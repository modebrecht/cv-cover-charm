"""Check a mixed dossier's Brief contact letter in print, PDF and Writer."""
import math
import sys

import fitz

scale = 25.4 / 72
with fitz.open(sys.argv[1]) as browser, fitz.open(sys.argv[2]) as writer, fitz.open(sys.argv[3]) as pdf:
    assert len(browser) == len(writer) == len(pdf) == 3
    web, word, direct = browser[2], writer[1], pdf[1]
    anchors = ("Industriestrasse 8", "15.11.2026", "Brief Motivationsschreiben Test",
               "Guten Tag Herr Weber", "begeistert", "Freundliche Grüsse", "Beilagen")
    for anchor in anchors:
        a, b = web.search_for(anchor), word.search_for(anchor)
        assert len(a) == len(b) == 1, (anchor, a, b)
        delta = math.hypot(a[0].x0 - b[0].x0, a[0].y0 - b[0].y0) * scale
        print(f"{anchor}: {delta:.2f} mm")
        assert delta <= 2, anchor
    web_pixels = web.get_pixmap()
    for candidate in (word, direct):
        pixels = candidate.get_pixmap()
        for x, y in ((14, 3), (195, 4), (185, 26), (100, 240), (10, 295), (190, 295)):
            x, y = round(x / scale), round(y / scale)
            original, actual = web_pixels.pixel(x, y), pixels.pixel(x, y)
            assert max(abs(a - b) for a, b in zip(original, actual)) <= 8, (x, y, original, actual)
    print("7/7 editable text anchors ≤2 mm; paper, header and footer colours match all three.")
