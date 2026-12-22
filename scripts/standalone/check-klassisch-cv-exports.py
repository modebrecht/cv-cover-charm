"""Verify the Main comparison and browser-created editable Editorial dossiers."""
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
paint=((5,5),(60,5),(110,5),(170,5),(205,25),(5,40),(6,100),(195,100),
       (205,200),(195,280),(5,275),(105,294))
def rgb(im,x,y):
    return im.convert("RGB").getpixel((round(im.width*x/210),round(im.height*y/297)))

for mode in ("contact","compact"):
    rows=[json.loads(line) for line in (root/f"compare-{mode}.log").read_text().splitlines() if line.startswith("{")]
    assert len(rows)==2
    delta=[math.dist(row["main"][key],row["standalone"][key]) for row in rows for key in row["main"]]
    assert len(delta)==14 and max(delta)<=2
    print(mode,"Main-Web",len(delta),max(delta))
    for width in (390,1280):
        with Image.open(root/f"{mode}-main-1280-sheet.png") as a, Image.open(root/f"{mode}-standalone-{width}-sheet.png") as b:
            for x,y in paint:
                p,q=rgb(a,x,y),rgb(b,x,y)
                assert max(abs(u-v) for u,v in zip(p,q))<=18,(mode,x,y,p,q)
    for case,n in (("standard",3),("long",4)):
        name=f"klassisch-{mode}-{case}"
        with fitz.open(root/f"{name}-print.pdf") as web, fitz.open(root/f"{name}.pdf") as pdf, fitz.open(root/"render"/f"{name}.pdf") as doc, fitz.open(root/"reopened"/f"{name}.pdf") as saved:
            assert len(web)==len(pdf)==len(doc)==len(saved)==n
            normalize=lambda s:s.replace("• ","").replace("\uf0b7","")
            for a,b in zip(doc,saved):
                assert normalize(a.get_text())==normalize(b.get_text()),name
            if case=="long":
                for pages in (web[1:-1],doc[2:],saved[2:]):
                    for i in range(1,15):
                        assert sum(len(p.search_for(f"Praxisstation {i:02}")) for p in pages)==1
            else:
                delta=[]
                for label in labels:
                    a=web[1].search_for(label); b=doc[2].search_for(label)
                    assert a and b,(name,label)
                    delta.append(math.dist(a[0].tl,b[0].tl)*mm)
                print(name,"Web-DOCX",len(delta),max(delta))
                assert max(delta)<=2,dict(zip(labels,delta))
                for page in (pdf[2],doc[2],saved[2]):
                    a=web[1].get_pixmap(matrix=fitz.Matrix(2,2))
                    b=page.get_pixmap(matrix=fitz.Matrix(2,2))
                    for x,y in paint:
                        coord=(round(2*x/mm),round(2*y/mm))
                        p,q=a.pixel(*coord),b.pixel(*coord)
                        assert max(abs(u-v) for u,v in zip(p,q))<=18,(name,x,y,p,q)
            print(name,n,"pages; editable save/reopen PASS")
