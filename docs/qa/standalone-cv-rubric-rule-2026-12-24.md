# Standalone – explizite Rubriktitel-Trennlinie (#280)

24.12.2026. Ausschliesslich `standalone-php`, Basis `ae454293`.
Die Rubriktitel-Karte enthält jetzt wie Main die Auswahl **Vorlage / Keine / Ganze Breite**. Der alte nur bei Classic sichtbare Schalter entfällt. Importierte Altwerte `short` werden wie in Main als ganze Linie dargestellt; die gespeicherten Werte werden dabei nicht geändert. Die Wiederherstellung setzt auch die Linie auf die Vorlage zurück. Keine standardmässigen Pillen oder führenden vertikalen Striche.

## Implementierung

- Das tatsächliche A4-DOM bestimmt den verbleibenden horizontalen Platz neben einer einzeiligen Überschrift. Ein langer, umgebrochener Titel wird nicht künstlich verkleinert, um eine Linie anzubringen.
- PDF verwendet dieselbe Darstellung. DOCX besitzt eine native, nicht umbrechende, an die editierbare Überschrift gebundene Linie. Es wird kein Text gerastert und kein zusätzlicher Absatz eingefügt.
- Die bestehende geprüfte Körper-/Foto-/Kontaktgeometrie bleibt Basis der Word-Ausgabe; nur die ausdrücklich gewählte Rubrikgestaltung wird danach angewandt. Kein Umschreiben der gespeicherten Daten.
- Tatsächlich gemessene Titelgrösse, Gewicht, Tracking und Grossschreibung werden verwendet. Georgia wird nur dann durch Times New Roman ersetzt, wenn der Browser nachweislich bereits auf exakt diese vorhandene CSS-Fallback-Schrift ausweicht.
- Native Zeichenfläche und reale Tabellen-Spaltenbreite begrenzen die Linie. Bestehende Validierungsregeln für unveränderte Vorlagen bleiben unverändert. Der Verlauf-Hintergrund der Rubrik bleibt als eigene nichtsemantische Fläche erhalten.

## Reproduzierbare Abnahme

`test-cv-rubric-rule.mjs` wählt die Linie in der echten Oberfläche, lädt die Einzel-CV-PDFs und nativen DOCX-Dateien herunter und prüft Reload, Zurücksetzen, unveränderte Dossierdaten sowie keine Fremdanfragen. `score-cv-rubric-rule.py` prüft anhand der tatsächlichen A4-Koordinaten den farbigen Strich im direkten PDF und im Writer-PDF (native Form plus gerenderte Farbe), die Position gegenüber der editierbaren Rubriküberschrift und Nichtüberlappung. Ausdrücklich keine Linie muss in beiden Dateien fehlen. Die 38 Standardvorlagen werden einzeln getestet, Modern zusätzlich als echte Sidebar mit langem umgebrochenem Titel. Drei weitere reale Fälle mit explizit 11 pt, 3 px Abstand und nicht fettem Titel sowie JSON-Download/Import und Altwert `short` bei 390/768/1280 px.

Die relative Linienposition zur Überschrift ist bewusst **nicht** mit einer absoluten 2-mm-Parität aller beliebigen individuellen Layouts gleichzusetzen. Die getrennte Standardmessung verwendet wie bisher 38 Vorlagen × 2 Kopfmodi, alle drei Exportvergleiche mit derselben 2-mm-Methode. Microsoft Word und tatsächliches iPad bleiben separat zur Abnahme offen.

## Messergebnisse

| Test | Sichtbar in PDF | Sichtbar in Writer | Beide ohne Linie bei «Keine» | Horizontal ±2 mm | Relativ zur Überschrift ±2 mm |
|---|---:|---:|---:|---:|---:|
| Alle 38 Classic-Vorlagen | 266/266 | 266/266 | 266/266 | 266/266 | 266/266 |
| 3 responsive, individuell gestaltete Fälle inkl. Modern Sidebar | 21/21 | 21/21 | 21/21 | 21/21 | 21/21 |

- Alle 41 Fälle: Web Voll/Keine, PDF Voll/Keine, DOCX Voll/Keine jeweils dieselbe einzelne CV-Seite. Alle 287 sichtbaren Striche sind vom tatsächlichen Text getrennt, maximale horizontale Abweichung 0,037 mm, grösste relative vertikale Abweichung 1,838 mm. Bei umgebrochenem Sidebar-Titel bleibt die Linie bewusst weg. Beim Vergleich Voll vs. Keine haben 287/287 zugehörige native Textabsätze dieselbe Typografie.
- Ausdrücklich gesetzte Linien und Farben verändern nicht die normale Vorlage. Die native Text-/Zeilenhöhe und der bisherige Absatzrahmenabstand bleiben beim Austausch erhalten. **Absolute** Linienposition bei expliziter Gestaltung: 210/266 Classic innerhalb 2 mm (max. 3,904 mm); 15/21 individuell gestaltete Fälle innerhalb 2 mm (max. 6,707 mm, Citrus). Die verbleibende absolute Abstandsabweichung folgt der gesamten nativen Rubrik-/Inhaltsgeometrie, nicht einer überlappenden oder fehlenden Linie; sie wird im noch offenen Layout-/Abstandsbereich weiterverfolgt.
- 45/45 Unit-Tests, 90/90 Scrollkontrollen, 18/18 Vorlagenwechsel. Vorbestehender CV-Editor-Design-Test aktualisiert und bestanden (Tastatur, vier Vorlagenwechsel, Reload, Export, unveränderte Daten).
- Standarddossiers: Kompakt 1938/1938 pro Paarung; Kontakt 1938/1938 Web–PDF, 1937/1938 Web–DOCX und PDF–DOCX. Gesamt **100 / 99,97 / 99,97 %**; 76/76 gleiche Seitenzahl. Per Vorlage unverändert; einziger vorhandener Ausreisser Mono Luxe, Schnupperlehre Informatik (2,124 mm). Kein neuer Fehler und kein gelockertes Toleranzkriterium.

[Messdaten](standalone-cv-rubric-rule-2026-12-24.json).
