"""38-template chrome details acceptance with exact text and physical line samples."""
import json,math,sys,re
from pathlib import Path
from zipfile import ZipFile
import fitz
root=Path(sys.argv[1]);k=72/25.4
def pos(p,text,top,bottom):
    hits=p.search_for(text,clip=fitz.Rect(0,top*k,p.rect.width,bottom*k))
    return tuple(v/k for v in hits[0][:2]) if hits else None
def sample(p,x,y):
    pix=p.get_pixmap(matrix=fitz.Matrix(2,2),clip=fitz.Rect(x*k,y*k,(x+.5)*k,(y+.25)*k))
    colors=[pix.pixel(i,j)[:3] for i in range(pix.width) for j in range(pix.height)]
    return max(set(colors),key=colors.count)
report=[]
for d in sorted((root/'standalone').iterdir()):
    if not (d/'writer/dossier.pdf').exists():continue
    web=json.loads((d/'web.json').read_text());f=json.loads((d/'fixture.json').read_text())
    a=fitz.open(d/'dossier.pdf');b=fitz.open(d/'writer/dossier.pdf')
    r={'template':d.name,'pages':[sum(v['pages'] for v in web.values()),len(a),len(b)],'anchors':[],'edges':[],'issues':[]}
    if len(set(r['pages']))!=1:r['issues'].append('page count')
    else:
        n=web['cover']['pages']
        for part in ('letter','cv'):
            s=f[part]['design']['chromeContent']
            for i in range(web[part]['pages']):
                contact=['Lea Müller'] if part=='cv' and d.name=='terracotta' else ['Lea Müller','Dorfstrasse 12','4535 Hubersdorf','079 123 45 67','lea.mueller@example.ch']
                for area,top,bottom,labels in [('header',0,42,[s['headerTitle'],s['headerText'],*contact]),('footer',287,297,[s['footerTitle'],s['footerText']])]:
                    for label in labels:
                        p,q=pos(a[n],label,top,bottom),pos(b[n],label,top,bottom)
                        mm=math.dist(p,q) if p and q else None
                        r['anchors'].append({'page':n+1,'area':area,'label':label,'pdf':p,'docx':q,'mm':mm})
                        if mm is None or mm>2:r['issues'].append(f'{n+1} {area} {label}: {mm}')
                    y=41.2 if area=='header' else 287.8
                    for x in (8,104,198):
                        p,q=sample(a[n],x,y),sample(b[n],x,y)
                        ok=all(max(abs(a-b) for a,b in zip(v,(160,67,23)))<=15 for v in (p,q));r['edges'].append({'page':n+1,'area':area,'x':x,'y':y,'pdf':p,'docx':q,'ok':ok})
                        if not ok:r['issues'].append(f'{n+1} {area} edge {x}: {p} {q}')
                n+=1
    with ZipFile(d/'dossier.docx') as z:
        xml=' '.join(z.read(n).decode() for n in z.namelist() if n.startswith(('word/letter-header','word/letter-footer','word/cv-header','word/cv-footer')) and n.endswith('.xml'))
        if 'Times New Roman' not in xml:r['issues'].append('Times native font absent')
        if '<w:pgBorders' in z.read('word/document.xml').decode():r['issues'].append('wrong page-wide border')
    report.append(r)
    print(d.name,r['pages'],sum(x['mm'] is not None and x['mm']<=2 for x in r['anchors']),'/',len(r['anchors']),sum(x['ok'] for x in r['edges']),'/',len(r['edges']),r['issues'][:6])
(root/'chrome-details-proof.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
