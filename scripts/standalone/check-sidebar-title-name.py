"""Independently measure actual PDF/Word document-title and body-name positions."""
import argparse,json,math,zipfile,unicodedata
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument("matrix",type=Path);p.add_argument("--reference",type=Path,required=True);p.add_argument("--out",type=Path,required=True);p.add_argument("--templates",required=True);a=p.parse_args()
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
 case,variant=f.parent.name.rsplit("-",1)
 for template in a.templates.split(","):
  d=f.parent/"standalone"/template
  person=json.loads((d/"fixture.json").read_text())["cv"]["data"]["person"]
  title=person["vorname"]+" "+person["nachname"]
  fields=json.loads((a.reference/f"{template}-{variant}-{case}"/"standalone.json").read_text())[0]
  with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
   for key,t in {"cv.documentTitle":"Lebenslauf","cv.person.name":title}.items():
    f2=max([v for v in fields if v["id"]==key],key=lambda v:v["y"]);w=[f2["x"],f2["y"]]
    anchor=[0,*w,f2["w"],f2["h"]]
    pos=[w,register(web_rgb(d/"cv-0.png"),pdf_rgb(pdf[2]),anchor)[0],native_anchor(native_index(docx[2]),t,anchor)]
    assert all(pos),(template,case,variant,key,pos)
    ds={k:math.dist(pos[j],pos[l]) for k,j,l in ((pairs[0],0,1),(pairs[1],0,2),(pairs[2],1,2))}
    reports.append({"template":template,"case":case,"layout":variant,"id":key,"pairs":ds})
    assert max(ds.values())<=2,(template,case,variant,key,ds)
a.out.write_text(json.dumps(reports,indent=2)+"\n")
print("count",len(reports),"max",max(v for r in reports for v in r["pairs"].values()))
