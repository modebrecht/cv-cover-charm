"""Measure actual coloured photo content and editable DOCX picture frames.
Use synthetic quadrant pixels at physical A4 coordinates, not OCR.
"""
import json,sys,math
from pathlib import Path
import fitz
import numpy as np

base=Path(sys.argv[1])
records=[]
colors=np.array([[222,83,78],[31,117,176],[103,189,82],[241,197,62]],dtype=np.int16)
purple=np.array([112,43,133],dtype=np.int16)
k=72/25.4*4

def photo(p,r):
    pix=p.get_pixmap(matrix=fitz.Matrix(4,4))
    im=np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,pix.n)[:,:,:3].astype('int16')
    x0=max(0,int((r['x']-5)*k));y0=max(0,int((r['y']-5)*k));x1=int((r['x']+r['w']+5)*k);y1=int((r['y']+r['h']+5)*k)
    crop=im[y0:y1,x0:x1]
    mask=np.min(np.max(np.abs(crop[:,:,None,:]-colors[None,None,:,:]),axis=-1),axis=-1)<20
    m=np.max(np.abs(crop-purple),axis=-1)<20
    ys,xs=np.where(mask)
    if not len(xs):raise AssertionError('Photo not visible')
    box=np.array([xs.min()+x0,ys.min()+y0,xs.max()+x0,ys.max()+y0])
    coverage=float(mask.sum()/((box[2]-box[0]+1)*(box[3]-box[1]+1)))
    ys,xs=np.where(m)
    if not len(xs):raise AssertionError('Configured purple border missing')
    ring=np.array([xs.min()+x0,ys.min()+y0,xs.max()+x0,ys.max()+y0])
    samples=[]
    for dx,dy in [(.25,.25),(.75,.25),(.25,.75),(.75,.75)]:
        x=round(box[0]+(box[2]-box[0])*dx);y=round(box[1]+(box[3]-box[1])*dy)
        samples.append(im[y,x].tolist())
    return {'photoBoxMm':(box/k).tolist(),'frameBoxMm':(ring/k).tolist(),'coverage':coverage,'cropSamples':samples}

for width,folder,shape in [('390','test284-photo3','circle'),('768','test284-photo4','square'),('1280','test284-photo3','rect'),('1280','test284-photo4-portrait','portrait')]:
    path=base/folder
    web=json.loads((path/(width+'-web.json')).read_text())
    a=fitz.open(path/(width+'.pdf'));b=fitz.open(path/'writer'/(width+'.pdf'))
    assert len(a)==len(b)==3
    for part,r in web.items():
        page=0 if part=='cover' else -1
        direct,native=photo(a[page],r),photo(b[page],r)
        delta=max(abs(x-y) for x,y in zip(direct['photoBoxMm'],native['photoBoxMm']))
        crop=max(abs(x-y) for c,d in zip(direct['cropSamples'],native['cropSamples']) for x,y in zip(c,d))
        assert delta<=2,(width,part,delta)
        assert crop<=30,(width,part,crop)
        for value in [direct,native]:
            assert (.65<value['coverage']<.9) if shape=='circle' else value['coverage']>.9
            assert value['frameBoxMm'][0]<value['photoBoxMm'][0]
        records.append({'width':int(width),'shape':shape,'part':part,'web':r,'direct':direct,'native':native,'maxPhotoEdgeDeltaMm':delta,'maxCropRgbDelta':crop})
        print(width,shape,part,round(delta,2),'mm',crop,'crop RGB delta')
(base/'photo-style-proof.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
