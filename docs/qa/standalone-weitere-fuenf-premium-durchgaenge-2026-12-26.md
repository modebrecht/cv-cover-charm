# CVCC Standalone – weitere fünf Premium-Durchgänge (26.12.2026)

Basis: `4debd923`. Ausschliesslich `standalone-pdf-beilagen`, keine Übernahme in Main/Dev/Render oder live Standalone.

| Durchgang | Befund und Lösung |
|---|---|
| 1. Dossierverwaltung | Bei «Kopie» wurden Beilagen eines kopierten Dossiers bisher trotzdem wieder standardmässig aktiviert. Kopie übernimmt die bewussten Abwahlen; neu angelegte unabhängige Dossiers behalten die gewünschte Standardauswahl. Beim Löschen der Kopie werden ihre Auswahl-Metadaten entfernt, nicht die Original-PDFs oder die Auswahl des Ursprungsdossiers. |
| 2. Datensicherung | Individuelle Dossiernamen waren nur lokal gespeichert und gingen bei der Wiederherstellung verloren. Optionales Feld `dossierTitle` in gewöhnlichem Dossier-v1-JSON (auch bei ZIP-Sicherung), keine PDF-Dateien im JSON. Lange Namen, Windows-Gerätenamen und Titel mit führendem Punkt bleiben portabel; letztere können nicht mehr versehentlich als versteckte Dateien im ZIP übersprungen werden. |
| 3. Export | Fertige Bewerbungsdossiers heissen nun beispielsweise «Bewerbungsdossier – Mira Müller – Firma A.pdf»; keine Beta-Bezeichnung. Name und Lehrbetrieb werden aus den Dokumentdaten übernommen; ein privater Name der Dossierverwaltung bleibt aus der exportierten Bewerbung heraus. Einzel-PDFs/DOCX behalten ihre bisherigen Dokumentnamen. |
| 4. Bedienung | Bei mindestens vier Dossiers erscheint eine schlichte Suche nach Namen, Berufsbezeichnung, Firma oder Status. Gross-/Kleinschreibung und Akzente werden bei der Suche toleriert. Kein weiteres Modal. Meldungen der Dossierübersicht lassen sich mit einem roten X schliessen; nach Umbenennung bleibt der Tastaturfokus am Bleistift. |
| 5. Regression | Statische Paketierung inklusive neues Dateinamen-Modul, Dossier- und Beilagensicherungen, Statuswechsel, Editorverlauf, Einzel- und Gesamtdokumente, Konflikte zwischen Tabs, Importfehler, mobile und Desktop-Ansichten. Keine Änderungen an den Vorlagen oder Dokument-Renderern. |

## Abnahme

- 77/77 Unit-Tests, 16/16 unterschiedliche Browser-Testskripte bestanden.
- Neuer End-to-End-Browser-Test `test-library-workflow-premium`: fünf Dossiers, 320 px, Suche nach Titel und Status, Akzente, Dossiername, JSON/ZIP-Export und Wiederherstellung in frischem Browser, Kopie, Löschung, sichere Fehlermeldungen. Die erzeugte PDF-Datei hat vier Seiten. Unabhängig mit PyMuPDF geprüft: genau das gewünschte Zeugnis ist enthalten, der bewusst ausgeschlossene Bericht fehlt.
- Regressionsskripte: `application-status`, `local-dossiers`, `dossier-ui-layout`, `library-premium`, `dossier-storage-safety`, `import-validation-recovery`, `pdf-attachment-dossier-selection`, `pdf-attachment-backup`, `pdf-attachment-premium-edge`, `export-dialog`, `editor-shell`, `single-document-export`, `editor-history`, `package-pdf`, `package-docx`.
- Mehrere Builds und echte Browserdurchgänge; abschliessender Build enthält zusätzlich den getesteten Schutz für punktpräfixierte ZIP-Namen. Drei alte Testannahmen aktualisiert: bisherige Beta-Dateinamen, deaktiviertes Gesamtdossier eines importierten CV-Einzeldokuments sowie Unterstützung des längst verfügbaren Citrus-Modern-Layouts. Ein spezifischer rein informativer Chromium-Canvas-Performancehinweis wird nicht als Funktionsfehler eingestuft; Webseitenfehler und sonstige Warnungen bleiben Teil der Prüfung.

## Noch sinnvoll?

Eine praktische Abnahme mit realistischen Bewerbungen auf dem Schulhosting und in Microsoft Word Desktop ist wichtiger als weitere Designänderungen. Beim Gerätewechsel muss die Auswahl der separat gesicherten Beilagen weiterhin geprüft werden. Keine erneute 1-mm-Matrix: die Dokument-Renderer und Vorlagen wurden nicht geändert. Kein echtes iPad oder Schulserver getestet.
