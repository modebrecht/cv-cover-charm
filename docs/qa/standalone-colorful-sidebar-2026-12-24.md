# Petrol/Colorful: importierter Modern-/Executive-Aufbau

Die gespeicherten Layout-IDs werden respektiert. Die bestehende
Colorful-Kopfkarte wird nun auch in der echten Sidebar-Fassung
mit der geometrischen Farbfläche, Palette, Hauptspaltenversatz und
dem korrekten Abstand zur ersten Rubrik umgesetzt. Kein zusätzlicher
Layoutwähler und keine Änderung des gespeicherten Dossiers.
In Word werden Kartenhintergrund und Akzentleiste als nichtsemantische
Dekoration mit gemessenem A4-Rechteck ausgegeben, Titel/Name/Untertitel
als vollständig editierbare native Absätze. Die Abstände zum
Folgeinhalt bleiben unabhängig von der Karte. Individuelle Farben
werden übernommen, ein eigenständig frei platziertes Bild bleibt
unabhängig, der unerwünschte kompakte Word-Footertext wird nicht
zusätzlich eingeblendet. Die gewünscht ruhigen Standardrubriken
ohne führende Striche und Pillen bleiben unverändert.

## Abnahme

- 12/12 vollständige Dossiers (Modern/Executive; kompakt,
  Kontaktkopf, lang, ohne Foto, gespiegelt, halbe Rubriken),
  **612/612 Anker je Formatpaar innerhalb 2 mm**, identische Seitenzahl.
- Drei zusätzliche Dossiers mit geänderter Palette, langem Namen
  inklusive Untertitel und separat freiem Foto: **153/153 Anker je
  Paar**, identische Seitenzahl, Name/Untertitel vollständig in
  beiden PDF-Ausgaben und im nativen Word-XML.
- Physische Lage und Grösse der 15 tatsächlichen Kartenleisten sowie
  der 13 Fotos in allen drei Ausgabeformaten kontrolliert:
  maximale Lagedifferenz Karte .354 mm, Foto .5 mm. Die abweichende
  individuelle orange Leiste ist auch im nativen Word-Dokument
  gemessen (RGB-Abweichung höchstens zwei je Kanal).
- Main-Web-Quercheck: 12/12 gleiche CV-Seitenzahl; 96/96 Rubriktitel
  auf derselben Seite, 90/96 innerhalb 2 mm, sechs Titel der Seitenrubriken
  in den zwei No-Photo-Spezialfällen maximal 2,019 mm früher. Separater Vergleich;
  die drei Standalone-Formatpaare sind 100 %.
- 390/768/1280: drei echte Import-/Edit-/Reload-/JSON-Roundtrips,
  drei Halbrubriken-Tests und drei ausdrückliche Recovery-Tests
  für noch nicht unterstütztes Masonry; 52 Units.
- 76/76 Standarddossiers pro Vorlage unverändert (kompakt
  1938/1938 je Paar; Kontakt 1938/1938, 1937/1938, 1937/1938).
  Kein Eingriff in Main, Dev oder Render.

[Messwerte](standalone-colorful-sidebar-2026-12-24.json) ·
[Foto- und Kartengeometrie](standalone-colorful-sidebar-visual-2026-12-24.json).

Reproduktion über `generate-colorful-sidebar-fixtures.mjs`,
`generate-colorful-sidebar-extra-fixtures.mjs`,
`capture-colorful-sidebar-reference.mjs`,
`check-colorful-sidebar-results.py` und
`check-colorful-sidebar-visual.py`; die native Word-Datei wird
tatsächlich in LibreOffice gerendert. Word Desktop/iPad sowie weitere
gespeicherte Sonderlayouts bleiben offen.
