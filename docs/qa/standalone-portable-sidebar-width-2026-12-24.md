# Individuelle Sidebarbreiten in importierten Modern-/Executive-Vorlagen

Stand 24. Dezember 2026, nur `standalone-php`.

Alle 38 sichtbaren CV-Vorlagen behalten ihre jeweilige Vorlagenbreite im Standard. Der Regler verändert nun bei einer expliziten abweichenden Einstellung auch die vorher fixen Rails, die zugehörigen Haupt-/Seiten-Geschichten, automatischen Portraits und nativen Word-Tabellen. Der Wert 30 bleibt der bisherige Vorlagenstandard; bei einer abweichenden physischen Standardbreite zeigt der Regler ehrlich «Vorlage (tatsächliches Verhältnis)» statt fälschlich 30/70. Keine Änderung an alten JSON-Werten oder der Speicherung; Rücksetzen stellt die tatsächliche Vorlage wieder her.

- 38 × 22 % (schmal), 38 × 50 % (breit), 38 × 36 % gespiegelt: **114/114 vollständige Dossiers**, je **5’814/5’814 Positionen innerhalb 2 mm** für die drei Exportpaare; alle Seitenzahlen identisch, reale PDF-/DOCX-Exporte erfolgreich.
- 18 kombinierte Spezialfälle im selben Paket: individuell breite Sidebar und freier Personenblock auf Seite 2, breite Sidebar und freie Rubrik, schmale Sidebar und Masonry. Je sechs Vorlagen pro Fall, **918/918 je Paar**, gleiche Seitenzahlen.
- Sechs tatsächliche UI-Abnahmen (390/768/1280 px): Studio 3, Studio 2, Ribbon, Blockig, Studio, Ledger. Physische Startbreiten 36/46/58 mm werden auf 76 mm geändert, rechte Rail bei x≈134 mm. Haupt-/Seitenspalten-Zuweisung, Blocksatz, Spiegelung, Speicherung, Reload, Reset und unveränderte Sibling-Daten. Zwei echte UI-Downloads (Ribbon und Ledger) sowohl PDF als auch Word, je 3/3 Seiten in LibreOffice und bearbeitbare Textinhalte in DOCX-XML.
- 60/60 Standalone-Unit-Tests. Die Standardlayout-Geometrie, das Original-Briefpapier und der normale Auto-Portrait-Modus bleiben unverändert; zusätzliche Korrekturen greifen nur bei explizit abweichenden Breiten.

Reproduktion: `generate-portable-sidebar-width-fixtures.mjs`, `test-portable-sidebar-width.mjs`, `measure-internal-triads.mjs` und `score-internal-triads.py`. Die Messung prüft Positionen physischer Web-/PDF-/Writer-Textanker (nicht OCR-Buchstabenkanten), native Word-Felder und Seitenzahlen. Keine Veränderung Main/Dev/Render.

76/76 Standarddossiers (kompakt und Kontakt) im finalen kombinierten Paket tatsächlich wiederholt: pro Vorlage alle Seitenzahlen und **alle** einzelnen gemessenen Abstände exakt gleich dem vorherigen veröffentlichten Personen-/Rubrik-Stand. 3’876/3’876 Web↔PDF (100 %), 3’875/3’876 Web↔DOCX und PDF↔DOCX (je 99,97 %). Vollständiger Repository-Build und getestetes Kandidatenpaket der fünf relevanten Module bytegenau gleich.
