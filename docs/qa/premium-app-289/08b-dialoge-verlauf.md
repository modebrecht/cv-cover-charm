# 08b – Dialoge und Verlauf

Basis: 07db69529a211a550818c95a3cdb1ce5a0b4c926. Zusammen mit Abschnitt 08a ist der achte Bereich abgeschlossen, sobald die Dev-Publikation live geprüft ist.

## Befunde und Änderungen

- Alle neun tatsächlichen Dialoge (Neues Dossier, Download, Meine Dossiers, Dossier löschen, Datei-Fehler, Beilagenverwaltung, Beilagenvorschau, Kopieren in Lebenslauf und Motivationsschreiben) geprüft bei 320/390/768/1280. Rotes rundes X 44×44, zugängliche Namen, keine abgeschnittenen Titel, Schliessen bzw. Escape, Fokus zurück, keine unbeabsichtigte Veränderung im Dossier.
- Kopierdialog: das bisher sehr kleine Text-X durch das gleiche weisse SVG-X wie in allen übrigen Dialogen ersetzt. Kürzerer Text; deaktivierte Aktionen sichtbar gedimmt. [Vorher/Nachher](08-copy-390.jpg).
- Native Fokusbegrenzung ergänzt um expliziten Tab-Umlauf am ersten/letzten sichtbaren Bedienelement im aktuellen Dialog, auch verschachtelt; keine Fokussierung der Seite hinter dem Dialog. 36 reale Öffnungen mit vier Tab-Interaktionen je Modal und anschliessendem Schliessen.
- Importfehler erscheinen nur einmal an der richtigen Stelle (Dialog bzw. Dossierverwaltung), statt zusätzlich als Toast im Hintergrund. [Vorher/Nachher](08-import-390.jpg). Fehler enthalten weiterhin die konkrete Ursache, Nennung der Datei und Hinweis auf unveränderte Dossiers; Wiederholen/Andere Datei bleiben.
- Speicherung nach Verschieben/Formatieren eines Elements ist bewusst eine ruhige Statusanzeige, nicht jedes Mal ein störender Toast. Hinzufügen/Löschen/Ausblenden bleiben mit echter Meldung und X.
- Verlauf: bisher stand bei Schulbildung, Praktika etc. mehrfach «Lebenslaufangaben». Neue Labels nennen die Rubrik und Aktion (Eintrag hinzugefügt, Titel/Zeitraum geändert, Einträge neu angeordnet, Eintrag entfernt, Rubrik ein-/ausgeblendet und Anordnung). Erfassbare alte allgemeine Einträge werden aus echten Snapshots beim Anzeigen konkretisiert, ohne gespeicherten Verlauf umzuschreiben. 30 Versionen, Typing-Burst, Wiederherstellung/Undo, Foto-/Bilder-Regel und Dossier-Isolation unverändert. [Handy](08-history-390.jpg), [Desktop](08-history-1280.jpg). Freie Elemente behalten eindeutige Namen, Richtung beim Vergrössern/Verkleinern und Löschstatus.
- Exakter Menütitel «Motivationsschreiben»: die vorige Pages-Prüfung hatte einen zusätzlich im DOM enthaltenen weichen Trennstrich abgelehnt. Nun Umbruch per HTML-Element, DOM-Text und zugänglicher Name unverändert. Vier Titel-Tests bestehen.

## Tests

- 87/87 Unit, inklusive CV-Verlaufslabels und ableitbare Alt-Einträge.
- Modalinventar 9×4 = 36/36 mit realer Öffnung, Tastatur, X/Abbrechen/ESC, keine Datenänderung. Importfehler einzeln, mehrere, ZIP, korrupte Settings, Wiederherstellung und Backup; alle atomar.
- Verlauf: tatsächliches Einfügen, Dateneingabe, Verschieben, Entfernen und Wiederherstellen je 390/1280; vorher viermal generisch, nachher vier konkrete Beschreibungen. Freie Elemente in drei Dokumenten mit echten Touch-Gesten, Umbenennung, Resize und Löschung; historischer Restore mit Foto-/Geschwisterdaten und Dossier-Isolation.
- Exportdialog drei Formatoptionen, Keyboardauswahl, PDF und Word, Druck, Schliessen und Fokus. Beilagenvorschau 320/390/1280 mit Originalbytes unverändert; Dateifehler und Schliessen beim Laden.
- Kompakte Elementaktionen (08a): echte Touch und Tastatur/Maus je alle drei Editoren, Stock-Elemente ausblenden, keine Änderung am Rendering. 90/90 Kontrollscroll, fünf Navigation-Viewports.
- Keine Änderung an Dokument- oder Export-Renderern; 1-mm-Matrix aus Abschnitt 05 bleibt Referenz. Nächster Schritt Export/Import/Speichern als eigener Bereich.

### Nachtrag: Fokus und kompaktere Elementaktionen
Die CI erkannte einen sporadischen Fokusverlust beim Laden der Beilagenverwaltung. Der Fokus bleibt nun im Dialog, auch solange Schliessen vorübergehend deaktiviert ist; die Beilagenvorschau wird dabei nicht gestört. Der wiederholte Browsertest prüfte 9 Dialoge in 4 Viewports. Auf Wunsch wurde die Leiste von 36 auf 29 px verkleinert (−19,4 %), mit proportional reduzierten Abständen und Symbolen. Sechs reale Selektions-/Lösch-/Verlaufs-/Reload-Tests auf Handy und Desktop bestanden. [Vorher–nachher](08-elementaktionen-29px.jpg).
