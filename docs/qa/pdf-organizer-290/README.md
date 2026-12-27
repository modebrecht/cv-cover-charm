# PDF zusammenstellen (#290)

Implementiert als eigener, lokal laufender Bereich auf der Standalone-Startseite. Der neue Bereich hat keine Verbindung zu Dossier- oder Beilagendaten und kann auch leer, ohne Bewerbungsdossier, geöffnet werden. PDFs werden in einen separaten Arbeitsstand gelesen. Quelldateien lassen sich blockweise mit Pfeilen, per Positionsnummer und Ziehen am Griff sortieren; eine anschliessende individuelle Seitensortierung darf auch die Seiten unterschiedlicher PDFs mischen. Seiten können einzeln oder gemeinsam entfernt werden; Rückgängig stellt den Arbeitsstand wieder her (bis zu 30 Bearbeitungsschritte). Die Quellreihenfolge bündelt die jeweils verbleibenden Seiten und erhält ihre interne Reihenfolge. Der Arbeitsstand bleibt beim Schliessen der Ansicht erhalten, bis die Seite neu geladen wird.

Das PDF-Ergebnis wird mit dem bereits verwendeten PDF-Lib-Modul erstellt. Kopiert werden vorhandene Seiten in der ausgewählten Reihenfolge, nicht Bildschirmbilder. Originale bleiben unverändert. Text bleibt durchsuchbar, wenn die ursprüngliche PDF-Seite eine Textebene hat; reine Bildscans erhalten durch das Zusammenstellen keine OCR. Die bisherige Eingabeprüfung, Formulardarstellung und Hinweise zu geschützten/beschädigten PDFs werden wiederverwendet. Digitale Signaturen in einer bearbeiteten PDF-Kopie sind nicht mehr gültig. PDF.js lädt erst bei der Seitenvorschau, rendert nur einen begrenzten Vorschaubereich und hält höchstens drei Quell-Decoder offen.

## Abnahme

- 89/89 Standalone-Unit-Tests (inkl. zwei neuer Tests für das isolierte Modell, 431 Seiten ohne Limit und Rückgängig-Snapshots).
- 3/3 Browserläufe mit vollständiger Interaktion: 320 × 660, 390 × 850 und 1280 × 850 in Chromium. Echter Touch- und Maus-Pointer-Drag, Positionsnummer, Pfeile, Dateiauswahl und Datei-Drop, mehrere fehlerhafte/geschützte PDFs neben zwei gültigen, Mehrfachauswahl, Datei- und Seitenentfernen, Rückgängig, Vorschau, regulärer Download, Datei-Endung unveränderlich, Dark Mode, sehr langer Dateiname, keine horizontale Überbreite. Keine Browserfehler und keine externen Anfragen.
- Vor dem Test wurde über die bestehende UI ein echtes synthetisches Dossier und eine PDF-Beilage gespeichert. Nach Benutzung des neuen Organizers identischer LocalStorage/IndexedDB-Inhalt inklusive SHA-256 der gespeicherten Binärdaten. Das Schliessen/erneute Öffnen erhält nur dessen separate flüchtige Arbeitsdaten.
- Vier exportierte Seiten aus zwei PDFs mit unterschiedlichen Seitenboxen, Papiergrössen, Crop-Box und 90°-Rotation: 12/12 exakte Seitenbox-/Rotationsvergleiche, Text wird in erwarteter Seitenreihenfolge extrahiert. PyMuPDF: 12/12 identische Wortkoordinaten und Rasterpixel bei 108 dpi. Direkter Download und Download aus der Vorschau byte-identisch.
- 28,45 MB synthetisches Scan-PDF mit 12 Seiten auf 390 px: Entfernen einer Seite und normales Speichern eines 11-seitigen Ergebnisses. 11/11 übrige gerenderte Seiten pixel-identisch bei 72 dpi. Kein OCR-Versprechen, keine künstliche Seitenbegrenzung.

Browser-Test: `scripts/standalone/test-pdf-organizer.mjs <URL> <output> [baseline] [synthetischer-Scan] [verschlüsseltes-Test-PDF]`. PLAYWRIGHT_MODULE, CHROMIUM_BIN und die üblichen Build-Abhängigkeiten setzen. Scan- und verschlüsselte Datei sind optional generierte Testdaten, keine Schülerdaten. Der präzise Geometrievergleich ist separat mit `scripts/standalone/verify-pdf-organizer-geometry.py <output>` reproduzierbar.

## Screenshots

- [Startseite vor und nach der Erweiterung](01-startseite-vorher-nachher.jpg)
- [Dateien, Seiten und Ergebnisvorschau auf dem Handy](02-mobile-bedienung.jpg)
- [Dunkles Design und 320-px-Ansicht](03-mobile-dunkel.jpg)
- [Desktop-Ansicht mit Dateien und Seiten nebeneinander](04-desktop.jpg)

Zusätzliche Browserabnahme: 3/3 vollständige Organizer-Läufe auch in WebKit (320/390/1280 px, Maus-Pointer, tatsächliche PDF-Vorschau und Downloads, geschützte/kaputte Datei, Dark Mode; 12/12 identische Wortkoordinaten und gerenderte Seiten). Die echte Touch-Pointer-Abnahme erfolgte in Chromium. Die bestehende Beilagenverwaltung konnte in der isolierten WebKit-Laufzeit bei der Einrichtung der persistenten Beilage nicht erfolgreich speichern; darum wurde nur dieser vorherige Vorbereitungsschritt über `PDF_ORGANIZER_SKIP_EXISTING_ATTACHMENT_SETUP=1` ausgelassen. Das gespeicherte Dossier blieb im WebKit-Vergleich dennoch unverändert. Der vollständige Persistenzvergleich mit Beilage ist in allen drei Chromium-Läufen bestanden. Kein physisches iPad getestet.
