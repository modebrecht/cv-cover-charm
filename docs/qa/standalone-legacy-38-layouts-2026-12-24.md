# Legacy-CV-Aufbauten für alle 38 sichtbaren Vorlagen (24.12.2026)

Erweiterung der [22 bereits geprüften Vorlagen](standalone-legacy-22-layouts-2026-12-24.md) um Aurora, Blockig, Brief, Colorful, Cove, Freundlich, Glow, Human, Klassisch, Ledger, Prism, Ribbon, Sonne, Studio, Terracotta und Verlauf. Der Anwendungsbereich bleibt der normale vollbreite Rubrikfluss mit den explizit gespeicherten alten IDs `minimal`, `timeline`, `editorial`; die gespeicherten IDs und Nutzerdaten bleiben erhalten.

- Brief/Glow übernehmen die tatsächliche Main-Dichte (99,5 statt 90 Prozent), die Rubrik-Standardschrift, die datierten Zeilen und Sprachspalten. Glow behält den von der spezifischen Main-Regel vorgegebenen Rubrikabstand 2,8 mm und die dezente Hierarchie ohne standardmässige Rubriklinien.
- Für Brief wird ein sichtbarer erster Seitenaufbau als expliziter nativer erster Word-Kopf abgebildet. Native Kontaktkopffreiräume werden aus gemessenen Browser-Boxen in Absatzabstände umgesetzt, nicht aus erfundenen Layoutdaten. Colorful hat einen tatsächlichen Kopf-Inset, der bei Timeline und ohne Foto in die editierbare Kontakt-Tabelle und das Bild-Wrap integriert wird.
- Native Absatzabstände bei Blockig, Glow, Human, Prism, Terracotta, Verlauf und weiteren Vorlagen gleichen die gemessenen Körperabstände ab. Lange Timeline-CVs behalten ihren tatsächlichen Seitenwechsel; nur vorhandene Schlussabstände und native Seitenreserven innerhalb des nachweisbar verfügbaren A4-Bereichs werden verwendet. Keine Text-/Fontverkleinerung zum Erzwingen eines Testpasses.
- Die tatsächliche ursprüngliche Main-Referenz (Commits, Produktionsflags, unveränderte CSS, identische Daten) zeigt die gleichen Seitenzahlen und Rubrikseiten in allen 48 neuen kompakten CV-Fällen. Der separate Main↔Standalone-Quercheck ist kein Export-2-mm-Test; maximale Rubriktitelabweichung 7,18 mm bei Aurora/Luftig. Bestehende bereits freigegebene Standarddekorationen bleiben erhalten.

Reproduktion: `generate-legacy-matrix-fixtures.mjs`, `measure-internal-triads.mjs`, unverändertes `score-internal-triads.py`, `capture-legacy-main-reference.mjs`, `check-legacy-matrix-results.py` mit der expliziten Liste der neuen 16 Vorlagen. Die bisherigen 22 bleiben in den drei früheren Abnahmedokumentationen nachvollziehbar.

**Grenzen:** kombinierte alte Spezialplatzierungen (Halbbreite, Masonry, frei), moderne/executive Aufbauten ausserhalb ihres bisherigen unterstützten Templates sowie Sidebar-/Personenlayouts bleiben in #280 offen. Microsoft Word Desktop und echte iPad-Abnahme bleiben separat. Keine Änderungen an Main, Dev oder Render, kein zusätzlicher globaler Layoutwähler.

## Prüfergebnisse

- Die 16 neuen Vorlagen: 192 Dossiers (3 Layouts × 4 Datenvarianten), identische Seitenzahlen Web/PDF/DOCX; je Exportpaar 9'792/9'792 gemessene Textpositionen innerhalb 2 mm. 432 zusätzliche Praktika sind im PDF und nativen Word-Dokument vorhanden. Die fallgenaue Herkunft der Messungen steht im [JSON-Bericht](standalone-legacy-38-layouts-2026-12-24.json).
- Zusammen mit den vorigen 22 Vorlagen: 456 über die aufeinanderfolgenden Abnahmen geprüfte Dossiers, 23'256 gemessene Positionen je Paar im Toleranzbereich. Diese Zahl ist keine einzige erneute Messung aller 456 Dossiers.
- Separater Standard-Regressionscheck: alle 76 Dossiers weiterhin gleichseitig und jedes einzelne Vorlagenresultat unverändert. Kompakt: dreimal 1'938/1'938. Kontaktvariante: Web/PDF 1'938/1'938, Web/DOCX und PDF/DOCX jeweils 1'937/1'938. Die 22 zuvor geprüften Editorial-Fälle zeigten gleiche Ergebnisse und 86 pixelidentische Web-Seiten.
- 48 responsive Import-/Änderungs-/Neulade-/Export-Roundtrips, 51 Unit-Tests und 114 direkte Layoutentscheidungen geprüft. Keine Änderung am Messverfahren.
