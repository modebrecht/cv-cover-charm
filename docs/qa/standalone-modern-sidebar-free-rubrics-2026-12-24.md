# Modern Sidebar: frei positionierbare normale CV-Rubriken

Die Vorlage Modern unterstützt freie Positionierung, Breite, Mindesthöhe,
Seite 1/2, Verschieben, Grössenänderung und Rückkehr zum automatischen
Fluss auch im gespeicherten Sidebar-Aufbau (Modern/Executive). Schulbildung,
Praktika, Sprachen, Hobbys, Stärken, Referenzen und eigene Rubriken
verwenden die gemessene echte A4-Box. Die Daten werden nicht umgewandelt.
Der frei platzierte Personenblock und andere importierte Sidebar-Vorlagen
sind weiterhin nicht freigegeben.

Für Word werden editierbare native Tabellen und Datumszeilen verwendet.
Eine frei platzierte Rubrik, die neben der vollen native Sidebar-Tabelle
liegen würde, wird in unabhängigen editierbaren, physisch verankerten
Textspalten ausgegeben: Writer würde sonst trotz leerer Hauptspalte die
gesamte Tabelle auf einen weiteren Bogen verschieben. In diesem Fall
sind die Textspalten in Word einzeln bearbeitbar; nachträglich sehr
lang gewordener Inhalt muss dort wie bei anderen freien Elementen
manuell neu positioniert werden. Keine Textbilder. Bei tatsächlicher
Überlappung mit Inhalt, Foto oder einer anderen freien Rubrik wird
Word verständlich blockiert, PDF und gespeicherter Stand bleiben verfügbar.

## Abnahme

- 16/16 vollständige Dossiers mit gleicher Seitenzahl und **816/816
  Ankern je Paar bei 2 mm**; 94 tatsächlich frei positionierte
  Textfelder haben die richtige CV-Seite in PDF und Writer und sind
  als native Word-Texte nachgewiesen. Enthalten sind einzelne Rubriken,
  Schul-/Praxis-Datumszeilen, halbe Sprachen, zwei Referenzen,
  Doppelrubrik, gespiegeltes Layout, Seite 2 allein, gemischter
  Masonry-Fluss und die Executive-ID.
- 16 tatsächliche Foto-Prüfungen; maximal Web/PDF .334 mm, Web/Writer
  1.700 mm, PDF/Writer 1.667 mm. Positions- und Grössenprüfung.
- Main-Quercheck: 16/16 gleiche CV-Seitenzahlen, 128/128 gleiche
  Überschriftenseiten, 116/128 innerhalb 2 mm. Bei gespiegelter 36%-Rail
  klemmt Main die frei gewählte x=22-mm-Position auf etwa 84 mm
  (62 mm Unterschied); Standalone übernimmt bewusst die tatsächliche
  linke Hauptspalten-Geometrie und die gewählte Position. Weitere
  Abweichungen betreffen den ruhigen Nebenrubrikabstand (max. 3,4 mm).
- Echte UI-Interaktion auf 390/768/1280: freie Halbbreite/Seite 2,
  PDF und DOCX, Keyboard/Drag/Resize, Scrollposition, Neuladen,
  überlappende zweite Rubrik blockiert Word mit verständlicher
  Meldung und PDF bleibt verfügbar. Rückkehr zum Fluss überprüft.
- Acht echte Regressionsexporte: drei frei platzierte Classic-
  Rubriken (Modern, Citrus, Studio 3), fünf Modern-Sidebar-
  Masonry-Fälle, je 51/51 Positionen pro Paar. Für verborgene oder
  leere frei gespeicherte Hobbys zwei zusätzliche echte negative Fälle:
  drei Seiten, kein leerer Zusatzbogen; sämtliche gemessenen
  Positionswerte exakt gleich wie beim vorigen Build ohne freie
  Rubrikeinstellung. Die dortige kleine, ältere Familienabweichung
  von 2,6 mm bleibt unverändert, nicht als 100-%-Test ausgegeben.
  76/76 kanonische Standarddossiers per Vorlage exakt unverändert: kompakt 1938/1938 je Paar; Kontakt 1938/1938, 1937/1938, 1937/1938. 51 Units.

[Ergebnisse](standalone-modern-sidebar-free-rubrics-2026-12-24.json) ·
[Fotoprüfung](standalone-modern-sidebar-free-photos-2026-12-24.json).

Reproduktion: `generate-modern-sidebar-free-fixtures.mjs`,
`capture-modern-sidebar-free-reference.mjs`,
`test-modern-sidebar-free-rubrics.mjs`,
`check-modern-sidebar-free-results.py` und
`check-sidebar-photo-anchors.py --expect 16`.

Nur standalone-php. Echte Microsoft-Word-Desktop-/iPad-Abnahme und
Personenblock/freie Rubriken in weiteren Vorlagen bleiben offen.
