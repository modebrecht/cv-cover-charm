# Halbbreite CV-Rubriken – Abnahme

24.12.2026, Standalone-Branch. Ausgangspunkt `f931316`.

- Die belegbare Standardfunktion ist **halbbreite fliessende Rubriken im Classic-Raster**, keine Masonry-/freie Positionierung. Die persönliche Kopfzeile bleibt ganzbreit. Die Gruppierung verbindet nur aufeinanderfolgende halbe Rubriken derselben zugewiesenen Seite. Der Browser behält beim Umbruch den linken/rechten Track bei und trennt keinen Eintrag von seinem Titel.
- Die 6-mm-Lücke und die 20-mm-Datums-/Sprachrail stammen aus dem Main-Code (`cv-layout-plan.ts`, `layout-options.css`). Kein neuer globaler Layoutwähler. Referenzen in einer halben Rubrik sind wie Main gestapelt; gespeicherte Auswahl für volle Breite bleibt.
- Native DOCX: echte Tabellen/Zellen, vor dem Export gemessene Zeilen/Seiten, semantische Textidentitäten verglichen. Keine Rasterung oder entfernten Daten. Native Linien und eng begrenzte Metrikkorrektur folgen tatsächlicher A4-Geometrie; bei nicht sicher zuordenbaren Einträgen wird der DOCX-Export verständlich blockiert. Word kann die Texte und Layouttabellen später bearbeiten.
- 390/768/1280 px: echte Auswahl, tatsächliche PDF-/DOCX-Downloads, Reload, JSON-Export/Import, Reset auf volle Breite, sibling cover/letter unchanged; je nach Fall ein- oder mehrseitig. Prüfung in LibreOffice Writer, nicht in Microsoft Word Desktop oder auf einem iPad.

## Geprüfte Fälle

| Fall | Dossiers | Anker in den gewählten Halbrubriken innerhalb 2 mm, Web→Writer |
|---|---:|---:|
| Hobbys/Stärken, alle 38 Vorlagen | 38 | 304/304 |
| Schule/Praktika | 5 | 85/85 |
| Familie/Schule | 3 | 33/33 |
| Sprachen/Hobbys | 3 | 33/33 |
| Stärken/mehrere Referenzen | 3 | 33/33 |
| Explizit Seite 2 | 3 | 24/24 |
| Lange Halbrubriken, 35 + 17 Einträge | 3 | 162/162 |
| Lange Halbrubriken, explizit Seite 2 | 3 | 162/162 |
| Benutzerdefinierte Seitenränder, kurz | 3 | 24/24 |
| Benutzerdefinierte Seitenränder, lang | 3 | 162/162 |
| 14 vorhergehende Praktika, natürliche Folgeseite | 3 | 18/24 |

Die gesamte Seite bleibt in allen obigen Fällen auf derselben Zahl echter
Web-/PDF-/Writer-Seiten. Der letzte gemischte lange Fall hat die verbleibende
grösste Abweichung seiner halbbreiten Anker bei 2.073 mm (Citrus); in den
übrigen Vollbreitenabschnitten individuell gestalteter Lebensläufe gibt es
zusätzliche Abweichungen, die dieses engere Halbrubriken-Ergebnis nicht
verdeckt. Für drei vollständige Dossiers mit halben Rubriken (Citrus, Modern,
Studio 3) wurden die drei realen Paarungen zusätzlich gemessen: jeweils
153/153 Anker innerhalb 2 mm, 3/3/3 Seiten je Dossier.

Separat geprüft: einzelne Halbrubrik mit Reload/JSON-Roundtrip und Rückkehr
auf volle Breite (3 Fälle), 46 Unit-Tests, 90 Kontrollelemente und 18
Vorlagenwechsel hinsichtlich Scrollposition. Der kanonische 38×2
Standardvergleich bleibt unabhängig von den neuen individuellen Fällen.
Einzelwerte, Kandidaten und Standardregressionen in der [JSON-Abnahme](standalone-cv-half-rows-2026-12-24.json).

## Wiederholen

Aus dem Repository: kanonische `generate-chrome-canonical-fixtures.mjs`-Fixtures
erstellen, statisches Paket mittels `package-static.mjs` bauen und lokal
bereitstellen. Den echten Chromium-UI-Test `test-cv-half-rows.mjs URL OUT
TEMPLATE...` mit `CV_FIXTURE_DIR`, `PLAYWRIGHT_MODULE` und `CHROMIUM_BIN`
ausführen. Varianten: `HALF_LONG=1`, `HALF_PAGE2=1`,
`HALF_KEYS=schule,erfahrung`, `HALF_MARGINS=1`,
`HALF_REFERENCES=1`, `HALF_PRECEDING_LONG=1`, `HALF_ROUNDTRIP=1`.
Heruntergeladene DOCX-Dateien in `OUT/writer` mit LibreOffice in PDF
konvertieren und `score-cv-half-rows.py OUT` ausführen. Diese Liste benutzt
semantische Textanker (keine OCR); der kanonische Dreiervergleich benutzt
weiterhin das unveränderte `score-internal-triads.py`.
