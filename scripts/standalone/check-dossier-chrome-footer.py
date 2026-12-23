"""Actual Web/PDF/native Word footer text, page placement and physical paint."""
import json,sys,math,unicodedata,re
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import fitz
root=Path(sys.argv[1])
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def near(a,b,delta=9):return max(abs(x-y) for x,y in zip(a,b))<=delta
def rgb(p,x,y):
    k=72/25.4;x*=k;y*=k
    pix=p.get_pixmap(matrix=fitz.Matrix(1,1),clip=fitz.Rect(x,y,x+3*k,y+1*k))
    colors=[pix.pixel(i,j)[:3] for i in range(pix.width) for j in range(pix.height)]
    return max(set(colors), key=colors.count)
def pos(p,label,top):
    hits=p.search_for(label,clip=fitz.Rect(0,top*72/25.4,p.rect.width,p.rect.height))
    return None if not hits else tuple(x*25.4/72 for x in hits[0][:2])
def footer_text(p,top):
    return p.get_text(clip=fitz.Rect(0,top*72/25.4,p.rect.width,p.rect.height))
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if c.isalnum())
report=[]
for path in sorted(root.glob('*.docx')):
    ident=path.stem
    web=json.loads((root/(ident+'-web.json')).read_text())
    state=json.loads((root/(ident+'.json')).read_text())
    direct=fitz.open(root/(ident+'.pdf'))
    writer=fitz.open(root/'writer'/(ident+'.pdf'))
    record={'case':ident,'pages':[1+sum(len(v) for v in web.values()),len(direct),len(writer)],'footers':[],'issues':[]}
    # Native body XML must not contain footer-only attachment entries, and actual
    # footer text remains Word paragraphs, not artwork or screenshots.
    with ZipFile(path) as z:
        xml=ET.fromstring(z.read("word/document.xml"))
        nativeBody=" ".join(t.text or "" for t in xml.findall(".//w:t",ns))
        footers=" ".join(" ".join(t.text or "" for t in ET.fromstring(z.read(name)).findall(".//w:t",ns))
          for name in z.namelist() if name.startswith("word/letter-footer") and name.endswith(".xml"))
        o=state['chrome']['shared'] if state['chrome']['sync'] else state['chrome']['letter']
        if o['footerMode']=='details':
            for t in ['Zeugnis der Sekundarschule','Schnupperbericht Informatik']:
                if t in nativeBody or t not in footers:record['issues'].append("native footer ownership "+t)
    if len(set(record['pages']))!=1:record['issues'].append("page count")
    else:
        page=1
        for part in ["letter","cv"]:
            o=state['chrome']['shared'] if state['chrome']['sync'] else state['chrome'][part]
            for i,item in enumerate(web[part]):
                p,q=direct[page],writer[page];page+=1
                footer=item['footer']
                height=footer['h'] if footer else 0
                top=297-height
                row={'part':part,'page':i+1,'height':round(height,2),'fields':[],'colors':[]}
                # Validate actual printed text for HTML footer and Word.
                for field in item['fields']:
                    label=field['text'];a,b=pos(p,label,top-1.5),pos(q,label,top-1.5)
                    # Long inline strings can be multiple lines; verify each
                    # attachment label separately if the entire line search fails.
                    labels=[label] if a and b else [s.strip() for s in label.split(" · ")]
                    for l in labels:
                        x,y=pos(p,l,top-1.5),pos(q,l,top-1.5)
                        mm=None if not x or not y else round(math.dist(x,y),3)
                        row['fields'].append({'label':l,'mm':mm})
                        if mm is None or mm>2:record['issues'].append(f"{part} {i+1} footer {l}: {mm}")
                if part=='letter' and o['footerMode']=='details':
                    for label in ['Zeugnis der Sekundarschule','Schnupperbericht Informatik']:
                        final=i==len(web[part])-1
                        if bool(p.search_for(label))!=final or bool(q.search_for(label))!=final:record['issues'].append(f"{part} {i+1} wrong-page attachment {label}")
                if o.get('footerBackgroundColor'):
                    # Explicit paint samples, edge and interior; no OCR.
                    custom=tuple(bytes.fromhex(o['footerBackgroundColor'].lstrip('#')))
                    for x,y in [(10,top+1),(200,top+1),(10,295),(200,295)] if height>2 else [(10,295),(200,295)]:
                        a,b=rgb(p,x,y),rgb(q,x,y);ok=near(a,b) if height>2 else not near(b,custom)
                        row['colors'].append({'x':x,'y':round(y,2),'pdf':a,'docx':b,'ok':ok})
                        if not ok:record['issues'].append(f"{part} {i+1} paint ({x},{y:.1f})")
                # Body entries must not spill into a reserved footer.
                labels=[f"Abschnitt {n}." for n in range(1,18)] if part=="letter" else [f"Praxisstation {n}" for n in range(1,13)]
                for label in labels:
                    a,b=p.search_for(label),q.search_for(label)
                    if bool(re.search(re.escape(label)+r"(?![0-9])",p.get_text()))!=bool(re.search(re.escape(label)+r"(?![0-9])",q.get_text())):record['issues'].append(f"{part} {i+1} membership {label}")
                    if height and any(r.y1*25.4/72>top+0.5 for r in a+b):record['issues'].append(f"{part} {i+1} overlap {label}")
                record['footers'].append(row)
    report.append(record)
    anchors=[v['mm'] for row in record['footers'] for v in row['fields']]
    colors=[c['ok'] for row in record['footers'] for c in row['colors']]
    print(ident,record['pages'],sum(v is not None and v<=2 for v in anchors),'/',len(anchors),'footer anchors',sum(colors),'/',len(colors),'paint',record['issues'][:8])
(root/'footer-proof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
