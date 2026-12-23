"""Verify actual page margins, text membership and native section boundaries.
Not the canonical raster-anchor triad scorer; PDF text layers are used here.
"""
import json, math, re, sys
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import fitz

root=Path(sys.argv[1])
w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
k=25.4/72
def numbered(page,part):
    pat=r'Abschnitt \d+\.' if part=='letter' else r'Praxisstation \d+'
    return re.findall(pat, page.get_text())
def pos(page,label):
    # Numbered practice labels must not match the prefix of a larger number.
    tokens=label.split()
    words=page.get_text('words')
    if len(tokens)>1:
        for i in range(len(words)-len(tokens)+1):
            row=words[i:i+len(tokens)]
            if [x[4] for x in row]==tokens and len({tuple(x[5:7]) for x in row})==1:
                return [row[0][0]*k,row[0][1]*k]
    found=page.search_for(label)
    return [v*k for v in found[0][:2]] if found else None

report=[]
for docx in sorted(root.glob('*.docx')):
    ident=docx.stem
    web=json.loads((root/(ident+'-web.json')).read_text())
    state=json.loads((root/(ident+'.json')).read_text())
    pdf=fitz.open(root/(ident+'.pdf')); word=fitz.open(root/'writer'/(ident+'.pdf'))
    record={'case':ident,'pageCounts':[1+sum(map(len,web.values())),len(pdf),len(word)],
            'savedMargins':state.get('pageMargins',{}),'regions':web,'sections':[],'bodyAnchors':[],'issues':[]}
    with ZipFile(docx) as z:
        xml=ET.fromstring(z.read('word/document.xml'))
        for section in xml.findall('.//w:sectPr',w):
            margin=section.find('w:pgMar',w)
            record['sections'].append({a.split('}')[-1]:round(int(v)*25.4/1440,3) for a,v in margin.attrib.items()})
    if len(set(record['pageCounts']))!=1:
        record['issues'].append('Page count mismatch')
    else:
        page=1
        for part in ['letter','cv']:
            for n,region in enumerate(web[part]):
                a,b=pdf[page],word[page];page+=1
                expected=numbered(a,part);actual=numbered(b,part)
                if expected!=actual:record['issues'].append(f'{part} {n+1} membership: {expected} != {actual}')
                for label in expected:
                    x,y=pos(a,label),pos(b,label)
                    if x is None or y is None:
                        record['issues'].append(f'Missing {label} on {part} {n+1}');continue
                    record['bodyAnchors'].append({'part':part,'page':n+1,'label':label,'pdf':x,'docx':y,'dx':round(y[0]-x[0],3),'dy':round(y[1]-x[1],3),'distance':round(math.dist(x,y),3)})
    report.append(record)
    print(ident,record['pageCounts'],len(record['bodyAnchors']),'body anchors',len(record['issues']),'issues',record['issues'][:3])
(root/'page-margin-proof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
