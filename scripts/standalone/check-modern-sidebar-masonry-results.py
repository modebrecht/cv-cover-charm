"""Check actual editable Modern Sidebar Masonry and the unchanged stock matrix."""
import argparse, json, math, zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path)
p.add_argument("--reference",type=Path,required=True)
p.add_argument("--stock",type=Path,required=True)
p.add_argument("--prior-stock",type=Path,required=True)
p.add_argument("--out",type=Path,required=True)
a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
def norm(s):return "".join(s.split())
def tally(rows):return {k:{"pass":sum(isinstance(r[k],(int,float)) and r[k]<=2 for r in rows),"total":len(rows),"maxMm":max(r[k] for r in rows if r[k] is not None)} for k in pairs}
def page_terms(path,terms):
    with fitz.open(path) as doc:
        texts=[norm(pg.get_text()) for pg in doc]
    return {t:[i+1 for i,v in enumerate(texts) if norm(t) in v] for t in terms}
def fields(path):
    pages=json.loads(path.read_text())
    return len(pages),{f["id"].replace("cv.section.person.heading","cv.section.kontakt.heading"):(i+1,f) for i,pg in enumerate(pages) for f in pg}
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    case=f.parent.name
    r=json.loads(f.read_text())[0];assert r["id"]=="modern"
    metrics=tally(r["rows"]);pages=[r[k] for k in ("webPages","pdfPages","docxPages")]
    assert len(set(pages))==1 and r["status"]["pdf"]==r["status"]["docx"]=="ok" and not r["status"]["errors"],case
    assert all(v["pass"]==v["total"]==51 for v in metrics.values()),case
    d=f.parent/"standalone/modern"
    fixture=json.loads((d/"fixture.json").read_text())["cv"]["data"]
    terms=[v["titel"] for v in fixture["erfahrung"]]+fixture["hobbys"]+fixture["staerken"]
    # The terms intentionally include one ordinary hobby repeated in the long
    # synthetic rows; all unique additional labels still must have identical
    # page membership and remain editable native characters.
    direct=page_terms(d/"dossier.pdf",terms);writer=page_terms(d/"writer/dossier.pdf",terms)
    assert direct==writer and all(v for v in direct.values()),(case,direct,writer)
    with zipfile.ZipFile(d/"dossier.docx") as z:
        root=ET.fromstring(z.read("word/document.xml"))
    ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    editable=["".join(t.text or "" for t in par.iter(ns+"t")) for par in root.iter(ns+"p")]
    assert all(any(norm(t) in norm(x) for x in editable) for t in terms),case
    main_n,main=fields(a.reference/case/"main.json");stand_n,stand=fields(a.reference/case/"standalone.json")
    headings=[{"id":key,"mainPage":main[key][0],"standalonePage":stand[key][0],"distanceMm":round(math.hypot(main[key][1]["x"]-stand[key][1]["x"],main[key][1]["y"]-stand[key][1]["y"]),3)} for key in sorted(main.keys()&stand.keys()) if key.endswith(".heading")]
    assert len(headings)==8,case
    assert stand_n==pages[0]-2,case
    reports.append({"case":case,"pages":pages,"metrics":metrics,"editableTerms":direct,"mainCvPages":main_n,"standaloneCvPages":stand_n,"mainHeadings":headings})
assert len(reports)==13
stock={}
for mode in ("compact","contact"):
    def vals(p):
        return {r["id"]:([r[k] for k in ("webPages","pdfPages","docxPages")],[v["pass"] for v in tally(r["rows"]).values()]) for r in json.loads(p.read_text())}
    x=vals(a.stock/mode/"score.json");y=vals(a.prior_stock/mode/"score.json")
    assert x==y and len(x)==38,mode
    stock[mode]={"dossiers":len(x),"equalPerTemplate":True,"anchors":dict(zip(pairs,[sum(v[1][i] for v in x.values()) for i in range(3)]))}
summary={"cases":len(reports),"anchorsPerPair":sum(r["metrics"]["web_pdf"]["total"] for r in reports),"mainEqualCvPages":sum(r["mainCvPages"]==r["standaloneCvPages"] for r in reports),"mainHeadingPositionsWithin2mm":sum(h["distanceMm"]<=2 for r in reports for h in r["mainHeadings"]),"mainHeadingsTotal":sum(len(r["mainHeadings"]) for r in reports),"stock":stock,"reports":reports}
a.out.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="reports"},ensure_ascii=False))
