#!/usr/bin/env python3
"""Diagnose authored CV baseline drift using the *visible* preview and native PDF.

Generate selected fixtures with CV_QA_GEOMETRY=1 and optionally rerender them
with an explicitly verified Writer font. This diagnostic is not an acceptance
gate. It skips ambiguous text and never consults the app PDF's search layer.
"""
import argparse
import collections
import json
from pathlib import Path
import unicodedata

import fitz


def normalize(text):
    return "".join(
        c for c in unicodedata.normalize("NFKC", text).casefold()
        if not (c.isspace() or c in "\u00ad\u200b")
    )


def lines_with_runs(page):
    for block in page.get_text("rawdict", flags=fitz.TEXTFLAGS_WORDS)["blocks"]:
        for line in block.get("lines", []):
            letters, coordinates = [], []
            for span in line["spans"]:
                for glyph in span["chars"]:
                    text = normalize(glyph["c"])
                    coordinates.extend([(glyph["origin"], span["font"])] * len(text))
                    letters.append(text)
            yield "".join(letters), coordinates


def native_baselines(page, authored):
    matches = []
    for text, points in lines_with_runs(page):
        if not text:
            continue
        cursor = text.find(authored)
        while cursor != -1:
            pt, font = points[cursor]
            matches.append((pt[0], pt[1], font))
            cursor = text.find(authored, cursor + 1)
    return matches


def diagnostic_case(fixture, writer):
    metadata = json.loads(fixture.read_text())
    observed = json.loads(fixture.with_name("native-geometry.json").read_text())
    observed_runs = []
    with fitz.open(writer) as pdf:
        for index, fields in enumerate(observed):
            if index >= len(pdf):
                break
            page = pdf[index]
            keys = collections.Counter(normalize(f["text"]) for f in fields)
            for item in fields:
                # Reliable unique labels and short records only. Two short
                # indistinguishable names or dates must not get crossed.
                key = normalize(item["text"])
                if item["lines"] != 1 or len(key) < 4 or keys[key] > 1:
                    continue
                matches = native_baselines(page, key)
                if len(matches) != 1:
                    continue
                x, y, face = matches[0]
                observed_runs.append({
                    **item, "page": index + 1, "targetFont": face,
                    "nativeXPt": x, "nativeBaselinePt": y,
                    "deltaXPt": round(x - item["xPt"], 3),
                    "deltaBaselinePt": round(y - item["baselinePt"], 3),
                })
    return {"n": metadata["n"], "template": metadata["template"],
            "previewPages": len(observed), "fields": observed_runs}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("playwright_output", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--writer-root", type=Path)
    args = parser.parse_args()
    rows = []
    for fixture in args.playwright_output.glob("*/case.json"):
        if not fixture.with_name("native-geometry.json").is_file():
            continue
        case = fixture.parent
        if args.writer_root is not None:
            rerender = args.writer_root / case.name
            if (rerender / "cv.docx").read_bytes() != (case / "cv.docx").read_bytes():
                raise ValueError(f"Wrong native source for {case.name}")
            case = rerender
        rows.append(diagnostic_case(fixture, case / "writer.pdf"))
    rows.sort(key=lambda row: row["n"])
    args.report.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(rows)} exports, {sum(len(row['fields']) for row in rows)} visible text baselines")


if __name__ == "__main__":
    main()
