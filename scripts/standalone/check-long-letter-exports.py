#!/usr/bin/env python3
"""Compare the long-letter browser test printout with its DOCX rendered in LibreOffice."""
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


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: check-long-letter-exports.py <Web print.pdf> <LibreOffice rendered DOCX.pdf>")
    # Web editor order is cover/CV/letter. The editable export follows Main.
    verify(Path(sys.argv[1]), [3, 4, 5])
    verify(Path(sys.argv[2]), [2, 3, 4])
