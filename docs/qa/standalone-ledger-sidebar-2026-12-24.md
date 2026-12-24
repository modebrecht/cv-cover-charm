# Standalone: Ledger, importierter Modern-/Executive-Lebenslauf

Ledger nutzt für gespeicherte Modern-/Executive-Dossiers das echte
46-mm-Leseraster aus Main statt eine generische 63-mm-Spalte.
Textspalte, Foto und Hauptbereich erhalten voneinander unabhängige
physische A4-Positionen; gespiegelte Varianten bleiben erhalten.
Die Foto- und Rubrikpositionen werden auch im nativen DOCX übernommen.
Normaler Classic bleibt unverändert.

In engen Halbspalten verhinderte ein zusätzlicher Zeilenumbruch des
Arbeitgebers eine konsistente Position der Referenzen. Die aus der
sichtbaren Zeile ermittelte native Schriftbreitenreserve (maximal 4 %,
keine kleinere Punktgrösse) stellt den vorgesehenen Umbruch wieder her.
Die 8-mm-Fussreserve verhindert eine zusätzliche Seite bei langen
Praktika. Der Foto-los-Abstand und der Abstand zu den Hobbys sind
an die ursprüngliche Ledger-Lesespalte angepasst.

## Abnahme
- 12/12 reale Modern-/Executive-Dossiers, je 51 Positionsanker:
  612/612 pro Paar bei 2 mm; vollständige bearbeitbare Praktika,
  identische Seitenzahl in Web, PDF und LibreOffice-DOCX.
- Main-Web: alle 96/96 Rubriktitel innerhalb 2 mm (maximal 1,862 mm)
  auf denselben physischen Seiten.
- 24 zusätzliche Titel-/Namensanker maximal 1,579 mm.
- Zehn tatsächliche Foto-/Farbprüfungen; maximale Fotoabweichung
  0,354 mm, andere Grössen/Lagen innerhalb 2 mm.
- 9 UI-Kontrollen (390/768/1280 px, Import, Editieren, Reload,
  JSON, Half-Row und expliziter Recovery-Pfad für Masonry); 55 Units.
- 76 Standarddossiers pro Vorlage unverändert, Main/Dev/Render unberührt.

[Messwerte](standalone-ledger-sidebar-2026-12-24.json) ·
[Visuelle Prüfung](standalone-ledger-sidebar-visual-2026-12-24.json) ·
[Kopfanker](standalone-ledger-sidebar-identity-2026-12-24.json).

Reproduzierbar mit den Ledger-Skripten und check-sidebar-title-name.py.
Word Desktop und iPad bleiben separat zu prüfen.
