"""Measure actual portrait position, white paper rail and header/footer palette on all three outputs."""
import argparse,json,math
from pathlib import Path
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path);p.add_argument("--out",required=True,type=Path)
a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
def render(pg):
    pix=pg.get_pixmap(matrix=fitz.Matrix(2,2))
    return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
def resize(im):return np.asarray(im.convert("RGB").resize((840,1188)),dtype=np.float32)
def photo(arr):
    mask=(np.linalg.norm(arr-np.array([74,135,180]),axis=2)<18).astype("uint8")
    _,_,stats,_=cv2.connectedComponentsWithStats(mask)
    found=[v for v in stats[1:] if v[2]>16 and v[3]>16 and v[4]>100]
    return [float(i)/4 for i in max(found,key=lambda i:i[4])[:4]] if found else None
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    for template in ("horizon","orbit","diagonal","sunrise"):
        d=f.parent/"standalone"/template
        j=json.loads((d/"fixture.json").read_text())
        with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
            images=[resize(Image.open(d/"cv-0.png")),resize(render(pdf[2])),resize(render(docx[2]))]
        coords=[photo(im) for im in images];has_photo=bool(j["cv"]["data"]["person"]["foto"])
        assert all(v is not None for v in coords)==has_photo and (has_photo or not any(coords)),(f,template,coords)
        measurements={}
        # Empty white rail and compact bands, sampled independently of any text.
        for k,i,l in zip(pairs,(0,0,1),(1,2,2)):
            p1,p2=coords[i],coords[l]
            distance=math.hypot(p1[0]-p2[0],p1[1]-p2[1]) if has_photo else None
            size=max(abs(p1[n]-p2[n]) for n in (2,3)) if has_photo else None
            if has_photo:assert distance<=2 and size<=2,(f,template,k,distance,size)
            samples={}
            for name,x,y in (("rail-left",3,180),("rail-right",205,180),("header",100,3),("header-edge",205,3),("footer",100,295)):
                values=[im[y*4,x*4] for im in images]
                delta=float(np.linalg.norm(values[i]-values[l]))
                if name.startswith("rail"):
                    rail= "rail-right" if j["cv"]["portableState"].get("mirrored") else "rail-left"
                    expected=[243,243,244] if template!="orbit" and name==rail else [255,255,255]
                    assert all(np.linalg.norm(v-np.array(expected))<=6 for v in values),(f,template,name,values,expected)
                assert delta<=24,(f,template,name,delta,values)
                samples[name]=delta
            measurements[k]={"photoPositionMm":distance,"photoSizeMm":size,"colorDifference":samples}
        reports.append({"case":f.parent.name,"template":template,"photoCoordinates":coords,"pairs":measurements})
assert len(reports)==48
summary={"cases":len(reports),"photos":sum(bool(r["photoCoordinates"][0]) for r in reports),"maxPhotoPositionMm":{k:max(r["pairs"][k]["photoPositionMm"] for r in reports if r["photoCoordinates"][0]) for k in pairs},"reports":reports}
a.out.write_text(json.dumps(summary,indent=2)+"\n")
print({k:v for k,v in summary.items() if k!="reports"})
