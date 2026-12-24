# Main-Nachabnahme: Zoom und freie CV-Elemente

Basis: ec6c41f, Main edd62e1. Nur standalone-php geändert.

- Alle Main-Zoomstufen verfügbar: zusätzlich 25, 90, 175, 300 und 400 Prozent. Browserprüfung bei 390 und 1280 Pixel: tatsächliche Seitengrösse bei jeder Stufe, keine horizontale Überbreite der Webseite, Auto weiterhin verfügbar.
- Layout → Freie Elemente anzeigen: erst sichtbar wenn Elemente existieren; globaler Schalter löscht weder Elemente noch individuelle Stile. Prüfung bei 390 und 1280 px: neues Textelement hinzugefügt, ausgeblendet, Browser neu geladen und wieder eingeblendet; gespeicherte Elemente und Stile unverändert. Vorschau bestätigt Ein-/Ausblenden.
- Vier tatsächliche Downloads am Desktop (PDF/DOCX je sichtbar/unsichtbar). Alle 3 Seiten; Text im direkten PDF, editierbaren DOCX und LibreOffice-Writer-PDF sichtbar bzw. nicht enthalten wie erwartet. Keine Browserfehler. Kein echter Microsoft-Word-Test.
- Kein Eingriff in Dokumentlayout, PDF- oder DOCX-Renderer.
- Reproduktion: scripts/standalone/test-main-audit-visibility-zoom.mjs mit gebautem statischem Paket und Playwright/Chromium.
