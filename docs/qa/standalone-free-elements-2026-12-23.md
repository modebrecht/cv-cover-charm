# Standalone: freie Elemente – Zwischenabnahme (#285 / #284)

Nur Standalone-Branch; keine Änderungen an Main, Dev oder Render.

## Implementiert und in der Browser-Oberfläche getestet

- «+ Element» nutzt die acht Main-Typen: Text, Textpille, Bild, Trennlinie, Kreis, Rechteck, Linie und Freihand. Alle drei Dossierteile verwenden die Main-kompatiblen Felder und Styles.
- Je ein echter UI-Lauf bei 390 (Touch), 768 und 1280 px mit neun Elementen: alle acht Typen plus zweites Bild. Beschriftung, Text, Fett, Kursiv, Unterstrichen, Ausrichtung, Zeilenhöhe, Laufweite, Farbe, Verlauf, Deckkraft und Bildzuschnitt gesetzt. Bild gezogen und skaliert, Freihand gezeichnet, Entfernen/Rücknahme, JSON-Export/Reimport. Unbeteiligte Dossierteile und das erste Zusatzbild bleiben unverändert. Keine externen Browser-Anfragen oder JavaScript-Fehler.
- Editierbare Word-Textframes und einzelne native Bilder/Anker; Dekorationen werden einzeln gezeichnet, nie das ganze Dokument in ein Bild umgewandelt. Ausrichtung der Zusatzbilder innerhalb der Sidebar korrigiert: keine Zell-relative Verschiebung.
- **3/3** vollständige Dossiers mit je drei Seiten in PDF und LibreOffice-DOCX. **6/6** Zusatzbilder (je zwei pro Dossierteil) mit sichtbaren Farbkanten, maximale PDF/DOCX-Kantenabweichung 0,36 mm. Native Bild-/Textanker im DOCX-XML geprüft.
- CV/Brief: freie Elemente einer existierenden Folgeseite zuweisen. Für zwei lange explizit paginierte Prüfdossiers **5/5 Seiten** in beiden Formaten, Zusatztext auf der richtigen physischen Seite (CV 5, Brief 3), Originaltextanker 1,31 mm Abweichung. Ohne sichere native Seitengrenze verweigert der Export die nicht unterstützte Platzierung ausdrücklich. PDF bleibt verfügbar.
- Drei UI-Exporte und separate importierte Testfälle mit jeweils sieben farblich markierten Elementen in allen drei Teilen visuell verglichen. Freie Formen/Bilder können absichtlich über Bestandstext positioniert werden; Gestaltung der Standardvorlagen wird nicht verändert.

## Regressionsschutz

Alle 76 Standarddossiers haben dieselbe Seitenzahl und exakt dieselben per-Vorlage-Zähler wie der vorherige freigegebene Stand. Je 1'938 Textpositionen; Toleranz 2 mm.

| Standard | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|
| Kompakt | 1'938/1'938 (100 %) | 1'938/1'938 (100 %) | 1'938/1'938 (100 %) |
| Kontakt | 1'938/1'938 (100 %) | 1'937/1'938 (99,95 %) | 1'937/1'938 (99,95 %) |

Alle 41 Standalone-Unit-Tests bestanden.

## Noch offen

- Main-Parität des Inspektors vollständig prüfen: Vorlagenelement statt nur eigene Elemente auswählen und ausblenden, Wiederherstellung, Ebenen/Bindungen, Format-/Verlaufspresets und kontextuelle fieldTypography, Übernahme der gewünschten Titelblatt-Elemente. Weitere Tastatur-/Fokus-/Scroll-Checks mit freien Elementen.
- Native Hintergrundtext-, Bilddeckkraft- und mehrzeilige freie Pillenexporte sind noch nicht akzeptiert; dort wird ausdrücklich ein Fehler statt stiller Auslassung angezeigt. Word Desktop nicht geprüft.
- Individuelle natürliche Word-Umbrüche sind nicht gleichbedeutend mit expliziten Seitengrenzen. Absichtlich extremer benutzerdefinierter CV-Fall (63 mm erster oberer Rand / 42 mm Folgerand, 12 Praxisstationen) ergab 7 PDF / 8 Writer-Dossierseiten auch im Brief-Element-Test ohne freies CV-Element; getrennt unter #287 abnehmen. Keine globale 99,9-%-Behauptung für individuelle Layouts.
- #284: Foto-/Mehrbild-Endabnahme mit langen Dossiers und Word Desktop bleibt offen.

[Messdaten](standalone-free-elements-2026-12-23.json)
