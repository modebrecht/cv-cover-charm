"""Verify the actual Main Edel Dark title page and static native export."""
import json
import math
import sys
from pathlib import Path
import fitz
from PIL import Image

root=Path(sys.argv[1])
mm=25.4/72
paint=((5,5),(22,43),(181,35),(45,110),(152,199),(190,237),(37,214),(8,280))
labels=("LEA MÜLLER","Edel Dark Titelblatt Test","Lehrbeginn","Dorfstrasse 12","Zeugnis","14.03.2010",
        "Bewerbung um eine Lehrstelle als","079 123 45 67","KONTAKT","BEILAGEN",
        "Bewerbungsdossier","15.11.2026")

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
                assert max(samples)<=12,samples
            print(d.name,mode,width,"8/8 frames",round(max(deltas),2),"RGB",max(samples))

        name=f"edelDark-{mode}"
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
            pixmaps=[doc[0].get_pixmap(matrix=fitz.Matrix(3,3)) for doc in (web,direct,docx,reopened)]
            samples=[color_delta([pix.pixel(round(x*3/mm),round(y*3/mm)) for pix in pixmaps]) for x,y in paint]
            # The 0.4px inner Main frame is antialiased differently in
            # the native PDF render; compare its sample with the same
            # tolerance used by the other editorial frame template.
            assert max(samples)<=2,samples
            # Verify both hairlines survive PDF and the editable DOCX roundtrip.
            for y in (12,15):
                for pix in pixmaps:
                    rows=range(round((y-.5)*3/mm),round((y+.5)*3/mm))
                    highlights=[(pix.pixel(round(100*3/mm),j),j) for j in rows]
                    color,row=max(highlights)
                    assert color[0]>35 and color[0]>color[2],(y,color)
                    assert abs(row*mm/3-y)<.5,(y,row*mm/3)
            print(d.name,mode,len(offsets),"anchors <=2 mm",round(max(offsets.values()),2),"RGB",max(samples),"3 pages after save/reopen")
