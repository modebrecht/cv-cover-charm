# Standalone: integrierte Header-/Footer- und Seitenrandabnahme (#283)

Basis: `ced6bfa934edacc12ae5b15f43748678c3ae24b8`, nur Standalone-Branch.

## Rückkehr zum 2-mm-Standardziel

Die letzte Rekonstruktion des Kontakt-Standardtestfalls hatte auf drei Vorlagen sichtbare Word-Abweichungen. Keine Änderung am Prüfverfahren:

- Modern Classic, Kontakt: ursprüngliche Inhaltsgeometrie auch ohne speziellen Footer verwenden, tatsächliche Portrait-Freiraum-/Rubrikpositionen und editierbare gemessene Brief-Absatzgeometrie angleichen. Die vorher in das Foto ragende Rubrik steht wieder unter dem Foto.
- Edel Dark, Kontakt: native datierte Tabellen-/Rubrikabstände angleichen.
- Mono Luxe, Kontakt + Times: Geburtsdatum-Spalte und Rubrikabstände korrigieren. Ein verbleibender Positionsanker bei 2,124 mm wird ausdrücklich ausgewiesen.

| 38 Vorlagen, je 51 Anker | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|
| Kompakt | 1938/1938 (100 %) | 1938/1938 (100 %) | 1938/1938 (100 %) |
| Kontakt vorher | 1938/1938 (100 %) | 1893/1938 (97,68 %) | 1892/1938 (97,63 %) |
| Kontakt jetzt | 1938/1938 (100 %) | 1937/1938 (99,95 %) | 1937/1938 (99,95 %) |

**Alle sechs Standard-Kennzahlen ≥99,9 % bei 2 mm; 76/76 echte Dossiers mit gleicher Seitenzahl.** Die zusätzlichen Stresskonfigurationen werden davon getrennt dargestellt. Die drei Templates wurden ausserdem mit individuellen Rändern und eigenen Header-/Footer-Inhalten erneut geprüft; keine neuen Abweichungen im Detail-Stressfall gegenüber vorherigen Zählern, ein zusätzlicher richtiger Anker bei den individuellen Rändern. Drei lange mobile Dossiers mit 17 Briefabsätzen und 14 Praxisstationen: 5/5 Seiten in PDF und LibreOffice, alle Texte vorhanden; Modern Classic jetzt auch identische Absatz-/Eintragszuordnung, Edel Dark verbessert, Mono Luxe unverändert. Microsoft Word Desktop noch nicht abgenommen.

## Integrierte Funktionsprüfung

Echte UI 390/768/1280 px (Modern Sidebar, Citrus, Human), gemeinsame Schrift/Rahmen und pro Dokument eigene Titel/Texte, kombinierte individuelle Seitenränder, kompakte/automatische/ausgeschaltete Linien, anschliessend bewusst entkoppelte CV-Kopfzeile mit eigener Schrift. JSON/Reload und unabhängige Einstellungen. 18/18 echte Fünfseiten-Dossiers, 366/366 gemessene Kopf-/Fusstextanker ≤2 mm, 288/288 physische Linienproben; 17 Briefabsätze und 12 Praxisstationen je Fall auf derselben Seite. 3/3 bewusst unabhängige CV-Kopfzeilen tatsächlich editierbar mit Verdana im Word-XML. Die bekannten separaten Verlauf-/Folgeseiten- und Randtests bleiben Bestandteil der zusammenhängenden Abnahme. 41 Unit-Tests. Native Texte, tatsächliche Gestaltungsfläche und Seitenzuordnung geprüft, nicht nur gespeicherte Werte.

Die individuellen Body-Stressfälle (z.B. Seitenränder 99,79/80,50/82,30 %) haben weiterhin sichtbare Unterschiede und werden im Word-Export-Issue #287 dokumentiert. Das jetzige 99,9-%-Resultat gilt für die ausdrücklich definierten 76 kanonischen Standarddossiers, nicht sämtliche möglichen benutzerdefinierten Kombinationen. Keine weitere künstliche Toleranzverkleinerung. [Messdaten](standalone-chrome-final-2026-12-23.json).
