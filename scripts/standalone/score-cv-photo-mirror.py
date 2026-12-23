"""Score the synthetic four-colour photo in all 38 mirrored Classic dossiers.
Use measure-internal-triads.mjs and score-internal-triads.py first.
Usage: score-cv-photo-mirror.py <triad result directory>
The fixture source colors must be #DC2145 #1090E7 #19B854 #FCE02C.
"""
import sys,numpy as np,fitz,cv2,json
from PIL import Image
from pathlib import Path
root=Path(sys.argv[1]); colors=np.array([[220,33,69],[16,144,231],[25,184,84],[252,224,44]])
cv2.setNumThreads(1)
def bbox(a,expected=None):
  width=a.shape[1]; k=210/width; a=a[:int(width*135/210),:,:3].astype(np.int16)
  # Find largest region of each saturated quadrant. Use all selected quadrant
  # components, not a single blob separated by anti-aliased seams.
  bounds=[]
  for c in colors:
    mask=(np.max(np.abs(a-c),axis=2)<=18).astype(np.uint8)
    if expected:
      x0,y0,x1,y1=expected
      mask[:max(0,int((y0-7)/k))]=0;mask[int((y1+7)/k):]=0
      mask[:,:max(0,int((x0-7)/k))]=0;mask[:,int((x1+7)/k):]=0
    _,_,stats,_=cv2.connectedComponentsWithStats(mask)
    if len(stats)<2:continue
    x,y,w,h,area=max(stats[1:],key=lambda s:s[4])
    if area>100:bounds.append((x,y,x+w,y+h))
  if len(bounds)<3:return None
  return [round(float(v)*k,2) for v in [min(b[0] for b in bounds),min(b[1] for b in bounds),max(b[2] for b in bounds),max(b[3] for b in bounds)]]
def pdf(path):
  d=fitz.open(path); p=d[2]; px=p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False); return np.frombuffer(px.samples,dtype=np.uint8).reshape(px.height,px.width,3)
rows=[]
for p in sorted((root/'standalone').iterdir()):
  try:
    # Yellow is sensitive to page decorations; derive expected area with first 3 quadrants (all full arm bounds).
    w=bbox(np.asarray(Image.open(p/'cv-0.png')))
    v=bbox(pdf(p/'dossier.pdf'),w); d=bbox(pdf(p/'writer/dossier.pdf'),w)
    delta=lambda a,b:round(max(abs(x-y) for x,y in zip(a,b)),2) if a and b else None
    row=dict(id=p.name,web=w,pdf=v,docx=d,web_pdf=delta(w,v),web_docx=delta(w,d));rows.append(row)
    print(row)
  except Exception as e:print(p.name,repr(e))
Path(str(root)+'-photos.json').write_text(json.dumps(rows,indent=2))

assert len(rows)==38 and all(row["web_pdf"] is not None and row["web_docx"] is not None and max(row["web_pdf"],row["web_docx"])<=2 for row in rows), "Mirrored photo geometry acceptance failed"
