# Weitere importierte Legacy-CV-Aufbauten (24.12.2026)

Teilabnahme zu #280. Modern, Citrus, Edge, Studio 3, Forest Flow, Edel Dark, Neon und Mono Luxe unterstützen die bereits gespeicherten Layout-IDs `minimal` (Luftig), `timeline` und `editorial` (Magazin) im einspaltigen, vollbreiten Rubrikfluss. Kein neuer globaler Layoutwähler und keine Migration der importierten IDs. Nicht abgenommene Kombinationen bleiben unverändert gespeichert.

## Umsetzung und Sichtprüfung

- Die tatsächlichen Main-Produktionsregeln der einzelnen Vorlagen bleiben sichtbar: individuelle Rubrikdichte, Datumsrails, Timeline-Achse/Marker und Magazin-Trennlinie. Citrus übernimmt im alten Layout die gepaarten persönlichen Angaben in editierbaren Word-Zellen. Bei fehlendem Foto wird die gemessene Kopfgeometrie nur für den eindeutig identifizierten Kontaktblock übernommen.
- Die Magazin-Messreserve von 0,5 mm pro Zeile und der Erhalt kurzer zusammenhängender Listen passen die Seitenumbrüche an den Main-Aufbau an. Keine Verkleinerung von Schrift oder Textverlust. Eine alte native Randreserve darf nur dann entfallen, wenn der gemessene Browser-Inhalt tatsächlich in den verfügbaren A4-Bereich passt.
- Direkter Vergleich mit dem tatsächlichen Main-Renderer des Commits `edd62e18933c26670f22901b2b19057d7240ae53` mit öffentlichen Produktionsflags, originalem CSS und gleichen Daten: 24 kompakte CV-Fälle, gleiche CV-Seitenzahl und gleiche Seitenzuordnung der Rubriktitel. Die gemessene Überschriftenposition zwischen den zwei App-Editionen ist separat im JSON aufgeführt; sie ist nicht identisch mit dem 2-mm-Test der drei Ausgabeformate. Studio 3 behält die von Matthias freigegebene rundere Kopfdekoration und die entfernten führenden Rubrikstriche; die Kopf- und Rubrikgeometrie unterscheidet sich daher noch sichtbar vom ursprünglichen Main. Keine Behauptung einer pixelidentischen Kopie.
- Sichtproben aller drei Varianten und der langen zweiten CV-Seiten. Keine abgeschnittenen Einträge oder zusätzlichen leeren Seiten.

## Reproduktion

1. Erzeuge die Matrix mit `node scripts/standalone/generate-legacy-matrix-fixtures.mjs <canonical-fixtures> <out>` aus den unveränderten kompakten und Kontaktkopf-Standarddaten.
2. Miss je Situation/Variante die acht Vorlagen mit `measure-internal-triads.mjs` und dem unveränderten `score-internal-triads.py --expect 8`; die PDF-Dateien werden tatsächlich heruntergeladen, der DOCX ist native Word-Struktur und wird mit LibreOffice zu PDF gerendert. Der Scorer wurde nicht geändert.
3. Verwende `capture-legacy-main-reference.mjs` gegen den tatsächlichen gepinnten Main-QA-Harness (siehe vorherige Main-Produktionsreferenz; CSS und öffentliche Produktionsflags müssen aktiviert sein).
4. Prüfe die 96 Ergebnisse und alle zusätzlichen Langtext-Einträge mit `check-legacy-matrix-results.py <matrix-results> --main-reference <main-results> --out <report.json>`. Die Originaldaten bleiben auch beim Formular-Edit, Reload und JSON-Roundtrip erhalten (`test-cv-legacy-import.mjs`).

## Grenzen

Die übrigen 30 Vorlagen, gemischte Halbbreiten-/Masonry-/freie Rubrikpositionen in alten Aufbauten und weitere Sidebar-/Personenlayouts sind in #280 noch nicht abgenommen. Microsoft Word Desktop und reale iPad-Abnahme sind separat offen. Main, Dev und Render wurden nicht geändert.

## Ergebnis der finalen Paketversion

- **96/96** Testdossiers mit gleicher Seitenzahl in allen drei Formaten, **4'896/4'896** Positionen je Paar innerhalb 2 mm (100 %). Maximalabstand Web↔PDF 0,447 mm, Web↔DOCX 1,930 mm, PDF↔DOCX 1,972 mm. 216 zusätzliche Praktikumseinträge in beiden PDFs und im editierbaren Word-XML vollständig nachgewiesen.
- 24/24 echte Import-/Edit-/Reload-/JSON-Roundtrips bei 390/768/1280 px, keine Datenänderungen an Geschwisterdokumenten und keine externen Requests. 114/114 Layout-ID-Entscheidungen (acht freigegebene Vorlagen; übrige werden nicht umgedeutet), 51 Modultests, 90 Scrollkontrollen, 18 Vorlagenwechsel.
- Main-Sichtvergleich: 24/24 CV-Seitenzahlen und 168/168 Überschriften auf derselben Originalseite. Abstandsabweichungen zwischen Main und Standalone getrennt dokumentiert.
- 76/76 Standarddossiers unverändert, pro Vorlage exakt gleiche Seitenzahl und 2-mm-Ergebnisse: Kompakt 1'938/1'938 in jeder Paarung; Kontakt 1'938/1'938 Web↔PDF, 1'937/1'938 Web↔DOCX und PDF↔DOCX. Aggregiert 100 / 99,97 / 99,97 %. Alle sechs vorher festgelegten Kennzahlen bleiben mindestens 99,9 %. Kein geänderter Scorer.
