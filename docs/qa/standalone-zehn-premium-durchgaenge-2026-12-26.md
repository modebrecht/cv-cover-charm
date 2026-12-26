# CVCC Standalone – zehn Premium-Durchgänge (26.12.2026)

Basis: `777d94bb`, separater Branch `standalone-pdf-beilagen`. Produktive Standalone-Version, Main, Dev und Render bleiben unverändert.

| Durchgang | Ergebnis |
|---|---|
| 1 – Originalbeilagen ansehen | Neues Augen-Symbol in der Beilagenverwaltung und bei der Auswahl im Download-Dialog. Eine lokale, seitenweise Original-PDF-Vorschau mit Hoch-/Querformat und Seitenzahl. Das Anklicken ändert die Auswahl nicht. |
| 2 – Vorschau im Alltag | Vergrössern/Ganze Seite, Tastaturpfeile, sichtbare deaktivierte Pfeile, rotes X, Original sichern. Auf 320, 390 und 1280 px getestet; tatsächliche farbige Inhalte und Hoch-/Querformat geprüft. Schliessen während des Ladens und erneutes Öffnen geprüft. Bei blockiertem Viewer bleibt das ursprüngliche PDF ohne Veränderung speicherbar. |
| 3 – Dossierverwaltung | Suche, Status, individuelle Dossiernamen, Wiederherstellung aus JSON und ZIP, Kopien mit eigener Beilagenauswahl und Löschlogik erneut bestanden. |
| 4 – Beilagenverwaltung | Umbenennen, ursprüngliche Bytes, doppelte Dateien, gespeicherte Abwahl, veraltete Auswahl bei mehreren Tabs und Speicher ohne IndexedDB erneut bestanden. |
| 5 – Responsive Bedienung | Vier Bildschirmgrössen im hellen und dunklen Modus ohne horizontale Überbreite. Autozoom für Titelblatt, Lebenslauf und Motivationsschreiben bei fünf Bildschirmgrössen geprüft. |
| 6 – Verlauf | Wiederherstellen, Rückgängigmachen der Wiederherstellung, Fotoerhalt, Isolation zwischen Dokumenten und Dossiers, Speicherung nach Reload, vier Bildschirmgrössen. |
| 7 – Titelblatt und Lebenslauf | Freie Elemente, Schrift- und Absatzeinstellungen, Fotovorgaben, Bildhintergründe, Reload, Verlauf, Dossierwechsel, ZIP-Wiederherstellung geprüft. |
| 8 – Motivationsschreiben | Dieselben freien Elemente und Gestaltungseinstellungen, JSON- und ZIP-Wiederherstellung, Verlauf und Dossierwechsel geprüft. |
| 9 – Foto und lange Dokumente | Freies Verschieben und Skalieren des CV-Fotos unter Modern, Citrus und Human im Mobil-/Tablet-/Desktopformat. 100 Praktika auf acht PDF-Seiten; unabhängige Prüfung aller 100 Einträge im PDF und bearbeitbaren DOCX-XML. |
| 10 – PDF und Export | Tatsächlicher 21-MB-Scan: alle zwölf Seiten einzeln angesehen; Original byteidentisch gespeichert. Zusammengefügtes 15-seitiges Dossier: zwölf Scanseiten pixelidentisch. Fehlende Formular-Darstellung, beschädigte und verschlüsselte PDFs, Suche, Druck, Entwurf und Exportdialog getestet. |

## Technischer Umfang

Die Vorschau benutzt die bereits im Projekt vorhandene PDF.js-Version 6.2.108. Der statische Build enthält lokale Viewer- und Worker-Dateien sowie lokale PDF-Font-/CMap-/Decodierungsressourcen. Die 5.8 MiB Viewer-Dateien belegen Platz im statischen Paket, werden aber nicht beim App-Start geladen. Browser-Test bestätigt: vor dem ersten Aufruf keinerlei Viewer-Ressourcenabruf; nach Aufruf ausschliesslich vom selben Host. Das Canvas wird auf maximal ca. drei Millionen Pixel pro Seite begrenzt, nur eine Seite gerendert, keine PDF-Links oder interaktiven Skripte ausgeführt. Vorschau und Original-Sicherung verändern weder PDF-Binärdaten noch Dossierdaten.

## Prüfergebnis

77/77 Unit-Tests. 15/15 unterschiedliche Browser-Testskripte durchgeführt und bestanden:

- pdf-attachment-preview (zusätzlich mit 21 MB Scan und unter einem öffentlichen statischen Unterpfad lokal simuliert)
- library-workflow-premium
- pdf-attachment-premium-edge
- library-premium
- pdf-attachment-rename
- autozoom-responsive
- editor-history
- cv-cover-free-persistence
- letter-free-persistence
- cv-photo-position
- long-cv-export
- searchable-pdf
- export-dialog
- draft-export
- pdf-attachment-stress

Die neueste Viewer-Iteration wurde nochmals vollständig in der Vorschau, im Unterpfad und im Scan-Stresstest geprüft. Weitere Tests liefen auf dem vorherigen Build desselben Durchgangs vor der isolierten Vorschau-Zoom-Verfeinerung. Der Preview-Test ist nun auch in der Branch-CI enthalten.

Unveränderte Vorlagen und Dokument-Renderer; die frühere 1-mm-Matrix wurde nicht erneut gemessen. Keine echte iPad- oder Schulhosting-Prüfung. DOCX-XML-Inhalte geprüft, kein erneuter LibreOffice-Render in diesem Durchgang. Bildbasierte Scans werden nicht automatisch mit OCR versehen. Vorschau zeigt das Original, nicht die bearbeitete Dossierdatei.
