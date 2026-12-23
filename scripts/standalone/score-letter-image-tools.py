"""Score actual Web/PDF/Writer letter image geometry from test-letter-image-tools.mjs.
Usage: score-letter-image-tools.py <output.json> <test result dirs...>
First convert the downloaded DOCX files to PDF under each result's writer/.
"""
import sys,json,fitz,numpy as np
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
result=[]
for directory in sys.argv[2:]:
 root=Path(directory)
 for path in sorted(root.glob('*-web.json')):
  name=path.name.removesuffix('-web.json');j=json.load(open(path)); row={'case':str(root)+'/'+name,'webLetterPages':j['pages'],'images':[]}
  for k,f in [('pdf',root/(name+'.pdf')),('docx',root/'writer'/(name+'.pdf'))]:
   d=fitz.open(f);row[k+'Pages']=len(d)
   p=d[1];px=p.get_pixmap(matrix=fitz.Matrix(2,2));a=np.frombuffer(px.samples,dtype=np.uint8).reshape(px.height,px.width,3).astype(np.int16);s=210/px.width
   for n,c in enumerate([[39,110,181],[104,181,60]][:len(j['images'])]):
    w=j['images'][n];web=[w['x'],w['y'],w['x']+w['w'],w['y']+w['h']]
    yy,xx=np.where(np.max(np.abs(a-c),axis=2)<=15)
    b=[round(float(v*s),3) for v in [xx.min(),yy.min(),xx.max()+1,yy.max()+1]] if len(xx)>100 else None
    if k=='pdf':row['images'].append({'id':w['id'],'web':web})
    row['images'][n][k]=b;row['images'][n][k+'_max_error']=round(max(abs(x-y) for x,y in zip(web,b)),3) if b else None
  ns={'wp':'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'}
  with ZipFile(root/(name+'.docx')) as z:
   x=etree.fromstring(z.read('word/document.xml'))
   anchors=x.xpath('//wp:anchor[starts-with(wp:docPr/@name,"letter.image:")]',namespaces=ns)
   row['anchors']=[{'id':a.find('wp:docPr',ns).get('name'),'wrapNone':a.find('wp:wrapNone',ns) is not None} for a in anchors]
  assert row["pdfPages"]==row["docxPages"]==row["webLetterPages"]+2,row
  assert len(row["anchors"])==len(j["images"]) and all(i["page"]==0 for i in j["images"]),row
  assert all(i["pdf_max_error"] is not None and i["docx_max_error"] is not None and max(i["pdf_max_error"],i["docx_max_error"])<=2 for i in row["images"]),row
  result.append(row);print(name,row['webLetterPages'],row['pdfPages'],row['docxPages'],[(i['pdf_max_error'],i['docx_max_error']) for i in row['images']],row['anchors'])
Path(sys.argv[1]).write_text(json.dumps(result,indent=2))
