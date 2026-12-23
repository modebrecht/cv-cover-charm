"""Native editable role settings, text and actual rendered pages. Use after test-letter-layout-roles.mjs and Writer conversion."""
import json, re, sys, unicodedata
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import fitz
root=Path(sys.argv[1])
w={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
A='{'+w['w']+'}'
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if c.isalnum())
def text(el):return ''.join(v.text or '' for v in el.findall('.//w:t',w))
def paragraphs(el):return el.findall('.//w:p',w)
def prop(p,tag):return p.find('.//w:'+tag,w)
def attrs(p,tag,key):
    el=prop(p,tag)
    return el.get(A+key) if el is not None else None
report=[]
for fixture in sorted(root.glob('*.json')):
    if fixture.name.endswith('-web.json') or fixture.name=='role-verification.json':continue
    name=fixture.stem;project=json.loads(fixture.read_text());roles=json.loads((root/(name+'-web.json')).read_text())
    d=project['letter']['data'];design=project['letter']['design'];mode=project['chrome']['letter']['headerMode'];details=project['chrome']['letter']['footerMode']=='details'
    with ZipFile(root/(name+'.docx')) as z:
        body=ET.fromstring(z.read('word/document.xml'))
        stories=[ET.fromstring(z.read(n)) for n in z.namelist() if n.startswith('word/letter-') and n.endswith('.xml')]
        full=norm(text(body)+''.join(map(text,stories)))
        for line,count in Counter(norm(v) for v in d['text'].splitlines() if v.strip()).items():
            assert full.count(line)>=count,(name,'missing editable line',line,count)
        assert not body.findall('.//w:drawing',w),(name,'unexpected body raster')
        recipient=next(p for p in paragraphs(body) if text(p)==d['empfaengerFirma'])
        subject=next(p for p in paragraphs(body) if text(p)==d['betreff'])
        for p,size in [(recipient,'24'),(subject,'30')]:
            assert attrs(p,'sz','val')==size,(name,text(p),attrs(p,'sz','val'))
            assert attrs(p,'color','val')=='173B58'
            assert attrs(p,'u','val')=='single'
            assert prop(p,'b') is not None and prop(p,'i') is not None
        assert attrs(recipient,'jc','val')=='right'
        assert attrs(recipient,'rFonts','ascii')=='Times New Roman'
        assert len(body.findall('.//w:pBdr/w:bottom',w))==(2 if mode=='contact' else 3)
        if details:
            name_p=next(p for story in stories for p in paragraphs(story) if text(p)==d['absenderName'])
            assert attrs(name_p,'rFonts','ascii')=='Times New Roman'
            assert attrs(name_p,'sz','val')=='22'
            # #283 owns actual native footer placement. #282 verifies that
            # the attachment typography works even on this legacy path.
            footer=next(p for story in [body,*stories] for p in paragraphs(story) if 'Zeugnis' in text(p))
            assert attrs(footer,'rFonts','ascii')=='Times New Roman'
            assert attrs(footer,'sz','val')=='23'
    p=fitz.open(root/(name+'.pdf'));q=fitz.open(root/'writer'/(name+'.pdf'))
    assert len(p)==len(q)==roles['pages'],(name,len(p),len(q),roles['pages'])
    for i,(original,word) in enumerate(zip(p,q)):
        for marker in ['Abschnitt 1','Abschnitt 2','Abschnitt 3','Abschnitt 4','Gerne möchte ich','Freundliche Grüsse','Zeugnis']:
            a,b=norm(original.get_text()),norm(word.get_text());marker=norm(marker)
            assert a.count(marker)==b.count(marker),(name,i,marker,a.count(marker),b.count(marker))
    report.append({'case':name,'pages':len(p),'editableText':True,'roleFontStyleAndRules':True,'samePageText':True,**({'footerPlacement':'native body fallback, #283 open'} if details else {})})
    print('PASS',name,len(p),'page(s), editable roles and unchanged body')
out=root/'role-verification.json';out.write_text(json.dumps(report,indent=2)+'\n')
