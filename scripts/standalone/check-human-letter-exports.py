"""Check editable text and sampled paint in a Human, Warm 2, Horizon, or Orbit dossier."""
from pathlib import Path
import math
import sys
import fitz

directory = Path(sys.argv[1])
scale = 25.4 / 72
template = sys.argv[2] if len(sys.argv) > 2 else "human"
assert template in ("human", "warm2", "horizon", "orbit"), template
name = {"human": "Human", "warm2": "Warm 2", "horizon": "Horizon", "orbit": "Orbit"}[template]
modes = tuple(sys.argv[3:]) or (template, "compact")
for mode in modes:
    with fitz.open(directory / f"{mode}-print.pdf") as browser, \
         fitz.open(directory / "render" / f"{mode}.pdf") as writer, \
         fitz.open(directory / f"{mode}.pdf") as pdf:
        assert len(browser) == len(writer) == len(pdf) == 3
        web, word, direct = browser[2], writer[1], pdf[1]
        anchors = ("Dorfstrasse 12", "Industriestrasse 8", "15.11.2026",
                   name + " Motivationsschreiben Test", "Guten Tag Herr Weber",
                   "Die Informatik", "Freundliche Grüsse", "Beilagen")
        offsets = {}
        for label in anchors:
            a, b = web.search_for(label), word.search_for(label)
            # Justified body rows can yield one rectangle per word.
            if label == "Die Informatik":
                assert all(matches and len({round(r.y0, 1) for r in matches}) == 1
                           for matches in (a, b)), (label, a, b)
            else:
                assert len(a) == len(b) == 1, (label, a, b)
            offsets[label] = math.dist(min(a, key=lambda r: r.x0).tl,
                                       min(b, key=lambda r: r.x0).tl) * scale
        assert max(offsets.values()) <= 2, offsets
        web_pixels = web.get_pixmap()
        for candidate in (word, direct):
            pixels = candidate.get_pixmap()
            for x, y in ((14, 3), (195, 4), (195, 26), (100, 240), (12, 244), (60, 256), (10, 295), (190, 295)):
                x, y = round(x / scale), round(y / scale)
                original, actual = web_pixels.pixel(x, y), pixels.pixel(x, y)
                assert max(abs(a - b) for a, b in zip(original, actual)) <= 8, (x, y, original, actual)
        print(f"{mode}: {len(offsets)}/{len(offsets)} editable anchors within 2 mm (max {max(offsets.values()):.2f} mm); matching sampled paper, bands and decoration.")


if template in ("horizon", "orbit") and not sys.argv[3:]:
    from PIL import Image
    for prefix in ("compare", "compare-compact"):
        for width in (390, 1280):
            names = [directory / f"{prefix}-{app}-{width}-sheet.png"
                     for app in ("main", "standalone")]
            with Image.open(names[0]) as main, Image.open(names[1]) as standalone:
                for x, y in ((.07,.01),(.94,.014),(.94,.039),(.94,.06),
                             (.94,.09),(.95,.14),(.48,.78),(.05,.99)):
                    pixels = [image.convert("RGB").getpixel(
                                  (int(x * image.width), int(y * image.height)))
                              for image in (main, standalone)]
                    assert max(abs(a-b) for a,b in zip(*pixels)) <= 8, (prefix, width, x, y, pixels)
    print("Main ↔ Standalone: eight screenshot colour samples per viewport and header mode.")
