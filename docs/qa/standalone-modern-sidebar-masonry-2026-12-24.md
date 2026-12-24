# Modern Sidebar: kompakte Rubrikspalten

Im explizit gespeicherten Modern-/Executive-Aufbau der Vorlage Modern
ist die kompakte Anordnung nun in Haupt- und Seitenspalte auswählbar.
Unabhängige gemessene Spalten werden als native, bearbeitbare Word-Tabellen
ausgegeben. Längere Rubriken werden zeilenweise auf den beobachteten
Folgeseiten fortgesetzt. Einzelne halbbreite Rubriken behalten ihre
Textbreite und den freien Nachbarspalten-Gutter auch im Mischbetrieb.
Eine bereits gemessene mehrzeilige Überschrift erhält auf Seite 2 ihren
tatsächlichen Abstand statt der früher vererbten pauschalen Reserve.

## Abnahme

26 vollständige Dossiers (13 pro Layout-ID) (Haupt-/Seitenspalte, beide, Kontaktkopf,
Spiegelung, 22/50%-Rail, explizite Seite 2 in jedem Story, lange Datumsliste,
lange Interessen/Stärken, ohne Foto, gemischte Reihen/Masonry).
**26/26 gleiche Seitenzahlen und 1’326/1’326 Textpositionen je Paar innerhalb
2 mm**. Native Word-Texte und Seitenmitgliedschaft aller zusätzlichen
Praxis- und Listeneinträge nachgewiesen. 24 echte Fotos; maximale
Positionsabweichung Web→PDF 0,472 mm, Web→Writer 1,700 mm, PDF→Writer
1,667 mm. Sechs echte responsive UI-/Import-/Reload-/Reset-Prüfungen
mit der raw Modern-Sidebar (390/768/1280 px, beide Storys).

Der direkte Main-Qualitätscheck ist separat: 22/26 gleiche CV-Seitenzahlen,
144/208 Überschriften innerhalb 2 mm; beim langen Haupt-/Seitenfluss
hat Main drei CV-Seiten, Standalone zwei, da die kompakte Anordnung
die unabhängigen Spalten tatsächlich füllt. Im Main-Sidebar-Quercheck
überlappt die zweite schmale Rubrik bei einigen Konfigurationen sichtbar;
die Standalone-Spalten vermeiden dieses Problem. Es ist keine
pixelidentische Übernahme dieser problematischen Main-Abstände, aber alle
Einträge bleiben erhalten, editierbar und vollständig sichtbar.

76/76 kanonische Standarddossiers pro Vorlage exakt wie die vorige
veröffentlichte Version: kompakt 1938/1938 je Paar; Kontakt 1938/1938,
1937/1938, 1937/1938. 18 echte Regressionsexporte der zuvor erweiterten
Sidebar-Vorlagen (16 halbe Reihen und zwei gespiegelte Mono Luxe)
weiterhin 51/51 je Paar und Dossier. 51 Units.

[Text-/Seitenergebnisse](standalone-modern-sidebar-masonry-2026-12-24.json) ·
[Fotoresultate](standalone-modern-sidebar-masonry-photos-2026-12-24.json).

## Reproduktion

`generate-modern-sidebar-masonry-fixtures.mjs` (Parameter modern/executive),
`capture-modern-sidebar-masonry-reference.mjs`,
`test-modern-sidebar-masonry.mjs`,
`check-modern-sidebar-masonry-results.py`, und
`check-sidebar-photo-anchors.py --expect 12`.

Keine Änderung an Main/Dev/Render. Die erweiterten importierten Sidebar-
Vorlagen sowie freie Rubriken/Personenlayouts bleiben separat offen.
Microsoft Word Desktop und iPad weiterhin separat.
