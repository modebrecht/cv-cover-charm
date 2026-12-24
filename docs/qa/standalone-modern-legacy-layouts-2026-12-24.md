# Import älterer Modern-Lebenslaufaufbauten (24.12.2026)

Erste abgesicherte Teilumsetzung zu #280: Die alten Layout-IDs `minimal` (Luftig), `timeline` und `editorial` (Magazin) aus bestehenden Dossiers werden in Modern in einem regulären einspaltigen Rubrikfluss erhalten. Kein neuer globaler Layoutwähler. Keine Änderung der normalen Classic- und Sidebar-Vorlagen, der Standard-Pillen oder der übrigen Branches.

- Main-Referenz: `edd62e18933c26670f22901b2b19057d7240ae53`, tatsächlicher Seitenrenderer mit den öffentlichen Produktionsflags. Direkte gleiche Beispielfotos, Rubriken und Textfelder. Die volle horizontale Trennlinie, der Timeline-Achsenverlauf mit einzelnen Markern und die Magazin-Kopftrennlinie entsprechen dem tatsächlich gerenderten Original. Die Abstände liegen nahe am Original, nicht durchgehend pixelgleich; die separate Überschriften-Messung ist im JSON dokumentiert.
- Browser-Preview, direkter PDF-Download und nativer editierbarer DOCX (in LibreOffice geöffnet und gerendert): 12 echte Dossiers aus drei Varianten und vier Situationen (kompakter Kopf, Kontaktkopf, langer CV, ohne CV-Foto). 612/612 bekannte Positionen je Paar innerhalb 2 mm, 12/12 gleiche Seitenzahl. Alle neun zusätzlichen Praktika je langem Fall sind als editierbarer Text im DOCX und in beiden PDFs enthalten.
- Sichtprüfung: alle drei kompakten CV-Seiten und die Folgeseiten der langen Timeline- und Magazin-Varianten; keine verdeckten Inhalte, keine neue leere Seite. Die eingezeichneten Achsen und Kreise sind nicht Teil des Textes.
- Import / Formularbearbeitung / Neuladen / JSON-Download / erneuter Import: 390, 768, 1280 px, unveränderte gespeicherte Layout-ID und sibling-Dokumente; kein externer Netzwerkzugriff und keine Browserfehler. 51 Standalone-Modultests bestanden.

Nachvollziehbarkeit: `node scripts/standalone/generate-modern-legacy-fixtures.mjs <out>` erzeugt die 12 Testdateien. Die reguläre `measure-internal-triads.mjs` / `score-internal-triads.py`-Messung wertet jede Kombination aus; `test-cv-legacy-import.mjs` prüft den echten Formular- und Speicherweg. Kein geänderter Scorer.

Grenzen: weitere Vorlagen und alte kombinierte Halbbreite-/Masonry-/freie Positionierung sind noch nicht als diese Legacy-Layouts freigegeben. Das ursprüngliche JSON wird nicht auf Classic umgeschrieben. Word Desktop und iPad bleiben die getrennten realen Abnahmen.

**Regression, finale Paketversion:** 76/76 Standarddossiers behalten ihre Seitenzahl. Kompakt jeweils 1938/1938, Kontakt 1938/1938 Web↔PDF, 1937/1938 Web↔DOCX und PDF↔DOCX. Pro Vorlage exakt unverändert, alle sechs Kennzahlen weiterhin mindestens 99,9%. 90/90 Scrollkontrollen und 18/18 Vorlagenwechsel ebenfalls bestanden.
