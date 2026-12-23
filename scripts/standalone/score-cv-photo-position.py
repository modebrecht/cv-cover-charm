'''Score the six synthetic dossier exports from test-cv-photo-position.mjs.
Usage: score-cv-photo-position.py <output directory> <result.json>
Convert the DOCX files to PDF with Writer in <output directory>/writer first.
'''
import sys
import json,numpy as np,fitz
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
root=Path(sys.argv[1]); colors=np.array([[222,83,78],[31,117,175],[104,189,82],[241,197,62]])
ns={'wp':'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'}
res=[]
for width in ([int(w) for w in sys.argv[3].split(",")] if len(sys.argv)>3 else (390,768,1280)):
  j=json.load(open(root/f'{width}-web.json'))
  for tag,key in [('-auto-mirror','mirror'),('','final')]:
    v=j[key]; w=[v['x'],v['y'],v['x']+v['w'],v['y']+v['h']]
    x0,y0,x1,y1=w
    row=dict(width=width,mode=key,web=w)
    for type,path in [('pdf',root/f'{width}{tag}.pdf'),('docx',root/'writer'/f'{width}{tag}.pdf')]:
      doc=fitz.open(path); row[type+'_pages']=len(doc)
      boxes=[]
      for i in [2,3]:
        p=doc[i]; px=p.get_pixmap(matrix=fitz.Matrix(2,2)); a=np.frombuffer(px.samples,dtype=np.uint8).reshape(px.height,px.width,3).astype(np.int16); k=210/px.width
        mask=np.zeros(a.shape[:2],bool)
        for c in colors[:3]:
          mask|=np.max(np.abs(a-c),axis=2)<15
        mask[:max(0,int((y0-3)/k))]=0;mask[int((y1+3)/k):]=0;mask[:,:max(0,int((x0-3)/k))]=0;mask[:,int((x1+3)/k):]=0
        ys,xs=np.where(mask)
        if len(xs)>100: boxes.append([i,*[round(float(v*k),3) for v in [xs.min(),ys.min(),xs.max()+1,ys.max()+1]]])
      assert len(boxes)==1 and boxes[0][0]==2,(width,tag,type,boxes)
      row[type]=boxes[0][1:];row[type+'_max_error']=round(max(abs(a-b) for a,b in zip(row[type],w)),3)
      assert row[type+'_pages']==4 and row[type+'_max_error']<=2,row
    with ZipFile(root/f'{width}{tag}.docx') as f:
      xml=etree.fromstring(f.read('word/document.xml')); anchors=xml.xpath('//wp:anchor[wp:docPr/@name="cv.person.photo"]',namespaces=ns)
      assert len(anchors)==1; a=anchors[0]
      row['anchor']=[a.find('wp:positionH',ns).get('relativeFrom'),a.find('wp:positionV',ns).get('relativeFrom')]
      row['wrapNone']=a.find('wp:wrapNone',ns) is not None
      if not tag: assert row['wrapNone']
    res.append(row);print(row)
Path(sys.argv[2]).write_text(json.dumps(res,indent=2))
