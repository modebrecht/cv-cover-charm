# Standalone: Cove und Prism, importierter Modern-/Executive-Lebenslauf

Die ausdrücklich gespeicherten Modern-/Executive-Varianten behalten ihre
zweispaltige Anordnung; die bestehenden Classic-Standardvorlagen bleiben
unverändert. Formular, Verlauf und JSON-Export erhalten die originale Layout-ID.
Die weisse Standardfläche im Seitenbereich, Farbband, Kontaktkopf,
Porträt, gespiegelte Anordnung und native Textzeilen stimmen mit der
gewählten Variante überein.

Die 8-mm-Fussreserve verhindert eine zusätzliche Word-Seite bei langen
Praktika. Gemessene schmale Halbspalten nutzen die vorhandene freie
Zwischenbreite für Buchstabenüberhänge nach der Word-Schriftrundung,
anstatt Text oder Schriftgrösse zu verkleinern.

## Abnahme

- 24 reale Dossiers, Modern/Executive, kompakt, Kontaktkopf, elf Praktika,
  ohne Foto, gespiegelt und Halbrubriken: 1'224/1'224 Anker je Formatpaar
  innerhalb 2 mm, identische Seitenzahl in Web, PDF und LibreOffice DOCX;
  lange Dossiers vier Seiten.
- 192/192 Rubriken auf derselben CV-Seite wie in Main; 180/192
  Überschriften innerhalb 2 mm gegenüber Main, bei No-Photo maximal
  2,017 mm.
- 48 zusätzlich gemessene Titel- und Namenspositionen ebenfalls ≤2 mm, maximal 1,579 mm.
- 20 physische Porträts innerhalb 2 mm in Lage und Grösse, weisse
  Seitenbereiche und Farbband kontrolliert.
- 18 Import-/Edit-/Reload-/JSON- und Halbrubrik-Kontrollen auf 390, 768,
  1280 px, darunter sechs explizite Recovery-Fälle für noch nicht
  unterstütztes Masonry; 54 Unit-Tests.
- 76/76 kompakte und Kontaktkopf-Standarddossiers wurden
  separat regressionsgeprüft (je Vorlage unverändert; kompakt 1938/1938 in allen drei Paaren, Kontakt 1938/1938, 1937/1938, 1937/1938). Keine Änderung an Main/Dev/Render.

[Messwerte](standalone-cove-prism-sidebar-2026-12-24.json) ·
[Visuelle Prüfung](standalone-cove-prism-sidebar-visual-2026-12-24.json) · [Kopfanker](standalone-cove-prism-sidebar-identity-2026-12-24.json)

Reproduzierbar mit den vier Cove-Prism-Skripten in scripts/standalone.
Die Prüfung verwendet echte PDF/Word-Dateien mit native-editierbaren
Praktika; Microsoft Word Desktop und iPad bleiben separat zu prüfen.
