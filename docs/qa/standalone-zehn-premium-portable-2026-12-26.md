# CVCC Standalone – weitere zehn Premium-Durchgänge (26.12.2026)

Basis: `4b8bec33`; nur Branch `standalone-pdf-beilagen`, kein Merge in Main/Dev/Render, keine Veröffentlichung auf der produktiven Standalone-Seite.

| Durchgang | Befund / Ergebnis |
|---|---|
| 1. Dossier-Datei | Die gewählte Beilagenauswahl war früher an die lokale Datenbank-ID gebunden. Die Dossier-Datei kann neu eine kleine optionale Auswahl-Einstellung (`pdfAttachmentSelection`, Version 1) mit Fingerabdrücken abgewählter PDF-Dateien enthalten. **Keine PDFs oder PDF-Dateinamen im JSON.** |
| 2. Dossier-ZIP | Jedes Dossier enthält seine eigene Auswahl-Einstellung. Beide Wiederherstellungsreihenfolgen im frischen Browser geprüft: erst Dossiers, dann PDFs; erst PDFs, dann Dossier. Die PDF-Sicherung bleibt separat. |
| 3. Umbenannte Dateien | Auswahl hängt vom ursprünglichen Datei-Inhalt ab, nicht vom Namen. Drei echte fünfseitige Bewerbungs-PDFs unabhängig geprüft: der jeweils passende Firmenbericht und das gemeinsame Zeugnis sind vorhanden, der fremde Bericht fehlt. |
| 4. Altbestand und HTTP | Alte Beilagen-IDs werden anhand ihrer Metadaten in portable Fingerabdrücke übersetzt; alte fehlende Fingerabdrücke werden aus den unveränderten Originalbytes nachgetragen. SHA-256 über Web Crypto oder getesteten Fallback, falls Web Crypto auf einem HTTP-Intranet nicht verfügbar ist. Wiederherstellung mit absichtlich abgeschaltetem nativen Digest geprüft. |
| 5. Auswahl und Kopien | Neue, bislang unbekannte Beilagen bleiben standardmässig angewählt. Bewusste Abwahlen bleiben erhalten, auch wenn die PDFs erst später hinzugefügt werden. «Alle auswählen» überschreibt die gespeicherte Auswahl ausdrücklich; Reload erweckt alte Abwahlen nicht. Kopieren/Löschen und Änderungen in anderen Tabs erneut geprüft. |
| 6. Speicherfehler | Bei verweigertem LocalStorage klare Meldung, dass die Auswahl nur im aktuellen Tab gespeichert ist. Die Dossier-Datei kann sie dennoch sichern. Konflikte zwischen Tabs, Datenbankfehler und bisherige Originale bei kaputtem Import erneut geprüft. |
| 7. Dossiername | Nach einem Reload wurde der eigene Name der aktiven Dossier-Datei bisher intern nicht wieder geladen. Behoben; tatsächlicher Download nach Reload verwendet den gewählten Namen. |
| 8. Beilagenqualität | Vorschau, Vergrössern, Original-Sicherung und Fallback, Umbenennen/Sortieren, doppelte Dateien und ZIP getestet. 21-MB-Scan: 12/12 angehängte Seiten pixelidentisch; ausgefüllter Formularwert sichtbar und durchsuchbar. |
| 9. Bedienung und Verlauf | Dossierübersicht, Status, vier Bildschirmgrössen hell/dunkel, Verlauf mit Wiederherstellung, Fotoerhalt, Isolation zwischen Dokumenten und Dossiers. |
| 10. Export | Einzel-/Gesamtexport, Entwürfe trotz fehlender Angaben, Druck, Textsuche und lange Dokumente. Unabhängiger Check: 100/100 Praktika im achtseitigen PDF und im bearbeitbaren DOCX-XML vorhanden; Test-Citrus/Cabin mit 14 Praktika/Umlauten in Direkt- und Druck-PDF durchsuchbar. |

## Abnahme

82/82 Unit-Tests, 18/18 unterschiedliche Browser-Testskripte:

- portable-attachment-selection (inkl. Altbestand, neue IDs, beide Importreihenfolgen, unterschiedliche Namen, HTTP-Fallback, Gerätewechsel und Quota)
- library-workflow-premium
- pdf-attachment-dossier-selection
- pdf-attachment-backup
- pdf-attachment-premium-edge
- pdf-attachment-rename
- pdf-attachment-preview
- local-dossiers
- application-status
- dossier-storage-safety
- import-validation-recovery
- editor-history
- library-premium
- export-dialog
- draft-export
- searchable-pdf
- long-cv-export
- pdf-attachment-stress

Alle oben genannten Tests lokal ausgeführt; neuer portabler Auswahlsicherungstest zusätzlich in Branch-CI hinterlegt. Ein Fingerabdruck identifiziert unveränderte PDF-Bytes. Wird ein PDF beispielsweise neu gedruckt, bearbeitet oder komprimiert und dadurch inhaltlich neu kodiert, erkennt die App es als neue Datei: vor dem Versenden weiterhin die Auswahl kontrollieren. PDF-Dateien separat sichern; der Download des bearbeitbaren Dossiers enthält nur Dossierdaten und Auswahl-Einstellungen. Bei Gerätewechsel müssen die Original-PDFs tatsächlich wieder geöffnet werden, da sie nicht im JSON enthalten sind.

Keine Änderung an Vorlagen oder Dokument-Renderern, daher keine erneute 1-mm-Matrix. Microsoft Word Desktop, tatsächlicher Schulserver und echtes iPad nicht in dieser Runde geprüft.
