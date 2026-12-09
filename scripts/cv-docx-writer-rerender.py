#!/usr/bin/env python3
"""Rerender the exact DOCX files from a finished 60-case CV run in Writer."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess


def rerender(fixture, options):
    case = options.output / fixture.parent.name
    case.mkdir()
    for name in ("app.pdf", "cv.docx", "case.json"):
        original = fixture.with_name(name)
        copy = case / name
        shutil.copy2(original, copy)
        if hashlib.sha256(original.read_bytes()).digest() != hashlib.sha256(copy.read_bytes()).digest():
            raise ValueError(f"{original} changed during the copy")
    env = dict(os.environ)
    if options.fontconfig:
        env["FONTCONFIG_FILE"] = str(options.fontconfig)
    with (case / "writer.log").open("wb") as log:
        subprocess.run(
            [
                str(options.engine),
                (case / "profile").as_uri(),
                (case / "cv.docx").as_uri(),
                (case / "writer.pdf").as_uri(),
                "pdf",
            ],
            env=env, check=True, timeout=120, stdout=log, stderr=log,
        )
    font_report = subprocess.check_output(["pdffonts", case / "writer.pdf"], text=True)
    (case / "writer-fonts.txt").write_text(font_report)
    reported = {
        row.split()[0].split("+")[-1]
        for row in font_report.splitlines()[2:]
        if row.strip()
    }
    if options.require_font and not any(
        font.casefold().startswith(options.require_font.casefold()) for font in reported
    ):
        raise ValueError(f"{case.name}: no rendered font starts with {options.require_font!r}")
    return case.name


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--engine", type=Path, required=True)
    parser.add_argument("--fontconfig", type=Path)
    parser.add_argument("--require-font", help="PDF PostScript family prefix, e.g. TrebuchetMS")
    parser.add_argument("--jobs", type=int, default=3)
    options = parser.parse_args()
    for key in ("input", "output", "engine", "fontconfig"):
        value = getattr(options, key)
        if value:
            setattr(options, key, value.resolve())
    if options.output == options.input or options.input in options.output.parents:
        parser.error("use a new output directory outside the baseline")
    fixtures = sorted(options.input.glob("*/case.json"))
    if sorted(json.loads(f.read_text())["n"] for f in fixtures) != list(range(1, 61)):
        parser.error("the baseline must contain all 60 distinct fixtures")
    if not 1 <= options.jobs <= 8:
        parser.error("--jobs must be between 1 and 8")
    options.output.mkdir(parents=True)
    with ThreadPoolExecutor(max_workers=options.jobs) as pool:
        for name in pool.map(lambda item: rerender(item, options), fixtures):
            print(f"{name}: Writer render verified", flush=True)


if __name__ == "__main__":
    main()
