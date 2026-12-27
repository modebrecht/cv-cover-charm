"""Compare actual downloaded organizer PDFs with their synthetic source pages.

Usage: python scripts/standalone/verify-pdf-organizer-geometry.py <QA output>
Requires PyMuPDF (fitz). The browser test also independently checks the PDF
page boxes, rotation and extracted text with pdf-lib and pdftotext.
"""
from pathlib import Path
import sys
import fitz

root = Path(sys.argv[1])
source_a, source_b = fitz.open(root / "A.pdf"), fitz.open(root / "B.pdf")
expected = [source_a[2], source_b[0], source_b[1], source_a[1]]
for width in (320, 390, 1280):
    result = fitz.open(root / f"result-{width}.pdf")
    assert len(result) == len(expected)
    for page, source in zip(result, expected):
        assert source.get_text("words") == page.get_text("words"), (width, page.number, "text geometry")
        before = source.get_pixmap(matrix=fitz.Matrix(1.5, 1.5))
        after = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5))
        assert before.width == after.width and before.height == after.height and before.samples == after.samples
    print(f"{width}px: {len(expected)}/{len(expected)} pages exact word coordinates and raster pixels")

if (root / "large-scan.pdf").exists() and (root / "scan-result.pdf").exists():
    original, output = fitz.open(root / "large-scan.pdf"), fitz.open(root / "scan-result.pdf")
    indexes = [index for index in range(len(original)) if index != 2]
    assert len(output) == len(indexes)
    for page, index in zip(output, indexes):
        before, after = original[index].get_pixmap(), page.get_pixmap()
        assert before.width == after.width and before.height == after.height and before.samples == after.samples
    print(f"Scan: {len(output)}/{len(output)} retained pages raster-identical at 72 dpi")
