#!/usr/bin/env python3
"""Compare the long-letter browser test printout with its DOCX rendered in LibreOffice."""
import math
import re
import subprocess
import sys
from pathlib import Path


def contents(path):
    raw = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
    pages = raw.split("\f")
    return pages[:-1] if pages[-1] == "" else pages


def verify(path, expected_pages):
    pages = contents(path)
    assert len(pages) == 5, (path, "expected 5 dossier pages", len(pages))
    groups = [(index+1, re.findall(r"\bAbsatz Test (\d{2}):", page))
              for index, page in enumerate(pages)]
    groups = [(index, [int(value) for value in found]) for index, found in groups if found]
    assert [index for index, _ in groups] == expected_pages, (path, "letter page span", groups)
    assert [value for _, group in groups for value in group] == list(range(1, 41)), (
        path, "missing, repeated or out-of-order paragraphs", groups
    )
    for token in ["Guten Tag Herr Weber", "Freundliche Grüsse"]:
        found = sum(page.count(token) for page in pages)
        assert found == 1, (path, token, found)
    print(f"{path}: " + ", ".join(f"page {index}: {group[0]}–{group[-1]}"
                               for index, group in groups))


def anchors(path, indices):
    # PyMuPDF is a local QA dependency, not part of the hosted app.
    import fitz

    with fitz.open(path) as pdf:
        result = {}
        for ordinal, index in enumerate(indices):
            page = pdf[index-1]
            for number in range(1,41):
                boxes = page.search_for(f"Absatz Test {number:02}:")
                if boxes:
                    assert len(boxes) == 1 and number not in result, (path, number)
                    result[number] = (ordinal,boxes[0].x0,boxes[0].y0)
    assert len(result) == 40, (path, len(result))
    return result


def compare_positions(web_path, docx_path):
    web = anchors(web_path,[3,4,5])
    docx = anchors(docx_path,[2,3,4])
    distances = []
    for number,(page,x,y) in web.items():
        other_page,other_x,other_y = docx[number]
        assert page == other_page, (number, "different relative letter page")
        distances.append(math.hypot(x-other_x,y-other_y)*25.4/72)
    assert max(distances) <= 2, ("anchor distance in mm",max(distances))
    print(f"{len(distances)}/40 paragraph anchors within 2 mm; max {max(distances):.2f} mm.")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: check-long-letter-exports.py <Web print.pdf> <LibreOffice rendered DOCX.pdf>")
    # Web editor order is cover/CV/letter. The editable export follows Main.
    verify(Path(sys.argv[1]), [3, 4, 5])
    verify(Path(sys.argv[2]), [2, 3, 4])
    compare_positions(Path(sys.argv[1]), Path(sys.argv[2]))
