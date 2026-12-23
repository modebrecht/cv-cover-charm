"""Verify the actual Main Rahmen title page and static native export."""
import json
import math
import sys
from pathlib import Path
import fitz
from PIL import Image

root=Path(sys.argv[1])
mm=25.4/72
paint=((5,5),(50,100),(110,200),(185,270))
rails=((14.325,30,True),(195.675,30,True),(22,14.325,False),(22,282.675,False))
ink=(74,78,105)

def check_rails(pixel,width,height,tolerance=75):
    # Subpixel antialiasing of the thin 0.65 mm rails differs by rasterizer.
    # Search the perpendicular 0.8 mm cross-section for the darkest pixel.
    for x,y,vertical in rails:
        scale=width/210 if vertical else height/297
        pos=x*width/210 if vertical else y*height/297
        colors=[pixel(i,int(y*height/297)) if vertical else pixel(int(x*width/210),i)
                for i in range(round(pos-.65*scale),round(pos+.65*scale)+1)]
        assert min(max(abs(a-b) for a,b in zip(c,ink)) for c in colors)<=tolerance,colors
labels=("Lea Müller","Rahmen Titelblatt Test","Lehrbeginn","Dorfstrasse 12","Zeugnis","14.03.2010",
        "Bewerbung um eine Lehrstelle als","079 123 45 67","KONTAKT","BEILAGEN",
        "Motivationsschreiben","15.11.2026")

def color_delta(colors):
    return max(max(channel)-min(channel) for channel in zip(*colors))

for d in (root,root/"times"):
    for mode in ("photo","none"):
        prefix=f"compare-{mode}"
        runs=[json.loads(line) for line in (d/f"{prefix}.log").read_text().splitlines()]
        assert {r["width"] for r in runs}=={390,1280}
        for run in runs:
            width=run["width"]
            fields=run["main"]
            assert len(fields)==8 and all(fields.values())
            deltas=[abs(a-b) for key,values in fields.items() for a,b in zip(values,run["standalone"][key])]
            assert max(deltas)<=2,deltas
            with (Image.open(d/f"{prefix}-main-{width}-sheet.png") as a,
                  Image.open(d/f"{prefix}-standalone-{width}-sheet.png") as b):
                samples=[color_delta([im.convert("RGB").getpixel((int(im.width*x/210),int(im.height*y/297)))
                                      for im in (a,b)]) for x,y in paint]
                assert max(samples)<=3,samples
                for im in (a,b):
                    rgb=im.convert("RGB")
                    check_rails(lambda x,y:rgb.getpixel((x,y)),rgb.width,rgb.height)
            print(d.name,mode,width,"8/8 frames",round(max(deltas),2),"RGB",max(samples))

        name=f"pastell-{mode}"
        with (fitz.open(d/f"{name}-print.pdf") as web,
              fitz.open(d/f"{name}.pdf") as direct,
              fitz.open(d/"render"/f"{name}.pdf") as docx,
              fitz.open(d/"reopened"/f"{name}.pdf") as reopened):
            assert all(len(doc)==3 for doc in (web,direct,docx,reopened))
            assert docx[0].get_text("words")==reopened[0].get_text("words")
            offsets={}
            for label in (*labels,"LM") if mode=="none" else labels:
                a,b=[doc[0].search_for(label) for doc in (web,docx)]
                assert len(a)==len(b)==1,(label,a,b)
                offsets[label]=math.dist(a[0].tl,b[0].tl)*mm
            assert max(offsets.values())<=2,offsets
            assert all(bool(doc[0].search_for("LM"))==(mode=="none") for doc in (web,docx))
            pixmaps=[doc[0].get_pixmap(matrix=fitz.Matrix(8,8)) for doc in (web,direct,docx,reopened)]
            samples=[color_delta([pix.pixel(round(x*8/mm),round(y*8/mm)) for pix in pixmaps]) for x,y in paint]
            assert max(samples)<=3,samples
            for pix in pixmaps:
                check_rails(pix.pixel,pix.width,pix.height,12)
            print(d.name,mode,len(offsets),"anchors <=2 mm",round(max(offsets.values()),2),"RGB",max(samples),"3 pages after save/reopen")
