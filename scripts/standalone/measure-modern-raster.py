#!/usr/bin/env python3
"""Locate actual visible Modern text patches in a downloaded PDF, without OCR.

Web screenshots supply the reference ink. The independent PDF raster supplies
the target, so a missing/cropped/moved PDF element cannot pass merely because
its DOM coordinates were correct. Requires PyMuPDF, numpy and Pillow for QA.
"""
import argparse
import json
import math
from pathlib import Path

import fitz
import numpy as np
from PIL import Image, ImageFilter

PARTS = ("cover", "letter", "cv")
PX_PER_MM = 6
SIZE = (210 * PX_PER_MM, 297 * PX_PER_MM)
POSITION_LIMIT_MM = 2
SEARCH_MM = 18
MIN_SCORE = .68
MIN_PEAK_SEPARATION = .04


def texture(image):
    gray = image.convert("L").resize(SIZE, Image.Resampling.LANCZOS)
    # A signed high-pass emphasizes glyph strokes over surrounding gradients.
    return np.asarray(gray, dtype=np.float64) - np.asarray(
        gray.filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float64,
    )


def local_sum(values, h, w):
    summed = np.pad(values.cumsum(axis=0).cumsum(axis=1), ((1, 0), (1, 0)))
    return summed[h:, w:] - summed[:-h, w:] - summed[h:, :-w] + summed[:-h, :-w]


def correlate(patch, window):
    h, w = patch.shape
    avg_free = patch - patch.mean()
    norm = np.linalg.norm(avg_free)
    if norm < 8 or min(h, w) < 10:
        return None
    shape = tuple(a + b - 1 for a, b in zip(window.shape, patch.shape))
    convolution = np.fft.irfft2(
        np.fft.rfft2(window, s=shape, axes=(0, 1)) *
        np.fft.rfft2(avg_free[::-1, ::-1], s=shape, axes=(0, 1)),
        s=shape, axes=(0, 1),
    )
    total = local_sum(window, h, w)
    variance = local_sum(window ** 2, h, w) - total ** 2 / (h * w)
    denominator = norm * np.sqrt(np.maximum(variance, 1e-5))
    return convolution[h-1:window.shape[0], w-1:window.shape[1]] / denominator


def measure(image, target, box):
    if box is None:
        return {"status": "no-single-line-patch"}
    px, py, w, h = box
    margin = .3
    x0 = max(0, math.floor((px-margin) * PX_PER_MM))
    y0 = max(0, math.floor((py-margin) * PX_PER_MM))
    x1 = min(image.shape[1], math.ceil((px+w+margin) * PX_PER_MM))
    y1 = min(image.shape[0], math.ceil((py+h+margin) * PX_PER_MM))
    patch = image[y0:y1, x0:x1]
    if patch.size == 0:
        return {"status": "empty-patch"}
    radius = SEARCH_MM * PX_PER_MM
    xa = max(0, x0-radius)
    ya = max(0, y0-radius)
    window = target[ya:y1+radius, xa:x1+radius]
    if any(a < b for a,b in zip(window.shape,patch.shape)):
        return {"status":"empty-search"}
    scores = correlate(patch, window)
    if scores is None:
        return {"status":"low-texture"}
    y_peak, x_peak = np.unravel_index(np.argmax(scores),scores.shape)
    score = float(scores[y_peak,x_peak])
    if score < MIN_SCORE:
        return {"status":"low-confidence","score":round(score,3)}
    # Reject a second similarly good match outside a tolerance-sized circle.
    ys,xs=np.ogrid[:scores.shape[0],:scores.shape[1]]
    separated=(xs-x_peak)**2+(ys-y_peak)**2 > (POSITION_LIMIT_MM * PX_PER_MM)**2
    alternative=float(scores[separated].max()) if separated.any() else -1
    if score-alternative < MIN_PEAK_SEPARATION:
        return {"status":"ambiguous-match","score":round(score,3),"runner_up":round(alternative,3)}
    # Return movement relative to the actual Web screenshot, including
    # sub-mm rounding from the normalized raster that limits precision.
    dx=(xa+x_peak-x0)/PX_PER_MM
    dy=(ya+y_peak-y0)/PX_PER_MM
    distance=math.hypot(dx,dy)
    return {"status": "pass" if distance <= POSITION_LIMIT_MM else "offset",
            "score":round(score,3),"dx_mm":round(dx,3),"dy_mm":round(dy,3),
            "distance_mm":round(distance,3)}


def run(web_geometry, web_images, pdf):
    plan=json.loads(web_geometry.read_text())
    rows=[]
    with fitz.open(pdf) as found:
        if len(found)!=len(PARTS) or any(plan[part]["pages"]!=1 for part in PARTS):
            raise ValueError("Expected one A4 page per Modern document")
        for part,page in zip(PARTS,found):
            if abs(page.rect.width*25.4/72-210)>1 or abs(page.rect.height*25.4/72-297)>1:
                raise ValueError("Expected A4 PDF pages")
            with Image.open(f"{web_images}-{part}.png") as screenshot:
                web=texture(screenshot)
            scale=SIZE[0]/page.rect.width
            pixels=page.get_pixmap(matrix=fitz.Matrix(scale,scale),colorspace=fitz.csGRAY,alpha=False)
            target=texture(Image.frombytes("L",(pixels.width,pixels.height),pixels.samples))
            for anchor,witnesses in plan[part]["matches"].items():
                if len(witnesses)==1:
                    result=measure(web,target,witnesses[0]["box"])
                    result["web_position"]={key:witnesses[0][key] for key in ("page","x","y")}
                else:
                    result={"status":"ambiguous-web-anchor" if witnesses else "missing-web-anchor"}
                rows.append({"part":part,"anchor":anchor,**result})
    return {"total":len(rows),"within_2mm":sum(r["status"]=="pass" for r in rows),
            "located":sum("distance_mm" in r for r in rows),"rows":rows}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ("web_geometry","web_image_prefix","pdf","report"):
        parser.add_argument(name,type=Path)
    args=parser.parse_args()
    result=run(args.web_geometry,args.web_image_prefix,args.pdf)
    args.report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print(f"{result['within_2mm']}/{result['total']} within 2 mm; {result['located']} visually located")


if __name__=="__main__":
    main()
