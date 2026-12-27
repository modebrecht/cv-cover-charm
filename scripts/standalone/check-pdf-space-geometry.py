"""Check a real local-font PDF before/after the separated whitespace fix.

Use test-letter-native-wrap.mjs at 390px with normal Chromium for both PDFs
(same font environment); only the standalone hidden text-space logic differs.
The former PDF may contain merged words even where the individual glyph
positions are right. Every non-space character box and rendered pixel must
stay unchanged for that environment.
"""
from pathlib import Path
import sys
import fitz

before, after = (fitz.open(Path(arg)) for arg in sys.argv[1:3])
assert len(before) == len(after) == 3

def glyphs(page):
    return [
        (c["c"], c["bbox"])
        for b in page.get_text("rawdict")["blocks"] if b["type"] == 0
        for line in b["lines"] for span in line["spans"] for c in span["chars"]
        if not c["c"].isspace()
    ]

total = 0
for a, b in zip(before, after):
    aa, bb = glyphs(a), glyphs(b)
    assert aa == bb, "Non-space character geometry changed"
    total += len(aa)
    assert a.get_pixmap(matrix=fitz.Matrix(2, 2)).samples == b.get_pixmap(matrix=fitz.Matrix(2, 2)).samples

for phrase in ("Guten Tag", "Herr Weber", "Team um"):
    new = after[1].search_for(phrase)
    assert len(new) == 1, "Expected exact searchable phrase: " + phrase
    old = before[1].search_for(phrase)
    if old:
        assert old == new, "Existing searchable highlight shifted"
    elif phrase == "Team um":
        assert before[1].search_for("Teamum") == new, "Restored phrase highlight shifted"
    else:
        raise AssertionError("Expected existing phrase in baseline: " + phrase)
assert len(after[1].get_text("words")) == 138
print(f"PASS: {total} non-space glyph boxes and 3 raster pages identical; all 3 phrases searchable.")
