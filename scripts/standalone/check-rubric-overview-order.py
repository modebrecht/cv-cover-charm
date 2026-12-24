"""Verify actual PDF/Writer-PDF rubric order and physical page ownership."""
import argparse
from pathlib import Path
import pymupdf as fitz

parser=argparse.ArgumentParser()
parser.add_argument("pdfs", type=Path)
parser.add_argument("writer_pdfs", type=Path)
args=parser.parse_args()

def get(path):
    doc=fitz.open(path); order={}
    for i,page in enumerate(doc):
        if i<2: continue # Dossier export is cover, letter, CV.
        for line in [line for block in page.get_text("dict")["blocks"] if "lines" in block for line in block["lines"]]:
            text="".join(span["text"] for span in line["spans"]).strip()
            if text.upper() in ["FAMILIE","SCHULBILDUNG","PRAKTIKA & SCHNUPPERTAGE"] or text.startswith("Geburtsdatum"):
                order[text.upper().split(":")[0]]=(i,round(line["bbox"][1]*25.4/72,2))
    return len(doc),order

files=list(sorted(args.pdfs.glob("*.pdf")))
assert files
for file in files:
    a,b=get(file),get(args.writer_pdfs/file.name)
    assert a[0]==b[0],(file,a,b)
    assert len(a[1])==4 and set(a[1])==set(b[1]),(file,a,b)
    for key in a[1]:
        assert a[1][key][0]==b[1][key][0],(file,key,a,b)
    assert sorted(a[1],key=a[1].get)==sorted(b[1],key=b[1].get),(file,a,b)
    print(file.name,a[0],b[0],"rubric page and order OK")
