"""Semantic acceptance for the Modern Sidebar half-row export matrix."""
import argparse, json, math, zipfile, re, xml.etree.ElementTree as ET
from pathlib import Path
import fitz

parser=argparse.ArgumentParser()
parser.add_argument("matrix",type=Path)
parser.add_argument("--reference",type=Path,required=True)
parser.add_argument("--stock",type=Path,required=True)
parser.add_argument("--prior-stock",type=Path,required=True)
parser.add_argument("--out",type=Path,required=True)
args=parser.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
reports=[]
def text_pages(path):
    with fitz.open(path) as d:return [p.get_text() for p in d]
def paragraph_text(path):
    with zipfile.ZipFile(path) as z:
        root=ET.fromstring(z.read("word/document.xml"))
        return ["".join(n.text or "" for n in p.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))
                for p in root.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p")]
def metrics(x):
    return {k:{"pass":sum(a[k] is not None and a[k]<=2 for a in x),"total":len(x),
               "maxMm":max((a[k] for a in x if a[k] is not None),default=0)} for k in pairs}
def stock_signature(path):
    return {r["id"]:{"pages":[r["webPages"],r["pdfPages"],r["docxPages"]],
                      "anchors":[sum(a[k] is not None and a[k]<=2 for a in r["rows"]) for k in pairs]} for r in json.loads(path.read_text())}
for case in sorted(args.matrix.iterdir()):
    if not case.is_dir():continue
    r=json.loads((case/"score.json").read_text())[0]
    pages=[r["webPages"],r["pdfPages"],r["docxPages"]]
    assert len(set(pages))==1 and r["status"]["pdf"]==r["status"]["docx"]=="ok",case
    totals=metrics(r["rows"]);assert len(r["rows"])==51 and all(v["pass"]==51 for v in totals.values()),case
    d=case/"standalone"/"modern"
    fixture=json.loads((d/"fixture.json").read_text())
    xml=paragraph_text(d/"dossier.docx");reader=text_pages(d/"dossier.pdf");writer=text_pages(d/"writer"/"dossier.pdf")
    expected=[e["titel"] for e in fixture["cv"]["data"]["erfahrung"] if e["id"].startswith("qa-practice-")]
    locations={}
    for title in expected:
        a=[i for i,s in enumerate(reader) if title in " ".join(s.split())]
        b=[i for i,s in enumerate(writer) if title in " ".join(s.split())]
        assert a==b and len(a)==1 and any(title in s for s in xml),(case,title,a,b)
        locations[title]=a[0]
    refs=[]
    for version in ["main","standalone"]:
        p=json.loads((args.reference/case.name/(version+".json")).read_text())
        refs.append((len(p),{("cv.section.kontakt.heading" if a["id"]=="cv.section.person.heading" else a["id"]):(i,a) for i,pg in enumerate(p) for a in pg if a["id"].endswith(".heading")}))
    (main_n,main),(stand_n,stand)=refs
    assert main_n==stand_n and set(main)==set(stand),(case,main_n,stand_n)
    differences=[{"id":k,"mainPage":main[k][0]+1,"standalonePage":stand[k][0]+1,
        "distanceMm":round(math.hypot(main[k][1]["x"]-stand[k][1]["x"],main[k][1]["y"]-stand[k][1]["y"]),3)} for k in sorted(main)]
    # The original Main overlaps the two long school/practice headings in a
    # 22.65 mm rail; the safer wrapped Standalone output may move Stärken.
    if case.name!="side-school":assert all(d["mainPage"]==d["standalonePage"] for d in differences),case
    reports.append({"case":case.name,"pages":pages,"all":totals,
        "cv":metrics([a for a in r["rows"] if a["part"]=="cv"]),
        "nativeAdditionalPracticePages":locations,"mainCvPages":main_n,"standaloneCvPages":stand_n,
        "mainRubrics":differences})
assert len(reports)==23,len(reports)
stock={}
for name in ["compact","contact"]:
    a=stock_signature(args.prior_stock/name/"score.json");b=stock_signature(args.stock/name/"score.json")
    assert a==b and len(b)==38,name
    stock[name]={"equalPerTemplate":True,"dossiers":38,"anchors":dict(zip(pairs,[sum(r["anchors"][i] for r in b.values()) for i in range(3)]))}
summary={"cases":len(reports),"allAnchorsPerPair":sum(r["all"]["web_pdf"]["total"] for r in reports),
 "cvAnchorsPerPair":sum(r["cv"]["web_pdf"]["total"] for r in reports),
 "additionalPracticeEntries":sum(len(r["nativeAdditionalPracticePages"]) for r in reports),
 "mainRubricPagesEqual":sum(d["mainPage"]==d["standalonePage"] for r in reports for d in r["mainRubrics"]),
 "mainRubricTotal":sum(len(r["mainRubrics"]) for r in reports),
 "stock":stock,"reports":reports}
args.out.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="reports"},ensure_ascii=False))
