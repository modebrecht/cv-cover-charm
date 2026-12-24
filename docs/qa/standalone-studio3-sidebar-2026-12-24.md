# Studio 3: importierter Modern-/Executive-Aufbau

Die freigegebene rundliche, dunkelgraue Signatur oben rechts bleibt
erhalten. Sie erscheint nur dort, wo sie nicht mit Folgeseiteninhalt
kollidiert. Der gespeicherte Sidebar-Aufbau erhält die 58-mm-Schiene,
den vertikal unabhängigen Foto-/Kontaktbereich und den vorlagentypischen
Hauptspalten-Kopf. Die explizite Kontaktkopfwahl bleibt mit allen
Kontaktdaten funktionsfähig. Die entfernten führenden Rubrikstriche,
ruhige Geburtsdatumsdarstellung, individuelle Felder und vorhandenen
Classic-Dossiers bleiben unverändert.

Die native DOCX-Stories verwenden das exakt gleiche physische A4-Raster
wie der Standalone-Renderer. Der optionale Rasterparameter im
gemeinsamen DOCX-Modell wird ausschliesslich für den importierten
Studio-3-Aufbau gesetzt, nicht für beliebige Dokumente. Native
Schrift-/Zeilenabstände werden aus der beobachteten Kopf- und
Rubrikgeometrie übernommen. Der vertikale Abstand zwischen Header
und Rubrik ist echter bearbeitbarer Word-Abstand, kein Textbild.
Eine kleine A4-Fussreserve verhindert eine zusätzliche Writer-Seite
beim gemessenen Umbruch langer Einträge.

## Abnahme

- 12/12 tatsächliche Dossiers (Modern/Executive, kompakt, Kontaktkopf,
  11 Praktika, ohne Foto, gespiegelt und Halbrubriken) mit identischer
  Seitenzahl; **612/612 Standardanker je Formatpaar bei 2 mm**.
  Langer Fall von vier Web-/PDF- und fünf Writer-Seiten auf
  **vier Seiten in allen Formaten**. Alle Praktikainhalte und native
  Word-Textfelder erhalten.
- 24 zusätzlich unabhängig gemessene Kopfanker (Titel und Name):
  100 % je Paar innerhalb 2 mm, max. 1,524 mm. Die PDF-Position folgt
  dem tatsächlichen Rasterbild, nicht einer blossen Extraktion.
- 10 physische Porträt- und 10 Signaturprüfungen (Lage und Grösse),
  maximale Lageabweichung 0,25 mm zwischen den Ausgaben.
- Direkter Main-Web-Quercheck: alle 12 CV-Seitenzahlen und 96
  Rubrikseiten gemeinsam. Der horizontale Unterschied der Überschrift
  von etwa 3,45 mm (maximal 3,75 mm) ist die absichtlich entfernte führende Linie.
  Vertikale Abweichung maximal 4,24 mm, mit denselben Rubrikseiten.
  Die neue kleinere gerundete Signatur bleibt wie vom Nutzer
  freigegeben erhalten; die ältere Main-Form überlagert im langen
  Referenzfall auf Seite 2 Text.
- 390/768/1280 px: 3 echte Import-/Edit-/Reload-/JSON-Roundtrips,
  3 Halbrubriken-Prüfungen und 3 explizite Recovery-Kontrollen für
  noch nicht portiertes Masonry; 53 Units.
- 76/76 Standarddossiers pro Vorlage unverändert: kompakt 1938/1938
  in allen drei Paaren; Kontakt 1938/1938, 1937/1938, 1937/1938.
  Kein Eingriff in Main/Dev/Render.

[Messwerte](standalone-studio3-sidebar-2026-12-24.json) ·
[Foto-/Signatur-/Kopfgeometrie](standalone-studio3-sidebar-visual-2026-12-24.json).

Reproduzierbar mit `generate-studio3-sidebar-fixtures.mjs`,
`capture-studio3-sidebar-reference.mjs`,
`check-studio3-sidebar-results.py` und
`check-studio3-sidebar-visual.py`. Echte PDF und in LibreOffice
gerenderte native DOCX-Dateien. Word Desktop/iPad und weitere
gespeicherte Sonderlayouts sind separat noch offen.
