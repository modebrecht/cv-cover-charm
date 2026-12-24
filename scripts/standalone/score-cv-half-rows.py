"""Native editable CV position witness for actual half-row exports.
The standard triad scorer remains independent; these are custom-layout tests."""
import sys,json,math,unicodedata
from pathlib import Path
import fitz
K=25.4/72
def norm(s):return ''.join(c for c in unicodedata.normalize("NFKC",s).casefold() if c.isalnum())
def native_index(page):
 text=[];boxes=[]
 for b in page.get_text("rawdict")["blocks"]:
  for l in b.get("lines",[]):
   for s in l["spans"]:
    for c in s["chars"]:
     n=norm(c["c"]);text.extend(n);boxes.extend([c["bbox"]]*len(n))
 return "".join(text),boxes
results=[]
for root in map(Path,sys.argv[1:]):
 for f in sorted(root.glob("*.json")):
  j=json.loads(f.read_text());t=j["template"]
  d=fitz.open(root/"writer"/f"{t}.pdf");p=fitz.open(root/f"{t}.pdf")
  idx=[native_index(page) for page in d];rows=[]
  for a in j.get("anchors",[]):
   key=norm(a["text"]);hits=[]
   if a["page"]<len(idx):
    txt,boxes=idx[a["page"]];start=0
    while (i:=txt.find(key,start))>=0:
     if key: hits.append([boxes[i][0]*K,boxes[i][1]*K])
     start=i+max(1,len(key))
   target=min(hits,key=lambda r:math.dist(r,(a["x"],a["y"]))) if hits else None
   rows.append({**a,"writer":target,"distance":math.dist(target,(a["x"],a["y"])) if target else None})
  results.append({"case":t,"pages":[j.get("pages"),len(p),len(d)],"rows":rows})
  d.close();p.close()
print(json.dumps(results,indent=2))
