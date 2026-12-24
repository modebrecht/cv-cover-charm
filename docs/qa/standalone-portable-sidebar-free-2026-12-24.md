# Freie Rubriken und persönliche Angaben: Modern/Executive Sidebar

Stand: 24. Dezember 2026. Nur `standalone-php`.

## Funktionsumfang

- Alle 38 sichtbaren Vorlagen mit importiertem Modern-/Executive-Layout: freie Positionierung der persönlichen Angaben, Schule, Erfahrung, Sprachen, Hobbys, Stärken, Referenzen und eigener Rubriken. Automatische Rückkehr in den normalen Textfluss, freie X/Y-Position, Breite/Höhe, Seite 1 oder 2, Tastatur, Ziehen, Grössenänderung und Wiederherstellung aus JSON.
- Der Personenblock behält Name, Titel, Kontaktfelder und das automatische Portrait. Word benutzt editierbare Absatzrahmen mit tatsächlich gemessenen Positionen und ein natives Bild; kein Text-Screenshot. Vorlage, übrige Rubriken und die anderen Dossierdokumente bleiben bestehen. Das alte Classic-Briefpapier wird allein aus einer privaten unveränderten Flusskopie bezogen, nicht aus einem falschen Ersatzlayout.
- Bei einer Überlappung oder einer nicht darstellbaren Position wird Word mit konkreter Meldung blockiert. PDF bleibt möglich. Daten dürfen dadurch nicht stillschweigend überschrieben oder entfernt werden.
- Noch nicht Bestandteil dieses Releases: freie persönliche Angaben im Classic-Modus, zusätzliche ältere einspaltige Layoutvarianten und individuelle Breiten der importierten Layouts. Diese sind nächste Abnahmeschritte in #280.

## Messung, 2 mm

| Matrix | Tatsächliche Dossiers | Web/PDF | Web/DOCX | PDF/DOCX |
|---|---:|---:|---:|---:|
| Freie Referenzen, Hobbys, Schule (modern/executive, je 38 Vorlagen, v5) | 228 | 11’628/11’628 | 11’628/11’628 | 11’628/11’628 |
| Freier Personenblock auf Seite 1/2 (je 38 Vorlagen, final v7) | 76 | 3’876/3’876 | 3’876/3’876 | 3’876/3’876 |
| Freie Rubriken auf dem exakt finalen kombinierten Paket (je 6 Vorlagen, 3 Fälle) | 18 | 918/918 | 918/918 | 918/918 |

Alle oben aufgeführten Dossiers haben identische Web-, PDF- und Writer-Seitenzahlen sowie erfolgreiche tatsächliche Exporte. Die Prozentwerte sind jeweils 100 %; jede Matrix wird separat ausgewiesen, nicht vermischt mit Standarddossiers. Der v7-Code ändert gegenüber v5 nur die freien persönlichen Angaben und deren Vorlagen-Chrome sowie die explizite native Layoutfreigabe. Die 18 zusätzlichen Exporte prüfen repräsentative Rubriken nochmals im finalen Paket.

Zusätzlich: 24 Stressdossiers (freie Position auf Seite 1, mehrere Rubriken auf Seite 2, halbe Breite, eigene Rubrik) mit v5 je 306/306 pro Szenario und Exportpaar (100 %). Sechs weitere Personen-Kombinationsproben pro Fall bestätigten den nativen Aufbau. Der in einem früheren Stand auftretende wiederholte Name in Citrus-Fusszeilen wurde im v7-Stand korrigiert; final nochmals alle 76 Personen-Dossiers gemessen. Separate semantische Positionsprüfung mit sechs Vorlagen erfasst Titel, Name, Kontakt und natives Portrait.

12 interaktive Browserprüfungen auf 390/768/1280 px im exakt finalen Paket: je sechs freie Rubriken und freie Personenblöcke, Tastatur/Drag/Resize, Reload, unveränderte Daten; Überlappung mit klarer Word-Sperre. 60/60 Standalone-Unit-Tests bestanden.

## Reproduktion

`scripts/standalone/generate-portable-sidebar-free-fixtures.mjs` erzeugt die synthetischen Layout-Fälle aus den kanonischen 38 Dossiers; `scripts/standalone/measure-internal-triads.mjs` speichert die tatsächlichen Browser-Exporte und Web-Positionen, `scripts/standalone/score-internal-triads.py` vergleicht sie mit den realen PDF- und LibreOffice-Writer-Dateien. Die interaktiven Prüfungen liegen in `test-modern-sidebar-free-rubrics.mjs` und `test-portable-sidebar-person-free.mjs`. `capture-portable-person-anchors.mjs` erfasst die semantischen Positionen der persönlichen Angaben (nicht die erste zufällig wiederholte Textstelle). Native DOCX-Abnahme in Microsoft Word Desktop bleibt separat offen.

## Unveränderte Standarddossiers

76/76 vollständige Standarddossiers (38 kompakt, 38 Kontakt), tatsächlich mit v7 auf dem unveränderten finalen Paket erneut exportiert. Alle Seitenzahlen und alle gemessenen Abstände pro Anker und Vorlage sind exakt identisch zum vorigen veröffentlichten Masonry-Stand:
- Web ↔ PDF: 3’876/3’876 = 100 %.
- Web ↔ DOCX: 3’875/3’876 = 99,97 %.
- PDF ↔ DOCX: 3’875/3’876 = 99,97 %.

Das veröffentlichte Bundle wurde aus dem vollständigen Repository erneut erstellt; App, Authored-CV, Template-Support, Native-DOCX und Browser-PDF stimmen bytegenau mit dem getesteten Kandidaten überein.
