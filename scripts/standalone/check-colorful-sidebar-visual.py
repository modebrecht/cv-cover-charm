"""Physical A4 verification of identity-card decoration and optional portrait."""
import argparse,json,math
from pathlib import Path
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument("matrix",type=Path);p.add_argument("--out",type=Path,required=True);p.add_argument("--expect",type=int,default=12);a=p.parse_args()
def rgb(im):return np.asarray(im.convert("RGB").resize((840,1188)),dtype=np.float32)
def box(im,col,tol,valid):
 arr=rgb(im);m=(np.linalg.norm(arr-np.array(col),axis=2)<tol).astype("uint8")
 _,_,stats,_=cv2.connectedComponentsWithStats(m);v=[v for v in stats[1:] if valid(*v)]
 return [float(i)/4 for i in max(v,key=lambda i:i[4])[:4]] if v else None
def render(pg):
 pix=pg.get_pixmap(matrix=fitz.Matrix(2,2));return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
def compare(coords,case,label):
 out={}
 for k,j,l in (("web_pdf",0,1),("web_docx",0,2),("pdf_docx",1,2)):
  u,v=coords[j],coords[l];pos=math.hypot(u[0]-v[0],u[1]-v[1]);size=max(abs(u[n]-v[n]) for n in (2,3));assert pos<=2 and size<=2,(case,label,k,pos,size)
  out[k]={"positionMm":pos,"sizeMm":size}
 return out
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
 d=f.parent/"standalone/colorful";fixture=json.loads((d/"fixture.json").read_text());case=f.parent.name
 person=fixture["cv"]["data"]["person"]
 with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
  ims=[Image.open(d/"cv-0.png").convert("RGB"),render(pdf[2]),render(docx[2])]
  rail=fixture["cv"]["design"]["colors"].get("secondary","#111111");rgb_rail=[int(rail[i:i+2],16) for i in (1,3,5)]
  bars=[box(im,rgb_rail,15,lambda x,y,w,h,area:5<=w<=13 and 65<=h<=200 and area>400 and y<400) for im in ims]
  assert all(bars),(case,bars);card=compare(bars,case,"identity-card")
  photos=[box(im,[74,135,180],18,lambda x,y,w,h,area:w>16 and h>16 and area>100) for im in ims]
  photo=compare(photos,case,"photo") if person.get("foto") and all(photos) else {}
  assert bool(photo)==bool(person.get("foto")) and (person.get("foto") or not any(photos)),(case,photos)
 reports.append({"case":case,"card":card,"barCoordinates":bars,"photo":photo,"photoCoordinates":photos})
assert len(reports)==a.expect
pairs=("web_pdf","web_docx","pdf_docx")
summary={"cases":len(reports),"photos":sum(bool(r["photo"]) for r in reports),"maxCardPositionMm":{k:max(r["card"][k]["positionMm"] for r in reports) for k in pairs},"maxPhotoPositionMm":{k:max(r["photo"][k]["positionMm"] for r in reports if r["photo"]) for k in pairs},"reports":reports}
a.out.write_text(json.dumps(summary,indent=2)+"\n");print(json.dumps({k:v for k,v in summary.items() if k!="reports"}))
