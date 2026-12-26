# Standalone: zehn weitere Premium-Durchgänge (26.12.2026, Abend)

Ausgangsbasis: `a6b7b7e4ccdc27d487d553d5f045260d3f92b005`, Branch `standalone-pdf-beilagen`. Fokus: echte Nutzung, Datensicherheit und Regressionen. Keine Änderungen an Main, Dev, Render oder den veröffentlichten Standalone-Vorlagen.

| Durchgang | Ergebnis |
|---|---|
| 1. Gleichzeitige Tabs | Fehler behoben: eine einzelne Checkbox konnte zuvor andere, zwischenzeitlich geänderte Beilagenauswahlen überschreiben. Jetzt wird nur die einzelne Entscheidung auf den aktuell gespeicherten Stand angewendet. Dateiverwaltung und erneutes Öffnen übernehmen den aktuellen Stand, statt eine alte Auswahl zu schreiben. Zwei Tabs, drei einzeln ausgeschlossene Dateien, Import einer vierten und Reload getestet. Das tatsächliche vierseitige PDF enthält ausschliesslich die vierte Beilage. |
| 2. Fehlerhafte Beilagenarchive | Doppelte identische Archivpfade, widersprüchliche lokale ZIP-Header, überlappende Datenbereiche und fremde ZIP-Datenträger werden erkannt. Unterschiedliche Pfade, gleichnamige PDFs in unterschiedlichen Ordnern und reguläre komprimierte Archive bleiben zulässig; ein extern erzeugtes Streaming-ZIP mit Data Descriptor wurde ebenfalls erfolgreich geöffnet. |
| 3. Backup und Wiederherstellung | Einzel-PDF byteidentisch, Archiv-Reihenfolge, doppelte Dateinamen, Wiederherstellung in frischem Browserkontext, isolierter Fehler einer beschädigten Sicherung, alle/keine Beilagen auswählen, Siebenseiten-PDF erfolgreich. |
| 4. Speicherung und Konflikte | Gleichzeitige Dossierbearbeitung, JSON-Sicherung nicht gespeicherter Änderungen, simulierte Quota-/IndexedDB-Fehler, Wiederherstellung älterer lokaler Sicherungen geprüft. |
| 5. Import | Auf 390/1280 px defekte Daten, verschachtelte ungültige Einstellungen, atomarer Mehrfachimport, Wiederherstellung alter Daten geprüft. |
| 6. Gerätewechsel | SHA-256-Auswahl, alte IDs, zwei Wiederherstellungsreihenfolgen, umbenannte PDFs und HTTP-Fallback geprüft. Drei echte fünfseitige PDFs separat per PyMuPDF geprüft: jeweils genau der gewünschte Firmenbericht und das gemeinsame Zeugnis. |
| 7. Bewerbungsübersicht | Status, eigene Labels, Bleistift-Ansicht, Kopie, Suche, Löschung, Titel, Datum, JSON/ZIP-Transfer und unveränderter Dokumentverlauf geprüft. |
| 8. Bedienung und Vorschau | Vier Bildschirmgrössen (320/390/768/1280 px), hell/dunkel, keine horizontale Überbreite, ausreichende Touch-Ziele, Vorschau mit unterschiedlichen Seitenformaten sowie exakter Originaldownload geprüft. Stichproben-Screenshots visuell angesehen; keine unnötige UI-Umgestaltung. |
| 9. PDF-Integration | 390/1280 px jeweils drei Dossierseiten und drei Beilagenseiten; die drei ursprünglichen Seiten sind vor/nach Zusammenfügen bei Pixelvergleich und extrahierten Wortkoordinaten identisch. Cabin/Citrus direkt/gedruckt: vier PDFs, jeweils vier Seiten, alle 14 Praxisstationen und Umlaute durchsuchbar. |
| 10. Extremlänge und Word | 15-seitiges PDF mit 250/250 extrahierten Absatzmarken. Reale Word-Dateien für Standard, gemischte Vorlagen und Citrus; editierbarer Text in DOCX-XML vorhanden. Keine externen Requests in den Browser-Tests. |

## Regressionen

- 84/84 Unit-Tests; statisches Paket erfolgreich gebaut.
- 14 Browser-Testskripte: `attachment-concurrent-choice`, `pdf-attachment-premium-edge`, `portable-attachment-selection`, `dossier-storage-safety`, `import-validation-recovery`, `pdf-attachment-backup`, `library-premium`, `library-workflow-premium`, `application-status`, `pdf-attachment-preview`, `pdf-attachments`, `package-pdf`, `package-docx`, `searchable-pdf`. Die direkt veränderten Beilagen-/Backup-Pfade wurden mit dem endgültigen Paket nochmals getestet.
- Chromium meldete bei langer Rasterisierung einen Canvas-Performance-Hinweis (willReadFrequently); dies ist keine Fehlermeldung oder fehlende Seite. Der PDF-Test protokolliert nun exakt diesen Hinweis separat, prüft alle übrigen Warnungen/Fehler weiterhin strikt.
- Die beiden neuen Regressionsprüfungen (konkurrierende Auswahl, Beilagensicherung) sind in der CI des Versuchsbranches enthalten.
- Keine PDF-/DOCX-Renderer- oder Vorlagenänderungen; deshalb keine erneute vollständige 1-mm-Matrix. Microsoft Word Desktop, echtes iPad und Schulhosting nicht geprüft.

Empfehlung: keine weitere kosmetische Optimierung ohne konkreten Befund. Für eine echte Testfreigabe zunächst eine getrennte Vorschau des Versuchsbranches bereitstellen.
