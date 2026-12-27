"""Compare the editable DOCX and actual standalone PDF for issue #263.

First run test-letter-native-wrap.mjs, render dossier.docx through
LibreOffice Writer into <output>/writer/dossier.pdf, then run this checker.
Actual Microsoft Word Desktop remains separately testable; no simulated
font or synthetic line-break score can pass this checker.
"""
from pathlib import Path
import json, sys, zipfile
from xml.etree import ElementTree as ET
import fitz

directory=Path(sys.argv[1])
fixture=json.loads((directory/"fixture.json").read_text())
body=fixture["letter"]["data"]["text"]
paragraphs=[t for t in body.split("\n\n") if t]
w={"w":"http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
with zipfile.ZipFile(directory/"dossier.docx") as z:
    root=ET.fromstring(z.read("word/document.xml"))
for line in paragraphs:
    matches=[p for p in root.findall(".//w:p",w)
             if "".join(n.text or "" for n in p.findall(".//w:t",w))==line]
    assert len(matches)==1, f"Missing or duplicated editable paragraph: {line}"
    assert not matches[0].findall(".//w:br",w), "No inserted manual line breaks"
reference=fitz.open(directory/"dossier.pdf")
actual=fitz.open(directory/"writer"/"dossier.pdf")
assert len(reference)==len(actual)==3

def letter_words(pdf):
    content=[];active=False
    for x in pdf[1].get_text("words"):
        if x[4]=="Während":active=True
        if active and x[4] in ("Freundliche","Beilagen"):active=False
        if active:content.append(x)
    return content
a,b=map(letter_words,(reference,actual))
assert len(a)==len(b)==98
assert [x[4] for x in a]==[x[4] for x in b]
# Compare baseline by glyph-box bottom, since PDF's searchable layer and the
# native Writer glyph boxes have different top extents despite aligned ink.
factor=25.4/72
dx=[abs(x[0]-y[0])*factor for x,y in zip(a,b)]
dy=[abs(x[3]-y[3])*factor for x,y in zip(a,b)]
assert max(dx)<=1, f"Horizontal word drift {max(dx):.3f}mm"
assert max(dy)<=1, f"Different vertical word baseline {max(dy):.3f}mm"
print(f"PASS: {len(a)} native words; max X {max(dx):.3f}mm, max baseline Y {max(dy):.3f}mm; all source paragraphs editable and complete.")
