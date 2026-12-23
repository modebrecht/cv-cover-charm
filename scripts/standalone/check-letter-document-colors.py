"""Check physical paper and body ink in generated PDF and native Writer pages."""
from pathlib import Path
import argparse,json
import fitz,numpy as np
p=argparse.ArgumentParser();p.add_argument("root",type=Path);p.add_argument("--expect",type=int,default=38);args=p.parse_args()
colors=["F7EFD8","134B64"];rows=[]
for case in sorted((args.root/"standalone").iterdir()):
    if not case.is_dir():continue
    if not (case/"writer/dossier.pdf").exists():continue
    web=json.loads((case/"web.json").read_text());start=web["cover"]["pages"]
    row={"template":case.name}
    for variant,path in [("pdf",case/"dossier.pdf"),("docx",case/"writer/dossier.pdf")]:
        with fitz.open(path) as d:
            assert len(d)==sum(v["pages"] for v in web.values()),(case.name,variant,len(d))
            letter=d[start];pix=letter.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
            im=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,3).astype("int16")
            counts={c:int((np.max(abs(im-np.array(list(bytes.fromhex(c)))),axis=2)<=12).sum()) for c in colors}
            row[variant]={"pixels":counts}
            if variant=="docx":
                seen=set()
                for b in letter.get_text("dict")["blocks"]:
                    for line in b.get("lines",[]):
                        for span in line["spans"]:
                            if span["text"].strip():seen.add(f'{span["color"]:06X}')
                row[variant]["nativeInk"]=colors[1] in seen
    rows.append(row)
assert len(rows)==args.expect,(len(rows),args.expect)
(args.root/"letter-color-proof.json").write_text(json.dumps(rows,indent=2))
for row in rows:
    if any(v["pixels"][colors[0]]<100 or v["pixels"][colors[1]]<100 or v.get("nativeInk",True)==False for k,v in row.items() if k!="template"):print("CHECK",row)
print(f"{len(rows)} exported letter pages evaluated")
