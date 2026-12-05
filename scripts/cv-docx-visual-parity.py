#!/usr/bin/env python3
"""Compare application PDF and Writer renders from the 60-case CV suite.

Requires PyMuPDF, NumPy and SciPy. Example:
  python scripts/cv-docx-visual-parity.py test-results/cv-visual results.json
A green case requires page parity, matching text anchors within 2 mm, and
at least 99% matching page area after light antialias smoothing.
"""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import unicodedata

import fitz
import numpy as np
from scipy.ndimage import gaussian_filter


def normalized(text):
    return re.sub(r"[\s\u00ad\u200b]+", "", unicodedata.normalize("NFKC", text.lower()))


def locate(words, query):
    fragments = [normalized(word[4]) for word in words]
    needle = normalized(query)
    start = "".join(fragments).find(needle)
    if start < 0 or not needle:
        return None
    offset, end = 0, start + len(needle)
    matching = []
    for fragment, word in zip(fragments, words):
        if offset < end and offset + len(fragment) > start:
            matching.append(word)
        offset += len(fragment)
        if offset >= end:
            break
    return min(word[0] for word in matching), min(word[1] for word in matching)


def ordered_words(page):
    return sorted(page.get_text("words"), key=lambda word: (word[5], word[6], word[7]))


def raster(page):
    pixmap = page.get_pixmap(alpha=False, colorspace=fitz.csRGB)
    return (
        np.frombuffer(pixmap.samples, dtype=np.uint8)
        .reshape(pixmap.height, pixmap.width, 3)
        .astype("float32")
        / 255
    )


def matching_area(first, second):
    a, b = raster(first), raster(second)
    if a.shape != b.shape:
        return 0.0
    blurred = [gaussian_filter(image, (1.25, 1.25, 0)) for image in (a, b)]
    differences = np.max(abs(blurred[0] - blurred[1]), axis=2)
    return round(float(100 * (differences < 0.12).mean()), 2)


def evaluate(fixture):
    row = json.loads(fixture.read_text())
    app = fixture.with_name("app.pdf")
    writer = fixture.with_name("writer.pdf")
    if not app.is_file() or not writer.is_file():
        failure = fixture.with_name("failure.json")
        return {
            **row,
            "status": "pdf-missing" if not app.is_file() else "docx-missing",
            "diagnostic": json.loads(failure.read_text())["diagnostic"] if failure.exists() else None,
        }

    locations, missing, visual = [], [], []
    with fitz.open(app) as document, fitz.open(writer) as rendered:
        pages = [row["preview"], len(document), len(rendered)]
        for index, (first, second) in enumerate(zip(document, rendered)):
            visual.append(matching_area(first, second))
            words = [ordered_words(first), ordered_words(second)]
            for anchor, expected in zip(row["anchors"], row["expected"]):
                x, y = [locate(w, anchor) for w in words]
                if x is not None and y is not None:
                    delta = max(abs(a - b) for a, b in zip(x, y)) * 25.4 / 72
                    locations.append((anchor, index + 1, round(delta, 2)))
                elif x is not None or y is not None or (index < len(expected) and expected[index]):
                    missing.append((anchor, index + 1, x is not None, y is not None))

    worst = max((delta for _, _, delta in locations), default=None)
    if len(set(pages)) != 1:
        status = "pagination"
    elif missing:
        status = "text-anchors"
    elif worst is None or worst > 2 or min(visual, default=0) < 99:
        status = "visual"
    else:
        status = "pass"
    return {
        **row,
        "status": status,
        "pages": pages,
        "matching_area_percent": visual,
        "max_anchor_offset_mm": worst,
        "worst_anchors": sorted(locations, key=lambda item: -item[2])[:5],
        "missing_anchors": missing,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("playwright_output", type=Path)
    parser.add_argument("json_report", type=Path)
    args = parser.parse_args()
    rows = sorted(
        (evaluate(fixture) for fixture in args.playwright_output.glob("*/case.json")),
        key=lambda case: case["n"],
    )
    args.json_report.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    print(len(rows), dict(Counter(row["status"] for row in rows)))
    return int(
        [row["n"] for row in rows] != list(range(1, 61))
        or any(row["status"] != "pass" for row in rows)
    )


if __name__ == "__main__":
    raise SystemExit(main())
