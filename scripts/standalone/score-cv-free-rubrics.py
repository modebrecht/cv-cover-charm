"""Actual free CV rubric geometry, without OCR or changed canonical tolerance.
Shares the same high-pass registration and native text lookup algorithm as score-internal-triads.py.
Every witnessed free field is counted, and missing outputs fail.
"""
import concurrent.futures,json,math,os,subprocess,sys,unicodedata
from pathlib import Path
import cv2,fitz,numpy as np
from PIL import Image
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

def score(root,case):
    j=json.loads(case.read_text());name=j["template"]
    writer=root/"writer";writer.mkdir(exist_ok=True)
    target=writer/(name+".pdf")
    doc=root/(name+".docx")
    if not target.exists() and doc.exists():
        subprocess.run(["soffice","-env:UserInstallation="+(writer/("profile-"+name)).resolve().as_uri(),"--headless","--convert-to","pdf:writer_pdf_Export","--outdir",str(writer.resolve()),str(doc.resolve())],capture_output=True,timeout=90,env={**os.environ,"XDG_CACHE_HOME":str((root/"cache").resolve())})
    p=root/(name+".pdf");pdf=fitz.open(p) if p.exists() else None
    native=fitz.open(target) if target.exists() else None
    rows=[];all_native=[]
    for i in range(j["pages"]):
        pi=pdf_rgb(pdf[i]) if pdf and i<len(pdf) else None
        wi=native_index(native[i]) if native and i<len(native) else None
        web=root/(name+"-"+str(i)+".png")
        webim=web_rgb(web) if web.exists() else None
        for a in j["anchors"]:
            if a["page"]!=i:continue
            q=(i,a["x"],a["y"],a["w"],a["h"])
            w=native_anchor(wi,a["text"],q) if wi else None
            all_native.append({"id":a["id"],"text":a["text"],"page":i,"distance":math.dist(q[1:3],w) if w else None})
            if not a.get("free"):continue
            v,c=register(webim,pi,q) if webim is not None and pi is not None else (None,0)
            d=lambda x,y:None if x is None or y is None else round(math.dist(x,y),3)
            rows.append({**a,"pdf":v,"docx":w,"pdfConfidence":c,"web_pdf":d(q[1:3],v),"web_docx":d(q[1:3],w),"pdf_docx":d(v,w)})
    result={"case":name,"pages":[j["pages"],len(pdf) if pdf else None,len(native) if native else None],"rows":rows,"allNative":all_native}
    if pdf:pdf.close()
    if native:native.close()
    return result
for root in map(Path,sys.argv[1:]):
    cases=[p for p in sorted(root.glob("*.json")) if not p.name.endswith("-project.json") and p.name!="score.json"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(lambda case:score(root,case),cases))
    (root/"score.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
    rows=[r for c in results for r in c["rows"]];allrows=[r for c in results for r in c["allNative"]]
    print(root,len(results),sum(len(set(r["pages"]))==1 for r in results),"same-page",len(rows),"free fields")
    for key in ["web_pdf","web_docx","pdf_docx"]:print(key,sum(r[key] is not None and r[key]<=2 for r in rows),len(rows),[(r["id"],r[key]) for r in rows if r[key] is None or r[key]>2])
    print("all native",sum(r["distance"] is not None and r["distance"]<=2 for r in allrows),len(allrows),"missing",sum(r["distance"] is None for r in allrows))
