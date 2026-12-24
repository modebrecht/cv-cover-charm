"""Check a free personal composite across real Web, PDF, and editable DOCX outputs."""
import argparse,json,math,unicodedata,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz,cv2,numpy as np
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path);p.add_argument("--reference",type=Path,required=True);p.add_argument("--out",type=Path,required=True)
a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
def norm(s):return "".join(c for c in unicodedata.normalize("NFKC",s).casefold() if c.isalnum())
def box(image):
    arr=np.asarray(image.convert("RGB").resize((630,891)),dtype=np.float32)
    m=(np.linalg.norm(arr-np.array([74,135,180]),axis=2)<18).astype("uint8")
    _,_,stats,_=cv2.connectedComponentsWithStats(m)
    v=[v for v in stats[1:] if v[2]>12 and v[3]>12 and v[4]>100]
    if not v:return None
    return [float(i)/3 for i in max(v,key=lambda i:i[4])[:4]]
def page_image(page):
    pix=page.get_pixmap(matrix=fitz.Matrix(2,2));return Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    case=f.parent.name;r=json.loads(f.read_text())[0];d=f.parent/"standalone/modern"
    pages=[r[k] for k in ("webPages","pdfPages","docxPages")]
    assert len(set(pages))==1 and r["status"]["pdf"]==r["status"]["docx"]=="ok" and not r["status"]["errors"],case
    assert len(r["rows"])==51 and all(isinstance(v[k],(int,float)) and v[k]<=2 for v in r["rows"] for k in pairs),case
    fixture=json.loads((d/"fixture.json").read_text())
    layout=fixture["cv"]["data"]["sectionLayouts"]["person"];page=layout["page"]
    web_fields=json.loads((a.reference/case/"standalone.json").read_text());main_fields=json.loads((a.reference/case/"main.json").read_text())
    assert len(web_fields)==len(main_fields)==pages[0]-2
    fields=[v for v in web_fields[page-1] if v["id"].startswith("cv.person.") or v["id"]=="cv.documentTitle"]
    assert len(fields)>=6
    # Contact chrome can repeat name on page, so verify its presence, not count.
    with zipfile.ZipFile(d/"dossier.docx") as z:root=ET.fromstring(z.read("word/document.xml"))
    frame_count=len(list(root.iter(ns+"framePr")))
    assert frame_count>0,case
    native=["".join(v.text or "" for v in p.iter(ns+"t")) for p in root.iter(ns+"p")]
    with fitz.open(d/"dossier.pdf") as pdf, fitz.open(d/"writer/dossier.pdf") as docx:
        pdf_text=norm(pdf[page+1].get_text());docx_text=norm(docx[page+1].get_text())
        for field in fields:
            t=norm(field["text"])
            assert t in pdf_text and t in docx_text,(case,field["id"],field["text"])
            # Multiple native paragraphs may hold aligned label and value.
            assert t in norm("".join(native)),(case,field["id"])
        hasphoto=bool(fixture["cv"]["data"]["person"].get("foto"))
        expected_photo_page=1 if fixture["cv"]["portableState"]["photoPlacement"]["mode"]=="frei" else page
        photo={}
        for i in range(pages[0]-2):
            coords=[box(Image.open(d/f"cv-{i}.png")),box(page_image(pdf[i+2])),box(page_image(docx[i+2]))]
            if hasphoto and i+1==expected_photo_page:
                assert all(coords),(case,coords)
                photo={"page":i+1,"coords":coords,"mm":{}}
                for k,j,l in ((pairs[0],0,1),(pairs[1],0,2),(pairs[2],1,2)):
                    u,v=coords[j],coords[l]
                    pos=math.hypot(u[0]-v[0],u[1]-v[1]);size=max(abs(u[n]-v[n]) for n in (2,3))
                    assert pos<=2 and size<=2,(case,k,pos,size)
                    photo["mm"][k]={"position":pos,"size":size}
            else:assert not any(coords),(case,i,coords)
    w={x["id"]:x for pg in web_fields for x in pg};m={x["id"]:x for pg in main_fields for x in pg}
    distances={k:math.hypot(w[k]["x"]-m[k]["x"],w[k]["y"]-m[k]["y"]) for k in w.keys()&m.keys() if k.startswith("cv.person.")}
    # Main clamps mirrored boxes to its unmirrored region. Correct Standalone's
    # mirror (requested x=22) is separately checked against the actual x.
    if case=="mirror":assert abs(w["cv.person.name"]["x"]-22)<2,(case,w["cv.person.name"])
    else:assert all(v<=2 for v in distances.values()),(case,distances)
    reports.append({"case":case,"pages":pages,"anchors":len(r["rows"]),"fields":len(fields),"nativeFrames":frame_count,"photo":photo,"mainFieldMm":distances})
assert len(reports)==10
summary={"cases":len(reports),"anchorsPerPair":sum(r["anchors"] for r in reports),"nativeFields":sum(r["fields"] for r in reports),"photos":sum(bool(r["photo"]) for r in reports),"maxPhotoPositionMm":{k:max(r["photo"]["mm"][k]["position"] for r in reports if r["photo"]) for k in pairs},"reports":reports}
a.out.write_text(json.dumps(summary,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="reports"}))
