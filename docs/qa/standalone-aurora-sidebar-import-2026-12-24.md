# Aurora: importierte Modern-/Executive-Sidebar

Auf der bereits geprüften Brief-Implementierung aufbauend, übernimmt Aurora
die expliziten Layout-IDs `modern` und `executive` mit der originalen
Aurora-Farbgebung. Der gemeinsame native Sidebar-Raster behält die
tatsächlichen Haupt- und Seitenrubriken. Die gemessenen Zeilenhöhen und
Abstände der Datums-/Textspalten werden als editierbare native Tabellen
ausgegeben. Der physische Fussbereich wird vor der Seitenaufteilung
reserviert; so kann der letzte Eintrag einer Seite weder in die Fusszeile
ragen noch im Word-Export eine zusätzliche Seite erzeugen. Keine
Schriftverkleinerung, keine Änderung am Standard-Classic-Aufbau.

## Abnahme

- 12 vollständige Dossiers, je Layout kompakt, Kontaktkopf, ohne Foto,
  lang (elf Praktika), gespiegelt 36% mit Blocksatz und vier halbe Rubriken.
  Alle drei Vergleiche jeweils 612/612 bekannte Positionen ≤2 mm;
  12/12 identische Seitenzahlen, die elf langen Praktika bleiben auf
  denselben zwei CV-Seiten als editierbarer Text erhalten.
- Sechs weitere Modern-Dossiers mit neu gebautem PDF-Bundle:
  erneut 306/306 je Vergleich, alle Seitenzahlen gleich.
- Tatsächliches Main mit Produktions-CSS und denselben Dossiers:
  alle 12 CV-Seitenzahlen gleich, 90/96 Rubriktitel ≤2 mm.
  In den zwei Fällen ohne Foto liegen 3 Titel jeweils minimal ausserhalb
  der Toleranz (2.004–2.019 mm).
- Import, Editieren, Reload und JSON-Roundtrip auf 390/768/1280 px
  sowie Halbbreiten und explizite Recovery für gespeichertes
  Sidebar-Masonry geprüft. 51 Unit-Tests bestanden.
- 76 Standarddossiers pro Vorlage unverändert gegenüber der letzten
  Abnahme; die drei Vergleichswerte bei 2 mm bleiben ≥99.9%.

Die echten DOCX-Dateien wurden in LibreOffice Writer geöffnet;
Microsoft Word Desktop bleibt separat zu prüfen. Weitere importierte
Sidebar-Vorlagen sowie freie und Masonry-Rubriken bleiben offen in #280.
Main, Dev und Render sind unverändert.

## Reproduktion

`generate-aurora-sidebar-fixtures.mjs` erstellt die 12 synthetischen Dossiers,
`capture-aurora-sidebar-reference.mjs` vergleicht die tatsächlichen
Web-Seiten. Der gemeinsame `check-brief-sidebar-results.py --template aurora`
prüft die unveränderten Exportmesswerte und die Seitengleichheit samt
nativen Texten. [Messwerte](standalone-aurora-sidebar-import-2026-12-24.json).
