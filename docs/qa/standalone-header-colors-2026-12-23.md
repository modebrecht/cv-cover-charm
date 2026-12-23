# Standalone #283 – Header-Farben und Schriftgrösse

Originale Main-Schlüssel und UI-Muster in beiden Editoren: Hintergrund Wie Vorlage / eigene Farbe, optionaler Verlauf mit zweiter Farbe, automatische oder eigene Header-Schriftfarbe, 6–30 pt und Reset. Synchronisierte Einstellungen wirken gemeinsam; bei getrennten Einstellungen bleiben Geschwisterwerte erhalten. Das Datenformat bleibt unverändert, Header-Rollen in den Ausfüllen-Gruppen übernehmen dieselben Werte. 

Explizite eigene Hintergrundfarbe ersetzt die Vorlage nur im Header-Band, nicht die dekorativen Elemente im Dokumentkörper. Der bearbeitbare native Text bleibt erhalten. Native Band-Ebene nach den alten Designflächen verhindert, dass eine vorhandene Citrus-/Forest-Fläche den gewählten Verlauf übermalt. Bei individuell konfiguriertem Kontaktkopf übernimmt die native Text-/Absatzgeometrie den gemessenen Web-Wert. Keine Änderung am Standardwert oder an der Messmethode.

## Abnahme
- `test-dossier-chrome-colors.mjs`: Modern 390 px, Citrus 768 px, Human 1280 px. Eigene Vollfarbe und Schriftfarbe (12,5 pt), Verlauf, anschliessend unabhängiger heller CV bei unverändertem Brief, automatischer Textfarb-/Schriftgrössenreset und Vorlagenfarbreset. Spalten, Eingaben, Geschwisterteile, JSON-Download/Import und Neuladen geprüft. Neun tatsächliche vollständige Dossier-PDF/DOCX-Paare, 9/9 physische Farben und editierbare Schriftrollen korrekt. Visueller Vergleich der drei Header-Bänder in beiden Formaten.
- Alle 38 Vorlagen in zwei Prüfzuständen mit bewusst angepasstem Header (#16455d → #23877e, Schrift #f5e6a0, 12,5 pt), 76/76 echte PDF- und DOCX-Downloads mit gleicher Seitenzahl. `check-dossier-chrome-colors.py`: 76/76 Fälle mit gewünschtem physischem Verlauf in PDF/Writer, jeweils Stichproben links/mitte/rechts pro Header; bei Kontaktköpfen zusätzlich native Textfarbe und Schriftgrösse im Word-XML. Keine Rasterisierung des Benutzertexts.
- 39 Unit-Checks, 78 Scroll-Kontrollen. Im vorigen Commit alle getesteten Header-Optionen; diese Ergänzung berührt nur explizit geänderte Farben/Typografie. Fortsetzung ab Seite 2 und weitere Footer-Einstellungen bleiben offen (#283).

## 2-mm-Messung mit identischen Eingabedateien
Echte Downloads und unveränderter Scorer, je 38 × 51 Anker. Vorheriges Live-Commit `8acdbbfe2bf5e3aa13be37cc9ce8373a7f719d4b` mit identischen *individuell gefärbten* JSONs neu gebaut und ebenfalls gemessen, keine hypothetischen Vergleichswerte.

| Angepasster Header | Web/PDF | Web/DOCX | PDF/DOCX |
| --- | ---: | ---: | ---: |
| Kompakt vorher | 1938/1938 (100 %) | 1889/1938 (97,47 %) | 1889/1938 (97,47 %) |
| Kompakt neu | 1938/1938 (100 %) | 1889/1938 (97,47 %) | 1889/1938 (97,47 %) |
| Kontakt vorher | 1938/1938 (100 %) | 1608/1938 (82,97 %) | 1607/1938 (82,92 %) |
| Kontakt neu | 1938/1938 (100 %) | 1878/1938 (96,90 %) | 1877/1938 (96,85 %) |

**+270 korrekt platzierte Anker pro nativem Kontaktvergleich, +13,93 Prozentpunkte, kein einziger früher bestandener Anker ist neu über 2 mm.** Der 99,9-%-Grenzwert ist in den individuellen Fällen noch nicht erreicht; die verbleibenden Fälle in CV/Seitengeometrie sind separat zu beheben.

Der reguläre, unveränderte Kompakt/Kontakt-Test ohne explizite Farbauswahl ist eine getrennte Kennzahl. Keine Toleranzverschiebung, kein OCR-Wechsel, keine echte Word-Desktop- oder iPadOS-Abnahme.

**Standard-Regressionslauf** (38 Kompakt + 38 Kontakt, 32 mm/12 mm/14 pt; finale Renderermodule): 76/76 gleiche Seitenzahlen, Kompakt 1938/1938 in allen Paaren; Kontakt Web/PDF 1938/1938, Web/DOCX 1893/1938, PDF/DOCX 1892/1938. Gegen #283 Header-Sync unveränderte Treffer. Mobile Prüfung zusätzlich: Checkbox hatte die volle Formularbreite beansprucht und die Beschriftung abgeschnitten; Breite begrenzt, Farbwähler vergrössert, Selects wie übrige Formfelder, 390/768/1280 ohne horizontales Überlaufen.
