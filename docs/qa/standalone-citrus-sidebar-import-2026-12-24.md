# Citrus: importierte Modern-/Executive-Sidebar

Citrus übernimmt explizit gespeicherte Modern-/Executive-Layouts.
Der Original-Farbverlauf, die gerundete Schreibfläche und der seitliche
Fotobereich werden separat gemalt; der Word-Export behält editierbare
Tabellen, Texte und Foto. Datumszeilen verwenden den gemessenen
Zeilenabstand. Der tatsächliche A4-Fotorahmen wird unabhängig vom Beginn
des Haupttexts verankert. Das vorher vereinheitlichte Geburtsdatum
bleibt in derselben ruhigen Kontakt-Typografie (kein separater Block).

## Abnahme

- 12 komplette Dossiers (2 Layout-IDs × 6 Szenarien): kompakt,
  Kontaktkopf, ohne Foto, auf 2 CV-Seiten mit 11 Praktika, gespiegelte
  36%-Sidebar mit Blocksatz und je zwei Halbbreiten in beiden Spalten.
  Alle drei 2-mm-Textpositionsvergleiche 612/612; alle Seitenzahlen
  gleich. Die 11 Praktika stehen in beiden PDFs jeweils einmal auf
  derselben Seite und sind nativ im Word-XML vorhanden.
- 10 Dossiers mit Foto: tatsächliche physische Position des synthetischen
  Fotos ≤0,334 mm in Web/Exporten, PDF und Writer dieselbe gemessene
  Position. Der native Fotoanker ersetzt nur den falschen Bezugspunkt,
  nicht den Textfluss; der crop bleibt erhalten.
- Main-Quercheck: 12/12 gleiche CV-Seitenzahlen. Die Nebenrubriken
  beginnen aufgrund des vereinheitlichten Geburtsdatums rund 3,7–6,8 mm
  früher. Beim langen Dossier befindet sich eine Praxisstation wegen der
  sicheren Fussreserve auf einer anderen CV-Seite als in Main, die
  Referenzen entsprechend 22,2 mm tiefer auf der zweiten Seite. Das
  ist ein separater Vergleich mit Main, kein interner Exportabstand.
  Foto, Farben und Titelpositionen wurden auch visuell kontrolliert.
- 390/768/1280 px: echte Import-/Edit-/Reload-/JSON-Roundtrips,
  halbe Rubriken auswählbar; noch nicht unterstützte freie/Masonry-
  Layouts bleiben gespeichert und können ausdrücklich zurückgestellt
  werden. 51 Units. Die Standardmatrix wird pro Vorlage abgeglichen.

Microsoft Word Desktop und iPad bleiben separat zu prüfen. Keine
Änderung an Main, Dev, Render, kein neuer globaler Layoutwähler.
Die noch nicht unterstützten importierten Layoutkombinationen bleiben
in #280 offen.

## Reproduktion

`generate-citrus-sidebar-fixtures.mjs` erzeugt zwölf synthetische
Dossiers. `capture-citrus-sidebar-reference.mjs` erfasst tatsächliche
Main- und Standalone-Seiten. `check-brief-sidebar-results.py --template citrus`
prüft Text- und Seitenergebnisse. `check-sidebar-photo-anchors.py` prüft
zusätzlich reale Bildkoordinaten für die zehn Fälle mit Foto.
[Messwerte](standalone-citrus-sidebar-import-2026-12-24.json).
