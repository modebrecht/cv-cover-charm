"""Check actual browser PDF and LibreOffice-rendered native Word exports.

Usage: python scripts/standalone/score-combined-long-images.py CASE [CASE ...]
Each CASE is the output of test-combined-long-images.mjs, followed by
soffice --headless --convert-to pdf --outdir CASE/writer CASE/dossier.docx.
A failure (missing image/text, unexpected pagination, or over 2 mm) exits 1.
The 2 mm checks here cover the known paragraph starts and coloured image
edges, not an OCR or all-glyph comparison. Microsoft Word is separate.
"""
from pathlib import Path
import argparse
import json
import math
import re
import xml.etree.ElementTree as ET
import zipfile
import fitz
import numpy as np

MM = 25.4 / 72
NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
      "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"}

def key(text):
    return re.sub(r"\s+", "", text).casefold()

def image_bbox(page, box, color):
    # Inspect the vicinity of the known object only: the synthetic portrait
    # may contain the same colour. Use a generous outer search window, then
    # compare every edge, so missing/misplaced objects cannot count as a hit.
    x, y, w, h = (box[k] for k in ("x", "y", "w", "h"))
    clip = fitz.Rect(*[v / MM for v in (x-4, y-4, x+w+4, y+h+4)])
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=clip)
    im = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(int)
    rows, cols = np.where(np.max(abs(im-np.array(color)), axis=2) < 14)
    assert len(cols) > 200, "coloured image missing or outside expected region"
    return [round(v*MM/2, 3) for v in (pix.x+cols.min(), pix.y+rows.min(), pix.x+cols.max(), pix.y+rows.max())]

def ink(page, x, y):
    # Sample the stationery away from any text/graphics.
    rect = fitz.Rect(x/MM, y/MM, (x+.4)/MM, (y+.4)/MM)
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=rect)
    return np.array(pix.pixel(0, 0)[:3])

def score(case):
    f = json.loads((case/"fixture.json").read_text())
    web = json.loads((case/"web.json").read_text())
    pages = [p for part in ("cover", "letter", "cv") for p in web if p["part"] == part]
    with fitz.open(case/"dossier.pdf") as pdf, fitz.open(case/"writer/dossier.pdf") as writer:
        assert len(pages) == len(pdf) == len(writer), (len(pages), len(pdf), len(writer))
        letter_pages = [i for i, p in enumerate(pages) if p["part"] == "letter"]
        with zipfile.ZipFile(case/"dossier.docx") as z:
            body = ET.fromstring(z.read("word/document.xml"))
            pictures = [p.get("name", "") for p in body.findall(".//wp:docPr", NS)]
            expected = ["cover.photo", "cv.person.photo"]
            expected.extend("cover.element:"+i["id"] for i in f["cover"]["customs"])
            expected.extend("cv.element:"+i["id"] for i in f["cv"]["elements"])
            expected.extend("letter.image:"+i["id"] for i in f["letter"]["data"]["images"])
            for ident in expected:
                assert pictures.count(ident) == 1, (ident, pictures)
            native = key("".join(p.text or "" for p in body.findall(".//w:t", NS)))
        anchors, images, chrome = [], [], []
        # Each body paragraph has a unique numbered prefix; use the same
        # semantic anchor on its actual physical page in each PDF.
        data = f["letter"]["data"]
        # Verify legacy role fields and the final attachment list are still
        # present. The unified control contains the same wording in its body.
        labels = [data["betreff"], data["anrede"], data["gruss"], data["unterschrift"], *data["beilagen"]]
        for label in labels:
            assert key(label) in native, ("missing native role",label)
            for d in (pdf,writer):
                assert any(key(label) in key(d[i].get_text()) for i in letter_pages), ("missing rendered role",label)
        for paragraph in data["text"].split("\n\n"):
            m = re.match(r"Abschnitt (\d+)\.", paragraph)
            if not m:
                continue
            assert key(paragraph) in native, "native editable text missing"
            label = m.group(0)
            hits = []
            for d in (pdf, writer):
                found = []
                for i in letter_pages:
                    if key(paragraph) not in key(d[i].get_text()):
                        continue
                    assert key(d[i].get_text()).count(key(label)) == 1, label
                    rects=d[i].search_for(label)
                    if rects:
                        q=rects[0]  # The raster PDF text layer can split one anchor into several spans.
                        found.append((i, q.x0*MM, q.y0*MM))
                assert len(found) == 1, (label, found)
                hits.append(found[0])
            browser = [(i, a["x"], a["y"]) for i,p in enumerate(pages) for a in p.get("paragraphs",[]) if a["label"]==label]
            assert len(browser)==1, (label,browser)
            assert browser[0][0]==hits[0][0]==hits[1][0], (label,browser,hits)
            distances={"webPdf":math.dist(browser[0][1:],hits[0][1:]),
                       "webDocx":math.dist(browser[0][1:],hits[1][1:]),
                       "pdfDocx":math.dist(hits[0][1:],hits[1][1:])}
            assert max(distances.values())<=2, (label,distances)
            anchors.append({"label": label, "page": hits[0][0]+1, **{k:round(v,3) for k,v in distances.items()}})
        for i in letter_pages:
            for name, y in (("header", 5), ("footer", 295)):
                a, b = [ink(d[i], 4, y) for d in (pdf, writer)]
                diff = int(np.max(abs(a-b)))
                assert diff <= 8, (i+1, name, a, b)
                chrome.append({"page":i+1, "role":name, "maxRgbDelta":diff})
        for i,p in enumerate(pages):
            for im in p["images"]:
                ident = im.get("flow") or im.get("custom")
                if not ident:
                    continue  # Native stock portraits separately asserted above.
                color = (162, 41, 180) if ident=="qa-flow-0" or ident.endswith("-2") else (20, 120, 154)
                a,b = [image_bbox(d[i], im["geometry"], color) for d in (pdf,writer)]
                delta = max(abs(v-w) for v,w in zip(a,b))
                assert delta <= 2, (ident, delta, a, b)
                images.append({"page":i+1, "id":ident, "pdfBoxMm":a, "writerBoxMm":b, "maxEdgeDeltaMm":round(delta,3)})
        return {"case":case.name, "pages":len(pages), "nativePictureCount":len(expected), "paragraphs":anchors,
                "images":images, "stationery":chrome}

if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cases",type=Path,nargs="+")
    args=parser.parse_args()
    print(json.dumps([score(case) for case in args.cases],indent=2))
