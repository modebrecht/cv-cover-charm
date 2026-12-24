# Ältere Lebenslauf-Layouts: 22 Vorlagen (24.12.2026)

Erweiterung von [19 geprüften Vorlagen](standalone-legacy-19-layouts-2026-12-24.md) um Diagonal, Horizon und Violet Pulse. Die vorhandenen IDs `minimal`, `timeline`, `editorial` bleiben im vollbreiten Rubrikfluss erhalten.

- Originale Zeilendichte des Main-Templates (100 bzw. 99,5 Prozent statt 90 Prozent), Rubriktitel in der tatsächlichen Main-Standardschriftgrösse 10,5 pt und korrekte Datums-/Sprachspalten. Das zuvor ungewollt umgebrochene Französisch bleibt in der Originalzeile; benutzerdefinierte Schriftgrösse hat Vorrang. Die explizite Timeline-Einrückung und Magazin-Umbrüche entsprechen dem Original. Kein Eingriff in die normalen Classic-Layouts.
- Native Word-Kontaktgeometrie berücksichtigt den tatsächlichen Freiraum unter dem Foto. Horizon/Magazin: die bereits vorhandene editierbare Geburtsdatum-Zelle übernimmt die tatsächliche horizontale Distanz vom Label; ohne Textverlust oder Bildkonvertierung.
- Vorherige Main-Sichtabweichungen von über 15 mm und falsch zugeordnete Rubrikseiten korrigiert. Mit den tatsächlich gerenderten Main-Produktionsdaten (`edd62e18933c26670f22901b2b19057d7240ae53`) stimmen 9/9 kompakte CV-Seitenzahlen und 63/63 Rubriktitel-Seiten überein; die separate Main↔Standalone-Überschriftenpositionen sind im JSON dokumentiert.

**Finale Abnahme der drei neuen Vorlagen:** 36/36 reale Testdossiers (alle 3 Varianten × kompakt/Kontakt/lang/ohne Foto) mit gleicher Seitenzahl. 1'836/1'836 Positionen je Web↔PDF, Web↔DOCX und PDF↔DOCX innerhalb 2 mm. Maximale Abweichungen 0,400 / 1,957 / 1,957 mm. Alle 81 zusätzlichen Praktikumstitel in beiden PDFs und editierbarem Word-XML. 9/9 echte responsive Import-/Bearbeitungs-/Reload-/JSON-Roundtrip-Tests, 114/114 Layout-Guard-Entscheidungen (66 freigegeben), 51 Modultests. Keine neue globale Auswahl.

**Standardregression:** 76/76 Standarddossiers unverändert, alle sechs Werte mindestens 99,9 %. Aggregiert 100 / 99,97 / 99,97 %. Microsoft Word Desktop und iPad separat offen. Main/Dev/Render unverändert; 16 weitere Legacy-Vorlagen und Spezialplatzierungen bleiben offen.

Reproduktion: `generate-legacy-matrix-fixtures.mjs`, unveränderte `measure-internal-triads.mjs` / `score-internal-triads.py`, `capture-legacy-main-reference.mjs`, `check-legacy-matrix-results.py --templates diagonal,horizon,violetPulse`.

Die Änderungen sind auf die drei Vorlagen begrenzt. Zusätzlich 19/19 bisherige Magazin-Exportfälle erneut geprüft: pro Vorlage exakt dieselben drei 2-mm-Ergebnisse und Seitenzahlen, 74 Web-Seiten pixelidentisch. Alle 19 behalten ihre vorherige vollständige Abnahme. Main-Überschriftenabweichung der drei neuen maximal 2,83 mm (separate Querprüfung).
