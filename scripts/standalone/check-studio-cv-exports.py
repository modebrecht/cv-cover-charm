"""Verify Studio Classic Web, PDF, native editable DOCX and page counts."""
from collections import Counter
from pathlib import Path
import json
import math
import sys
import fitz
from PIL import Image

root=Path(sys.argv[1])
mm=25.4/72
labels=("14.03.2010","Familie","Schulbildung","Sekundarschule, Niveau A",
        "Praktika & Schnuppertage","Sprachen","Muttersprache","Hobbys & Interessen",
        "Referenzen","Herr Thomas Weber","079 555 12 34")
paint=((5,5),(60,5),(110,5),(170,5),(205,25),(205,5),(5,40),(6,100),
       (195,100),(205,200),(195,280),(5,275),(8,296))


def rgb(im,x,y):
    return im.convert("RGB").getpixel((round(im.width*x/210),round(im.height*y/297)))


def normalized(doc):
    return Counter(" ".join(p.get_text().replace("•","").replace("\uf0b7","") for p in doc).split())


def distances(a,b):
    return [math.dist(a.search_for(label)[0].tl,b.search_for(label)[0].tl)*mm for label in labels]


for folder in (root,):
    for mode in ("contact","compact"):
        prefix=f"compare-{mode}"
        rows=[json.loads(line) for line in (folder/f"{prefix}.log").read_text().splitlines() if line.startswith("{")]
        assert {row["width"] for row in rows}=={390,1280}
        delta=[math.dist(row["main"][key],row["standalone"][key]) for row in rows for key in row["main"]]
        assert len(delta)==14 and max(delta)<=2
        samples=[]
        for width in (390,1280):
            with Image.open(folder/f"{prefix}-main-1280-sheet.png") as a, Image.open(folder/f"{prefix}-standalone-{width}-sheet.png") as b:
                samples.extend(max(abs(u-v) for u,v in zip(rgb(a,x,y),rgb(b,x,y))) for x,y in paint)
        assert max(samples)<=7,samples
        print(folder.name,mode,"Main-Web",len(delta),round(max(delta),2),"RGB",max(samples))
        for suffix,n in (("",3),("-long",4)):
            name=f"studio-{mode}{suffix}"
            with (fitz.open(folder/f"{name}-print.pdf") as web,
                  fitz.open(folder/f"{name}.pdf") as pdf,
                  fitz.open(folder/"render"/f"{name}.pdf") as doc,
                  fitz.open(folder/"reopened"/f"{name}.pdf") as saved):
                assert len(web)==len(pdf)==len(doc)==len(saved)==n
                assert normalized(doc)==normalized(saved),name
                if suffix:
                    for pages in (web[1:-1],doc[2:],saved[2:]):
                        for i in range(1,15):
                            assert sum(len(p.search_for(f"Praxisstation {i:02}")) for p in pages)==1
                else:
                    delta=distances(web[1],doc[2])
                    assert max(delta)<=2,dict(zip(labels,delta))
                    pixmaps=[p.get_pixmap(matrix=fitz.Matrix(2,2)) for p in (web[1],pdf[2],doc[2],saved[2])]
                    samples=[]
                    for x,y in paint:
                        coord=(round(2*x/mm),round(2*y/mm))
                        samples.append(max(max(channel)-min(channel) for channel in zip(*(p.pixel(*coord) for p in pixmaps))))
                    assert max(samples)<=7,samples
                    print(name,"Web-DOCX",len(delta),round(max(delta),2),"RGB",max(samples))
                print(name,n,"pages; editable save/reopen PASS")

# A non-monochrome saved palette verifies the dynamic rail, not just an
# invisible same-colour motif on a legacy dossier with missing colours.
def accent_bounds(sample, count=594):
    points=[i*297/count for i in range(count) if (lambda c: 65<c[0]<115 and 65<c[1]<115 and 40<c[2]<85)(sample(i*297/count))]
    assert points, "Missing tinted Studio accent"
    return min(points),max(points)

for mode in ("contact","compact"):
    name=f"custom-{mode}"
    with Image.open(root/f"{name}-main-1280-sheet.png") as main:
        expected=accent_bounds(lambda y:rgb(main,5,y))
        for width in (390,1280):
            with Image.open(root/f"{name}-standalone-{width}-sheet.png") as static:
                got=accent_bounds(lambda y:rgb(static,5,y))
                assert max(abs(a-b) for a,b in zip(expected,got))<=2,(mode,width,expected,got)
    with (fitz.open(root/f"{name}-print.pdf") as web,
          fitz.open(root/f"{name}.pdf") as pdf,
          fitz.open(root/"render"/f"{name}.pdf") as doc,
          fitz.open(root/"reopened"/f"{name}.pdf") as saved):
        assert len(web)==len(pdf)==len(doc)==len(saved)==3
        assert normalized(doc)==normalized(saved)
        delta=distances(web[1],doc[2])
        assert max(delta)<=2,dict(zip(labels,delta))
        for p in (web[1],pdf[2],doc[2],saved[2]):
            pix=p.get_pixmap(matrix=fitz.Matrix(3,3))
            got=accent_bounds(lambda y:pix.pixel(round(5*3/mm),round(y*3/mm)))
            assert max(abs(a-b) for a,b in zip(expected,got))<=2,(mode,expected,got)
    print(name,"dynamic contact rail <=2 mm; native anchors",len(delta),round(max(delta),2))
