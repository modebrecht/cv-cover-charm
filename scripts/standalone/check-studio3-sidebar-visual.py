"""Measure the portrait, the rounded signature and editable identity fields."""
import argparse,json,math,zipfile,unicodedata
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument("matrix",type=Path);p.add_argument("--reference",type=Path,required=True);p.add_argument("--out",type=Path,required=True);a=p.parse_args()
ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
pairs=("web_pdf","web_docx","pdf_docx")
def image(pg):
 pix=pg.get_pixmap(matrix=fitz.Matrix(2,2));return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
def box(im,photo):
 arr=np.asarray(im.convert("RGB").resize((840,1188)),dtype=np.float32)
 if photo:m=(np.linalg.norm(arr-np.array([74,135,180]),axis=2)<18).astype("uint8")
 else:
  m=(arr.max(axis=2)<90).astype("uint8")
  m[180:,:]=0;m[:,:510]=0
 _,_,st,_=cv2.connectedComponentsWithStats(m)
 v=[v for v in st[1:] if (v[2]>16 and v[3]>16 and v[4]>100) and (photo or v[2]>150 and v[3]>70)]
 return [float(i)/4 for i in max(v,key=lambda x:x[4])[:4]] if v else None
def compare(coords,case,name):
 result={}
 for k,j,l in ((pairs[0],0,1),(pairs[1],0,2),(pairs[2],1,2)):
  u,v=coords[j],coords[l]
  pos=math.hypot(u[0]-v[0],u[1]-v[1]);size=max(abs(u[n]-v[n]) for n in (2,3))
  assert pos<=2 and size<=2,(case,name,k,pos,size)
  result[k]={"positionMm":pos,"sizeMm":size}
 return result
S=5
shape=(210*S,297*S)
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

reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
 case,variant=f.parent.name.rsplit("-",1);d=f.parent/"standalone/studio3"
 j=json.loads((d/"fixture.json").read_text());person=j["cv"]["data"]["person"];title=person["vorname"]+" "+person["nachname"]
 fields=json.loads((a.reference/f"studio3-{variant}-{case}"/"standalone.json").read_text())[0]
 terms={"cv.documentTitle":"Lebenslauf","cv.person.name":title}
 with zipfile.ZipFile(d/"dossier.docx") as z:root=ET.fromstring(z.read("word/document.xml"));text=norm("".join(v.text or "" for v in root.iter(ns+"t")))
 assert all(norm(t) in text for t in terms.values())
 with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
  ims=[Image.open(d/"cv-0.png"),image(pdf[2]),image(docx[2])]
  coords=[box(im,True) for im in ims]
  photo=compare(coords,case,"portrait") if person.get("foto") and all(coords) else {}
  assert bool(photo)==bool(person.get("foto")) and (person.get("foto") or not any(coords)),(case,coords)
  motif={}
  if case!="contact":
   bars=[box(im,False) for im in ims];assert all(bars),(case,bars)
   motif=compare(bars,case,"rounded motif")
  identity=[]
  for key,t in terms.items():
   candidates=[v for v in fields if v["id"]==key]
   # Header can repeat the name; use the main body's lower name.
   f2=max(candidates,key=lambda v:v["y"]);w=[f2["x"],f2["y"]]
   anchor=[0,*w,f2["w"],f2["h"]]
   pdfpos,confidence=register(web_rgb(d/"cv-0.png"),pdf_rgb(pdf[2]),anchor)
   pos=[w,pdfpos,native_anchor(native_index(docx[2]),t,anchor)]
   assert all(pos),(case,key,pos)
   ds={k:math.hypot(pos[j][0]-pos[l][0],pos[j][1]-pos[l][1]) for k,j,l in ((pairs[0],0,1),(pairs[1],0,2),(pairs[2],1,2))}
   assert all(v<=2 for v in ds.values()),(case,key,ds)
   identity.append({"id":key,"pairs":ds})
 reports.append({"case":case,"layout":variant,"photo":photo,"motif":motif,"identity":identity})
assert len(reports)==12
summary={"cases":len(reports),"photos":sum(bool(r["photo"]) for r in reports),"motifs":sum(bool(r["motif"]) for r in reports),"identityFields":sum(len(r["identity"]) for r in reports),"maxIdentityMm":{k:max(i["pairs"][k] for r in reports for i in r["identity"]) for k in pairs},"maxPhotoMm":{k:max(r["photo"][k]["positionMm"] for r in reports if r["photo"]) for k in pairs},"maxMotifMm":{k:max(r["motif"][k]["positionMm"] for r in reports if r["motif"]) for k in pairs},"reports":reports}
a.out.write_text(json.dumps(summary,indent=2)+"\n");print(json.dumps({k:v for k,v in summary.items() if k!="reports"}))
