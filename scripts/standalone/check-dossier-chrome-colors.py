"""Check actual header surface and editable Word text properties, not CSS alone."""
import json,sys,math
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import fitz
root=Path(sys.argv[1]);mode=sys.argv[2] if len(sys.argv)>2 else 'ui'
w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'};A='{'+w['w']+'}'
def rgb(s):return tuple(int(s[i:i+2],16) for i in [1,3,5])
def expected(o,x):
 a=rgb(o['headerBackgroundColor']);b=rgb(o['headerGradientColor']) if o.get('headerGradientColor') else a
 return tuple(round(c+(d-c)*x/210) for c,d in zip(a,b))
def sample(pix,x,y):
 return pix.pixel(round(x*72/25.4*1.5),round(y*72/25.4*1.5))
def check(name,source,pdf,writer,docx):
 d=json.loads(source.read_text());a,b=fitz.open(pdf),fitz.open(writer)
 result={'case':name,'pages':[len(a),len(b)],'parts':[]}
 if len(a)!=len(b) or len(a)!=3:return {**result,'error':'different or unexpected page counts'}
 with ZipFile(docx) as z:
  for i,part in enumerate(['letter','cv'],start=1):
   o=d['chrome']['shared'] if d['chrome']['sync'] else d['chrome'][part]
   y=1.5 if o['headerMode']=='compact' else 3
   errors=[]
   ap=a[i].get_pixmap(matrix=fitz.Matrix(1.5,1.5),clip=fitz.Rect(0,0,a[i].rect.width,15),alpha=False);bp=b[i].get_pixmap(matrix=fitz.Matrix(1.5,1.5),clip=fitz.Rect(0,0,b[i].rect.width,15),alpha=False)
   for x in [5,105,205]:
    target=expected(o,x)
    v1,v2=sample(ap,x,y),sample(bp,x,y)
    errors.append([x,target,v1,v2,max(abs(v-t) for v,t in zip(v1,target)),max(abs(v-t) for v,t in zip(v2,target))])
   story=f'word/{part}-header-first.xml'
   if story not in z.namelist():story=f'word/{part}-header.xml'
   if story not in z.namelist():rows=[]
   else:
    r=ET.fromstring(z.read(story));rows=[]
    for run in r.findall('.//w:r',w):
     text=''.join(t.text or '' for t in run.findall('.//w:t',w)).strip()
     if not text:continue
     color=run.find('w:rPr/w:color',w);size=run.find('w:rPr/w:sz',w)
     rows.append([text,color.get(A+'val') if color is not None else None,size.get(A+'val') if size is not None else None])
   fieldOK=True
   if o['headerMode']=='contact':
    for text,col,size in rows:
     if o.get('headerTextColor') and col!=o['headerTextColor'][1:].upper():fieldOK=False
     if o.get('headerFontSizePt') is not None and int(size or 0)!=round(o['headerFontSizePt']*2):fieldOK=False
    if not rows:fieldOK=False
   result['parts'].append({'part':part,'paint':errors,'paintOK':all(max(e[-2:])<=12 for e in errors),'textOK':fieldOK,'nativeText':rows})
 return result
reports=[]
if mode=='ui':
 for f in sorted(root.glob('*.docx')):
  name=f.stem;reports.append(check(name,root/(name+'.json'),root/(name+'.pdf'),root/'writer'/(name+'.pdf'),f))
else:
 for p in sorted((root/'standalone').iterdir()):
  if not p.is_dir():continue
  try:reports.append(check(p.name,p/'fixture.json',p/'dossier.pdf',p/'writer'/'dossier.pdf',p/'dossier.docx'))
  except Exception as e:reports.append({'case':p.name,'error':str(e)})
(root/'color-proof.json').write_text(json.dumps(reports,indent=2)+'\n')
bad=[r for r in reports if r.get('error') or any(not p['paintOK'] or not p['textOK'] for p in r['parts'])]
print(len(reports),'cases',len(reports)-len(bad),'pass','bad:',[(r['case'],r.get('error'),[(p['part'],p['paintOK'],p['textOK']) for p in r.get('parts',[]) if not p['paintOK'] or not p['textOK']]) for r in bad])
if bad:sys.exit(1)
