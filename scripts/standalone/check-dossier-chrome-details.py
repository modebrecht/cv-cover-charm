"""Actual PDF ↔ native Writer PDF measurements for semantic chrome and edges."""
import json,math,sys,re,io
from PIL import Image
from xml.etree import ElementTree as ET
from pathlib import Path
from zipfile import ZipFile
import fitz
root=Path(sys.argv[1]);k=72/25.4
def pos(p,text,band,expected):
    b=band['box'];clip=fitz.Rect(0,(b['y']-1)*k,p.rect.width,(b['y']+b['h']+1)*k)
    hits=p.search_for(text,clip=clip)
    if not hits:return None
    return min((tuple(v/k for v in r[:2]) for r in hits),key=lambda q:math.dist(q,expected))
def rgb(p,x,y):
    pix=p.get_pixmap(matrix=fitz.Matrix(2,2),clip=fitz.Rect(x*k,y*k,(x+.5)*k,(y+.25)*k))
    colors=[pix.pixel(i,j)[:3] for i in range(pix.width) for j in range(pix.height)]
    return max(set(colors),key=colors.count)
def match(c,v):return max(abs(a-b) for a,b in zip(c,v))<=15
def thin_edge(p,x,y,width,color):
    # A .6 mm stroke spans only 3.4 pixels at 2x; a low-resolution
    # median crop would mix line and adjacent artwork. Measure its
    # contiguous physical color run at 4x and retain its actual extent.
    zoom=4;pix=p.get_pixmap(matrix=fitz.Matrix(zoom,zoom),clip=fitz.Rect(x*k,(y-width)*k,(x+.5)*k,(y+width)*k))
    rows=[]
    for j in range(pix.height):
        colors=[pix.pixel(i,j)[:3] for i in range(pix.width)]
        if sum(match(c,color) for c in colors)>=max(1,pix.width//2):rows.append(j)
    spans=[]
    for j in rows:
        if not spans or j!=spans[-1][-1]+1:spans.append([j])
        else:spans[-1].append(j)
    if not spans:return None
    # Select the color run intersecting the designed center. With a
    # neighboring gradient of identical hue the run may merge into it.
    span=min(spans,key=lambda v:abs((pix.y+(v[0]+v[-1]+1)/2)/(zoom*k)-y))
    center=(pix.y+(span[0]+span[-1]+1)/2)/(zoom*k)
    thickness=len(span)/(zoom*k)
    return {'center':center,'thickness':thickness,'ok':abs(center-y)<=.35}
def native_asset_edge(file,part,first,x,y,width,color):
    # The native page paint is an actual PNG embedded in the DOCX header;
    # verify that source stroke thickness is correct before interpreting
    # antialiasing/downsampling in the Writer-produced PDF.
    name=part+'-header'+('-first' if first else '')+'.xml'
    with ZipFile(file) as z:
        rel='word/_rels/'+name+'.rels'
        if rel not in z.namelist():rel='word/_rels/'+part+'-header.xml.rels'
        if rel not in z.namelist():return None
        for node in ET.fromstring(z.read(rel)):
            if not node.get('Type','').endswith('/image'):continue
            im=Image.open(io.BytesIO(z.read('word/'+node.get('Target')))).convert('RGB')
            if abs(im.width/im.height-210/297)>.03:continue
            ix=round(x/210*im.width);sy=im.height/297
            rows=[j for j in range(max(0,int((y-width)*sy)),min(im.height,int((y+width)*sy)+1)) if match(im.getpixel((ix,j)),color)]
            if not rows:return None
            center=round(y*sy);near=min(rows,key=lambda j:abs(j-center))
            if abs((near+.5)/sy-y)>.2:return None
            span=[near]
            while span[0]-1 in rows:span.insert(0,span[0]-1)
            while span[-1]+1 in rows:span.append(span[-1]+1)
            count=len(span)/sy
            return {'center':(span[0]+span[-1]+1)/2/sy,'thickness':count,'ok':count>=.25}
    return None
out=[]
for f in sorted(root.glob('*.docx')):
    ident=f.stem;web=json.loads((root/(ident+'-web.json')).read_text());state=json.loads((root/(ident+'.json')).read_text())
    a=fitz.open(root/(ident+'.pdf'));b=fitz.open(root/'writer'/(ident+'.pdf'))
    r={'id':ident,'pages':[1+sum(len(v) for v in web.values()),len(a),len(b)],'fields':[],'paint':[],'membership':[],'issues':[]}
    if len(set(r['pages']))!=1:r['issues'].append('page count')
    else:
        n=1
        for part in ('letter','cv'):
            for page_index,item in enumerate(web[part]):
                for area in ('header','footer'):
                    band=item[area]
                    if not band:continue
                    for field in band['fields']:
                        text=field['text'];expected=(field['box']['x'],field['box']['y'])
                        if text=='·':continue
                        p,q=pos(a[n],text,band,expected),pos(b[n],text,band,expected)
                        mm=math.dist(p,q) if p and q else None
                        r['fields'].append({'page':n+1,'area':area,'label':text,'pdf':p,'docx':q,'mm':mm})
                        if mm is None or mm>2:r['issues'].append(f'{n+1} {area} {text}: {mm}')
                    if band['width']>.05:
                        c=tuple(map(int,re.findall(r'\d+',band['color'])[:3]))
                        y=band['box']['y']+(band['box']['h']-band['width']/2 if area=='header' else band['width']/2)
                        for x in (8,104,198):
                            if band['width']<1:
                                p,q=thin_edge(a[n],x,y,band['width'],c),thin_edge(b[n],x,y,band['width'],c)
                                asset=native_asset_edge(f,part,page_index==0,x,y,band['width'],c)
                                ok=bool(p and q and p['ok'] and q['ok'] and asset and asset['ok'])
                            else:
                                p,q=rgb(a[n],x,y),rgb(b[n],x,y)
                                ok=match(p,c) and match(q,c)
                            r['paint'].append({'page':n+1,'area':area,'x':x,'y':y,'expected':c,'pdf':p,'docx':q,'ok':ok,**({'nativeAsset':asset} if band['width']<1 else {})})
                            if not ok:r['issues'].append(f'{n+1} {area} edge {x}: {p} {q}')
                n+=1
    if len(a)==len(b):
        for i,(p,q) in enumerate(zip(a,b)):
            for pattern in [r"Abschnitt \d+\.",r"Praxisstation \d+"]:
                direct,native=re.findall(pattern,re.sub(r"\s+"," ",p.get_text())),re.findall(pattern,re.sub(r"\s+"," ",q.get_text()))
                r['membership'].append({'page':i+1,'labels':direct,'native':native,'ok':direct==native})
                if direct!=native:r['issues'].append(f"{i+1} body page membership: {direct} != {native}")
    with ZipFile(f) as z:
        xml=' '.join(z.read(n).decode() for n in z.namelist() if n.startswith(('word/letter-header','word/letter-footer','word/cv-header','word/cv-footer')) and n.endswith('.xml'))
        r['nativeFont']='Times New Roman' in xml
        if state['chrome']['shared']['textFont']=='times' and not r['nativeFont']:r['issues'].append('Times native font absent')
        if not state['chrome']['sync'] and state['chrome']['cv']['textFont']=='humanist':
            cvxml=' '.join(z.read(n).decode() for n in z.namelist() if n.startswith('word/cv-header') and n.endswith('.xml'))
            r['independentNativeFont']='Verdana' in cvxml and 'Eigener CV Kopf' in cvxml
            if not r['independentNativeFont']:r['issues'].append('Independent CV editable header or Verdana missing')
        if '<w:pgBorders' in z.read('word/document.xml').decode():r['issues'].append('wrong page-wide border')
    out.append(r)
    print(ident,r['pages'],sum(x['mm'] is not None and x['mm']<=2 for x in r['fields']),'/',len(r['fields']),'anchors',sum(x['ok'] for x in r['paint']),'/',len(r['paint']),'edges',r['issues'][:12])
(root/'details-proof.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
