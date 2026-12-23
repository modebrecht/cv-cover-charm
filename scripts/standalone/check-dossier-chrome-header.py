"""Check all UI-selected header variants in actual PDF and native Word stories."""
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import json,sys,math,unicodedata
import fitz
root=Path(sys.argv[1]);w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if c.isalnum())
def textstory(z,part,name):
 p=f"word/{part}-header{('-first' if name=='first' else '')}.xml"
 if p not in z.namelist():return ""
 r=ET.fromstring(z.read(p));return ' '.join(v.text or '' for v in r.findall('.//w:t',w))
def index(p):
 t="";b=[]
 for block in p.get_text('rawdict')['blocks']:
  for line in block.get('lines',[]):
   for span in line['spans']:
    for c in span['chars']:
     if c['bbox'][1]*25.4/72>33:continue
     s=norm(c['c']);t+=s;b.extend([c['bbox']]*len(s))
 return t,b
def pos(idx,label):
 t,b=idx;key=norm(label);i=t.find(key)
 return None if i<0 else tuple(x*25.4/72 for x in b[i][:2])
report=[]
for docx in sorted(root.glob('*.docx')):
 base=docx.stem;state=json.loads((root/(base+'.json')).read_text());web=json.loads((root/(base+'-web.json')).read_text())
 with ZipFile(docx) as z:
  direct=fitz.open(root/(base+'.pdf'));writer=fitz.open(root/'writer'/(base+'.pdf'))
  assert len(direct)==len(writer)==3,(base,len(direct),len(writer))
  result={'case':base,'pages':[len(direct),len(writer)],'headers':[]}
  for i,part in enumerate(['letter','cv'],start=1):
   wh=web[part][0];o=state['chrome']['shared'] if state['chrome']['sync'] else state['chrome'][part]
   story=textstory(z,part,'first') or textstory(z,part,'default')
   assert norm(story)==norm(wh['text']),(base,part,story,wh['text'])
   if wh['text']:
    sep={'pipe':'|','slash':'/','dot':'·','space':''}[o['headerInlineSeparator']]
    if sep in wh['text'] and sep:
     assert sep in story,(base,part,'missing native separator',story,sep)
    directIdx,wordIdx=index(direct[i]),index(writer[i])
    labels=['Lea Müller','Dorfstrasse 12','4535 Hubersdorf','079 123 45 67','lea.mueller@example.ch']
    expected=[l for l in labels if norm(l) in norm(wh['text'])]
    distances={}
    for l in expected:
      a,b=pos(directIdx,l),pos(wordIdx,l)
      assert a and b,(base,part,l,a,b)
      distances[l]=round(math.dist(a,b),3)
    result['headers'].append({'part':part,'anchors':distances,'sameNativeText':True})
   else:result['headers'].append({'part':part,'sameNativeText':True,'mode':o['headerMode']})
  report.append(result)
  print('PASS',base,'3 pages, native header text matches:',[(x['part'],x.get('anchors')) for x in result['headers']])
(root/'header-proof.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
