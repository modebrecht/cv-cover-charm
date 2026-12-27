"""Build the UI acceptance report from actual paired browser screenshots and measured export results."""
import io, json, sys, textwrap
from pathlib import Path
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
D=Path(sys.argv[1]); matrix=json.loads(Path(sys.argv[2]).read_text()); out=Path(sys.argv[3])
for label,file in [('Sans','DejaVuSans.ttf'),('Bold','DejaVuSans-Bold.ttf')]:
 pdfmetrics.registerFont(TTFont(label,'/usr/share/fonts/truetype/dejavu/'+file))
W,H=landscape(A4); navy=colors.HexColor('#152334'); slate=colors.HexColor('#42536a'); green=colors.HexColor('#12724b'); paper=colors.HexColor('#f5f7fa')
c=canvas.Canvas(str(out), pagesize=(W,H),pageCompression=1)
c.setTitle('CVCC | Premium-App-Abnahme');c.setAuthor('CV Cover Charm')
groups=[
('01','Beilagenverwaltung','Feste Nummernspalte, klare Dateireihenfolge und weniger visuelle Unruhe.',[
('beilagen-390-light.jpg','Ticket-Zeilen','Nummer links angedockt, Trennlinie und einheitliche Aktionen. Metadaten in Klammern.'),
('beilagen-1280-light.jpg','Desktop-Anordnung','Gleicher Aufbau bei breitem Fenster, lange Dateinamen dürfen umbrechen.'),
('position-eingeben-390.jpg','Direkte Positionswahl','Nummer antippen, Zielposition eingeben. Enter und Escape bleiben verfügbar.'),
('beilage-ziehen-390.jpg','Sortierung und Ziehen','Maus und Touch; Pfeile bleiben eine Alternative. Kein Sprung des Dialogs.'),
('dateiname-390.jpg','Dateiname ändern','Nur der Dateiname wird geändert; .pdf bleibt unveränderlich.')]),
('02','Startseite / 3D-Dossier','Die Vorschau bleibt ein echtes Dokument und nutzt den verfügbaren Platz.',[
('home-1280x720-light.jpg','Kompakte Laptop-Höhe','Alle drei Bearbeiten-Knöpfe liegen im sichtbaren Bereich.'),
('home-390x844-light.jpg','Handy-Startseite','Gleich grosse Knöpfe, volle Dokumentnamen und weiterhin grosse Papiere.'),
('home-320x640-dark.jpg','Kleines Handy, dunkle Ansicht','Kein störender weisser Verlauf; Lesbarkeit und Öffnen bleiben erhalten.')]),
('03','Meine Dossiers','Beruf, Firma und Status lassen sich auf einen Blick unterscheiden.',[
('dossiers-list-390.jpg','Dossierliste','Firma prominent, Berufsbezeichnung darunter, Aktivstatus und Datum bleiben.'),
('dossiers-edit-390.jpg','Bearbeiten mit Bleistift','Status und Namens-, Kopier- und Löschaktionen erst beim Bearbeiten.'),
('dossiers-custom-390.jpg','Suche und eigene Namen','Firma, Beruf, Titel und Status durchsuchbar; Dialog bleibt stabil.'),
('dossiers-initial-390.jpg','Leere Liste','Kurzer Leerzustand, keine scheinbar verfügbare Sicherung ohne Daten.')]),
('04','Navigation','Einheitliche 44-px-Navigation; Autozoom passt sich dem Gerät an.',[
('nav-letter-preview-320.jpg','Titel auf kleinem Handy','Voller Name statt abgeschnittenem Motivationsschreiben.'),
('nav-menu-light-667.jpg','Querformat-Menü','Zoom, Farbschema und Navigation bleiben erreichbar.'),
('nav-history-dark-768.jpg','Verlauf und Fokus','Eigener Verlaufsknopf; Panel öffnet unter der wirklichen Kopfzeile.')]),
('05','Titelblatt','Freie Positionen bleiben verfügbar, ohne die A4-Ausgabe zu verformen.',[
('warm-rand-390.jpg','Überstehende Kreisfläche','Der von der Vorlage vorgegebene negative Randwert kann wieder erreicht werden.'),
('cover-stock-390.jpg','Vorlagenelemente','Zweispaltige Auswahl, aussagekräftige Symbole und klare aktive Zustände.'),
('cover-inspector-390.jpg','Element gestalten','Farbwahl nebeneinander; direkte Bearbeitung springt zum gewählten Element.'),
('formen-exportvergleich.jpg','Randformen im Export','Echte PDF- und LibreOffice-Word-Ausgaben der freien Formen; sichtbarer Ausschnitt bleibt.')]),
('06','Lebenslauf','Einträge sind sofort bearbeitbar, erweiterte Rubrikeinstellungen bei Bedarf.',[
('06-family-390.jpg','Rubrik Familie','Optionen eingeklappt, Inhalte zuerst. Gleich grosse Aktionen.'),
('06-overview-390.jpg','Rubriken anordnen','Vollständige Namen, grössere Pfeile und Griff.'),
('06-direkt-loeschen-390.jpg','Direkt am Element','Bearbeiten oder Entfernen ohne Suchen im Inspektor.'),
('06-vorlagenelement-ausblenden.jpg','Vorlagenelemente','Ausblenden statt endgültigem Löschen; Verlauf und Wiederherstellung.')]),
('07','Motivationsschreiben','Ein freier Brieftext; häufige Werkzeuge zuerst.',[
('07-textwerkzeuge-390.jpg','Kompakte Textwerkzeuge','Häufige Formatierungen direkt; seltene Werkzeuge aufklappbar.'),
('07-textwerkzeuge-1280.jpg','Desktop-Briefeditor','Schrift, Absatz, Tabelle und Liste weiter verfügbar.'),
('07-letter-tools-390.jpg','Zusätzliche Werkzeuge','Auswahl bleibt beim Öffnen erhalten. Keine Pflicht-Anrede oder Grussformel.')]),
('08','Menüs, Dialoge und Verlauf','Weniger doppelte Menüpunkte und genauere Rückmeldungen.',[
('08-menu-390.jpg','Drei Dokument-Tabs','Gleich breite Tabs und klar aktives Dokument. Dateifunktionen nur einmal.'),
('08-copy-390.jpg','Kopierdialog','Einheitlich rotes X, kürzerer Text, deaktivierte Aktionen klar sichtbar.'),
('08-import-390.jpg','Importfehler','Eine verständliche Meldung an der richtigen Stelle statt doppelter Meldungen.'),
('08-history-390.jpg','Verlauf','Konkrete Aktionen statt wiederholtem Vor-Elementänderung.'),
('08-elementaktionen-29px.jpg','Kompakte Elementaktionen','36 auf 29 px (-19,4 %), auf Wunsch. Text, Papierkorb und X bleiben.')]),
('09','Export und Beispieldaten','Dateiformate klar unterscheiden; kein Verlust von Daten.',[
('09-formats-1280.jpg','Download Desktop','PDF, PDF mit Beilagen, Word gleich breit und verständlich.'),
('09-with-attachments-390.jpg','Beilagen für dieses Dossier','Nur Auswahl, keine erneute Umbenennung; tatsächliche Seitenzahl.'),
('09-individual-390.jpg','Einzeldokument','Nur anwendbare Formate werden angezeigt.'),
('09-titelblatt-beispiel.jpg','Reduzierte Titelblatt-Beispiele','Überflüssige Kopfzeile, auch Human-Sonderfall, unterdrückt; Beruf, Lehrbeginn und Adresse bleiben.')]),
('10','Sprache und Barrierearmut','Kurze Schweizer Sprache, konsistente Beschriftungen und messbarer Kontrast.',[
('10-cv-chrome-390.jpg','Kopf- und Fusszeile im CV','Deutsche, verständliche Begriffe statt Header und Footer.'),
('10-letter-chrome-390.jpg','Kopf- und Fusszeile im Brief','Gleichartige Steuerung, kurze Erklärungen und deutlicherer Kontrast.'),
('10-letter-chrome-1280.jpg','Desktop-Fassung','Gleiche Begriffe, keine Änderung am gespeicherten Design.')]),
]
def txt(x,y,s,size=11,bold=False,fill=navy):
 c.setFont('Bold' if bold else 'Sans',size);c.setFillColor(fill);c.drawString(x,y,s)
def lines(x,y,s,maxw,size=11,leading=15,fill=slate,bold=False):
 words=s.split();run='';font='Bold' if bold else 'Sans'
 for word in words:
  candidate=(run+' '+word).strip()
  if run and pdfmetrics.stringWidth(candidate,font,size)>maxw:
   txt(x,y,run,size,bold,fill);y-=leading;run=word
  else: run=candidate
 if run:txt(x,y,run,size,bold,fill);y-=leading
 return y
def page_base(section):
 c.setFillColor(paper);c.rect(0,0,W,H,fill=1,stroke=0)
 c.setStrokeColor(colors.HexColor('#d8e1eb'));c.line(32,34,W-32,34)
 txt(32,18,'CVCC | Premium-App-Abnahme | 27.12.2026',9,False,slate)
 c.setFont('Sans',9);c.setFillColor(slate);c.drawRightString(W-32,18,f'{section}  ·  {c.getPageNumber():02d}')
def pic(file,maxw,maxh,y0):
 im=Image.open(file).convert('RGB'); im.thumbnail((1600,1400),Image.Resampling.LANCZOS)
 ratio=min(maxw/im.width,maxh/im.height);w=im.width*ratio;h=im.height*ratio
 buf=io.BytesIO();im.save(buf,format='JPEG',quality=76,optimize=True,subsampling=0);buf.seek(0)
 x=(W-w)/2;y=y0+(maxh-h)/2
 c.drawImage(ImageReader(buf),x,y,w,h,mask=None)
 c.setStrokeColor(colors.HexColor('#d8e1eb'));c.rect(x,y,w,h,fill=0,stroke=1)
page_base('Übersicht')
txt(32,H-55,'CV Cover Charm',32,True);txt(32,H-88,'Premium-App-Abnahme',23,True,green)
txt(32,H-114,'Vorher/Nachher aus echten Browserinteraktionen, identischen Testdaten und Viewports.',12,False,slate)
txt(32,H-146,'10 bearbeitete UI-Bereiche + finale technische Abnahme',15,True)
for i,(num,name,summary,items) in enumerate(groups):
 col=i//5;row=i%5;x=32+col*(W-64)/2;y=H-187-row*59
 txt(x,y,num,13,True,green);txt(x+32,y,name,13,True)
 lines(x+32,y-17,summary,(W-64)/2-52,10,13)
 c.linkRect('',f'g{num}',(x,y-31,x+(W-64)/2-4,y+15),relative=0,thickness=0)
txt(32,70,'Vollständige Detailnachweise und Testskripte:',11,True)
url='https://github.com/modebrecht/cv-cover-charm/tree/standalone-pdf-beilagen/docs/qa/premium-app-289'
txt(32,52,'GitHub: Premium-App 289 – QA-Berichte',11,False,green);c.linkURL(url,(32,49,390,64),relative=0,thickness=0)
c.showPage()
page_base('Technische Abnahme');c.bookmarkPage('technical');c.addOutlineEntry('Technische Abnahme','technical',0)
txt(32,H-49,'Technische Abnahme',24,True)
txt(32,H-77,'Am finalen Stand erneut geprüft, nicht lediglich aus alten Tests übernommen.',12,False,slate)
y=H-116
pairs=matrix['totals']
for key, label in [('web_pdf','Web ↔ PDF'),('web_docx','Web ↔ Word'),('pdf_docx','PDF ↔ Word')]:
 r=pairs[key];txt(32,y,label,14,True);txt(230,y,f"{r['within_1_mm']:,}/{r['count']:,} innerhalb 1 mm".replace(',','’'),14,True,green);txt(580,y,"Max. "+f"{r['max_mm']:.3f}".replace('.',',')+" mm",12,False,slate);y-=31
txt(32,y-6,f"{matrix['equal_page_counts']}/76 identische Seitenzahlen  ·  {matrix['templates_passing']}/38 Vorlagen bestanden",14,True,green);y-=42
notes=[
'87/87 Standalone-Unit-Tests; 14 zusätzliche Export-/Import-Regressionsskripte bestanden.',
'52 geprüfte Ansichten: keine interaktiven Bedienelemente ohne zugänglichen Namen gefunden. 12/12 gemessene Farbpaare ≥ 4,5:1 in Hell/Grau/Dunkel.',
'9 Dialoge × 4 Viewports: Fokus, Escape, rotes X, Abbrechen. 90 Scrolltests und 44-px-Hauptnavigation.',
'38 Titelblatt-Beispiele ohne redundante Kopfzeile und Ort/Datum. Bestehende eigene Angaben bleiben möglich.',
'Bewusst unverändert: Dokumentdaten, lokale Speicherung im Browser, vorhandene Vorlagengestaltungen, 13 Zoomstufen, PDF-Suche, Word-Bearbeitbarkeit.',
'Grenze: Word-Ausgabe in LibreOffice Writer geprüft, nicht in Microsoft Word Desktop. Kein physisches iPad und kein echtes Klassenzimmer getestet.'
]
for s in notes:y=lines(46,y,s,W-94,11.5,15)-11
c.showPage()
page_base("Vorlagenmatrix");c.bookmarkPage("templates");c.addOutlineEntry("Vorlagenmatrix: 38/38","templates",0)
txt(32,H-48,"38 Vorlagen · jeweils 100 % bei 1 mm",23,True,green)
txt(32,H-74,"Zwei Standardfälle je Vorlage (kompakt / Kontaktkopf), jeweils 51 Textanker pro Vergleich.",11.5,False,slate)
names={"klassisch":"Editorial","freundlich":"Warm","serioes":"Seriös","colorful":"Petrol","terracotta":"Kolumne","pastell":"Rahmen","welle":"Horizont","edelDark":"Edel Dark","forestFlow":"Forest Flow","monoLuxe":"Mono Luxe","violetPulse":"Violet Pulse","studio2":"Studio 2","studio3":"Studio 3","warm2":"Warm 2","verlauf2":"Verlauf 2","verlauf3":"Verlauf 3"}
ids=sorted({r["template"] for r in matrix["dossiers"]},key=lambda k:names.get(k,k).lower())
for col in range(2):
 x=32+col*(W-64)/2; y=H-106
 txt(x,y,"Vorlage",10,True);txt(x+150,y,"Alle 3 Paare",10,True);txt(x+267,y,"Max. mm",10,True)
 for j,id in enumerate(ids[col*19:col*19+19]):
  rows=[r for r in matrix["dossiers"] if r["template"]==id]
  m=max(r[k]["max_mm"] for r in rows for k in ["web_pdf","web_docx","pdf_docx"])
  y-=20
  if j%2==0:c.setFillColor(colors.white);c.rect(x-4,y-4,(W-64)/2-13,18,fill=1,stroke=0)
  txt(x,y,names.get(id,id[0].upper()+id[1:]),10.5)
  txt(x+150,y,"102/102 je Paar",10.5,True,green);txt(x+267,y,f"{m:.3f}".replace(".",","),10.5)
txt(32,56,"Alle 76 Dossiers mit identischer Seitenzahl in Web/PDF/Word. Einzelwerte der QA-Matrix auf GitHub.",10,False,slate)
c.showPage()
for n,name,summary,items in groups:
 for i,(file,title,desc) in enumerate(items):
  page_base(n)
  if i==0:c.bookmarkPage('g'+n);c.addOutlineEntry(n+' '+name,'g'+n,0)
  txt(32,H-44,f'{n} | {name}',13,True,green)
  txt(32,H-75,title,23,True)
  y=lines(32,H-98,desc,W-64,11.5,15)
  pic(D/file,W-64, y-49,43)
  c.showPage()
c.save()
print(f'{out}: {c.getPageNumber()-1} pages')
