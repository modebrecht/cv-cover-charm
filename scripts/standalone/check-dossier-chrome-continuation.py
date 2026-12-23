"""Inspect real PDF and native Word continuation pages (not OCR)."""
import json,sys,math,unicodedata
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import fitz

root=Path(sys.argv[1])
w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
labels=['Lea Müller','Dorfstrasse 12','4535 Hubersdorf','079 123 45 67','lea.mueller@example.ch']
def norm(v):return ''.join(c for c in unicodedata.normalize('NFKC',v).casefold() if c.isalnum())
def story(z,part,first):
    f=f'word/{part}-header'+('-first' if first else '')+'.xml'
    if f not in z.namelist():return ''
    return ' '.join(x.text or '' for x in ET.fromstring(z.read(f)).findall('.//w:t',w))
def pos(p,label,height):
    found=p.search_for(label,clip=fitz.Rect(0,0,p.rect.width,height*72/25.4))
    return None if not found else tuple(v*25.4/72 for v in found[0][:2])
def rgb(p,x,y):
    # Sample a small physical patch; avoids the text foreground pixels.
    k=72/25.4;x*=k;y*=k
    pix=p.get_pixmap(matrix=fitz.Matrix(2,2),clip=fitz.Rect(x,y,x+3*k,y+1*k))
    colors=[pix.pixel(i,j)[:3] for i in range(pix.width) for j in range(pix.height)]
    return max(set(colors), key=colors.count)
def near(a,b,delta=8):return max(abs(x-y) for x,y in zip(a,b))<=delta
report=[]
for path in sorted(root.glob('*.docx')):
    ident=path.stem
    web=json.loads((root/(ident+'-web.json')).read_text())
    pdf=fitz.open(root/(ident+'.pdf'))
    writer=fitz.open(root/'writer'/(ident+'.pdf'))
    record={'case':ident,'pages':[1+sum(len(x) for x in web.values()),len(pdf),len(writer)],'headers':[],'body':[],'issues':[]}
    if len(set(record['pages']))!=1:
        record['issues'].append("page count")
    else:
        state=json.loads((root/(ident+'.json')).read_text())
        page=1
        with ZipFile(path) as z:
            for part in ['letter','cv']:
                options=state['chrome']['shared'] if state['chrome']['sync'] else state['chrome'][part]
                target=options.get('headerBackgroundColor')
                target=tuple(bytes.fromhex(target.lstrip('#'))) if target else None
                for index,ch in enumerate(web[part]):
                    direct,word=pdf[page],writer[page];page+=1
                    expected=ch['text'];height=ch['header']['h'] if ch['header'] else 0
                    first=story(z,part,True)
                    text=first if index==0 and 'word/'+part+'-header-first.xml' in z.namelist() else story(z,part,False)
                    recordHeader={'part':part,'page':index+1,'height':round(height,2),'text':expected,'story':text,'anchors':{},'color':[]}
                    if norm(text)!=norm(expected):record['issues'].append(f"{part} {index+1} native story mismatch")
                    for label in labels:
                        expectedLabel=norm(label) in norm(expected)
                        if expectedLabel:
                            a,b=pos(direct,label,height+3),pos(word,label,height+3)
                            recordHeader['anchors'][label]=None if a is None or b is None else round(math.dist(a,b),3)
                            if a is None or b is None:record['issues'].append(f"{part} {index+1} missing {label}")
                    if target:
                        checks=[(2,bool(height))]
                        if height>8:checks.extend([(height-2,True),(height+2,False)])
                        for y,painted in checks:
                            a,b=rgb(direct,175,y),rgb(word,175,y)
                            # Neither mode may paint the chosen custom RGB beyond the actual header.
                            correct=near(a,target)==painted and near(b,target)==painted
                            recordHeader['color'].append({'y':round(y,2),'pdf':a,'docx':b,'expected':painted,'ok':correct})
                            if not correct:record['issues'].append(f"{part} {index+1} color at {y:.1f} mm")
                    record['headers'].append(recordHeader)
                    bodyLabels=[f"Abschnitt {n}." for n in range(1,18)] if part=='letter' else [f"Praxisstation {n}" for n in range(1,19)]
                    for label in bodyLabels:
                        a,b=direct.search_for(label),word.search_for(label)
                        if bool(a)!=bool(b):record['issues'].append(f"{part} {index+1} membership {label}")
                        if a and b:record['body'].append({'part':part,'page':index+1,'label':label,'mm':round(math.dist(a[0][:2],b[0][:2])*25.4/72,3)})
    report.append(record)
    anchors=[v for h in record['headers'] for v in h['anchors'].values()]
    print(ident,record['pages'],sum(v is not None and v<=2 for v in anchors),'/',len(anchors),'header anchors',len(record['issues']),'issues',record['issues'][:6])
(root/'continuation-proof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
