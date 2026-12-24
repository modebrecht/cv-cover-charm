# Kolumne/Terracotta: importierter Modern-/Executive-Aufbau

Der gespeicherte Sidebar-Aufbau von Terracotta wird respektiert: die
originale 70-mm-Leseleiste, dunkle Fläche, kompakte nichtversale
Rubriktitel, zwei unabhängige Story-Spalten, automatische/mirrored
Fotogeometrie und halbe Zeilenrubriken. Die Kontaktdaten bleiben wie beim
Main-Kolumne-Layout in der Seitenleiste, auch wenn der Kontaktkopf
gewählt ist. Die Standalone-Version zeigt in diesem Modus die
vorhandene Kontaktkopf-Stationery mit Name, deren Farbe bereits dem
Classic-Layout entspricht. Geburtsdatum ruhig in der gleichen Zeile
und ohne führende Standardstriche. Kein neuer globaler Layoutwähler,
keine stille Änderung des gespeicherten Layouts und keine Änderung
des bereits freigegebenen Classic-Aufbaus.

Der native Word-Text der Leseleiste erhält die gemessene erste
Zeilenreserve; das physisch verankerte Bild bleibt unabhängig.
Alle Texte und Kontaktfelder sind editierbar.

- 12/12 tatsächliche Dossiers (beide IDs, kompakt/Kontaktkopf/lang/
  ohne Foto/gespiegelt mit Blocksatz/Halbrubriken), identische Seitenzahlen,
  **612/612 Anker pro Formatpaar innerhalb 2 mm**.
- Alle 96 vergleichbaren Main-Web-Rubriktitel auf gleicher Seite und
  innerhalb 2 mm (max. 1,912 mm); 12/12 gleiche CV-Seitenzahl.
  Die Standalone-Standardlinien bleiben wie gewünscht entfernt.
- 60 Kontaktfelder tatsächlich in PDF, Writer und nativem Word-XML;
  zehn Fotoprüfungen Lage und Grösse, maximale Lagedifferenz 1,375 mm.
  Dunkle Fläche an physischem Messpunkt RGB 27/27/27 in jedem Format.
  Alle zusätzlichen Praktika erhalten und nativ bearbeitbar.
- 390/768/1280: drei echte Import-/Edit-/Reload-/JSON-Roundtrips,
  drei Halbrubriken-Testläufe und drei explizite Recovery-Kontrollen
  für noch nicht unterstütztes Masonry (keine stillen Umwandlungen).
  52 Units. 76/76 Standardfälle pro Vorlage exakt unverändert
  (kompakt 1938/1938 je Paar; Kontakt 1938/1938, 1937/1938, 1937/1938).

[Messwerte](standalone-terracotta-sidebar-2026-12-24.json) ·
[Foto- und Kontaktprüfung](standalone-terracotta-sidebar-photos-2026-12-24.json).

Reproduktion über `generate-terracotta-sidebar-fixtures.mjs`,
`capture-terracotta-sidebar-reference.mjs`,
`check-terracotta-sidebar-results.py` und
`check-terracotta-sidebar-photos.py`. Die Tests nutzen tatsächliche
PDF- und in LibreOffice gerenderte native DOCX-Ausgaben. Microsoft Word
Desktop/iPad bleiben separat offen, ebenso andere gespeicherte
Sidebar-Aufbauten sowie spezielle freie/Masonry-Positionierungen.
Nur Standalone.
