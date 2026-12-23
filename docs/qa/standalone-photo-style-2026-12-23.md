# Standalone — Fotoform, Rahmen, Zuschnitt (#284)

Titelblatt und CV verwenden die Original-Fotoform-, Zuschnitt- und Rahmennormalisierung aus Main. Vier Formen (Rechteck, Quadrat, Hochportrait, Kreis), Rahmen an/aus 0,1–2 mm, eigene Farbe/Auto, echte Vorschau; Zoom 100–300 %, Ausschnitt links/rechts/oben/unten inklusive Pfeilen und Reset. Foto-Upload blendet einen ausgeblendeten Fotorahmen wieder ein. Bei ungültiger Datei bleibt das alte Foto. Reset verändert weder Bilddaten noch Foto-Platzierung oder das andere Dokument. Die Bilddaten bleiben lokal.

Direkt-PDF: html2canvas lässt äussere Schatten weg. Explizite Nutzerrahmen werden in der isolierten PDF-Kopie als tatsächliche farbige Ringe gezeichnet; keine Veränderung der Web-Geometrie. Citrus: vor der nativen Foto-Platzierung die tatsächlichen drei Kontaktzeilen statt des alten fünfzeiligen Vorlaufs reservieren. Word behält ein natives editierbares Bildobjekt.

Vier tatsächliche UI-Fälle 390/768/1280 px (Modern Kreis, Citrus Quadrat, Human Rechteck/Hochportrait), 4/4 echte vollständige PDF-/LibreOffice-DOCX-Dossiers, je drei Seiten. 8/8 gemessene Fotoobjekte mit ausgewähltem violettem Rahmen in beiden Exporten; maximale physische Abweichung der Fotokante 1,68 mm. Vier farbige Quadranten pro Foto als Ausschnitt-Proben: alle RGB-Werte PDF und DOCX identisch. Formmaske, sichtbarer Rahmen, 150 % Zoom, Pfeile/Ausschnitt, gültiger/ungültiger Upload, separater Reset, echtes JSON-Reimport/Reload und unveränderte Bildbytes geprüft, keine externen Browser-Anfragen. 41 Unit-Tests.

76 kanonische Dossiers erneut geprüft: alle gleiche Seitenzahl und exakt dieselben Zähler je Vorlage wie zuvor, Kompakt 100/100/100 %, Kontakt 100/99,95/99,95 %. Letzter Citrus-Kontakt- und Kompakt-Recheck je 51/51 in allen drei Paaren. Echte Word-Desktop-Abnahme bleibt offen.

[Messdaten](standalone-photo-style-2026-12-23.json). Freie Fotoposition und weitere Bilder/Briefbilder folgen getrennt.
