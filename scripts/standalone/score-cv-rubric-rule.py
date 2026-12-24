"""Verify exact authored horizontal strokes in direct PDF and rendered editable
DOCX. Native semantic headings are matched by text, no OCR or image-only DOCX.
Compare the stroke against its heading as well as absolute A4 geometry."""
import sys,json,math,unicodedata,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
import fitz,numpy as np
K=25.4/72
S=12
def norm(s):return ''.join(c for c in unicodedata.normalize("NFKC",s).casefold() if c.isalnum())
def pix(page):
 p=page.get_pixmap(matrix=fitz.Matrix(S*K,S*K),alpha=False)
 return np.frombuffer(p.samples,dtype=np.uint8).reshape(p.height,p.width,3).astype(np.int16)
def magenta(a):
 return (a[:,:,0]-a[:,:,1]>19)&(a[:,:,2]-a[:,:,1]>13)&(a[:,:,0]-a[:,:,2]>6)
def mask_stroke(arr,x,y,w,h):
 # Physical expected band, independent of glyph OCR: a long continuous painted stroke.
 x0=max(0,round((x+.2)*S));x1=min(arr.shape[1],round((x+w-.2)*S))
 y0=max(0,round((y-.25)*S));y1=min(arr.shape[0],round((y+h+.25)*S))
 if x1<=x0 or y1<=y0:return 0.
 return float(magenta(arr[y0:y1,x0:x1]).any(axis=0).mean())
def headings(page):
 result={}
 for b in page.get_text("dict")["blocks"]:
  for l in b.get("lines",[]):
   for s in l["spans"]:
    if s["color"]==0xc0148c:result.setdefault(norm(s["text"]),[]).append(fitz.Rect(s["bbox"]))
 return result
W="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
def native_typography(file):
 with zipfile.ZipFile(file) as z:root=ET.fromstring(z.read("word/document.xml"))
 out={}
 for p in root.iter(W+"p"):
  text="".join(t.text or "" for t in p.iter(W+"t"))
  if not text:continue
  runs=[r for r in p.iter(W+"r") if any(t.text for t in r.iter(W+"t"))]
  props=[]
  for r in runs:
   pr=r.find(W+"rPr")
   if pr is not None:props.append(tuple((c.tag,tuple(sorted(c.attrib.items()))) for c in pr if c.tag in {W+x for x in ("rFonts","sz","b","i","u","caps","spacing","color")}))
  out.setdefault(norm(text),[]).append(tuple(props))
 return out
def strokes(page):
 return [x["rect"] for x in page.get_drawings() if x.get("fill") and all(abs(a-b/255)<.02 for a,b in zip(x["fill"],(192,20,140))) and x["rect"].width*K>=.45 and .08<=x["rect"].height*K<=.85]
results=[]
for root in map(Path,sys.argv[1:]):
 for path in sorted(root.glob("*.json")):
  j=json.loads(path.read_text());
  if "rows" not in j or "template" not in j:continue
  t=j["template"]
  files=[root/f"{t}-full.pdf",root/"writer"/f"{t}-full.pdf",root/f"{t}-none.pdf",root/"writer"/f"{t}-none.pdf"]
  docs=[fitz.open(f) for f in files];images=[[pix(p) for p in d] for d in docs]
  fullType=native_typography(root/f"{t}-full.docx");noneType=native_typography(root/f"{t}-none.docx")
  res={"case":t,"pages":[j.get("webFull",len(docs[0])),*map(len,docs),j.get("webNone",len(docs[2]))],"rows":[]}
  for a in j["rows"]:
   if a["w"]<.5:continue
   page=a["page"]
   if page>=len(docs[1]):continue
   h=headings(docs[1][page]).get(norm(a["text"]),[])
   head=min(h,key=lambda b:abs(b.y0*K-a["headingY"])) if h else None
   ss=strokes(docs[1][page])
   r=min(ss,key=lambda b:(abs(b.x0*K-a["x"])+abs(b.x1*K-a["x"]-a["w"])+abs(b.y0*K-(head.y0*K if head else a["headingY"])))) if ss else None
   row={**a,"sameNativeTypography":bool(fullType.get(norm(a["text"]))) and fullType.get(norm(a["text"]))==noneType.get(norm(a["text"])),"direct":mask_stroke(images[0][page],a["x"],a["y"],a["w"],a["h"]),
        "noneDirect":mask_stroke(images[2][page],a["x"],a["y"],a["w"],a["h"])}
   if head is not None and r is not None:
    x,y,w,hgt=[v*K for v in (r.x0,r.y0,r.width,r.height)]
    row.update(writer={"x":x,"y":y,"w":w,"h":hgt,"visible":mask_stroke(images[1][page],x,y,w,hgt)},
      relativeY=(r.y0-head.y0)*K-(a["y"]-a["headingY"]),absoluteY=y-a["y"],overlapMm=max(0,(head.x1-r.x0)*K),
      noneWriter=not any(abs(q.x0*K-a["x"])<2 and abs(q.x1*K-a["x"]-a["w"])<2 for q in strokes(docs[3][page])))
   res["rows"].append(row)
  for d in docs:d.close()
  results.append(res)
print(json.dumps(results,indent=2))
