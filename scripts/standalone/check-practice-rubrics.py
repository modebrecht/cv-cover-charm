"""Check exact practice rubric word starts in real native Writer and PDF outputs."""
import argparse,json,sys
from pathlib import Path
import fitz
p=argparse.ArgumentParser()
p.add_argument("matrix",type=Path)
p.add_argument("--output",type=Path)
p.add_argument("--tolerance",type=float,default=1)
a=p.parse_args()
results=[]
def rubric(p):
    with fitz.open(p) as doc:
        matches=[]
        for index,page in enumerate(doc):
            for block in page.get_text("blocks"):
                if "schnuppertage" not in block[4].casefold():continue
                for word in page.get_text("words"):
                    if word[4].casefold()!="schnuppertage":continue
                    texts=[x for x in page.get_text("words") if x[4].casefold() in ("praktika","&","schnuppertage") and abs(x[1]-word[1])<2]
                    if len(texts)==3 and [x[4].casefold() for x in texts]==["praktika","&","schnuppertage"]:
                        matches.append((index,texts))
                if matches:break
        if len(matches)!=1:raise ValueError(f"Expected one unambiguous heading, got {len(matches)}: {p}")
        index,texts=matches[0]
        return len(doc),index,texts
for candidate in sorted(a.matrix.glob("*/standalone/*/dossier.docx")):
    d=candidate.parent
    pdf,word=d/"dossier.pdf",d/"writer"/"dossier.pdf"
    if not pdf.exists() or not word.exists():
        results.append({"fixture":str(d.relative_to(a.matrix)),"missing":True});continue
    try:
        pp,pi,pw=rubric(pdf)
        wp,wi,ww=rubric(word)
        starts=[round((b[0]-a[0])*25.4/72,3) for a,b in zip(pw,ww)]
        end=round((ww[-1][2]-pw[-1][2])*25.4/72,3)
        ok=pp==wp and pi==wi and max(map(abs,starts))<=a.tolerance
        results.append({"fixture":str(d.relative_to(a.matrix)),"pages":[pp,wp],"rubricPage":[pi+1,wi+1],"wordDxMm":starts,"endDxMm":end,"pass":ok})
    except ValueError as error:results.append({"fixture":str(d.relative_to(a.matrix)),"error":str(error)})
passed=sum(r.get("pass",False) for r in results)
print(f"{passed}/{len(results)} rubric headings all word origins within {a.tolerance:g} mm and same page counts")
for r in results:
    if not r.get("pass"):print(r)
if a.output:a.output.write_text(json.dumps(results,indent=2)+"\n")
sys.exit(0 if passed==len(results) and results else 1)
