"""Page count and semantic text positions from actual single CV PDF / Writer.
Unlike the canonical raster benchmark, these optional witnesses compare native
character positions with the authored Web ranges. Unknowns count as misses.
Usage: python score-cv-page-fit-action.py CASE_DIR [CASE_DIR ...]
Both direct PDFs and Writer-rendered native DOCX PDFs must already exist.
"""
from pathlib import Path
import sys,json,math,unicodedata
import fitz
MM=25.4/72
def norm(s):return ''.join(c for c in unicodedata.normalize("NFKC",s).casefold() if c.isalnum())
def index(page):
 text=[];boxes=[]
 for block in page.get_text("rawdict")["blocks"]:
  for line in block.get("lines",[]):
   for span in line["spans"]:
    for char in span["chars"]:
     t=norm(char["c"]);text.extend(t);boxes.extend([char["bbox"]]*len(t))
 return "".join(text),boxes
def locate(page,text,reference):
 raw,boxes=page;needle=norm(text);start=0;matches=[]
 if not needle:return None
 while (i:=raw.find(needle,start))>=0:
  box=boxes[i];matches.append((box[0]*MM,box[1]*MM));start=i+1
 return min(matches,key=lambda p:math.dist(p,reference)) if matches else None
def score(root):
 reports=[]
 for f in sorted(root.glob("*.pdf")):
  data=json.loads(f.with_suffix(".json").read_text())
  project=data.get("dossier",data);display=data.get("pages",1)
  pdf=fitz.open(f);writer=fitz.open(root/"writer"/f.name)
  assert len(pdf)==len(writer)==display,(f,len(pdf),len(writer),display)
  visible=[norm(" ".join(p.get_text() for p in doc)) for doc in (pdf,writer)]
  for key in ("schule","erfahrung"):
   for entry in project["cv"]["data"][key]:
    for field in ("titel","ort","beschreibung"):
     value=norm(entry.get(field,""))
     if value:assert all(value in t for t in visible),(f,key,field,value)
  rows=[];native=[index(page) for page in writer]
  for a in data.get("anchors",[]):
   reference=(a["x"],a["y"]);p=locate(native[a["page"]],a["text"],reference)
   rows.append({"id":a["id"],"text":a["text"],"page":a["page"],"web":reference,"writer":p,"deltaMm":None if p is None else round(math.dist(reference,p),3)})
  reports.append({"case":f.stem,"pages":[display,len(pdf),len(writer)],"bodyScale":project["cv"]["design"].get("bodyScale",1),"allEntryText":True,
   "semanticWebWriter":{"total":len(rows),"within2mm":sum(r["deltaMm"] is not None and r["deltaMm"]<=2 for r in rows),"unresolved":sum(r["deltaMm"] is None for r in rows),"maxMm":max((r["deltaMm"] for r in rows if r["deltaMm"] is not None),default=None)},"rows":rows})
 return reports
if __name__=="__main__":print(json.dumps([r for d in sys.argv[1:] for r in score(Path(d))],ensure_ascii=False,indent=2))
