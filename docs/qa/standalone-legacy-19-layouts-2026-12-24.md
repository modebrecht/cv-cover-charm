# Import älterer CV-Aufbauten: 19 Vorlagen (24.12.2026)

Teilabnahme zu #280, Nachfolge der [acht Vorlagen](standalone-expanded-legacy-layouts-2026-12-24.md). Neu: Edel, Gallery, Orbit, Pastell, Seriös, Studio 2, Sunrise, Verlauf 2, Verlauf 3, Warm 2 und Welle. Die drei alten IDs `minimal`, `timeline` und `editorial` bleiben im vollbreiten einspaltigen Rubrikfluss unverändert gespeichert.

- Der native Kontaktkopf berücksichtigt die gemessene Freifläche zwischen Bild und letzter persönlicher Angabe. Damit bleibt die erste Rubrik unter dem Foto und die nachfolgenden Positionen entsprechen der Web-Ansicht; kein Überdecken, keine veränderten Schriftgrössen.
- Bei fehlendem Foto werden die gemessenen Titel-/Namensabstände für Edel, Pastell und Verlauf 2/3 in die native Kopfgeometrie übernommen. Die gemessene grosse Rubrikführung bei Studio 2 bleibt durch einen echten nativen Abstand vor der Rubrik darstellbar, ohne Validierungsgrenzen für die gezeichnete Linie zu lockern.
- Welle: native untere Randreserve respektiert die tatsächliche sichtbare Seitenfläche, falls die letzte Textzeile dort nachweislich Platz hat. Keine künstliche weitere Seite, keine Kürzung und kein Verkleinern von Text.
- Main-Magazin-Messreserve berücksichtigt die elf zusätzlichen Vorlagen und hält kurze Listen zusammen. Die direkte Sichtprobe mit dem gepinnten Original Main zeigte gleiche Seitenzahl und gleiche Rubrikseiten; separate Positionsabweichungen sind im JSON dokumentiert, nicht mit dem internen 2-mm-Wert zu verwechseln.
- Noch nicht abgenommene alte Layouts bleiben unverändert im JSON und werden nicht als ein geprüftes Classic-Layout ausgegeben. Kein zusätzlicher Layoutwähler; Main, Dev, Render bleiben unverändert. Realer Microsoft Word Desktop und iPad bleiben getrennte Abnahmen.

Reproduktion mit `generate-legacy-matrix-fixtures.mjs`, `measure-internal-triads.mjs`, unverändertem `score-internal-triads.py`, `capture-legacy-main-reference.mjs` und `check-legacy-matrix-results.py` mit der expliziten Liste der 19 Vorlagen.

## Resultat

- **228/228 Testdossiers** (19 Vorlagen × 3 Layoutvarianten × 4 Situationen: kompakt, Kontaktkopf, lang, ohne Foto) mit gleicher Seitenzahl. **11'628/11'628 Positionen je Ausgabe-Paar bei 2 mm**. 513 zusätzliche Praktikumseinträge in beiden PDFs und im editierbaren Word-XML nachgewiesen.
- 33/33 zusätzliche echte responsive Import-/Edit-/Reload-/JSON-Roundtrips (390/768/1280 px), 114/114 Layout-Guard-Entscheidungen, 51 Modultests. Früherer Acht-Vorlagen-Test: 24/24 Roundtrips, 90 Scrollkontrollen, 18 Vorlagenwechsel; kein geänderter Scorer.
- Main-Referenz: 57/57 gleiche CV-Seitenzahl und 399/399 Rubriktitel auf derselben Seite. Abstandsabweichungen unabhängig von der internen Exportmessung dokumentiert.
- 76/76 Standarddossiers exakt gleich wie vorher, je Vorlage unverändert: kompakt 1'938/1'938 pro Paar, Kontakt 1'938/1'938 Web↔PDF, 1'937/1'938 Web↔DOCX und PDF↔DOCX. Aggregiert 100 / 99,97 / 99,97 %. Alle sechs Kennzahlen weiterhin mindestens 99,9 %.
