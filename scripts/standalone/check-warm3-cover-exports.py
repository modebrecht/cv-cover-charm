"""Hidden Warm 3 must retain its original appearance and native editable text."""
import json
import math
import sys
from pathlib import Path
import fitz
from PIL import Image

root=Path(sys.argv[1])
mm=25.4/72
paint=((5,5),(70,10),(180,10),(120,60),(180,50),(5,80),(100,200))
labels=("Lea Müller","Warm 3 Titelblatt Test","Lehrbeginn","Dorfstrasse 12",
        "Zeugnis","14.03.2010","Bewerbung um eine Lehrstelle als","079 123 45 67",
        "KONTAKT","BEILAGEN")

def delta(colors):
    return max(max(c)-min(c) for c in zip(*colors))

for mode in ("photo","none"):
    prefix=f"compare-{mode}"
    runs=[json.loads(line) for line in (root/f"{prefix}.log").read_text().splitlines()]
    assert {r["width"] for r in runs}=={390,1280}
    for run in runs:
        fields=run["main"]
        assert len(fields)==8 and all(fields.values())
        shifts=[abs(a-b) for key,values in fields.items() for a,b in zip(values,run["standalone"][key])]
        assert max(shifts)<=2,shifts
        with Image.open(root/f'{prefix}-main-{run["width"]}-sheet.png') as a, Image.open(root/f'{prefix}-standalone-{run["width"]}-sheet.png') as b:
            samples=[delta([im.convert("RGB").getpixel((round(im.width*x/210),round(im.height*y/297)))
                            for im in (a,b)]) for x,y in paint]
        assert max(samples)<=3,samples
        print(mode,run["width"],"8/8 frames",round(max(shifts),2),"RGB",max(samples))
    name=f"warm3-{mode}"
    with (fitz.open(root/f"{name}-print.pdf") as web,
          fitz.open(root/f"{name}.pdf") as direct,
          fitz.open(root/"render"/f"{name}.pdf") as docx,
          fitz.open(root/"reopened"/f"{name}.pdf") as reopened):
        assert all(len(d)==3 for d in (web,direct,docx,reopened))
        assert docx[0].get_text("words")==reopened[0].get_text("words")
        shifts={}
        for label in labels+ (("LM",) if mode=="none" else ()):
            a,b=[d[0].search_for(label) for d in (web,docx)]
            assert len(a)==len(b)==1,(label,a,b)
            shifts[label]=math.dist(a[0].tl,b[0].tl)*mm
        assert max(shifts.values())<=2,shifts
        assert all(bool(d[0].search_for("LM"))==(mode=="none") for d in (web,docx))
        if mode=="photo": assert docx[0].get_image_info()
        pixmaps=[d[0].get_pixmap() for d in (web,direct,docx,reopened)]
        samples=[delta([p.pixel(round(x/mm),round(y/mm)) for p in pixmaps]) for x,y in paint]
        assert max(samples)<=10,samples
        print(mode,len(shifts),"native anchors <=2mm max",round(max(shifts.values()),2),"RGB",max(samples),"3 pages after save/reopen")
