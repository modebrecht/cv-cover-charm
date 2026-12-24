"""Check the actual custom Citrus CV against Web/PDF/native DOCX, without OCR.

Usage: python scripts/standalone/score-citrus-transfer-scaled.py CASE [CASE ...]
Generate CASE with test-citrus-transfer-scaled.mjs; render native DOCX using
LibreOffice into CASE/writer/dossier.pdf. Accept full or CV-only export.
"""
import argparse
import json
import math
from pathlib import Path
import zipfile
import xml.etree.ElementTree as ET
import fitz
import numpy as np

MM=25.4/72
def locate(page, text, reference):
    rects=page.search_for(text) or page.search_for(text.upper())
    points=[(q.x0*MM,q.y0*MM) for q in rects]
    assert points, text
    return min(points,key=lambda q:math.dist(q,reference))

def sample(page,x,y):
    clip=fitz.Rect(x/MM,y/MM,(x+.4)/MM,(y+.4)/MM)
    return np.array(page.get_pixmap(matrix=fitz.Matrix(2,2),clip=clip).pixel(0,0)[:3])

def photo_edges(page):
    # Synthetic portrait has saturated colour bands, unlike the stationery.
    clip=fitz.Rect(*(n/MM for n in (18,48,51,83)))
    pix=page.get_pixmap(matrix=fitz.Matrix(3,3),clip=clip)
    a=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,pix.n)[:,:,:3].astype(int)
    hi,lo=a.max(axis=2),a.min(axis=2)
    y,x=np.where((hi-lo>100)&(hi>150))
    assert len(x)>500,"missing portrait"
    return [round(v*MM/3,3) for v in (x.min()+pix.x,y.min()+pix.y,x.max()+pix.x,y.max()+pix.y)]

def score(case):
    web=json.loads((case/"web.json").read_text())
    assert len(web)==1, "unexpected browser CV pagination"
    with fitz.open(case/"dossier.pdf") as pdf,fitz.open(case/"writer/dossier.pdf") as writer:
        assert len(pdf)==len(writer) and len(pdf) in (1,3), (len(pdf),len(writer))
        pages=len(pdf);a,b=pdf[-1],writer[-1]
        rows=[]
        track_file=case/"personal-track.json"
        track=json.loads(track_file.read_text()) if track_file.exists() else []
        track_ids={r["id"] for r in track}
        for id in track_ids:
            pair=[r for r in track if r["id"]==id]
            assert len(pair)==2 and {r["role"] for r in pair}=={"label","value"}, pair
            previous=next(w for w in web[0] if w["id"]==id)
            assert "".join(previous["text"].split())=="".join("".join(r["text"] for r in pair).split()), pair
        gaps=[]
        for id in track_ids:
            pair=[r for r in track if r["id"]==id]
            label=next(r for r in pair if r["role"]=="label")
            value=next(r for r in pair if r["role"]=="value")
            if label.get("mode")!="shared":continue
            # Exact glyph edges, not just anchor starts: ensure the longer
            # native label does not visually touch the adjacent value.
            def rect(page,w):
                hits=page.search_for(w["text"])
                assert hits,w
                return min(hits,key=lambda q:math.dist((q.x0*MM,q.y0*MM),(w["x"],w["y"])))
            gap=(rect(b,value).x0-rect(b,label).x1)*MM
            assert gap>=1,(id,gap)
            gaps.append({"id":id,"writerGapMm":round(gap,3)})
        # Every old field stays measured; contact rows get two stricter
        # independent text anchors with actual Web text range coordinates.
        witnesses=[w for w in web[0] if w["id"] not in track_ids]+[
            {**w,"id":w["id"]+"."+w["role"]} for w in track]
        for w in witnesses:
            ref=(w["x"],w["y"])
            x,y=locate(a,w["text"],ref),locate(b,w["text"],ref)
            ds=dict(webPdf=math.dist(ref,x),webDocx=math.dist(ref,y),pdfDocx=math.dist(x,y))
            assert max(ds.values())<=2,(w,ds)
            rows.append({"id":w["id"],"text":w["text"],**{k:round(v,3) for k,v in ds.items()}})
        assert len(rows)==49+len(track_ids),("missing field witnesses",len(rows))
        photo=[photo_edges(p) for p in (a,b)]
        delta=max(abs(x-y) for x,y in zip(*photo))
        assert delta<=2,photo
        colors={}
        for name,y in (("header",5),("footer",295)):
            x,z=[sample(p,4,y) for p in (a,b)]
            change=int(np.max(abs(x-z)))
            assert change<=8,(name,x,z)
            colors[name]={"pdf":x.tolist(),"writer":z.tolist(),"maxRgbDelta":change}
    with zipfile.ZipFile(case/"dossier.docx") as z:
        root=ET.fromstring(z.read("word/document.xml"))
        ns={"wp":"http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
            "w":"http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        names=[p.get("name") for p in root.findall(".//wp:docPr",ns)]
        assert names.count("cv.person.photo")==1
        text=" ".join(p.text or "" for p in root.findall(".//w:t",ns))
        for item in ("Geburtsdatum:", "14.03.2010", "Nationalität:", "Schweiz", "Französisch", "Herr Thomas Weber"):
            assert item in text,(item,text)
    return {"case":case.name,"pages":pages,"rows":rows,"photoEdgesMm":photo,
            "maxPhotoEdgeDeltaMm":round(delta,3),"stationery":colors,"personalTrackGaps":gaps}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("cases",type=Path,nargs="+")
    print(json.dumps([score(c) for c in p.parse_args().cases],ensure_ascii=False,indent=2))
