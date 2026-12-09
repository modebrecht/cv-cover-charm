#!/usr/bin/env python3
"""Compare actual CV preview screenshots, downloaded PDF and native DOCX render.

Run playwright.cv-visual-parity.config.ts with CV_QA_TRIPLE=1 and optionally
CV_QA_EXTRA_MASONRY=1 (72 cases). Writer rerenders with an explicitly verified
system font can be provided with --writer-root. This report uses the same
per-page pixel threshold and the existing 2 mm document anchor gate.
"""

import argparse
import importlib.util
import json
from math import ceil
from pathlib import Path
from collections import Counter

import fitz
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def metric_module():
    spec = importlib.util.spec_from_file_location(
        "cv_docx_visual_parity", Path(__file__).with_name("cv-docx-visual-parity.py")
    )
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def raster(page, size):
    pixels = page.get_pixmap(colorspace=fitz.csRGB, alpha=False)
    return image_array(Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples), size)


def image_array(image, size):
    rgb = image.convert("RGB").resize(size, Image.Resampling.LANCZOS)
    data = np.asarray(rgb, dtype=np.float32) / 255
    return gaussian_filter(data, (1.25, 1.25, 0))


def score(first, second):
    return round(float(100 * (np.max(abs(first - second), axis=2) < 0.12).mean()), 2)


def report_case(source, writer, metric):
    source_case = json.loads(source.read_text())
    if not source.with_name("app.pdf").is_file() or not writer.with_name("app.pdf").is_file():
        return {**source_case, "triple_status": "pdf-missing"}
    if (
        source.read_bytes() != writer.read_bytes()
        or source.with_name("app.pdf").read_bytes() != writer.with_name("app.pdf").read_bytes()
    ):
        return {**source_case, "triple_status": "mismatched-input"}
    row = metric.evaluate(writer)
    expected = source_case["preview"]
    shots = sorted(p.name for p in source.parent.glob("preview-*.png"))
    if sorted(f"preview-{i}.png" for i in range(1, expected + 1)) != shots:
        return {**row, "triple_status": "preview-missing-or-extra"}
    if "pages" not in row or len(set(row["pages"])) != 1 or row["pages"][0] != expected:
        return {**row, "triple_status": row["status"]}
    rows = []
    with fitz.open(source.with_name("app.pdf")) as pdf, fitz.open(writer.with_name("writer.pdf")) as word:
        for i, (a, b) in enumerate(zip(pdf, word), 1):
            size = (ceil(a.rect.width), ceil(a.rect.height))
            with Image.open(source.with_name(f"preview-{i}.png")) as preview:
                if abs(preview.width / preview.height - a.rect.width / a.rect.height) > 0.01:
                    return {**row, "triple_status": "preview-aspect-ratio"}
                web = image_array(preview, size)
            pdf_image, word_image = raster(a, size), raster(b, size)
            rows.append({
                "page": i,
                "preview_pdf_percent": score(web, pdf_image),
                "preview_docx_percent": score(web, word_image),
                "pdf_docx_percent": row["matching_area_percent"][i - 1],
            })
    passed = row["status"] == "pass" and all(
        min(p["preview_pdf_percent"], p["preview_docx_percent"]) >= 99 for p in rows
    )
    status = "pass" if passed else row["status"] if row["status"] != "pass" else "visual"
    return {**row, "triple_status": status, "triples": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("playwright_output", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--writer-root", type=Path)
    parser.add_argument("--cases", choices=[60, 72], type=int, default=60)
    args = parser.parse_args()
    metric = metric_module()
    rows = []
    for fixture in args.playwright_output.glob("*/case.json"):
        writer = (args.writer_root / fixture.parent.name / fixture.name) if args.writer_root else fixture
        if writer.is_file():
            rows.append(report_case(fixture, writer, metric))
        else:
            rows.append({**json.loads(fixture.read_text()), "triple_status": "writer-missing"})
    rows.sort(key=lambda row: row["n"])
    args.report.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    counts = dict(Counter(row["triple_status"] for row in rows))
    print(len(rows), counts)
    return int([r["n"] for r in rows] != list(range(1, args.cases + 1)) or
               any(r["triple_status"] != "pass" for r in rows))


if __name__ == "__main__":
    raise SystemExit(main())
