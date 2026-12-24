# Brief: importierte Modern-/Executive-Sidebar

Abgrenzung: nur explizit gespeicherte `modern`- und `executive`-Layouts der
Vorlage Brief. Der normale Classic-Aufbau, das Titelblatt und der Brief
bleiben unverändert. Die originalen IDs werden nicht migriert. Standalone
nutzt die Brief-Theme-Werte und Main's Zweispalten-Gitter, dieselben
speicherbaren Rubrikbreiten und die tatsächliche Seitenaufteilung. Die
Datumzeilen und die individuellen Rubriken bleiben native editierbare
Word-Inhalte. Der vorherige Fehler, dass bei einer importierten Sidebar
die Classic-Paginierung verwendet wurde, wird durch die explizite Layout-ID
auf dem Seitenknoten behoben.

## Abnahme

- 12 vollständige Dossiers: je Layout kompakt, Kontaktkopf, ohne Foto,
  lang (elf Praktika), gespiegelt 36% mit Blocksatz, vier halbe Rubriken.
- Web ↔ PDF, Web ↔ DOCX und PDF ↔ DOCX jeweils 612/612 bekannte
  Textpositionen innerhalb 2 mm; 12/12 gleiche Seitenzahlen.
- Alle elf Praktika der langen Fälle jeweils genau einmal auf derselben
  physischen PDF-/Writer-Seite und als editierbarer DOCX-Text.
- Direkter Vergleich mit tatsächlichem Main (Produktions-LAB-Flags,
  Original-CSS und identisches JSON): alle zwölf CV-Seitenzahlen gleich;
  92/96 Rubriktitel innerhalb 2 mm, bei den beiden Fällen ohne Foto
  weichen Sprachen und Hobbys um rund 2.0–2.02 mm ab. Das integrierte
  Geburtsdatum behält die zuvor gewünschte ruhige einheitliche Gestaltung.
- 390/768/1280 px: Import, normales Bearbeiten, Layout-ID und unveränderte
  Geschwisterdokumente, Reload, JSON-Export/Reimport; halbe Rubriken im
  Haupt- und Nebenbereich auswählbar; nicht unterstütztes Sidebar-Masonry
  bleibt gespeichert und kann ausdrücklich auf Reihen umgestellt werden.
  Keine externen Requests oder Seitenfehler.
- 51 Unit-Tests; die unveränderte Standardmatrix (38 kompakt + 38 Kontakt)
  wird nach Vorlage mit dem vorherigen Release verglichen.

Native DOCX-Dateien wurden mit LibreOffice Writer gerendert, nicht mit
Microsoft Word Desktop. Weitere Vorlagen mit importierter Sidebar,
Sidebar-Masonry, freie Rubriken und Person-Spezialplatzierungen bleiben
in #280 offen. Keine Änderungen an Main, Dev oder Render.

## Reproduktion

`generate-brief-sidebar-fixtures.mjs` erstellt die 12 Eingaben aus der
synthetischen Fixture, `measure-internal-triads.mjs` exportiert die echten
Dossiers und `score-internal-triads.py` misst die unveränderte 2-mm-Toleranz.
`capture-brief-sidebar-reference.mjs` vergleicht die tatsächlichen Main-
und Standalone-Web-Seiten. `check-brief-sidebar-results.py` prüft die
Vergleiche, Seitengleichheit, nativen Texte und Standard-Regressionsmatrix.
`test-brief-sidebar-import.mjs` und `test-cv-sidebar-half-rows.mjs` prüfen
die UI. Details: [Messwerte](standalone-brief-sidebar-import-2026-12-24.json).
