# Standalone: Elementinspektor und kontextuelle Feldformatierung (#285)

Nur Standalone-Branch. Weiterführung der [ersten Zwischenabnahme](standalone-free-elements-2026-12-23.md). Die bestehende mobile/desktop A4-Vorschau und das gespeicherte Main-Dossierformat sind weiterhin die Quelle für PDF und native Word-Dokumente.

## Verhalten und Abnahme

- **Vorlagenelemente:** Titelblatt-Element in der echten Vorschau auswählen, per Tastatur/Touch/Maus verschieben, bearbeiten, Bindung (z. B. Name an Berufsbezeichnung) an der aktuellen physischen Position lösen, ausblenden, sofort rückgängig machen, einzeln wieder einblenden und exakt zur Vorlage zurücksetzen. Kein Löschen der Vorlageninhalte. Vorlagenelemente und eigene Elemente sind im Inspektor getrennt.
- **Eigene Elemente:** Alle acht Typen; Position/Grösse/Proportionen, freie Seitenzuordnung, numerische A4-Grenzen. Echte 390/768/1280-Pixel-UI-Tests mit Ziehen, Skalieren, Auswahl/Abwahl per Escape, Löschen/Rücknahme, Fokus und Scroll-Erhalt. Über den kontextbezogenen «Element bearbeiten»-Knopf wird der vorhandene Gestalten-Inspektor auf Wunsch geöffnet.
- **Textwerkzeuge:** Bezeichnung und Originalwortlaut bleiben unabhängig von Grossschreibung; Schriftart, Grösse, Fett/Kursiv/Unterstrichen, Ausrichtung, Aufzählung, Zeilenhöhe, Laufweite, Text- und Pillenfarbe, Innenabstand und Deckkraft. In allen drei Dossierteilen tatsächlicher PDF-/Word-Export; native Word-Runs enthalten z. B. Times New Roman, 13 pt, Fett/Kursiv/Unterstrichen/Grossschreibung mit Originaltext `Eigener Testtext`. Bei Textdeckkraft nutzt Word wie Main die Farbkomposition; die Darstellung auf nicht einfarbigen Hintergründen kann abweichen.
- **Form-/Bildwerkzeuge:** Füllung, Linie, Linienstärke, Ecken, Verlauf mit Main-Richtungspresets (0/90/135/180/225°), beide Stopps, Deckkraft, Bilddatei, Rahmenfarbe und Ausschnitt, gesperrte/freie Proportionen. Vorder-/Hintergrundebene für eigene Elemente. Drei reale UI-Dossiers, je neun freie Elemente inkl. zweitem Bild, drei Seiten in PDF und Writer; 6/6 getestete Hintergrundanker im DOCX mit `behindDoc=1`, tatsächliches Raster von PDF und Writer visuell verglichen.
- **Kopieren:** Main-Funktionen `coverCopyChoices` / `copyCoverElements` direkt wiederverwendet. Ein Dialog in Ausfüllen und Gestalten für CV/Brief, Auswahl initial leer; Abbruch ändert nichts. Neue Elementidentitäten, Ziel-Farben explizit aus der Quelle übernommen, keine späteren Weiterleitungen; Titelblatt und Geschwisterdokument unverändert. Reale Text-/Form-Kopien in beiden Zielteilen auf 390/768/1280 px und zusätzliche echte Bildkopie (Classic). Dossier-JSON-Roundtrips mit Originaldaten, Bildern und Styles.
- **Feldtoolbar:** Bei markiertem CV-/Briefformulartext wie Main «Text» (Formatierung entfernen), Fett, Kursiv, Unterstrichen, ohne neue globale Farbe. Speicherung im bestehenden `fieldTypography`-v1-Sidecar anhand der stabilen semantischen IDs, nicht sichtbarer Textgleichheit; Wertänderung und Zeilenumordnung behalten die Formatierung am selben Feld. Doppelte Schul- und Hobbytexte mit unterschiedlichen Identitäten geprüft. Ungebundene alte IDs bleiben erhalten und werden nicht wild auf anderen Text übertragen. Formatierungsänderung auch allein im Verlauf wiederherstellbar; anderer Dossierteil und Foto bleiben erhalten.
- **Native Feldformatierung:** Für drei Modern-UI-Fälle und einen Classic-Fall tatsächliche PDF/Word-Dateien. Vorname separat kursiv, Schulzeile und Betreff kursiv/unterstrichen und explizit nicht fett, Empfängerfirma fett. Classic zusätzliche Felder: Geburtstag, Sprache, Hobby, Rubriktitel, Senderadresse, Datum, Beilage, individueller Kopf- und Fusstext. In DOCX-XML native B/I/U-Runs einschliesslich gemessener Kopf-/Fussrahmen verifiziert. Raster in Writer und PDF kontrolliert; keine globalen 2-mm-Zahlen für individuelle Sonderlayouts.
- **Folgeseiten:** Zwei explizit paginierte lange Dossiers je 5/5 Seiten, freier Text auf korrekter CV-/Brief-Seite; 1,31 mm PDF/Writer-Ankerabweichung. Verwaiste Seitenzuordnung stoppt beide Formate ausdrücklich statt Weglassen.
- **Erkennbare Word-Grenzen:** Transparente Bilder unter 100 %, freier Text hinter normalem Text und mehrzeilige freie Textpillen lösen verständliche Word-Exportwarnungen aus. In allen drei Situationen echter anschliessender PDF-Download geprüft. Natürliche, nicht abgesicherte native Folgeseiten werden nicht erfunden oder still verschoben. Dekorationen sind einzelne Word-Bildobjekte statt einem Bild der gesamten Seite, Texte bleiben editierbare Runs. Microsoft Word Desktop ist weiterhin separat in #287 abzunehmen; die Ergebnisse hier stammen aus LibreOffice Writer und nativem XML.

## Regression

44 Standalone-Unit-Tests, 90 Kontroll-Scroll- und 18 Vorlagen-Scroll-Prüfungen, jeweils mit den bekannten 390/768/1280-Breiten bestanden. Browserdaten bleiben lokal; Testfälle ohne externe Browser-Anfragen oder JavaScript-Fehler.

76/76 kanonische Standarddossiers (38 Vorlagen × Kompakt/Kontakt) exportieren komplett mit gleicher Seitenzahl. Vergleich im gleichen wiederhergestellten Testcomputer gegen den zuvor veröffentlichten Stand: **identische Zähler je Vorlage**. Toleranz 2 mm, unveränderte Auswertung.

| Standard | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|
| Kompakt | 1'938/1'938 (100 %) | 1'938/1'938 (100 %) | 1'938/1'938 (100 %) |
| Kontakt | 1'938/1'938 (100 %) | 1'937/1'938 (99,95 %) | 1'937/1'938 (99,95 %) |

[Messdaten und konkrete UI-/XML-Ergebnisse](standalone-element-inspector-2026-12-23.json)

#284 abschliessende kombinierte Lang-/Mehrbildabnahme sowie weitere Word-Desktop- und individuelle Layoutfälle bleiben eigenständige Arbeitsschritte.
