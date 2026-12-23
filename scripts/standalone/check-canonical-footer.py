"""Check real PDF and LibreOffice-rendered editable DOCX footer ownership, anchors and paint."""
import json,math,sys
from pathlib import Path
import fitz
k=72/25.4
root=Path(sys.argv[1])
def locate(p,label,top):
    hits=p.search_for(label,clip=fitz.Rect(0,top*k,p.rect.width,p.rect.height))
    return tuple(q/k for q in hits[0][:2]) if hits else None
def pixel(p,x,y):
    pm=p.get_pixmap(clip=fitz.Rect(x*k,y*k,(x+2)*k,(y+1)*k))
    colors=[pm.pixel(i,j)[:3] for i in range(pm.width) for j in range(pm.height)]
    return max(set(colors),key=colors.count)
results=[]
for d in sorted((root/'standalone').iterdir()):
    if not (d/'writer/dossier.pdf').exists():continue
    w=json.loads((d/'web.json').read_text())
    f=json.loads((d/'fixture.json').read_text())
    a,b=fitz.open(d/'dossier.pdf'),fitz.open(d/'writer/dossier.pdf')
    pages=[w[t]['pages'] for t in ('cover','letter','cv')]
    rec={'id':d.name,'pages':[sum(pages),len(a),len(b)],'anchors':[],'paint':[],'issues':[]}
    if len(set(rec['pages']))!=1:rec['issues'].append('page count')
    else:
        for idx in range(pages[0],len(a)):
            isletter=idx<sum(pages[:2])
            earlier=isletter and idx<sum(pages[:2])-1
            height=18 if earlier else 24
            labels=[] if earlier else ['Beilagen',*f['letter']['data']['beilagen']] if isletter else [f['cv']['data']['person']['vorname']+' '+f['cv']['data']['person']['nachname']]
            for label in labels:
                p,q=locate(a[idx],label,297-height),locate(b[idx],label,297-height)
                dist=math.dist(p,q) if p and q else None
                rec['anchors'].append({'page':idx+1,'label':label,'pdf':p,'docx':q,'distance_mm':dist})
                if dist is None or dist>2:rec['issues'].append(f'page {idx+1} {label}')
            for x in (10,200):
                for y in (298-height,295):
                    p,q=pixel(a[idx],x,y),pixel(b[idx],x,y)
                    ok=max(abs(i-j) for i,j in zip(p,q))<=9
                    rec['paint'].append({'page':idx+1,'position_mm':[x,y],'pdf':p,'docx':q,'ok':ok})
                    if not ok:rec['issues'].append(f'page {idx+1} paint {x},{y}')
    results.append(rec)
(root/'footer-proof.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
for r in results:print(r['id'],r['pages'],len(r['anchors']),len(r['paint']),r['issues'])
print('matched',sum(not r['issues'] for r in results),'/',len(results))
