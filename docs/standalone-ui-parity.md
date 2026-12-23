# Standalone: UI-Abnahme gegenüber Main

Stand: 23.12.2026. Vergleich mit der tatsächlich veröffentlichten Main-Anwendung (390 px, 768 px, 1280 px), sowie den versionierten Menü- und Editor-Komponenten. Standalone bleibt HTML/CSS/Vanilla JS; Main/Dev/Render werden nicht geändert. Der 2-mm-Dokumenttest ist **nicht** der UI-Vergleich.

| Bereich | Stand | Nächster Abnahmeschritt |
|---|---|---|
| Startseite, Navigation, 3D-Dossier | Gemeinsame Main-Struktur, Stack-CSS, responsive Grössen und Interaktion; bereits vergleichend geprüft | Endabnahme mit real gespeichert/geladenen Dossiers, mehrere Seiten, Mobile/Tablet/Desktop |
| Editor-Kopf und aufklappbares Formular | Gemeinsame Gestaltung; mobile Ränder vorhanden | Vergleich von Formulartoggle, Zoom, Fokus, Dark/Grey/Light und Wechseln der Dokumente |
| Gestalten / Ausfüllen | Tabs und Grundstruktur übertragen; Vorlagenwechsel sprang vorher bis 332 px, jetzt stabil | In allen drei Editoren weitere originale Feld-/Gestaltungsoptionen identifizieren und mit realen Bedienabläufen prüfen |
| Aktionsmenü | Main-Optik (weisse, getrennte 44-px-Zeilen, Icons, Texte, Breite). Standalone behält Dossierteilwechsel, Öffnen, Zwischenstand, neues Dossier und Druck-PDF. Gestaltung zurücksetzen verfügbar | Fehlende Main-Aktionen: Beispieldaten übernehmen mit Bestätigung; aktuellen Dossierteil leeren mit Bestätigung; frühere Stände wiederherstellen ohne Datenverlust; CV auf 1/2/automatisch Seiten. Entsprechend der Originalsemantik und nicht als Attrappen übertragen. |
| Download-Menü | Funktionsfähiger Dossier-Download-Dialog PDF/DOCX, lokales JSON, Druck-PDF | Main hat getrenntes Download-Menü für einzelne Dokument-PDF/DOCX, Zwischenstand und Gesamtdossier-PDF/DOCX. Standalone benötigt noch Einzelteil-Exporte und die entsprechende Download-Menüführung, den Dossier-Dialog und Druck-PDF dennoch behalten. |
| Download-/Druck-Dialog | Tatsächliche PDF-/DOCX-Downloads, durchsuchbarer Direkt-PDF; Druck-Alternative für Tablets ausdrücklich beibehalten. | Weitere mobile Vergleichsscreenshots und Safari/iPadOS auf echtem Gerät sobald möglich; Tablet-Chromium-Test ist kein iPadOS-Nachweis. |
| Titelblatt-Editor | Grundformular, Foto, Beilagen, Transfer, Vorlagenfarben und Schrift/Reset | Main-Felder und Gestaltung gezielt abgleichen, fehlende konkrete Funktionen priorisieren |
| CV-Editor | Persönliche Angaben, Listen, Foto, Vorlagenwechsel, Typografie, Reset; rubrikseitige Striche auf Nutzerwunsch entfernt | Farben und weitere relevante Main-Regler, Seitenfit, individuelle Reihenfolge/Layouts, Beispiele/Undo |
| Briefeditor | Ein gemeinsames grosses Textfeld inklusive Rollen, editierbares Rich-Text, Schrift/Reset | Palette, weitere Main-Layout-/Textwerkzeuge und lokale Bilder falls benötigt |
| Export-/Import-/Neudossier-Abnahme | JSON-Verträglichkeit, bearbeitbare Word-Dateien, PDF, keine externen Uploads; neue Eingaben bleiben bei Gestaltungsreset | Einzeldateien, ältere Versionen, sichere Teil-Resets und tatsächliche Safari/Word-Desktop-Testfälle |
 
**Abgrenzung:** Keine alten Studio-3-Schrägen, Edge-Eckstriche, senkrechte CV-Rubrikstriche oder gesonderte Anrede-/Grussfelder zurückbringen. Nutzerpräferenzen sind absichtliche Main-Abweichungen. Die 100-%-Formatparität der 76 Standarddossiers darf nicht durch Änderungen am UI beschädigt werden. Keine weiteren numerischen Toleranzoptimierungen.  

## Scroll-Abnahme (23.12., nach Menüangleichung)

72 Bedienprüfungen (24 pro Bildschirmbreite 390/768/1280) bestanden; 18 zusätzliche Vorlagenwechsel ohne Scrollsprung. Verschieben und Löschen fokussieren keinen Texteingang mehr, Tabwechsel bewahren eigene Scrollposition, wiederholte Auswahl des aktiven Dossierteils ändert sie nicht. Statusmeldungen blockieren keine Bedienelemente mehr. Addieren zeigt gezielt das neue Eingabefeld; Kürzen darf am natürlichen Scrollende begrenzen; neue Dossiers bzw. Dokumentwechsel beginnen oben. Menü, Download-Dialog, PDF-Direktdownload, Druck, Formular/Zoom und bestehende Reset-Tests bleiben funktionsfähig. Button heisst jetzt ausschliesslich «Drucken»; Download-Pfeil bleibt erster PDF-Weg. Tablet-Chromium, kein echter iPadOS/Safari-Test. Rohdaten: [Scroll-Abnahme](qa/standalone-control-scroll-2026-12-23.json).

Mehrere Dossiers: [lokale IndexedDB-Ablage](standalone-local-dossiers.md) umgesetzt, mit Fotoübernahme, ZIP-Backup und atomarem Mehrfachimport.

13:34 CET: Alle fünf Standalone-Modals haben ein rundes rotes X mit weissem Symbol; die Dossieraktionen sind in gleich breiten Rastern ausgerichtet, automatische Namen sind Beruf und Firma, und Dateiöffnung/-sicherung verwenden schülergerechte Begriffe. [UI-Abnahme](qa/standalone-dossier-ui-2026-12-23.json).
