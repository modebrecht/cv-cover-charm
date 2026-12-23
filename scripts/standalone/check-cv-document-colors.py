"""Validate all four independent CV colours in actual exported A4 pages.
Run after measure-internal-triads / score-internal-triads so Writer PDFs exist.
"""
import argparse
import json
from pathlib import Path
import fitz
import numpy as np

parser=argparse.ArgumentParser()
parser.add_argument("root",type=Path,help="Triad output directory, containing standalone/<template>")
parser.add_argument("--expect",type=int,default=38)
args=parser.parse_args()
colors=["F7EFD8","134B64","6B5530","893443"]
rows=[]
for case in sorted((args.root/"standalone").iterdir()):
    if not case.is_dir():continue
    proof={"template":case.name}
    for variant,path in [("pdf",case/"dossier.pdf"),("docx",case/"writer/dossier.pdf")]:
        with fitz.open(path) as d:
            web=json.loads((case/"web.json").read_text())
            start=web["cover"]["pages"]+web["letter"]["pages"]
            assert len(d)==sum(p["pages"] for p in web.values())
            cv=d[start]
            pix=cv.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
            im=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,3).astype("int16")
            counts={c:int((np.max(abs(im-np.array(list(bytes.fromhex(c)))),axis=2)<=12).sum()) for c in colors}
            assert all(v>100 for v in counts.values()),(case.name,variant,counts)
            result={"pages":len(d),"pixels":counts}
            if variant=="docx":
                seen=set()
                for b in cv.get_text("dict")["blocks"]:
                    for l in b.get("lines",[]):
                        for s in l["spans"]:
                            if s["text"].strip():seen.add(f'{s["color"]:06X}')
                roles=sorted(seen.intersection(colors[1:]))
                assert len(roles)==3,(case.name,roles)
                result["nativeRoles"]=roles
            proof[variant]=result
    rows.append(proof)
assert len(rows)==args.expect,(len(rows),args.expect)
(args.root/"color-proof.json").write_text(json.dumps(rows,indent=2))
print(f"PASS {len(rows)}/{args.expect}: four physical PDF and Writer colours; three native text roles; matching pages")
