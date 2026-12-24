# Importierte Modern-/Executive-Layouts: kompakte Spalten

Standalone erweitert die bereits unterstützten halbbreiten Reihen um echte gemessene Masonry-Spalten für alle 38 sichtbaren Vorlagen, auch wenn ein Dossier einen früher gespeicherten Modern-/Executive-Aufbau verwendet. Die UI bietet die vorhandene Auswahl «Kompakte Spalten», keine zusätzliche globale Layoutauswahl. Die gespeicherten Werte bleiben unverändert. Word behält native editierbare Tabellen, Spalten und Textabsätze. Die extrem schmale historische Ribbon-Rail erhält nur bei Seiten-Masonry eine lesbare Breite von 58 mm.

## Messung

- **Finaler Kandidat v11:** 76/76 Standarddossiers (Kompakt und Kontakt), Seitenzahlen und sämtliche Einzelabstände exakt identisch zum vorherigen Stand. Kompakt: 1938/1938 je Paar; Kontakt: 1938/1938 Web↔PDF, 1937/1938 Web↔DOCX und PDF↔DOCX. Gesamt: 100 / 99,97 / 99,97 %.
- **Vollständiger finaler Kandidat v11 (nachträglicher Matrix-Retest abgeschlossen):** alle 38 Vorlagen × 2 importierte Layout-IDs (Modern/Executive) × 3 Masonry-Zuordnungen (Haupt-/Seitenspalte/beide) = **228/228 tatsächliche Dossiers**, **11’628/11’628 Positionen je Paar innerhalb 2 mm (100 %)**, überall gleiche Seitenzahl. Exact derselbe bereits veröffentlichte Paketstand.
- **42/42 Stressdossiers** über die jeweiligen korrigierten Kandidaten: gespiegelte Ansicht, ohne Foto, gemischte Reihen/Masonry, explizite zweite Seite, lange Haupt-/Seitenspalte. 2142/2142 Standardanker je Paar, gleiche Seitenzahl. Lange Listen behalten alle zusätzlichen Inhalte; native Strukturparagraphen erhalten Platz am Seitenende, ohne Schriftverkleinerung oder abgeschnittene Wörter.
- Sechs tatsächliche UI-Abnahmen bei 390/768/1280 px: beide Spalten, unabhängige Masonry-Lanes ohne Überlappung, Speicherung/Reload/JSON und tatsächliche PDF/DOCX-Exporte. 58/58 Unit-Tests. Nur Standalone.

Die 2-mm-Messung verwendet bekannte semantische Textpositionen sowie Rasterregistrierung im tatsächlich heruntergeladenen PDF; DOCX wird mit LibreOffice gerendert. Keine OCR und keine veränderte Toleranz. Die 228 Standard-Masonry-Fälle zählen nicht zusätzlich zu den 76 Standarddossiers. Das Ergebnis ist keine echte Word-Desktop- oder iPadOS-Abnahme. Freie Rubrik-/Personenpositionierung und individuelle Sidebar-Breiten bleiben getrennte Punkte.

[Einzelmesswerte und Build-Stufen](standalone-portable-sidebar-masonry-2026-12-24.json). Reproduzieren: `node scripts/standalone/generate-portable-sidebar-masonry-fixtures.mjs <canonical-fixtures> <out>`, `node scripts/standalone/package-static.mjs <package>`, anschliessend `measure-internal-triads.mjs` und `score-internal-triads.py` mit den jeweiligen Fixtures.
