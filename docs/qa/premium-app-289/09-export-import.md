# 09 — Export, Import und Speichern

## Änderungen
- Die drei Downloadformate sind auf Desktop gleich breite Karten in einer Reihe, auf Handy lesbar untereinander. PDF mit Beilagen erklärt konkret, was angehängt wird; Word ist bearbeitbar und ohne Beilagen. Die Statuszeile zeigt eine echte Prüfung, nicht unnötige Platzhalter. Keine Änderung an Exportformaten, Beilagenwahl, Dateiinhalt oder Speicherformat.
- Hinweise im Prüfbereich sind kürzer und sprachlich konsistent. Drucken bleibt die Ausweichmöglichkeit; PDF-Download ist der primäre Weg. Keine zusätzliche Sperre.
- Dossier-Datei und Beilagenverwaltung bleiben separat, Import unterstützt JSON/ZIP und prüft Beschädigung. Dossier-Datei enthält die editierbaren Angaben, nicht die PDF-Beilagen selbst.
- Schüler-Beispieldaten Titelblatt (27.12. 15:22): separates «Bewerbung» / «Bewerbungsdossier» und Ort/Datum bleiben leer; Human hatte einen Sonderfall mit vorgegebenem Begrüssungstext. Dieser wird nun ebenfalls ausgeblendet, wenn die optionale Überschrift bewusst leer ist. Berufsbezeichnung, Lehrbeginn, vollständige Kontaktadresse und optionale eigene Angaben bleiben. Keine Migration vorhandener Dossiers.

## Vorher–nachher
- [Desktop Download](09-formats-1280.jpg), [Handy Download](09-formats-390.jpg)
- [Beilagen Handy](09-with-attachments-390.jpg), [Einzeldokument](09-individual-390.jpg)

## Nachweis
- 4 Viewports: 320, 390, 768, 1280 px. Tatsächliches PDF mit/ohne Beilagen (3 vs. 6 Seiten), Word und Dossier-Datei auf Handy/Desktop heruntergeladen; Dossier unverändert, keine externen Anfragen, Einzel-CV ohne nicht anwendbare Beilagenoption.
- Alle 38 Titelblatt-Beispiele mit echter Modellfunktion geprüft: optionale Überschrift und Ort/Datum leer, Berufsbezeichnung erhalten. Eigene Angaben im Human-Beispiel bleiben renderbar. [Ergebnis](09-demo-cover-38.json).
- Inhalt ersetzen/leeren und Verlauf in allen drei Editoren (vier Viewports) getestet: Vorlage, Media, Geschwisterdokumente, Wiederherstellung nach Reload, atomarer Schutz gegen zu grosse Historie. Realer Demo-PDF-/Word-Export im Desktop-Test erfolgreich.
- 87/87 Standalone Unit-Tests. 38/38 Standard-Vorlagen im Browser exportbereit ohne Warnung. 14/14 zusätzliche Regressionstests: Entwurf, Export-Recovery, freie Elemente/Word-Hinweise, physischer Überlauf, Einzel-/Mischdossiers, PDF-Beilagen, portable Auswahl, Original- und ZIP-Backup, Speicherverlust/Recovery, fehlerhafter Import, dossierbezogene Auswahl und Beilagen-Randfälle. Keine künstliche Seitenbegrenzung und kein Datenverlust. Die bisherige 1-mm-Matrix deckt unveränderte Standardinhalte ab; neue Beispieldaten wurden gesondert geprüft.
