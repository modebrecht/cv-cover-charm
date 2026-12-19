#!/usr/bin/env python3
"""Compare a fixed one-page-per-document Modern sample without OCR.

Web inputs are browser Range positions. DOCX positions come from text boxes in
LibreOffice's native PDF conversion, not from the standalone raster PDF.
"""
import argparse
import json
import math
import subprocess
import unicodedata
from pathlib import Path
from xml.etree import ElementTree as ET

PARTS = ("cover", "letter", "cv")
PT_TO_MM = 25.4 / 72
TOLERANCE_MM = 2


def normalize(value):
    return "".join(x for x in unicodedata.normalize("NFKC", value).casefold() if x.isalnum())


def read_writer(pdf, plan):
    xml = subprocess.check_output(["pdftotext", "-bbox-layout", str(pdf), "-"])
    pages = ET.fromstring(xml).findall(".//{*}page")
    if len(pages) != len(PARTS):
        raise ValueError("The anchor report requires exactly one PDF page per Modern document")
    docs = {}
    for kind, page in zip(PARTS, pages):
        if (abs(float(page.attrib["width"]) * PT_TO_MM - 210) > 1 or
                abs(float(page.attrib["height"]) * PT_TO_MM - 297) > 1):
            raise ValueError("Expected an A4 Writer PDF")
        matches = {key: [] for key in plan[kind]["matches"]}
        for line in page.findall(".//{*}line"):
            words = [
                (normalize("".join(word.itertext())), word.attrib)
                for word in line.findall("{*}word")
            ]
            for key in matches:
                needle = normalize(key)
                for index, (word, coords) in enumerate(words):
                    # Prefix within the starting word is okay (e.g. Sekundarschule,);
                    # a mid-word match is not a reliable position.
                    if not word or not (needle.startswith(word) or word.startswith(needle)):
                        continue
                    if "".join(w for w, _ in words[index:]).startswith(needle):
                        matches[key].append({
                            "page": 1,
                            "x": float(coords["xMin"]) * PT_TO_MM,
                            "y": float(coords["yMin"]) * PT_TO_MM,
                        })
        docs[kind] = {"pages": 1, "matches": matches}
    return docs


def compare(expected, actual):
    rows = []
    for kind in PARTS:
        if set(expected[kind]["matches"]) != set(actual[kind]["matches"]):
            raise ValueError(f"Probe sets differ for {kind}")
        for key, left in expected[kind]["matches"].items():
            right = actual[kind]["matches"][key]
            row = {"part": kind, "anchor": key, "match_counts": [len(left), len(right)]}
            if len(left) != 1 or len(right) != 1:
                row["status"] = "missing" if not left or not right else "ambiguous"
            elif left[0]["page"] != right[0]["page"]:
                row["status"] = "different-page"
            else:
                dx = right[0]["x"] - left[0]["x"]
                dy = right[0]["y"] - left[0]["y"]
                distance = math.hypot(dx, dy)
                row.update(status="pass" if distance <= TOLERANCE_MM else "offset",
                           dx_mm=round(dx, 3), dy_mm=round(dy, 3), distance_mm=round(distance, 3))
            rows.append(row)
    return {
        "total": len(rows),
        "within_2mm": sum(row["status"] == "pass" for row in rows),
        "located_in_both": sum("distance_mm" in row for row in rows),
        "rows": rows,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("main_web", "standalone_web", "main_writer_pdf", "standalone_writer_pdf", "report"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--require-letter-parity", action="store_true",
                        help="Fail if any of the six Letter anchors move more than 2 mm")
    parser.add_argument("--require-cover-main-parity", action="store_true",
                        help="Fail if any of the five cover anchors differ by more than 2 mm from Main DOCX")
    parser.add_argument("--require-cv-main-docx-main-column", action="store_true",
                        help="Fail when a measured CV main-column anchor moves more than 2 mm from Main DOCX")
    parser.add_argument("--require-cv-main-web-parity", action="store_true",
                        help="Fail if a located CV Web anchor differs by more than 2 mm from Main")
    args = parser.parse_args()
    main_web = json.loads(args.main_web.read_text())
    standalone_web = json.loads(args.standalone_web.read_text())
    if any(docs[k]["pages"] != 1 for docs in (main_web, standalone_web) for k in PARTS):
        raise ValueError("Expected one authored Web page per document")
    main_docx = read_writer(args.main_writer_pdf, main_web)
    standalone_docx = read_writer(args.standalone_writer_pdf, main_web)
    report = {
        "main_web_vs_main_docx_reference": compare(main_web, main_docx),
        "main_web_vs_standalone_web": compare(main_web, standalone_web),
        "main_docx_vs_standalone_docx": compare(main_docx, standalone_docx),
        "standalone_web_vs_standalone_docx": compare(standalone_web, standalone_docx),
    }
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    for name, result in report.items():
        print(f"{name}: {result['within_2mm']}/{result['total']} ≤2 mm; "
              f"{result['located_in_both']} unambiguous correspondences")
    if args.require_cv_main_docx_main_column:
        probes = {"Familie", "Schulbildung", "Sekundarschule", "Schnupperlehre Informatik",
                  "Schnupperlehre Mediamatik", "Referenzen", "Klassenlehrer", "079 555 12 34"}
        rows = [row for row in report["main_docx_vs_standalone_docx"]["rows"]
                if row["part"] == "cv" and row["anchor"] in probes]
        if len(rows) != len(probes) or any(row["status"] != "pass" for row in rows):
            raise SystemExit(f"CV DOCX main-column anchor regression: {rows}")
    if args.require_cv_main_web_parity:
        cv = [row for row in report["main_web_vs_standalone_web"]["rows"] if row["part"] == "cv"]
        allowed_ambiguity = {"Primarschule"}
        if len(cv) != 13 or any(row["status"] != "pass" and not
                               (row["anchor"] in allowed_ambiguity and row["status"] == "ambiguous")
                               for row in cv):
            raise SystemExit(f"CV Web anchor regression: {cv}")
    if args.require_cover_main_parity:
        cover = [row for row in report["main_docx_vs_standalone_docx"]["rows"] if row["part"] == "cover"]
        if len(cover) != 5 or any(row["status"] != "pass" for row in cover):
            raise SystemExit(f"Cover anchor regression: {cover}")
    if args.require_letter_parity:
        for name, result in report.items():
            if name == "main_web_vs_main_docx_reference":
                continue
            letter = [row for row in result["rows"] if row["part"] == "letter"]
            if len(letter) != 6 or any(row["status"] != "pass" for row in letter):
                raise SystemExit(f"{name}: Letter anchor regression: {letter}")


if __name__ == "__main__":
    main()
