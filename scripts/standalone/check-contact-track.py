"""Verify the actual four editable personal fields in real browser/Writer PDFs.
Input roots produced by measure-internal-triads.mjs, explicit alignment on/off.
"""
import argparse, concurrent.futures, json, os, subprocess
from pathlib import Path
import fitz

parser=argparse.ArgumentParser()
parser.add_argument("roots",nargs="+",type=Path)
parser.add_argument("--workers",type=int,default=4)
args=parser.parse_args()
fields={"Geburtsdatum":"14.03.2010","Geburtsort":"Bern","Heimatort":"Solothurn","Nationalität":"Schweiz"}
mm=25.4/72
def locate(page):
    words=page.get_text("words")
    result={}
    for label,value in fields.items():
        labels=[w for w in words if w[4].rstrip(":")==label]
        if not labels:continue
        l=labels[0]
        vals=[w for w in words if w[4]==value]
        if not vals:continue
        v=min(vals,key=lambda w:abs(w[1]-l[1])+abs(w[0]-l[0])*.2)
        result[label]=dict(label=[round(x*mm,2) for x in l[:4]],value=[round(x*mm,2) for x in v[:4]])
    return result
def check(case):
    out=case/"writer";out.mkdir(exist_ok=True)
    target=out/"dossier.pdf"
    if not target.exists():
        subprocess.run(["soffice","-env:UserInstallation="+(out/"profile").resolve().as_uri(),"--headless","--convert-to","pdf:writer_pdf_Export","--outdir",str(out.resolve()),str((case/"dossier.docx").resolve())],check=True,capture_output=True,timeout=90,env={**os.environ,"XDG_CACHE_HOME":"/tmp/cvcc-audit-fontcache"})
    result={"id":case.name,"mode":case.parent.parent.name}
    w=json.loads((case/"web.json").read_text())
    p=w["cover"]["pages"]+w["letter"]["pages"]
    result["webPages"]=sum(v["pages"] for v in w.values())
    for fmt,path in [("pdf",case/"dossier.pdf"),("docx",target)]:
        with fitz.open(path) as d:
            result[fmt+"Pages"]=len(d)
            result[fmt]=locate(d[p]) if p<len(d) else {}
    result["allFields"]=all(len(result[k])==4 for k in ["pdf","docx"])
    result["samePages"]=result["webPages"]==result["pdfPages"]==result["docxPages"]
    if result["allFields"]:
        result["xSpread"]={k:round(max(r["value"][0] for r in result[k].values())-min(r["value"][0] for r in result[k].values()),2) for k in ["pdf","docx"]}
        result["maxPositionDeltaMm"]=max(round(((r["value"][0]-result["docx"][l]["value"][0])**2+(r["value"][1]-result["docx"][l]["value"][1])**2)**.5,2) for l,r in result["pdf"].items())
    return result
for root in args.roots:
    cases=sorted(p for p in root.glob("*/*") if (p/"status.json").exists())
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        results=list(pool.map(check,cases))
    (root/"contact-track-score.json").write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print(root,len(results),"all fields:",sum(r["allFields"] for r in results),"same pages:",sum(r["samePages"] for r in results),flush=True)
    print("failures:",[(r["id"],r["allFields"],r["samePages"],r.get("xSpread")) for r in results if not r["allFields"] or not r["samePages"] or ("-on" in root.name and max(r.get("xSpread",{}).values(),default=0)>.5)],flush=True)
