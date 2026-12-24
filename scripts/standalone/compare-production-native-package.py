"""Compare semantic XML, relationships, media and page-paint ZIP entries; timestamps in docProps are excluded."""
import sys,json,zipfile,hashlib
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
reports=[]
for f in sorted(out.glob('*/*/dossier.docx')):
 case,t=f.parent.parent.name,f.parent.name
 src=root/case/'standalone'/t/'dossier.docx'
 with zipfile.ZipFile(f) as a,zipfile.ZipFile(src) as b:
  x={n:hashlib.sha256(a.read(n)).hexdigest() for n in a.namelist() if not n.startswith("docProps/")}
  y={n:hashlib.sha256(b.read(n)).hexdigest() for n in b.namelist() if not n.startswith("docProps/")}
 diff=[k for k in x.keys()|y.keys() if x.get(k)!=y.get(k)]
 reports.append({"case":case,"template":t,"sameContent":not diff,"differences":diff})
 if diff:print(case,t,diff)
print("equal",sum(r['sameContent'] for r in reports),"/",len(reports))
Path(sys.argv[3]).write_text(json.dumps(reports,indent=2)+"\n")
