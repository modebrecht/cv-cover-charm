# Acht weitere importierte Modern-/Executive-Sidebars

Sonne, Freundlich, Edel Dark, Edel, Welle, Pastell, Klassisch und Mono Luxe
respektieren jetzt die gespeicherten Modern-/Executive-IDs. Es wird kein
weiterer globaler Layoutwähler eingeführt. Originale Dichte, Typografie,
Fotogeometrie, Kopfgestaltung und Seitenrail bleiben erhalten; die
vereinheitlichte Kontaktzeile für das Geburtsdatum bleibt absichtlich
bestehen. Native Word-Datumszeilen übernehmen die gemessene A4-Zeilenhöhe.
Bei Mono Luxe verhindert die gemessene knappe Zeilenbreite im Blocksatz
eine zusätzliche Zeile durch Word-Halbpunkt-Rundung; der Schriftgrad
bleibt unverändert und nur die benötigte horizontale Skalierung wird
innerhalb 96–100 % eingesetzt.

## Abnahme

Kompakt, Kontaktkopf, lang mit elf Praktikumseinträgen, ohne Foto,
gespiegelte Sidebar mit 36 % und Blocksatz sowie je zwei halbbreite
Rubriken in beiden Spalten, jeweils für beide gespeicherten Layout-IDs.

- 96/96 Dossiers, 4'896/4'896 Textpositionen pro Exportpaar innerhalb 2 mm, alle Seitenzahlen gleich, tatsächliche
  Web-/PDF-/LibreOffice-DOCX-Ausgabe (keine OCR-Schriftkantenwertung).
- 80 echte Fotopositionsprüfungen; die physische A4-Fotogrösse wird ebenfalls
  unabhängig geprüft. Lange Praxiszeilen behalten Inhalt, native
  Textbearbeitbarkeit und Seitenmitgliedschaft.
- Direkter Main-Web-Quercheck: alle 96 CV-Seitenzahlen und alle 768
  Überschriften-Seiten gleich; 694/768 Überschriften innerhalb 2 mm.
  Abweichungen im Normal-/Halbrubrikenfluss: vereinheitlichtes Geburtsdatum
  und ruhige Seitenrubrikabstände ohne Foto (max. 3,39 mm früher);
  Referenzen nach Halbrubriken in zehn Fällen bis 5,56 mm früher, x nahezu
  identisch. Dies ist der separate Main-Vergleich, kein Fehler im internen
  Web/PDF/DOCX-Vergleich. Sichtkontrolle der Farbflächen und Fotoanker.
- 24 echte Import-/Edit-/Reload-/JSON-Roundtrips und 48 Kontrollen für
  Halbrubriken bzw. ausdrücklich bestätigte Rückkehr von noch nicht
  unterstütztem Masonry bei 390/768/1280 px. Keine stillen Änderungen
  am gespeicherten Design oder anderen Dossierteilen. 51 Units.
- 76/76 kanonische Standarddossiers sind pro Vorlage exakt unverändert gegenüber der veröffentlichten
  Citrus-Version (kompakt 1938/1938 je Paar; Kontakt 1938/1938, 1937/1938, 1937/1938). Keine Änderung an Main/Dev/Render.

[Messwerte](standalone-eight-sidebar-imports-2026-12-24.json) ·
[Fotoprüfung](standalone-eight-sidebar-photos-2026-12-24.json).

## Reproduktion

`generate-eight-sidebar-fixtures.mjs` erzeugt die 96 synthetischen
Importfixtures. `capture-eight-sidebar-reference.mjs` vergleicht
tatsächliche Main-/Standalone-A4-Ansichten.
`check-five-sidebar-results.py --templates sonne,freundlich,edelDark,edel,welle,pastell,klassisch,monoLuxe`
prüft reale Exporte, native Praktika und Standardregression.
`check-sidebar-photo-anchors.py --expect 80` kontrolliert Fotoort und Grösse.

Word Desktop und iPad bleiben separat zu prüfen. #280 bleibt offen für
weitere gespeicherte Modern-/Executive-Aufbauten und Sonderplatzierungen.
