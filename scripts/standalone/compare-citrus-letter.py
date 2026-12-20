"""Compare six fixed Citrus letter text starts in browser print and Writer.

Usage: python compare-citrus-letter.py browser-print.pdf writer.pdf
The browser prints cover/CV/letter; editable export uses cover/letter/CV.
"""
import argparse
import math
import xml.etree.ElementTree as ET
from zipfile import ZipFile

import fitz

ANCHORS = (
    "Industriestrasse 8", "15.11.2026", "Guten Tag Herr Weber",
    "begeistert", "In der Schule arbeite ich", "Freundliche Grüsse",
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("web_print")
parser.add_argument("writer_pdf")
parser.add_argument("--verify-opening", action="store_true")
parser.add_argument("--verify-flow", action="store_true")
parser.add_argument("--contact-docx", help="Verify the five editable contact fields and their positions")
parser.add_argument("--verify-paint", action="store_true")
args = parser.parse_args()
scale = 25.4 / 72
with fitz.open(args.web_print) as browser, fitz.open(args.writer_pdf) as writer:
    assert len(browser) == len(writer) == 3, "Expected a standard three-page dossier"
    browser_letter, writer_letter = browser[2], writer[1]
    passed = 0
    for anchor in ANCHORS:
        a, b = browser_letter.search_for(anchor), writer_letter.search_for(anchor)
        assert len(a) == len(b) == 1, (anchor, len(a), len(b))
        dx, dy = (b[0].x0 - a[0].x0) * scale, (b[0].y0 - a[0].y0) * scale
        delta = math.hypot(dx, dy)
        print(f"{anchor}: {delta:.2f} mm (x {dx:+.2f}, y {dy:+.2f})")
        if (args.verify_opening or args.verify_flow) and anchor == ANCHORS[0]:
            assert delta <= 2, "The recipient address should sit within 2 mm of browser print"
            header = writer_letter.search_for("lea.mueller@example.ch")
            recipient = writer_letter.search_for("Herr Thomas Weber")
            assert len(header) == len(recipient) == 1
            assert (recipient[0].y0 - header[0].y1) * scale > 4, "The recipient must clear the header"
        passed += delta <= 2
    print(f"{passed}/{len(ANCHORS)} letter anchors within 2 mm")
    if args.verify_flow:
        assert passed == len(ANCHORS), "All standard letter anchors must be within 2 mm"

    if args.verify_paint:
        def pixel(page, x_mm, y_mm):
            raster = page.get_pixmap()
            return raster.pixel(round(x_mm / scale), round(y_mm / scale))

        # Sample away from text and antialiased boundaries. Two footer ends
        # verify the direction as well as the presence of the gradient.
        for x, y in ((18, 5), (190, 27), (18, 39), (190, 39),
                     (18, 65), (190, 240), (18, 295), (190, 295)):
            a, b = pixel(browser_letter, x, y), pixel(writer_letter, x, y)
            assert max(abs(c - d) for c, d in zip(a, b)) <= 8, (x, y, a, b)
        assert not writer_letter.get_text(clip=fitz.Rect(
            0, 292 / scale, writer_letter.rect.width, writer_letter.rect.height
        )).strip(), "An empty Citrus footer must not inherit the contact name"
        print("Citrus letter contact band, opening fade, paper and footer match the browser print")

    if args.contact_docx:
        keys = ("name", "address", "place", "phone", "email")
        values = ("Lea Müller", "Dorfstrasse 12", "4535 Hubersdorf",
                  "079 123 45 67", "lea.mueller@example.ch")
        with ZipFile(args.contact_docx) as archive:
            ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            tag_name = f"{{{ns['w']}}}val"
            for file_suffix, field_suffix in (("", ""), ("-first", ".first")):
                tree = ET.fromstring(archive.read(f"word/letter-header{file_suffix}.xml"))
                tags = [tag.get(tag_name) for tag in tree.findall(".//w:sdtPr/w:tag", ns)]
                assert tags == [f"letter.header.{key}{field_suffix}" for key in keys], tags
        for value in values:
            a, b = ([r for r in p.search_for(value) if r.y0 * scale < 32]
                    for p in (browser_letter, writer_letter))
            assert len(a) == len(b) == 1, value
            delta = math.hypot(a[0].x0-b[0].x0, a[0].y0-b[0].y0) * scale
            print(f"Contact {value}: {delta:.2f} mm")
            assert delta <= 2, value
