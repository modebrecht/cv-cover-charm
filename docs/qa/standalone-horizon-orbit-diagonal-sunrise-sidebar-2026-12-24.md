# Standalone: Horizon, Orbit, Diagonal und Sunrise, importierte Modern-/Executive-CVs

Alle vier explizit gespeicherten Sidebar-Varianten bleiben erhalten.
Horizon/Sunrise verwenden den ursprünglichen 0,995-Dichterhythmus,
Diagonal den vollständigen 1,0-Rhythmus und Orbit den 0,9-Rhythmus.
Die realen neutralen bzw. weissen Lesespalten und die vorhandenen
Mastheads bleiben erhalten. Horizon hat bei unverändertem kompaktem
Fussbereich wie in Main keinen sichtbaren farbigen Fussbalken; diese
Regel gilt auch im nativen DOCX und lässt explizite Einstellungen
unangetastet. Die Standard-/Classic-Varianten bleiben unverändert.

Die 8-mm-Fussreserve und die gemessene native Zeilenbreite in engen
Halbrubriken halten die Texte, Seitenumbrüche und Lesepositionen formal
und optisch konsistent, ohne gespeicherte Schriftgrössen zu verringern.

## Abnahme
- 48 tatsächliche Dossiers (Modern/Executive, Standard, Kontaktkopf,
  elf Praktika, ohne Foto, gespiegelt, Halbrubriken), je 51 Textpositionen, **2’448/2’448 je Paar bei 2 mm**,
  gleiche Seitenzahl, lange Fälle 4/4/4, alle Praktika editierbar.
- 384 direkte Main-Rubrikseiten identisch, 360/384 Rubrikpositionen
  innerhalb 2 mm; 24 No-Photo-Abweichungen maximal 2,017 mm.
- 96 zusätzliche Titel- und Namenspositionen bei 2 mm; 40 physische
  Foto-, Rail-, Kopf- und Fussflächen (maximale Fotolage 0,56 mm) in PDF/DOCX überprüft.
- 36 UI-Tests auf 390/768/1280 px, 56 Units.
- 76/76 Standarddossiers per Vorlage unverändert. Jede native Standarddatei
  mit dem produktiven Compiler-Paket nochmals erzeugt und alle ZIP-Inhalte
  (ausser docProps) byte-identisch bestätigt. Native Unterschiede bei
  Horizon-Specials werden tatsächlich neu gemessen; die übrigen drei
  Vorlagen werden ebenfalls mit dem finalen Bundle neu exportiert.
- Keine Änderung an Main/Dev/Render; echte Word-Desktop-/iPad-Prüfung separat.

[Messwerte](standalone-horizon-orbit-diagonal-sunrise-sidebar-2026-12-24.json) ·
[Visuelle Prüfung](standalone-horizon-orbit-diagonal-sunrise-sidebar-visual-2026-12-24.json) ·
[Kopfanker](standalone-horizon-orbit-diagonal-sunrise-sidebar-identity-2026-12-24.json) ·
[Native Produktionsdateien](standalone-horizon-orbit-diagonal-sunrise-sidebar-production-2026-12-24.json)

Reproduzierbar mit generate-/capture-/check-horizon-orbit-diagonal-sunrise-sidebar,
check-sidebar-title-name.py und dem nativen Produktionsvergleich.
