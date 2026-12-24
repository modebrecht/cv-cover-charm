"""Verify native editable free rubrics, page membership and stock regressions."""
import argparse,json,math,unicodedata,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
import fitz
p=argparse.ArgumentParser();p.add_argument("matrix",type=Path);p.add_argument("--reference",type=Path,required=True);p.add_argument("--stock",type=Path,required=True);p.add_argument("--prior-stock",type=Path,required=True);p.add_argument("--out",type=Path,required=True);a=p.parse_args()
pairs=("web_pdf","web_docx","pdf_docx")
def norm(s):return "".join(unicodedata.normalize("NFKC",s).split()).casefold()
def metrics(rows):return {k:{"pass":sum(isinstance(v[k],(int,float)) and v[k]<=2 for v in rows),"total":len(rows),"maxMm":max(v[k] for v in rows if v[k] is not None)} for k in pairs}
def fields(path):
    pages=json.loads(path.read_text())
    return len(pages),{f["id"].replace("cv.section.person.heading","cv.section.kontakt.heading"):(i+1,f) for i,pg in enumerate(pages) for f in pg}
ns="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
reports=[]
for f in sorted(a.matrix.glob("*/score.json")):
    case=f.parent.name;r=json.loads(f.read_text())[0];d=f.parent/"standalone/modern"
    m=metrics(r["rows"]);pages=[r[k] for k in ("webPages","pdfPages","docxPages")]
    assert len(set(pages))==1 and r["status"]["pdf"]==r["status"]["docx"]=="ok" and not r["status"]["errors"],case
    assert all(v["pass"]==v["total"]==51 for v in m.values()),case
    fixture=json.loads((d/"fixture.json").read_text())
    keys={key:v["page"] for key,v in fixture["cv"]["data"]["sectionLayouts"].items() if v.get("positioning")=="free"}
    actual,stand=fields(a.reference/case/"standalone.json");original,main=fields(a.reference/case/"main.json")
    assert actual==pages[0]-2
    with fitz.open(d/"dossier.pdf") as pdf,fitz.open(d/"writer/dossier.pdf") as docx:
        pdf_pages=[norm(pg.get_text()) for pg in pdf];docx_pages=[norm(pg.get_text()) for pg in docx]
    with zipfile.ZipFile(d/"dossier.docx") as z:root=ET.fromstring(z.read("word/document.xml"))
    native=["".join(v.text or "" for v in p.iter(ns+"t")) for p in root.iter(ns+"p")]
    table_count=len(list(root.iter(ns+"tblpPr")));frame_count=len(list(root.iter(ns+"framePr")))
    assert table_count or frame_count,case
    free=[]
    for key,page in keys.items():
        selected=[(i,v) for field,(i,v) in stand.items() if field=="cv.section."+key+".heading" or field.startswith("cv.entry."+key+":")]
        assert selected and all(i==page for i,v in selected),(case,key)
        for i,v in selected:
            t=norm(v["text"])
            assert t in pdf_pages[page+1] and t in docx_pages[page+1],(case,key,v["text"],i)
            assert any(t in norm(p) for p in native),(case,key,v["text"])
        free.append({"key":key,"cvPage":page,"fields":len(selected)})
    h=[{"id":key,"mainPage":main[key][0],"standalonePage":stand[key][0],"distanceMm":round(math.hypot(main[key][1]["x"]-stand[key][1]["x"],main[key][1]["y"]-stand[key][1]["y"]),3)} for key in sorted(main.keys()&stand.keys()) if key.endswith(".heading")]
    reports.append({"case":case,"pages":pages,"metrics":m,"free":free,"nativePositionedTables":table_count,"nativeFrames":frame_count,"mainCvPages":original,"standaloneCvPages":actual,"mainHeadings":h})
assert len(reports)==16
stock={}
for mode in ("compact","contact"):
    def vals(p):
        return {r["id"]:([r[k] for k in ("webPages","pdfPages","docxPages")],[v["pass"] for v in metrics(r["rows"]).values()]) for r in json.loads(p.read_text())}
    x=vals(a.stock/mode/"score.json");y=vals(a.prior_stock/mode/"score.json")
    assert x==y and len(x)==38,mode
    stock[mode]={"dossiers":len(x),"equalPerTemplate":True,"anchors":dict(zip(pairs,[sum(v[1][i] for v in x.values()) for i in range(3)]))}
summary={"cases":len(reports),"anchorsPerPair":sum(r["metrics"]["web_pdf"]["total"] for r in reports),"freeFields":sum(f["fields"] for r in reports for f in r["free"]),"mainEqualCvPages":sum(r["mainCvPages"]==r["standaloneCvPages"] for r in reports),"mainHeadingPositionsWithin2mm":sum(h["distanceMm"]<=2 for r in reports for h in r["mainHeadings"]),"mainHeadingsTotal":sum(len(r["mainHeadings"]) for r in reports),"stock":stock,"reports":reports}
a.out.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="reports"},ensure_ascii=False))
