# Erneuter Detailaudit: Lebenslauf, Titelblatt und Speicherung (24.12.2026)

Vergleich: Main edd62e18933c26670f22901b2b19057d7240ae53, Standalone c7ea757b1c7d4d5804ddb0e838669b0cff4cbdee. Main verwendet dieselbe ElementBar und AddElementMenu für beide Dokumente. Ausschliesslich die eigenständige Version geändert.

## Funktionen

| Funktion | Titelblatt | Lebenslauf |
| --- | --- | --- |
| Textfeld, Pille (Text), separates Bild, Trennlinie, Kreis, Rechteck, Linie, Freihand | 8/8 | 8/8 |
| Schriftfamilien | 8/8 | 8/8 |
| Fett, Kursiv, Unterstreichung, Grossbuchstaben | 4/4 | 4/4 |
| Linksbündig, zentriert, rechtsbündig, Blocksatz | 4/4 | 4/4 |
| Keine Liste, Punkte, Striche, Nummern | 4/4 | 4/4 |
| Zeilenhöhe, Laufweite bis 0.6 em, Textgrösse bis 72 pt (Rohwert), A−/A+ | vorhanden | Bereiche ergänzt |
| Textfarbe/Hervorhebung, Abstände/Eckenradius; Formfüllung/Verlauf, Kontur, Rahmen bis 6 mm, Deckkraft | vorhanden | Bereiche ergänzt |
| Freie Position, Grösse, Proportionen, Ebenen, Rücksetzen, Entfernen/Undo | vorhanden | vorhanden |
| Foto-Formen Rechteck/Quadrat/Hochportrait/Kreis, Rahmen, Zuschnitt zurücksetzen | vorhanden | für freie Bilder ergänzt |
| Bild in Textfeld (src), auch bild-only, Höhe, Zoom, Ausschnitt | vorhanden | ergänzt |
| Freie Elemente auf CV-Seite 1/2, Kopie vom Titelblatt | — | vorhanden |

Die CV-Standardrubriken, persönlichen Angaben und das Bewerbungsfoto nutzen weiterhin ihre eigenen vorhandenen Einstellbereiche. Individuelle Cover-Elementstile sind analog zu Main vorlagenspezifisch; CV-Elementstile gehören zum CV. Die Datenstruktur bleibt kompatibel. Änderungen an freien Elementen verändern keine Standardvorlagen.

## Abnahme

- test-free-element-editor.mjs: 390 px, CV und Cover, alle acht Hinzufüge-Typen plus ein zweites Bild, echte Touch-Gesten, Text/Absatz/Schrift/Verlauf/Rahmen, Undo, PDF & DOCX, JSON-Download und Import in anderes Browserprofil. Jeweils bestanden.
- test-free-element-pages.mjs: CV-Seite 2 mit echten mehrseitigen Daten und PDF/DOCX, bestanden.
- test-cv-detailed-typography.mjs: bestehende CV-Name/Titel/Rubriken-Formatierung im echten Editor, bestanden.
- test-cover-text-image.mjs: 768 px, Bild-/Textfeld, Bild-only, editierbares DOCX, JSON, Löschen und Überlappungswarnung, bestanden.
- test-cv-cover-free-persistence.mjs: 390 und 1280 px, kombiniert die beiden vollständig bearbeiteten Fixture-Dokumente aus den Element-Tests; fügt Bildhintergründe, Schrift, Fotoformen hinzu und prüft PDF & DOCX. Browser-Neuladen, Löschung und Wiederherstellung per Verlauf, Wechsel zu unabhängigem Dossier und zurück, ZIP-Backup und Wiederherstellung in frischem Browserprofil vergleichen die vollständigen Dokumentdaten und Bildbytes. Eine fehlende bzw. leere Feldtypografie-Sidecar gilt als semantisch identisch. Echte editierbare Textframes plus separate Bilder wurden in LibreOffice Writer visuell geprüft; jeweils einseitige Ausgaben. Bewusst herbeigeführte Überdeckung anderer CV-Texte sperrt nur DOCX und lässt PDF zu, analog Titelblatt. Kein stiller Verlust von Hintergrundbildern. Native Einschränkungen bei komplexen Ebenen (z.B. Bilddeckkraft, mehrzeilige Textpillen) bleiben ausdrücklich gekennzeichnet.
- 61/61 Standalone-Unit-Tests bestanden.
- Regressionsprüfung: 76 Standarddossiers ohne freie Elemente (38 kompakt, 38 Kontakt). Der letzte Follow-up korrigiert ausschliesslich die Überlappungsprüfung bei freien Textfeldern mit Bildern; keine dieser Standarddateien erreicht jenen Codepfad. Messgrenze unverändert 2 mm, kein Scorer angepasst.

Die automatische lokale Speicherung ist keine Cloud-Synchronisation. Dossierdatei/ZIP erhalten die bearbeiteten Dokumente auch ausserhalb des Browsers. Microsoft Word Desktop und der tatsächliche Schulhost bleiben gesonderte externe Abnahmepunkte.

Ergebnis 76/76 gleiche Seitenzahlen, 0 fehlgeschlagene Exporte, 0 offene Textanker. Web/PDF 3876/3876 (100%), Web/Writer und PDF/Writer jeweils 3875/3876 (99.97%). Damit sind die Werte des vorherigen Standes unverändert.

Letzter Sondertest: CV-Textfelder ohne Text, aber mit Bild waren im Vorschau- und Seitenfit-Filter noch ausgeblendet. Beide CV-Codepfade korrigiert, Motivationsschreiben unverändert. test-cv-text-image.mjs bei 768 px bestanden: Bild und editierbarer Text, expliziter JSON-Import ins frische Profil, Bild-only nach Löschen des Texts, PDF und DOCX, Überdeckungswarnung mit PDF-Fallback, Bild leeren unter Erhalt derselben Element-ID. Standarddossiers ohne freie Elemente sind vom Filter nicht betroffen.
