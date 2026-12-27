# Standalone: gemeinsame Abnahme #263 / #274 / #293

27.12.2026, Ausgang f349a01; nur Versuchsbranch standalone-pdf-beilagen. Die tatsächlich gebaute finale Fassung mit nativer Word-Korrektur, gebündeltem Startpaket und korrigierter unsichtbarer PDF-Leerzeichenzeichnung wurde nochmals vollständig geprüft.

- 38/38 sichtbare Vorlagen, 76/76 kompakte und Kontakt-Standarddossiers. Jeweils 3 Seiten in Web/PDF/DOCX. Native Writer-Renderings.
- 100 % bei 1 mm, 3'876/3'876 semantische Anker je Vergleich. [Matrix je Dossier](matrix.json).
- 76/76 Praxisrubriken: alle drei Wortpositionen innerhalb 1 mm, gleiche Seitenzahl. [Einzelwerte](practice-rubrics.json).
- 8/8 alternative Contact-Anschreiben: 784/784 Wortpositionen innerhalb 1 mm, Originalabsätze editierbar ohne manuelle Umbrüche. [Sonderfälle](../standalone-letter-wrap-263/README.md).
- 103/103 Unit-Tests. Tatsächliche Browser-Direktexporte, PDF-Organizer, Gerätewechsel, Beilagen, gespeicherte und neu erstellte Dossiers überprüft.
- Startseite: 14 statt 49 Requests, Brotli-Nutzlast etwa 25 % kleiner. Keine zusätzliche Laufzeitabhängigkeit. [Messbericht](../issue-293-performance/README.md).
- Wiederhergestellte PDF-Wortzwischenräume: 1'902 Nicht-Leerzeichen-Glyphboxen und 3 Rasterseiten exakt unverändert, drei zuvor betroffene Suchphrasen auffindbar.
- Keine Änderungen an Main, React-Dev, Render oder produktiver Stable-App. Kein Microsoft Word Desktop, physisches iPad oder realer Schulhost vorgetäuscht. Beliebige individuelle Schriften und Layouts sind keine pauschale 1-mm-Garantie.
