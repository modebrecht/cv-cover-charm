"""Check the editable Citrus date rail and its placement in a Writer PDF.

Inputs: the -citrus.docx from test-package-docx.mjs and its Writer PDF.
"""
import argparse
import math
import xml.etree.ElementTree as ET
from zipfile import ZipFile

import fitz

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("docx")
parser.add_argument("writer_pdf")
parser.add_argument("--web-print", help="Optional static -citrus-print.pdf for position checks")
parser.add_argument("--long-writer", help="Optional converted PDF of -citrus-long.docx")
parser.add_argument("--long-web", help="Long Citrus browser print for the dated-entry page break")
parser.add_argument("--no-rules-docx", help="Verify saved headingRule=none in the editable export")
args = parser.parse_args()
if args.long_web and not args.long_writer:
    parser.error("--long-web requires --long-writer")
ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
with ZipFile(args.docx) as archive:
    xml = ET.fromstring(archive.read("word/document.xml"))
    tag_attr = f"{{{ns['w']}}}val"
    for file_suffix, field_suffix in (("", ""), ("-first", ".first")):
        header = ET.fromstring(archive.read(f"word/cv-header{file_suffix}.xml"))
        expected = [["name"], ["address", "place"], ["phone", "email"]]
        expected = [[f"cv.header.{field}{field_suffix}" for field in row] for row in expected]
        actual = [[tag.get(tag_attr) for tag in p.findall(".//w:sdtPr/w:tag", ns)]
                  for p in header.findall(".//w:p", ns)]
        assert [tag.get(tag_attr) for tag in header.findall("w:sdt/w:sdtPr/w:tag", ns)] == expected[0]
        assert [row for row in actual if row] == expected[1:], actual

if args.no_rules_docx:
    wp = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
    def rubric_rules(root):
        return {p.get("name") for p in root.findall(f".//{{{wp}}}docPr")
                if (p.get("name") or "").endswith(".ink-rule")}
    sections = {"custom:familie","schule","erfahrung","sprachen","hobbys","staerken","referenzen"}
    assert rubric_rules(xml) == {f"cv.section.{section}.heading.ink-rule" for section in sections}
    for label in ("Citrus Lebenslauf Test", "Familie", "Schulbildung", "Sprachen", "Stärken", "Referenzen"):
        runs = [run for run in xml.findall(".//w:r", ns)
                if "".join(t.text or "" for t in run.findall("w:t", ns)) == label]
        assert len(runs) == 1 and runs[0].find("w:rPr/w:caps", ns) is not None, label
        assert runs[0].find("w:rPr/w:spacing", ns) is not None, label
    with ZipFile(args.no_rules_docx) as archive:
        assert not rubric_rules(ET.fromstring(archive.read("word/document.xml")))
    print("7/7 native rubric lines; opting out removes all seven.")

def word_text(element):
    return " ".join(t.text or "" for t in element.findall(".//w:t", ns))

for date, title in [
    ("2023 – heute", "Sekundarschule, Niveau A"),
    ("Sept. 2026", "Schnupperlehre Informatik"),
]:
    rows = [r for r in xml.findall(".//w:tr", ns)
            if date in word_text(r) and title in word_text(r)]
    assert any(any(date in word_text(a) and title in word_text(b)
                   for a, b in zip(cells, cells[1:]))
               for cells in (r.findall("w:tc", ns) for r in rows)), (date, title)

def check_visible_rubric_rules(page, labels):
    lines = [d["rect"] for d in page.get_drawings() if d.get("fill") is not None
             and d["rect"].width > 125 and 1.0 < d["rect"].height < 2]
    for label in labels:
        matches = page.search_for(label) or page.search_for(label.upper())
        assert len(matches) == 1, label
        box = matches[0]
        assert sum(rect.x0 > box.x1 and box.y0-1 <= rect.y0 <= box.y1+1 for rect in lines) == 1, label


with fitz.open(args.writer_pdf) as pdf:
    assert len(pdf) == 3, "The standard Citrus CV must fit on one page in Writer"
    cv = pdf[2]
    if args.no_rules_docx:
        check_visible_rubric_rules(cv, ["Familie", "Schulbildung", "Sprachen", "Referenzen"])
    for date, title in [
        ("2023 – heute", "Sekundarschule, Niveau A"),
        ("Sept. 2026", "Schnupperlehre Informatik"),
    ]:
        dates, titles = cv.search_for(date), cv.search_for(title)
        assert len(dates) == len(titles) == 1, (date, title)
        assert dates[0].x1 < titles[0].x0, (date, title)
        assert abs(dates[0].y0 - titles[0].y0) * 25.4 / 72 < 2, (date, title)
    title = cv.search_for("Citrus Lebenslauf Test")
    birth = cv.search_for("Geburtsdatum")
    value = cv.search_for("14.03.2010")
    assert len(title) == len(birth) == len(value) == 1
    email = cv.search_for("lea.mueller@example.ch")
    assert len(email) == 1
    assert email[0].y0 * 25.4 / 72 < 34, "Stacked contact should sit inside the top band"
    assert (title[0].y0 - email[0].y1) * 25.4 / 72 >= 4, "Native header and body must not collide"
    assert birth[0].y0 * 25.4 / 72 < 95, "Avoid reserving the contact band twice"
    assert abs(title[0].x0 - birth[0].x0) * 25.4 / 72 < 2, "Birth label follows the CV title edge"
    assert birth[0].x1 < value[0].x0 and abs(birth[0].y0 - value[0].y0) * 25.4 / 72 < 2
    reference = cv.search_for("079 555 12 34")
    name = cv.search_for("Lea Müller")
    assert len(reference) == 1 and name
    assert "Klassenlehrer, Schulhaus Zentrum" in cv.get_text()
    assert max(r.y0 for r in name) * 25.4 / 72 < 289, "No repeated name in the empty footer"
    assert reference[0].y1 * 25.4 / 72 < 288
    if args.web_print:
        with fitz.open(args.web_print) as web_pdf:
            web_cv = web_pdf[1]
            mm = 25.4 / 72
            web_raster, word_raster = web_cv.get_pixmap(), cv.get_pixmap()
            for x, y in ((5, 10), (80, 8), (175, 6), (7, 38),
                         (5, 65), (193, 65), (19, 275), (18, 295), (190, 295)):
                a, b = (r.pixel(round(x / mm), round(y / mm))
                        for r in (web_raster, word_raster))
                assert max(abs(c-d) for c,d in zip(a,b)) <= 13, (x,y,a,b)
            for text in ("Citrus Lebenslauf Test", "Geburtsdatum", "lea.mueller@example.ch"):
                word_hits, web_hits = cv.search_for(text), web_cv.search_for(text)
                assert len(word_hits) == len(web_hits) == 1, text
                assert abs(word_hits[0].x0 - web_hits[0].x0) * 25.4 / 72 < 2, text
            for text in ("Sekundarschule, Niveau A", "Schnupperlehre Informatik",
                         "Schnupperlehre Mediamatik", "Muttersprache"):
                word_hits, web_hits = cv.search_for(text), web_cv.search_for(text)
                assert len(word_hits) == len(web_hits) == 1, text
                assert abs(word_hits[0].x0 - web_hits[0].x0) * 25.4 / 72 < 0.5, text
            # The synthetic multicolour portrait has a clipped image in the
            # browser. Compare visible pixels, not the embedded image bounds.
            def portrait_edges(page):
                scale = 25.4 / 144
                pixels = page.get_pixmap(matrix=fitz.Matrix(2, 2))
                rows = []
                for y in range(round(45/scale), round(96/scale)):
                    colours = [pixels.pixel(x, y) for x in range(round(23/scale), round(44/scale), 6)]
                    if sum((b > 160 and r < 150) or (g > 160 and r < 130) for r,g,b in colours) >= 3:
                        rows.append(y)
                assert rows
                return min(rows)*scale, max(rows)*scale
            assert max(abs(a-b) for a,b in zip(portrait_edges(cv), portrait_edges(web_cv))) < 1
            for label in ("Citrus Lebenslauf Test", "Lea Müller"):
                starts = [[r for r in page.search_for(label) if 40 < r.y0*mm < 85]
                          for page in (cv, web_cv)]
                assert all(len(boxes)==1 for boxes in starts)
                a,b = [boxes[0] for boxes in starts]
                assert abs(a.y0-b.y0)*mm <= 3.3, label
            family, web_family = cv.search_for("Familie"), web_cv.search_for("Familie")
            assert len(family) == len(web_family) == 1
            portrait = [fitz.Rect(image["bbox"]) for image in cv.get_image_info()
                        if 65 < fitz.Rect(image["bbox"]).width < 85]
            assert len(portrait) == 1 and family[0].y0 >= portrait[0].y1
            for text in ("Familie", "Sekundarschule, Niveau A"):
                native, browser = cv.search_for(text), web_cv.search_for(text)
                assert len(native) == len(browser) == 1, text
                assert math.hypot(native[0].x0-browser[0].x0,
                                  native[0].y0-browser[0].y0) * 25.4 / 72 < 2, text
            for text in (
                "Geburtsdatum", "14.03.2010",
                "Primarschule Hubersdorf", "Schnupperlehre Informatik", "Schnupperlehre Mediamatik",
                "Muttersprache", "Volleyball im Verein", "Arbeitet gern im Team",
                "Referenzen", "Klassenlehrer", "079 555 12 34",
            ):
                native, browser = cv.search_for(text), web_cv.search_for(text)
                assert len(native) == len(browser) == 1, text
                assert math.hypot(native[0].x0-browser[0].x0,
                                  native[0].y0-browser[0].y0) * 25.4 / 72 < 2, text
            word_rubric, web_rubric = cv.search_for("Schulbildung"), web_cv.search_for("Schulbildung")
            assert len(word_rubric) == len(web_rubric) == 1
            assert math.hypot(word_rubric[0].x0 - web_rubric[0].x0,
                              word_rubric[0].y0 - web_rubric[0].y0) * 25.4 / 72 < 2


if args.long_writer:
    with fitz.open(args.long_writer) as long_pdf:
        assert len(long_pdf) == 4, "The 14-internship Citrus dossier should use two CV pages"
        texts = "\n".join(page.get_text() for page in long_pdf)
        for index in range(1, 15):
            assert texts.count(f"Citrus Praxisstation {index:02}") == 1, index
        assert texts.count("Klassenlehrer, Schulhaus Zentrum") == 1
        if args.no_rules_docx:
            check_visible_rubric_rules(long_pdf[3], ["Sprachen", "Stärken", "Referenzen"])
        if args.long_web:
            with fitz.open(args.long_web) as long_browser:
                assert len(long_browser) == len(long_pdf)
                def entry_pages(doc, indices):
                    result = {}
                    for ordinal, page_index in enumerate(indices, 1):
                        text = doc[page_index].get_text()
                        for n in range(1,15):
                            title = f"Citrus Praxisstation {n:02}"
                            description = f"Support, kleine Automatisierungen Nr. {n:02}"
                            assert text.count(title) == text.count(description), (
                                "Split internship", n, ordinal
                            )
                            if title in text:
                                assert n not in result
                                result[n] = ordinal
                    assert len(result)==14
                    return result

                browser_pages = entry_pages(long_browser, [1,2])
                writer_pages = entry_pages(long_pdf, [2,3])
                assert browser_pages == writer_pages, (browser_pages, writer_pages)
                assert writer_pages[9] == 1 and writer_pages[10] == 2
                print("14/14 internships stay together on the same CV page as the browser.")
print("Editable date rows, aligned birthdate and complete references on a single standard CV page verified.")
