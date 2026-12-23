"""Verify every exported reference DOCX has no leading paragraph-border bars.
Use the measured run directory (e.g. rubrics-full-compact)."""
import argparse,json,zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
parser=argparse.ArgumentParser()
parser.add_argument("root",type=Path)
parser.add_argument("--expect",type=int,default=38)
args=parser.parse_args()
NS={"w":"http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
files=sorted(args.root.glob("standalone/*/dossier.docx"))
assert len(files)==args.expect,(len(files),args.expect)
for f in files:
    with zipfile.ZipFile(f) as z:
        root=ET.fromstring(z.read("word/document.xml"))
        assert not root.findall(".//w:pPr/w:pBdr/w:left",NS),f
        assert not root.findall(".//w:pPr/w:pBdr/w:start",NS),f
    print(f.parent.name+": no leading paragraph border")
