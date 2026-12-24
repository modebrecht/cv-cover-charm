# Fünf weitere importierte Modern-/Executive-Sidebar-Aufbauten

Human, Seriös, Edge, Glow und Violet Pulse übernehmen explizit gespeicherte
Modern-/Executive-Layouts. Der Original-Theme, dessen Farbgebung, die
Sidebar-Geometrie und Main's Zeilendichte sind die Ausgangsbasis.
Die native Word-Struktur bleibt editierbar. Kein Layout-ID-Umschreiben,
keine Änderungen am Standard-Classic-Aufbau. Die bereits abgestimmte
ruhige Rubrikgestaltung ohne vorangestellten Strich oder Pille bleibt
bestehen; die alten Main-Varianten hatten teils andere Standardregeln nach
den Rubriktiteln. Benutzerdefinierte Regeln bleiben verfügbar.

## Abnahme

- 60 vollständige Dossiers (fünf Vorlagen, zwei gespeicherte Layout-IDs,
  sechs Szenarien): kompakt, Kontaktkopf, ohne Foto, 11 Praktika über
  zwei CV-Seiten, gespiegelte 36%-Sidebar mit Blocksatz und vier
  halbbreite Rubriken. Web ↔ PDF, Web ↔ DOCX und PDF ↔ DOCX jeweils
  3'060/3'060 bekannte Positionen bei 2 mm. Alle 60 gleiche Seitenzahl.
- Die elf Praktika der langen Dossiers stehen im PDF und in LibreOffice
  Writer jeweils genau einmal auf derselben Seite und der DOCX-Text
  ist nativ editierbar.
- Tatsächlicher Main mit Produktions-CSS und denselben Eingaben:
  60/60 gleiche CV-Seitenzahlen, 454/480 Rubriktitel innerhalb 2 mm.
  Kleine verbleibende Abweichungen bei engen Nebenrubriken (bis 3.48 mm
  bei Glow), nicht mit den internen Exportwerten zu verwechseln.
- 15 Viewport-/Import-Roundtrips (390/768/1280 px je Vorlage),
  30 weitere UI-Prüfungen für Halbbreiten, gespeicherte Masonry-Layouts
  und explizite Recovery. Geschwisterdokumente, Layout-ID und
  gespeicherte Texte bleiben erhalten.
- Frische 76 Standarddossiers pro Vorlage gegenüber der Aurora-Abnahme
  unverändert. 51 Unit-Tests. Beide Browser-Exportmodule wurden aus der
  geprüften Source neu gebaut.

Microsoft Word Desktop und tatsächliches iPad bleiben separat zu
prüfen. Weitere importierte Sidebar-Vorlagen, freie Rubriken und
Sidebar-Masonry bleiben in #280 offen. Main/Dev/Render unverändert.

## Reproduktion

`generate-five-sidebar-fixtures.mjs` erstellt die 60 synthetischen
Dossiers. `measure-internal-triads.mjs` und `score-internal-triads.py`
messen die realen Web-, PDF- und Writer-Dokumente wie zuvor.
`capture-five-sidebar-reference.mjs` erfasst Main- und Standalone-Web.
`check-five-sidebar-results.py` überprüft die Exportwerte, lesbare
native Texte, physische Seitenzuordnung, direkte Main-Geometrie und
die Standard-Regressionsmatrix. [Messwerte](standalone-five-sidebar-imports-2026-12-24.json).
