# Kompakte CV-Spalten (Masonry) – Abnahme

24.12.2026, Standalone-Branch. Ausgangspunkt `0230ae6`.

Die neue optionale Packung «Kompakte Spalten» übernimmt die Gruppierungsregel
von Main (`cv-layout-plan.ts`, `cv-flow-columns.ts`) und misst die tatsächlichen
Rubrikhöhen auf der A4-Fläche, statt die Anzahl der Zeilen als endgültiges
Höhenmass zu verwenden. Ein zusammengehörender Abschnitt bleibt in derselben
Spalte; nur inhaltlich vollständige Zeilen laufen auf die nächste Seite. Die
bereits eingeführten normalen Halb-Zeilen bleiben die Standardauswahl. Volle
Breite, Seitenwahl, der gespeicherte Text und alle anderen Dossierteile bleiben
unverändert. Terracottas negative Standard-Zwischenrubrik-Marge wird nur in
kompakten Spalten neutralisiert, damit die Rubrikrechtecke nicht überlappen.

Native DOCX verwendet die tatsächlich gemessenen Spalten und Zeilen pro Seite,
mit editierbaren Tabellen anstelle gerasterten Texts. Bei schmalen Sprachrails
wird ein vorhandener Teil der Lücke der nativen Namenszelle zugeteilt, ohne
den Beginn der Niveau-Spalte oder die Schriftgrösse zu verschieben. In Glow
und Neon behält aufeinanderfolgender Listenfluss die tatsächliche
Absatzluft trotz nativer Abstandskollabierung. Microsoft Word Desktop und iPad
wurden nicht getestet.

## Tatsächliche Entlastung

Drei längere Dossiers mit 35 Hobbys und 17 Stärken: die gewöhnlichen
Halb-Zeilen und die kompakte Packung wurden durch dieselbe UI umgeschaltet
und auf demselben Gerät mit denselben Daten vermessen. In allen drei Fällen
bleiben es zwei CV-Seiten, aber die letzte Rubrik erreicht auf Seite 2 eine
erheblich frühere Position (ab Seitenoberkante):

| Vorlage | Normale Halb-Zeilen | Kompakte Spalten |
|---|---:|---:|
| Citrus | 161.8 mm | 75.8 mm |
| Modern | 128.1 mm | 40.3 mm |
| Studio 3 | 179.1 mm | 83.4 mm |

Die drei langen Fälle bewahren sämtliche 195 geprüften Halbrubriken-Anker
innerhalb 2 mm. Drei vollständige Dossiers (Citrus, Modern, Studio 3) mit
kompakter Packung behalten 3/3/3 Seiten und erzielen 153/153 Anker in
jeder der drei Paarungen. Individuell gestaltete und gemischte Fälle werden
separat ausgewiesen, nicht dem kanonischen Standardvergleich zugeschlagen.

## Wiederholen

Kanonische Fixtures und statisches Paket wie bei der
[Halbbreiten-Abnahme](standalone-cv-half-rows-2026-12-24.md) erzeugen.
`test-cv-masonry.mjs URL OUT TEMPLATE...` mit Chromium ausführen
(`CV_FIXTURE_DIR`, `PLAYWRIGHT_MODULE`, `CHROMIUM_BIN`). Zusätzlich zu den
vorhandenen Variablen: `HALF_COMPARE_ROWS=1` misst den tatsächlichen Unterschied
zur normalen Halb-Zeile, `HALF_ROUNDTRIP=1` prüft Reload/JSON/volle Breite.
Erzeugte DOCX-Dateien in `OUT/writer` per LibreOffice in PDF konvertieren,
`score-cv-half-rows.py OUT` ausführen. Detailzahlen: [JSON](standalone-cv-masonry-2026-12-24.json).

Frei platzierbare Rubriken, Sidebar-Halbbreiten, importierte Legacy-Aufbauten
und die entsprechenden Überlappungswarnungen bleiben in #280 offen. Keine
neue globale Layoutauswahl, keine stillschweigende Umwandlung freier Rubriken.

## Finaler Kandidat

38/38 kompakte Masonry-CVs: gleiche Seitenzahl; 721/722 geprüfte
semantische Halbrubriken-Anker innerhalb 2 mm, keine fehlenden Treffer,
eine Abweichung von 2.060 mm (Neon, Referenzname). In der zusätzlichen
gemischten Familie/Schule/Praktika/Sprachen-Prüfung sind 90/108 Anker
innerhalb 2 mm (max. 2.594 mm), bei expliziter Seite 2 sind 51/57 innerhalb
2 mm (max. 2.478 mm). Alle diese Exporte behalten die Anzahl Seiten und
sämtliche geprüften Texte. Die individuelle Geometrie ist damit noch
nicht in allen Kombinationen auf 2 mm abgeglichen.

76/76 kanonische Standarddossiers bleiben pro Vorlage exakt auf dem
bisherigen Stand: kompakt 1938/1938 je Paarung, Kontakt 1938/1938 Web/PDF,
1937/1938 Web/DOCX, 1937/1938 PDF/DOCX. Erneut 48 Unit-Tests, 90
Kontroll- und 18 Vorlagenwechsel-Scrolltests. Auch klassische Halb-Zeilen
nach Änderungen an den Sprachrails erneut geprüft (151/151 gewählte
Datums-/Sprachanker). Keine Änderung an Main/Dev/Render.

Die zusätzlichen langen Fälle Edge/Gallery/Terracotta wurden korrigiert.
Ursache: Writer reservierte trotz leerem Footer 11,99 mm und bei Edge/
Terracotta damit mehr als die tatsächlich gemessene Seitenreserve.
Die leere native Footer-Verankerung liegt nun innerhalb der realen
A4-Reserve (nur wenn es keinerlei sichtbaren Footer-Inhalt/-Flächen gibt).
Auch die gemessenen Listenumbrüche behalten die bearbeitbare Schrift.
Final v12: Edge 2/2/2, Gallery 3/3/3, Terracotta 3/3/3, 195/195 Positionen
innerhalb 2 mm; alle neun langen Tests 584/585 (Neon 2,054 mm).
Die normalen langen Halb-Zeilen zusätzlich 162/162 und die datierten
Halb-Zeilen 85/85 innerhalb 2 mm, jeweils gleiche Seitenzahl.
