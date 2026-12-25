# Standalone: Konsistenzkorrekturen nach der Schlussabnahme

Basis: `02286ff`. Nur Standalone-Branch; Main, Dev und Render unverändert.

- Kein künstliches Fünf-Seiten-Limit mehr: weder in CV-/Brief-Paginierung
  noch in der PDF-Vorbereitung, deren Seitengruppenprüfung oder dem
  CV-Autofit. Das Titelblatt bleibt absichtlich eine A4-Seite. Tatsächlich
  zu grosse unteilbare Elemente (etwa ein über die Seite ragendes Bild)
  behalten eine konkrete Korrekturmeldung statt eines unzutreffenden
  Druckhinweises. Inhalt wird nicht stillschweigend verworfen.
- Reeller Extremtest mit 140 Briefabsätzen: Web, PDF und LibreOffice
  Writer jeweils 8 Seiten, alle 140 nummerierten Absätze genau einmal
  vorhanden; auch der tatsächliche Chromium-Druck-PDF hat 8 Seiten und
  alle 140 Absätze. Mit 100 Praktikumseinträgen:
  Web, PDF und Writer jeweils 8 Seiten, alle 100 Einträge genau einmal.
  Die native Word-Tabelle hatte ursprünglich trotz vollständigem XML nur
  die ersten 25 Einträge sichtbar gerendert. Ab drei CV-Seiten werden
  die gemessenen semantischen Seitenübergänge auch beim normalen Modern
  Sidebar-Aufbau als eigene native Word-Abschnitte abgebildet. Die erste
  Seite verwendet den gemessenen unteren Rand; alle Inhalte sind sichtbar
  und weiterhin editierbar. Kein versteckter Seitencap oder Datenverlust.
- Das reguläre CV-Bewerbungsfoto kann auch innerhalb einer Personenrubrik
  auf einer Folgeseite direkt angeklickt, verschoben und skaliert werden.
  Beim Zug wird zusätzlich die tatsächliche physische Seite gespeichert.
  Es wird kein zweites Foto erzeugt und die Rubrik selbst nicht verschoben.
  Vorhandene Daten ohne Seitenangabe bleiben unverändert (Seite 1).
  Wenn die gespeicherte Folgeseite durch späteres Kürzen entfällt, verlangt
  die A4-Prüfung einen Positionsreset, statt das Bild lautlos zu entfernen
  oder auf Seite 1 zurückspringen zu lassen. Word benötigt einen bestätigten
  Seitenwechsel; ohne einen sicheren Anker bleibt PDF verfügbar.
- Vier tatsächliche Folgefoto-Exporte (Citrus Classic und Modern Sidebar,
  jeweils Personenrubrik frei bzw. im Textfluss auf Seite 2): Browser,
  PDF und LibreOffice Writer, je zwei Seiten; Foto jeweils genau einmal
  auf Seite 2, kein Farbzeugenpixel auf Seite 1. Abweichung der sichtbaren
  Foto-Kanten PDF ↔ Writer maximal 0,18 mm. Drag, Resize, gespeicherte
  Geometrie und Reload geprüft. Drei übliche CV-Fototests bei 390, 768,
  1280 px erneut bestanden. 62/62 Unit-Tests bestanden.
- Microsoft Word Desktop weiterhin nicht verfügbar; keine Aussage über
  sämtliche denkbaren natürlichen Folgeseiten ohne native Seitenumbrüche.

## Regression

76 Standarddossiers (38 sichtbare Vorlagen × kompakt/Kontakt), alle drei
Vergleiche bei 1 mm: Web/PDF 3876/3876, Web/DOCX 3876/3876,
PDF/DOCX 3876/3876. 76/76 identische Seitenzahlen, 38/38 Vorlagen
individuell bestanden. Maximalabweichung 0,999 mm. Die nach dem
Regressionsbuild eingeengte Randkorrektur betrifft ausschliesslich
Modern-Sidebar-CVs mit mehr als zwei CV-Seiten; alle 76 Standardfälle
haben genau eine CV-Seite und nutzen den unveränderten Pfad.
Zusätzlich auf dem finalen Paket: 8-seitiger Citrus-Classic-CV mit 100
vollständig gerenderten Praktika in PDF und Writer, ebenso 8-seitiger
Brief in PDF, Word und tatsächlichem Chromium-Druck-PDF.
