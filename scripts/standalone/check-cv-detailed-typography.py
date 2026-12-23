"""Check rendered PDF pixels and editable native Word formatting for issue #280.
Requires PyMuPDF, NumPy and LibreOffice (Writer).
"""
import argparse
import subprocess
import os
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import fitz
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument("out",type=Path)
args=parser.parse_args()
root=args.out.resolve()
w="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
colors={"156A39":40,"204099":22,"963312":22}
for template in ["modern","citrus","studio3"]:
    path=root/(template+".docx")
    with ZipFile(path) as zipfile:
        xml=ET.fromstring(zipfile.read("word/document.xml"))
    seen={c:[] for c in colors}
    for r in xml.iter(w+"r"):
        props=r.find(w+"rPr")
        if props is None:continue
        col=props.find(w+"color")
        c=col.get(w+"val") if col is not None else ""
        if c not in seen:continue
        text="".join(t.text or "" for t in r.iter(w+"t"))
        if not text.strip():continue
        assert props.find(w+"sz").get(w+"val")==str(colors[c]),(template,text,c)
        assert props.find(w+"b").get(w+"val")=="0",(template,text,c)
        if c=="156A39":
            assert props.find(w+"rFonts").get(w+"ascii")=="Times New Roman"
            assert props.find(w+"i").get(w+"val")=="1"
            assert props.find(w+"u").get(w+"val")=="single"
        seen[c].append(text)
    assert all(seen.values()),(template,seen)
    writer=root/"writer"
    writer.mkdir(exist_ok=True)
    target=writer/(template+".pdf")
    if not target.exists():
        subprocess.run(["soffice","-env:UserInstallation="+(writer/("profile-"+template)).as_uri(),"--headless","--convert-to","pdf:writer_pdf_Export","--outdir",str(writer),str(path)],check=True,capture_output=True,timeout=90,env={**os.environ,"XDG_CACHE_HOME":str(root/"cache")})
    with fitz.open(root/(template+".pdf")) as pdf,fitz.open(target) as doc:
        assert len(pdf)==len(doc)==3,(template,len(pdf),len(doc))
        raster=pdf[2].get_pixmap(matrix=fitz.Matrix(3,3),alpha=False)
        image=np.frombuffer(raster.samples,np.uint8).reshape(raster.height,raster.width,3).astype("int16")
        counts={c:int((np.max(abs(image-np.array(list(bytes.fromhex(c)))),axis=2)<=8).sum()) for c in colors}
        assert all(n>150 for n in counts.values()),(template,counts)
        printed={c:[] for c in colors}
        for block in doc[2].get_text("dict")["blocks"]:
            for line in block.get("lines",[]):
                for span in line["spans"]:
                    c=f'{span["color"]:06X}'
                    if c in printed and span["text"].strip():
                        assert abs(span["size"]-colors[c]/2)<.1,(template,c,span["size"])
                        printed[c].append(span["text"])
        assert all(printed.values()),(template,printed)
    print(template,"3/3 pages; exact native colors and sizes;",counts,"visible PDF pixels")
