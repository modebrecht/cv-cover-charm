"""Regression for actual fresh/edited Standalone UI exports (issue #287).

Run test-demo-dossier.mjs, test-content-actions.mjs and test-palette-theme.mjs.
Convert the resulting DOCX files in each output directory with LibreOffice
into a word-pdf subdirectory; pass the three output directories in that order.
Checks are intentionally distinct from the canonical 2 mm anchor benchmark.
"""
import argparse
import json
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

import fitz

parser = argparse.ArgumentParser()
parser.add_argument("default", type=Path)
parser.add_argument("custom", type=Path)
parser.add_argument("palette", type=Path)
args = parser.parse_args()
ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
      "pic": "http://schemas.openxmlformats.org/drawingml/2006/picture"}
results = {}


def color_at(page, x_mm, y_mm):
    pix = page.get_pixmap()
    return pix.pixel(round(x_mm * 72 / 25.4), round(y_mm * 72 / 25.4))


def close_color(a, b, tol=5):
    return max(abs(x - y) for x, y in zip(a, b)) <= tol


for case in ("default", "custom", "palette"):
    folder = getattr(args, case)
    base = "palette-cover" if case == "palette" and (folder / "palette-cover.pdf").exists() else "demo-dossier"
    with fitz.open(folder / (base + ".pdf")) as pdf, fitz.open(folder / "word-pdf" / (base + ".pdf")) as doc:
        expected = 1 if base == "palette-cover" else 3
        assert len(pdf) == len(doc) == expected, (case, len(pdf), len(doc))
        with ZipFile(folder / (base + ".docx")) as archive:
            xml = ET.fromstring(archive.read("word/document.xml"))
            text = " ".join(t.text or "" for t in xml.findall(".//w:t", ns))
            assert "Lea Müller" in text, (case, "native editable name")
            images = len(xml.findall(".//pic:pic", ns))
            if case == "default":
                assert not xml.findall(".//w:pgBorders", ns), "legacy page frame returned"
                for page in (1, 2):
                    for point in ((100, 2), (100, 295)):
                        assert close_color(color_at(pdf[page], *point), color_at(doc[page], *point)), (case, page, point)
            elif case == "custom":
                assert "Python-Skript" in text and "Freundliche Grüsse" in text and "Zeugnis" in text
                assert images >= 3, "native editable images missing"
                assert any(sz.attrib.get("{"+ns["w"]+"}val") == "27" for sz in xml.findall(".//w:sz", ns)), "13.5 pt changed"
            else:
                assert close_color(color_at(pdf[0], 8, 8), (237, 242, 247))
                assert close_color(color_at(doc[0], 8, 8), (237, 242, 247))
                assert any(c.attrib.get("{"+ns["w"]+"}val") == "123456" for c in xml.findall(".//w:color", ns)), "custom ink missing"
        results[case] = {"pdfPages": len(pdf), "libreOfficeDocxPages": len(doc),
                         "editableText": True, "nativePictures": images}
print(json.dumps(results, indent=2))
