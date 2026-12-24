"""Check the synthetic portrait's physical position, not just text anchors."""
import argparse,json,math
from pathlib import Path
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path)
p.add_argument("--out",type=Path,required=True)
p.add_argument("--expect",type=int,required=True)
a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
def box(im):
    arr=np.asarray(im.convert("RGB").resize((630,891)),dtype=np.float32)
    mask=(np.linalg.norm(arr-np.array([74,135,180]),axis=2)<18).astype("uint8")
    n,_,st,_=cv2.connectedComponentsWithStats(mask)
    valid=[v for v in st[1:] if v[2]>12 and v[3]>12 and v[4]>100]
    assert valid,"synthetic portrait's blue patch missing"
    x,y,w,h,area=max(valid,key=lambda v:v[4])
    return [float(v)/3 for v in (x,y,w,h)]
def pdf_image(path):
    with fitz.open(path) as d:
        pix=d[2].get_pixmap(matrix=fitz.Matrix(2,2))
        return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    for x in json.loads(f.read_text()):
        assert x["webPages"]==x["pdfPages"]==x["docxPages"] and x["status"]["pdf"]==x["status"]["docx"]=="ok",f
        assert all(r[k] is not None and r[k]<=2 for r in x["rows"] for k in pairs),f
        d=f.parent/"standalone"/x["id"]
        web=box(Image.open(d/"cv-0.png"));pdf=box(pdf_image(d/"dossier.pdf"));word=box(pdf_image(d/"writer"/"dossier.pdf"))
        comparisons={k:{"positionMm":math.hypot(i[0]-j[0],i[1]-j[1]),"sizeMm":max(abs(i[n]-j[n]) for n in (2,3))} for k,i,j in (("web_pdf",web,pdf),("web_docx",web,word),("pdf_docx",pdf,word))}
        assert all(v["positionMm"]<=2 and v["sizeMm"]<=2 for v in comparisons.values()),(f,x["id"],comparisons)
        reports.append({"case":f.parent.name,"id":x["id"],"pages":x["webPages"],"web":web,"pdf":pdf,"docx":word,"pairs":comparisons,"textAnchors":len(x["rows"])})
assert len(reports)==a.expect,len(reports)
s={"cases":len(reports),"anchorsPerPair":sum(r["textAnchors"] for r in reports),"maxPhotoPositionMm":{k:max(r["pairs"][k]["positionMm"] for r in reports) for k in pairs},"reports":reports}
a.out.write_text(json.dumps(s,indent=2)+"\n")
print(json.dumps({k:v for k,v in s.items() if k!="reports"}))
