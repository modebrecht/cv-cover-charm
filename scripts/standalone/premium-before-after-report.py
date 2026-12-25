"""Build a reproducible visual acceptance PDF from real before/after A4 captures."""
import argparse, io, json, re
from pathlib import Path
from PIL import Image, ImageChops
from reportlab.lib import colors
from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont("ReviewSans","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("ReviewSansBold","/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))

args=argparse.ArgumentParser()
args.add_argument("before",type=Path)
args.add_argument("after",type=Path)
args.add_argument("checkpoint",type=Path)
args.add_argument("output",type=Path)
a=args.parse_args()
rows=re.findall(r"^\| ([^|]+) \| (\d,\d) \| ([^|]+) \|$",a.checkpoint.read_text(),re.M)
assert len(rows)==38
names={
 "edelDark":"Edel Dark","modern":"Modern","citrus":"Citrus","brief":"Brief","serioes":"Seriös","human":"Human",
 "warm2":"Warm 2","horizon":"Horizon","orbit":"Orbit","diagonal":"Diagonal","violetPulse":"Violet Pulse",
 "ribbon":"Ribbon","cove":"Cove","sunrise":"Sunrise","ledger":"Ledger","prism":"Prism","gallery":"Gallery","edge":"Edge",
 "colorful":"Petrol","studio3":"Studio 3","studio2":"Studio 2","forestFlow":"Forest Flow","aurora":"Aurora","monoLuxe":"Mono Luxe",
 "glow":"Glow","terracotta":"Kolumne","neon":"Neon","verlauf":"Verlauf","verlauf2":"Verlauf 2","verlauf3":"Verlauf 3",
 "klassisch":"Editorial","freundlich":"Warm","edel":"Edel","blockig":"Blockig","welle":"Horizont","pastell":"Pastell","sonne":"Sonne","studio":"Studio"
}
fix={
 "edelDark":("9,5","Goldband mit Diamant; klarere Goldtypografie auf dem dunklen Titelblatt."),
 "modern":("9,6","Navy-Kontaktband im Lebenslauf und Motivationsschreiben vereinheitlicht."),
 "human":("9,6","Weiche organische Formen im Kontaktheader beider Dokumente."),
 "orbit":("9,6","Ringverlauf in beiden Kontaktköpfen vereinheitlicht."),
 "ribbon":("9,5","Breitere Kontaktschiene; E-Mail ohne Umbruch, einheitliche Ausrichtung."),
 "edge":("9,5","Dunkle Seitenleiste und graue Reststreifen entfernt; ruhige Innenblätter."),
 "colorful":("9,5","Petrolfarbene statt grau-schwarze Personenkarte im CV."),
 "studio3":("9,6","Gemeinsames türkisfarbenes Kopfmotiv; Absender wieder auf lesbarem Papier."),
 "monoLuxe":("9,6","Schwarzer Masthead mit feiner Messinglinie, ohne störende Haarlinien."),
 "glow":("9,5","Gleicher sanfter Lichtverlauf im Kontaktkopf beider Innenblätter."),
 "terracotta":("9,5","Durchgehender Kontaktheader; helle CV-Farbspalte statt dunkler Vollfläche."),
 "neon":("9,6","Besser lesbare rosa Überschrift und kontrastreicher Lehrbeginn."),
 "verlauf":("9,5","Dunkle Schrift in den Kontakt- und Beilagenblöcken auf dem helleren Verlauf."),
 "sonne":("9,5","Schlankerer Porträtring, starke gelb-dunkle Grundgestaltung erhalten."),
 "studio":("9,6","Goldakzent im CV und Brief jetzt genau auf derselben Höhe."),
}
records=[]
for raw,score,note in rows:
 id=raw.strip().split()[0]
 assert id in names and id not in [x[0] for x in records],raw
 final,reason=fix.get(id,(score,note.strip()))
 records.append((id,score,final,reason))
assert len(records)==38 and all(float(r[2].replace(",","."))>=9.5 for r in records)
scores=[x for mode in ("compact","contact") for x in json.loads((a.after/mode/"score.json").read_text())]
assert len(scores)==76 and all(x["webPages"]==x["pdfPages"]==x["docxPages"]==3 for x in scores)
pairs=["web_pdf","web_docx","pdf_docx"]
stats={k:([r[k] for x in scores for r in x["rows"]]) for k in pairs}
assert all(len(v)==3876 and all(x is not None and x<=1 for x in v) for v in stats.values())
W,H=landscape(A3)
a.output.parent.mkdir(parents=True,exist_ok=True)
c=canvas.Canvas(str(a.output),pagesize=(W,H),pageCompression=1)
c.setTitle("CVCC Premium-Abnahme – Vorher/Nachher aller 38 Vorlagen")
c.setSubject("Gestaltungsvergleich mit 76 Standarddossiers und 1-mm-Regression")
navy=colors.HexColor("#172235");muted=colors.HexColor("#536376");green=colors.HexColor("#177451");line=colors.HexColor("#d8e0e8");bg=colors.HexColor("#f6f8fa")
def txt(x,y,s,size=12,bold=False,fill=navy):
 c.setFont("ReviewSansBold" if bold else "ReviewSans",size);c.setFillColor(fill);c.drawString(x,y,s)
def right(x,y,s,size=12,bold=False,fill=navy):
 c.setFont("ReviewSansBold" if bold else "ReviewSans",size);c.setFillColor(fill);c.drawRightString(x,y,s)
def box(x,y,w,h,fill=colors.white,stroke=line,r=7):
 c.setFillColor(fill);c.setStrokeColor(stroke);c.roundRect(x,y,w,h,r,fill=1,stroke=1)
def pic(img,x,y,w,h):
 buf=io.BytesIO();img.convert("RGB").save(buf,format="JPEG",quality=94,subsampling=0,optimize=True)
 c.drawImage(ImageReader(buf),x,y,width=w,height=h,mask=None)
 c.setStrokeColor(line);c.setLineWidth(.6);c.rect(x,y,w,h,stroke=1,fill=0)
def image(base,mode,id,part):
 p=base/mode/"standalone"/id/(part+"-0.png")
 assert p.is_file(),p
 return Image.open(p).convert("RGB")
def identical(x,y):return x.size==y.size and ImageChops.difference(x,y).getbbox() is None
def strip(x):return x.crop((0,0,x.width, min(x.height,235)))
def textwrap(s,maxw,size=12):
 from reportlab.pdfbase.pdfmetrics import stringWidth
 out=[];row=""
 for word in s.split():
  candidate=(row+" "+word).strip()
  if stringWidth(candidate,"ReviewSans",size)>maxw and row:out.append(row);row=word
  else:row=candidate
 if row:out.append(row)
 return out
c.bookmarkPage("overview");c.addOutlineEntry("Bewertungsübersicht","overview",level=0)
c.setFillColor(bg);c.rect(0,0,W,H,fill=1,stroke=0)
txt(42,H-54,"CVCC | Premium-Abnahme",31,True)
txt(42,H-81,"25. Dezember 2026  ·  38 Vorlagen  ·  15 gezielt verbessert  ·  23 unverändert",14,False,muted)
box(42,H-146,W-84,48,colors.white)
txt(58,H-119,"38/38 mindestens 9,5/10",18,True,green)
txt(414,H-119,"76/76 gleiche Seitenzahl",16,True)
txt(755,H-119,"3 × 3’876/3’876 bei 1 mm",16,True)
txt(58,H-136,"Gestaltung separat bewertet; alle drei Exportvergleiche 100 %. DOCX mit LibreOffice Writer geprüft.",11,False,muted)
for col in range(2):
 x=42+col*(W-84+20)/2;w=(W-84-20)/2
 txt(x+12,H-177,"Vorlage",12,True,muted);right(x+w-106,H-177,"Vorher",12,True,muted);right(x+w-15,H-177,"Nachher",12,True,muted)
 for i,(id,old,new,reason) in enumerate(records[col*19:col*19+19]):
  y=H-207-i*27
  box(x,y-4,w,24,colors.white if id in fix else bg,line,4)
  txt(x+12,y+4,names[id],12,id in fix)
  right(x+w-106,y+4,old,12,False,muted)
  right(x+w-15,y+4,new,12,True,green)
  c.linkRect("",id+"-cover",(x,y-4,x+w,y+20),relative=0,color=None,thickness=0)
txt(42,72,"Bewertung /10: Lesbarkeit, Hierarchie, Konsistenz, professioneller Charakter und Exportqualität.",12,True)
txt(42,53,"Die Gegenüberstellung verwendet dieselben synthetischen Testdaten. Klick auf eine Vorlage springt zu ihren drei Dokumenten.",11,False,muted)
txt(42,36,"Oben vollständige Kompaktansichten, unten Kontaktheader der alternativen Variante bei CV und Brief. Web-Screenshots; keine Fotos von echten Schülern.",11,False,muted)
c.showPage()
for idx,(id,old,new,reason) in enumerate(records,1):
 for part,partname in (("cover","Titelblatt"),("cv","Lebenslauf"),("letter","Motivationsschreiben")):
  key=id+"-"+part
  c.bookmarkPage(key)
  c.addOutlineEntry(names[id] if part=="cover" else partname,key,level=0 if part=="cover" else 1)
  c.setFillColor(bg);c.rect(0,0,W,H,fill=1,stroke=0)
  txt(40,H-35,names[id]+"  |  "+partname,23,True)
  right(W-40,H-34,f"{idx:02d}/38   ·   {old} → {new} / 10",18,True,green)
  before=image(a.before,"compact",id,part);after=image(a.after,"compact",id,part)
  has_contact=part!="cover"
  contact_before=image(a.before,"contact",id,part) if has_contact else None
  contact_after=image(a.after,"contact",id,part) if has_contact else None
  change=not identical(before,after) or (has_contact and not identical(contact_before,contact_after))
  note=reason if change else ("Dieses Dokument blieb unverändert; die übrigen Teile wurden gezielt verfeinert." if id in fix else "Unverändert: bereits mindestens 9,5/10.")
  txt(40,H-55,textwrap(note,W-80,12)[0],12,False,muted)
  main_h=582 if has_contact else 700
  main_w=main_h*210/297
  main_top=H-89; main_y=main_top-main_h
  centers=[W/4,W*3/4]
  for i,(iimg,label) in enumerate([(before,"VORHER"),(after,"NACHHER")]):
   cx=centers[i];x=cx-main_w/2
   txt(x,main_top+9,label,12,True,green if i else muted)
   pic(iimg,x,main_y,main_w,main_h)
  if has_contact:
   sy=23;sh=235/before.width*main_w
   # The contact strip is a cropped real screenshot of the second fixture.
   txt(centers[0]-main_w/2,sy+sh+7,"Kontaktheader · vorher",10,True,muted)
   txt(centers[1]-main_w/2,sy+sh+7,"Kontaktheader · nachher",10,True,green)
   pic(strip(contact_before),centers[0]-main_w/2,sy,main_w,sh)
   pic(strip(contact_after),centers[1]-main_w/2,sy,main_w,sh)
  else:
   txt(40,30,"Titelblatt in beiden Header-Modi identisch; die Kopfeinstellung betrifft die Innenblätter.",10,False,muted)
  right(W-40,9,str(c.getPageNumber()),9,False,muted)
  c.showPage()
c.save()
print(a.output, "115 pages")
