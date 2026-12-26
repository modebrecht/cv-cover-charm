# CVCC Standalone – fünf Premium-Durchgänge (26.12.2026)

Basis: `e9bcbef1`, ausschliesslich Branch `standalone-pdf-beilagen`. Keine Änderung der Vorlagen, der drei Dokument-Renderer oder des produktiven Standalone.

| Durchgang | Feststellung und Korrektur | Abnahme |
|---|---|---|
| 1. Bedienung | Das erneute Öffnen eines bereits vorhandenen PDF änderte eine bewusste Abwahl. Nun bleiben Auswahl, alte Bezeichnung und ID erhalten; verständlicher wegklickbarer Hinweis. Löschdialog erklärt, dass die Sammlung für alle Dossiers gilt; Tastaturfokus landet sicher auf Abbrechen. | Doppelt hinzugefügte abgewählte Datei bleibt abgewählt; Cancel und Focus im Browser geprüft. |
| 2. Datensicherheit | Namen konnten beim Sichern auf Windows unbrauchbar sein. Geräte-Namen, ungültige Zeichen, nachgestellte Punkte und UTF-8-Längen werden portabel behandelt. JSON bleibt die bearbeitbare Dossier-Datei; originale PDFs werden separat gesichert. | Unicode, Windows-Namen, lange Namen, ZIP-CRC, Archive und Originalbytes geprüft; 21’187’429-Byte-Scan exakt wiederherstellbar. |
| 3. PDF-Export | Ein anderer Tab konnte die Sammlung oder Auswahl nach Öffnen des Download-Dialogs verändern. Die App prüft den sichtbaren Stand vor der PDF-Erstellung; bei Änderungen zeigt sie die aktuelle Auswahl und bittet um erneuten Download. Neu hinzugefügte Dateien sind weiterhin standardmässig ausgewählt. | Kein stiller Download beim veralteten Stand; nach Bestätigung 5 Seiten, beide gewählten PDFs vorhanden, die abgewählte Datei fehlt. 15-seitiger Scanexport: 12/12 Beilagenseiten pixelidentisch. Formularwerte vollständig sichtbar und durchsuchbar. |
| 4. Mobile Darstellung | Seitenzahl und Speicherbedarf der Gesamtsammlung sowie der einzelnen Dateien sichtbar. Kleine Aktionsleiste bricht unter 350 px kontrolliert um, Tastaturfokus sichtbar. | Screenshots bei 320 px visuell geprüft; 320/390/768/1280 px, Hell/Dunkel, keine horizontale Überbreite. |
| 5. Regression | Statische Paketierung, PDF-/Word-Dialog, Druck, Dossier-/Beilagen-Sicherung, Status, Datenhaltung, Mehrtab-Konflikte, beschädigte Dateien, temporärer Speicher und Suche erneut geprüft. | 74/74 Unit-Tests; 13/13 Browser-Testskripte, unten aufgeführt. |

## Tatsächlich ausgeführte Browser-Testskripte (Chromium)

- test-pdf-attachment-premium-edge
- test-pdf-attachment-backup
- test-pdf-attachment-dossier-selection
- test-pdf-attachment-rename
- test-pdf-attachments
- test-library-premium
- test-application-status
- test-dossier-ui-layout
- test-pdf-attachment-stress
- test-export-dialog
- test-dossier-storage-safety
- test-local-dossiers
- test-searchable-pdf

Zusätzliche unabhängige PDF-Prüfung mit PyMuPDF: 5-seitiger Grenzfall enthält genau die gewünschten Beilagen; die abgewählte Datei fehlt. Citrus und Modern mit Cabin jeweils Direkt-PDF und Druck-PDF: 4 Seiten, alle 14 Praktikumsstationen, Umlaute und Inhalte aller drei Dokumente auffindbar. Scanseiten, Formular und ursprüngliche Scanbytes separat geprüft. Keine externen Requests in den entsprechenden Browser-Tests.

## Empfehlung

Keine weiteren Funktionen nur um der Features willen. Der grösste verbleibende Nutzen wäre die praktische Freigabe im normalen Arbeitsablauf: Microsoft Word Desktop, echtes Schulhosting und Schülerinnen/Schüler mit realistischen Beispiel-Dossiers. Nicht getestet: echtes iPad und tatsächlicher Schulserver. Die 1-mm-Template-Matrix wurde in diesem Durchgang nicht erneut ausgeführt; Gestaltung und Renderer sind unverändert. Beim Wiederherstellen auf einem neuen Gerät müssen Beilagen separat geöffnet und ausgewählt werden. Bildbasierte Fremd-PDFs erhalten keine neue OCR-Ebene.
