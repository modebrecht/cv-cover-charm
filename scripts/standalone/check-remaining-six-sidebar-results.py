"""Verify actual browser exports and original Main geometry for imported Sidebar layouts."""
import argparse, json, math, zipfile, xml.etree.ElementTree as ET
from pathlib import Path
import fitz
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path)
p.add_argument("--templates",default="ribbon,studio2,neon,verlauf,blockig,studio")
p.add_argument("--reference",required=True,type=Path)
p.add_argument("--stock",required=True,type=Path)
p.add_argument("--prior-stock",required=True,type=Path)
p.add_argument("--out",required=True,type=Path)
a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
def metrics(rows):
    return {k:{"pass":sum(isinstance(r[k],(int,float)) and r[k]<=2 for r in rows),"total":len(rows),"maxMm":max(r[k] for r in rows if r[k] is not None)} for k in pairs}
def stock(path):
    return {r["id"]:([r[k] for k in ("webPages","pdfPages","docxPages")],[m["pass"] for m in metrics(r["rows"]).values()]) for r in json.loads(path.read_text())}
def fields(path):
    pages=json.loads(path.read_text())
    return len(pages),{f["id"].replace("cv.section.person.heading","cv.section.kontakt.heading"):(i+1,f) for i,pg in enumerate(pages) for f in pg}
def normalized(s):return "".join(s.split())
def locations(path,terms):
    with fitz.open(path) as doc:return {t:[i+1 for i,pg in enumerate(doc) if normalized(t) in normalized(pg.get_text())] for t in terms}
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    case,variant=f.parent.name.rsplit("-",1)
    for r in json.loads(f.read_text()):
        if r["id"] not in a.templates.split(","):continue
        m=metrics(r["rows"])
        pages=[r[k] for k in ("webPages","pdfPages","docxPages")]
        assert len(set(pages))==1 and r["status"]["pdf"]==r["status"]["docx"]=="ok" and not r["status"]["errors"],f
        assert all(v["pass"]==v["total"]==51 for v in m.values()),f
        dest=f.parent/"standalone"/r["id"]
        fixture=json.loads((dest/"fixture.json").read_text())
        terms=[e["titel"] for e in fixture["cv"]["data"]["erfahrung"]]
        direct=locations(dest/"dossier.pdf",terms);writer=locations(dest/"writer/dossier.pdf",terms)
        assert direct==writer and all(len(v)==1 for v in direct.values()),f
        with zipfile.ZipFile(dest/"dossier.docx") as z:
            root=ET.fromstring(z.read("word/document.xml"))
            ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
            editable=["".join(t.text or "" for t in par.iter(ns+"t")) for par in root.iter(ns+"p")]
        assert all(any(normalized(t) in normalized(para) for para in editable) for t in terms),f
        ref=a.reference/(r["id"]+"-"+variant+"-"+case)
        main_n,main=fields(ref/"main.json");stand_n,stand=fields(ref/"standalone.json")
        safeRail=r["id"] in ("blockig","studio")
        safeRibbon=r["id"]=="ribbon" and case=="half"
        if not safeRail and not safeRibbon:assert main_n==stand_n,f
        headings=[{"id":key,"mainPage":main[key][0],"standalonePage":stand[key][0],"distanceMm":round(math.hypot(main[key][1]["x"]-stand[key][1]["x"],main[key][1]["y"]-stand[key][1]["y"]),3)} for key in sorted(main.keys()&stand.keys()) if key.endswith(".heading")]
        assert len(headings)==8,f
        if not safeRail and not safeRibbon:assert all(h["mainPage"]==h["standalonePage"] for h in headings),f
        reports.append({"template":r["id"],"case":case,"layout":variant,"pages":pages,"all":m,"mainCvPages":main_n,"standaloneCvPages":stand_n,"mainHeadings":headings,"practiceEntries":direct,"safeLegacyRail":safeRail,"safeRibbonHalf":safeRibbon})
assert len(reports)==12*len(a.templates.split(","))
checks={}
for mode in ["compact","contact"]:
    x=stock(a.stock/mode/"score.json");y=stock(a.prior_stock/mode/"score.json")
    assert x==y and len(x)==38,mode
    checks[mode]={"dossiers":len(x),"equalPerTemplate":True,"anchors":dict(zip(pairs,[sum(v[1][i] for v in x.values()) for i in range(3)]))}
summary={"cases":len(reports),"anchorsPerPair":sum(r["all"]["web_pdf"]["total"] for r in reports),"mainHeadingPositionsWithin2mm":sum(h["distanceMm"]<=2 for r in reports for h in r["mainHeadings"]),"mainHeadingsTotal":sum(len(r["mainHeadings"]) for r in reports),"matchingMainPageCounts":sum(r["mainCvPages"]==r["standaloneCvPages"] for r in reports),"safeLegacyRailCases":sum(r["safeLegacyRail"] for r in reports),"safeRibbonHalfCases":sum(r["safeRibbonHalf"] for r in reports),"stock":checks,"reports":reports}
a.out.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="reports"},ensure_ascii=False))
