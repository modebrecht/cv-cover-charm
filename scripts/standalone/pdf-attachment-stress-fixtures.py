"""Generate synthetic scan fixtures or verify the real downloaded PDFs.

Requirements: PyMuPDF, Pillow, NumPy, pypdf.
Usage: python .../pdf-attachment-stress-fixtures.py fixtures [download-dir]
Without downloads: generate. With downloads: verify rendered scan pages and
the actual form value, not just page counts or PDF objects.
"""
from pathlib import Path
import argparse
import io
import fitz
import numpy as np
from PIL import Image, ImageDraw
from pypdf import PdfWriter

parser = argparse.ArgumentParser()
parser.add_argument("fixtures", type=Path)
parser.add_argument("downloads", type=Path, nargs="?")
args = parser.parse_args()
folder = args.fixtures
if args.downloads:
    with fitz.open(folder / "Mehrseitiger Scan.pdf") as source, fitz.open(
        args.downloads / "scan-merged.pdf"
    ) as merged:
        assert len(source) == 12 and len(merged) == 15
        for index, page in enumerate(source):
            a, b = page.get_pixmap(), merged[index + 3].get_pixmap()
            assert (a.width, a.height, a.samples) == (b.width, b.height, b.samples), index
        print("12/12 scan pages render pixel-identically in the merged PDF")
    with fitz.open(args.downloads / "form-no-appearance.pdf") as form:
        assert len(form) == 4
        assert "MISSING APPEARANCE CONTENT" in form[-1].get_text()
        print("Complete recovered form value visible and searchable")
else:
    folder.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(20261226)
    with fitz.open() as document:
        for index in range(12):
            image = Image.fromarray(rng.integers(217, 255, (1600, 1200), dtype=np.uint8)).convert("RGB")
            draw = ImageDraw.Draw(image)
            draw.rectangle((100, 120, 1100, 1470), outline="#222222", width=6)
            for y in range(260, 1400, 56):
                draw.line((175, y, 1025, y), fill="#535353", width=3)
            draw.text((185, 180), f"TESTSCAN {index+1:02d} - synthetic data", fill="black")
            data = io.BytesIO()
            image.save(data, "PNG")
            page = document.new_page(width=595 if index % 2 == 0 else 720, height=842 if index % 2 == 0 else 450)
            page.insert_image(page.rect, stream=data.getvalue(), keep_proportion=False)
            if index % 4 == 1:
                page.set_rotation(180)
        document.save(folder / "Mehrseitiger Scan.pdf", deflate=True, garbage=4)
    writer = PdfWriter()
    writer.add_blank_page(595, 842)
    writer.encrypt("test-password")
    with (folder / "Passwort.pdf").open("wb") as output:
        writer.write(output)
    (folder / "Kaputt.pdf").write_bytes(b"%PDF-1.7\ntruncated")
    print("Created", [(path.name, path.stat().st_size) for path in folder.iterdir()])
