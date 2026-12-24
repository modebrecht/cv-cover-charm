"""Physically compare the dark rail and portrait on the real A4 outputs."""
import argparse,json,math,unicodedata,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument("matrix",type=Path);p.add_argument("--out",type=Path,required=True);a=p.parse_args()
def box(im):
 arr=np.asarray(im.convert("RGB").resize((630,891)),dtype=np.float32)
 m=(np.linalg.norm(arr-np.array([74,135,180]),axis=2)<18).astype("uint8")
 _,_,stats,_=cv2.connectedComponentsWithStats(m)
 v=[v for v in stats[1:] if v[2]>12 and v[3]>12 and v[4]>100]
 return [float(i)/3 for i in max(v,key=lambda i:i[4])[:4]] if v else None
def render(pg):
 pix=pg.get_pixmap(matrix=fitz.Matrix(2,2));return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
def norm(s):return "".join(c for c in unicodedata.normalize("NFKC",s).casefold() if c.isalnum())
ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
 d=f.parent/"standalone/terracotta";fixture=json.loads((d/"fixture.json").read_text());case=f.parent.name
 x=200 if fixture["cv"]["portableState"]["mirrored"] else 10
 person=fixture["cv"]["data"]["person"];terms=[person[k] for k in ("adresse","plzOrt","telefon","email","geburtsdatum")]
 with zipfile.ZipFile(d/"dossier.docx") as z:
  root=ET.fromstring(z.read("word/document.xml"));native=norm("".join(t.text or "" for t in root.iter(ns+"t")))
 assert all(norm(v) in native for v in terms),case
 with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
  assert all(norm(v) in norm(pdf[2].get_text()) and norm(v) in norm(docx[2].get_text()) for v in terms),case
  ims=[Image.open(d/"cv-0.png").convert("RGB"),render(pdf[2]),render(docx[2])]
  samples=[im.getpixel((round(im.width*x/210),round(im.height*260/297))) for im in ims]
  assert all(max(abs(int(c)-27) for c in rgb)<=1 for rgb in samples),(case,samples)
  coords=[box(im) for im in ims];photo={}
  if person.get("foto"):
   assert all(coords),(case,coords)
   for k,j,l in (("web_pdf",0,1),("web_docx",0,2),("pdf_docx",1,2)):
    u,v=coords[j],coords[l];pos=math.hypot(u[0]-v[0],u[1]-v[1]);size=max(abs(u[n]-v[n]) for n in (2,3));assert pos<=2 and size<=2,(case,k,pos,size)
    photo[k]={"positionMm":pos,"sizeMm":size}
  else:assert not any(coords),(case,coords)
 reports.append({"case":case,"contactFields":len(terms),"railRGB":samples,"photo":photo,"coords":coords})
assert len(reports)==12
summary={"cases":len(reports),"contactFields":sum(r["contactFields"] for r in reports),"photos":sum(bool(r["photo"]) for r in reports),"maxPhotoPositionMm":{k:max(r["photo"][k]["positionMm"] for r in reports if r["photo"]) for k in ("web_pdf","web_docx","pdf_docx")},"reports":reports}
a.out.write_text(json.dumps(summary,indent=2)+"\n");print(json.dumps({k:v for k,v in summary.items() if k!="reports"}))
