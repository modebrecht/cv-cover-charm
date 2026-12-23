"""Measure same-fixture real PDF and DOCX exports vs Web at 2 mm.
Image registration of known Web text regions (no OCR) locates the raster PDF,
including raster-only covers. Native text is located from the Writer PDF's
character positions, independently of the raster matcher.
"""
import argparse, concurrent.futures, contextlib, json, math, os, subprocess, unicodedata
from pathlib import Path
from collections import Counter
import cv2, fitz, numpy as np
from PIL import Image

parser=argparse.ArgumentParser()
parser.add_argument("root",type=Path)
parser.add_argument("--workers",type=int,default=4)
parser.add_argument("--expect",type=int,default=38)
args=parser.parse_args()
root=args.root.resolve()
S=5
shape=(210*S,297*S)
parts=("cover","letter","cv")
def norm(s):
    return ''.join(ch for ch in unicodedata.normalize("NFKC",s).casefold() if ch.isalnum())
def highpass(im):
    gray=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY).astype(np.float32)
    return gray-cv2.GaussianBlur(gray,(0,0),2.0)
def pdf_rgb(page):
    pix=page.get_pixmap(matrix=fitz.Matrix(S*25.4/72,S*25.4/72),alpha=False)
    arr=np.asarray(Image.frombytes("RGB",(pix.width,pix.height),pix.samples).resize(shape,Image.Resampling.LANCZOS))
    return highpass(arr)
def web_rgb(path):
    im=Image.open(path).convert("RGB").resize(shape,Image.Resampling.LANCZOS)
    return highpass(np.asarray(im))
def register(web,pdf,a):
    _,x,y,w,h=a
    # Use exactly the known text anchor's visible region, not an OCR guess.
    # Search at most 12 mm in each direction, including margin drift.
    x0=max(0,round((x-.5)*S));y0=max(0,round((y-.35)*S))
    x1=min(shape[0],round((x+w+.5)*S));y1=min(shape[1],round((y+h+.35)*S))
    tpl=web[y0:y1,x0:x1]
    if min(tpl.shape)<3 or np.std(tpl)<2:return None,0
    margin=12*S
    sx=max(0,x0-margin);sy=max(0,y0-margin)
    ex=min(shape[0],x1+margin);ey=min(shape[1],y1+margin)
    search=pdf[sy:ey,sx:ex]
    if any(a<b for a,b in zip(search.shape,tpl.shape)):return None,0
    loss=cv2.matchTemplate(search,tpl,cv2.TM_SQDIFF)
    energy=float(np.sum(tpl*tpl))
    if energy<=1:return None,0
    loss=np.maximum(loss,0)/energy
    best=float(loss.min())
    # Bright or dark blank patches cannot be a match: require less than
    # 65% relative edge-energy mismatch. Near-equal matches prefer the
    # nearest anchor, so repeated words cannot manufacture a displacement.
    if best>.65:return None,round(1-best,3)
    ys,xs=np.where(loss<=best+.025)
    k=int(np.argmin((xs+sx-x0)**2+(ys+sy-y0)**2))
    loc=(int(xs[k]),int(ys[k]))
    return (x+(sx+loc[0]-x0)/S,y+(sy+loc[1]-y0)/S),round(1-best,3)
def native_index(page):
    text=[];boxes=[]
    for block in page.get_text("rawdict")["blocks"]:
        for line in block.get("lines",[]):
            for span in line["spans"]:
                for ch in span["chars"]:
                    s=norm(ch["c"]);text.extend(s);boxes.extend([ch["bbox"]]*len(s))
    return "".join(text),boxes
def native_anchor(index,label,a):
    text,boxes=index; key=norm(label);start=0;hits=[]
    while (i:=text.find(key,start))>=0:
        box=boxes[i];hits.append((box[0]*25.4/72,box[1]*25.4/72));start=i+1
    if not hits:return None
    return min(hits,key=lambda x:math.dist(x,a[1:3]))
def score(case):
    web=json.loads((case/"web.json").read_text());status=json.loads((case/"status.json").read_text())
    report={"id":case.name,"version":case.parent.name,"status":status,"webPages":sum(p["pages"] for p in web.values()),"rows":[]}
    writer=case/"writer";writer.mkdir(exist_ok=True)
    target=writer/"dossier.pdf"
    if not target.exists() and (case/"dossier.docx").exists():
        res=subprocess.run(["soffice","-env:UserInstallation="+(writer/"profile").as_uri(),"--headless","--convert-to","pdf:writer_pdf_Export","--outdir",str(writer),str(case/"dossier.docx")],capture_output=True,text=True,timeout=90,env={**os.environ,"XDG_CACHE_HOME":str(root/"cache")})
        if not target.exists():report["error"]=res.stdout+res.stderr
    with contextlib.ExitStack() as stack:
        pdf=stack.enter_context(fitz.open(case/"dossier.pdf")) if (case/"dossier.pdf").exists() else []
        docx=stack.enter_context(fitz.open(target)) if target.exists() else []
        report["pdfPages"]=len(pdf);report["docxPages"]=len(docx)
        base=0
        for part in parts:
            for page in range(web[part]["pages"]):
                webim=web_rgb(case/f"{part}-{page}.png")
                i=base+page
                pdfim=pdf_rgb(pdf[i]) if i<len(pdf) else None
                idx=native_index(docx[i]) if i<len(docx) else None
                for label,a in web[part]["anchors"].items():
                    if a[0]!=page:continue
                    p,c=register(webim,pdfim,a) if pdfim is not None else (None,0)
                    w=native_anchor(idx,label,a) if idx is not None else None
                    d=lambda x,y:None if x is None or y is None else round(math.dist(x,y),3)
                    report["rows"].append({"part":part,"label":label,"web":a[1:3],"pdf":p,"docx":w,"pdfConfidence":c,"web_pdf":d(a[1:3],p),"web_docx":d(a[1:3],w),"pdf_docx":d(p,w)})
            base+=web[part]["pages"]
    return report
cases=sorted(c for c in root.glob("*/*") if (c/"web.json").exists() and (c/"status.json").exists())
with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
    reports=list(pool.map(score,cases))
(root/"score.json").write_text(json.dumps(reports,ensure_ascii=False,indent=2))
for version in ["main","standalone"]:
    group=[r for r in reports if r["version"]==version]
    print(version,len(group),sum(r.get("webPages")==r.get("pdfPages")==r.get("docxPages") for r in group),"same-page dossiers")
    for part in ["all",*parts]:
        expected={"all":51,"cover":13,"letter":14,"cv":24}[part]*args.expect
        for key in ["web_pdf","web_docx","pdf_docx"]:
            rows=[a for r in group for a in r["rows"] if part=="all" or a["part"]==part]
            passed=sum(a[key] is not None and a[key]<=2 for a in rows)
            unknown=expected-len(rows)+sum(a[key] is None for a in rows)
            print(part,key,passed,expected,round(passed/expected*100,2) if expected else None,"unresolved",unknown)
    print("errors",[(r["id"],r["status"]) for r in group if not r["rows"]])
