# CVCC als statische Standalone-App

## Ziel

Ein uploadfähiger Ordner, der direkt in einem Unterverzeichnis eines gewöhnlichen Webhostings läuft. Das Hosting liefert nur statische Dateien aus. Kein PHP, kein Node/Bun auf dem Server, kein React oder TanStack, keine Datenbank und keine externen Dienste. Die Oberfläche nutzt HTML, CSS und Vanilla JavaScript. Kleine lokale Bibliotheken für den Export sind kein UI-Framework und dürfen wiederverwendet werden.

## Migration

1. Bestehenden Dossier-JSON-Import und -Export sowie den Browser-Speicher als Schnittstellen übernehmen. Echtdaten, Bilder und Entwürfe bleiben im Browser; fürs Testen nur Beispieldaten verwenden. Bei einem Domainwechsel einmal per JSON sichern und im neuen System öffnen.
2. Die drei Dokumenteditoren und die Vorschau ohne React umsetzen. Layoutdaten, Fonts, Vorlagen und frameworkfreie Logik möglichst unverändert übernehmen. Mit einer repräsentativen Vorlage durchgängig beginnen, danach alle Vorlagen portieren.
3. PDF und editierbares DOCX für alle drei Dokumente und fürs ganze Dossier prüfen. Alle Exporte laufen vollständig im Browser. Serverseitige Exportpfade werden nicht übernommen. Ein Ersatz ist erst fertig, wenn er bei Inhalt, Seitenumbrüchen und Bearbeitbarkeit besteht.

## Abnahme vor einem Umzug

- Tatsächlich auf einem gewöhnlichen Webhosting mit rein statischer Auslieferung in einem Unterverzeichnis starten, ohne Build-Schritt auf dem Server, Rewrite-Regeln oder Shell-Zugriff vorauszusetzen.
- Bestehendes JSON laden, alle drei Dokumente bearbeiten, neu speichern, neu laden sowie PDF und bearbeitbares DOCX herunterladen. Auf Handy und Desktop testen.
- Gegen die aktuelle Main-Version vergleichen: alle Vorlagen, gleiche Seitenzahl und keine abgeschnittenen Inhalte; Web/PDF/DOCX mit derselben 2-mm-Messung prüfen. Repräsentative DOCX-Dateien zusätzlich in Microsoft Word bearbeiten.
- Keine Änderungen an dev, render oder main und kein Deployment aus diesem Branch ohne separate Freigabe.

## Entwicklungsstand

- `standalone/` enthält einen statischen Einstieg ohne Framework. Nur dessen Dateien sind für den Host bestimmt. Die bestehenden App-Dateien im Repo bleiben die Referenz, nicht Teil des Uploads.
- Dossier-JSON v1 lässt sich lokal öffnen und erneut herunterladen. Erste Textfelder in allen drei Dossierteilen sind bearbeitbar. Einstellungen, unbekannte Felder, Formatierung und nicht bearbeitete Daten bleiben im JSON erhalten. Der Browserentwurf hat einen separaten Speicherschlüssel.
- Geprüft: vier Modultests (`node --test tests/standalone/project.test.mjs`) und Chromium bei 390 px auf einem statisch ausgelieferten Unterordner. Ein Beispieldossier geöffnet, ein Feld bearbeitet, ungültige Datei abgewiesen, neu geladen und die heruntergeladene JSON-Datei mit dem Original verglichen.
- Noch offen: vollständige Importvalidierung, neues Dossier und vollständige Editoren, A4-Vorschau mit echten Vorlagen, direkter PDF- und DOCX-Export sowie Abnahme aller Vorlagen. Nächster Schritt: mit der Modern-Vorlage einen vollständigen Testfall für alle drei A4-Dokumente bauen. Noch kein Deployment.

### Zweiter Zwischenstand: Modern-A4-Prototyp

Modern-Dossiers haben eine erste statische A4-Ansicht für Titelblatt, Lebenslauf und Motivationsschreiben. Änderungen an den verfügbaren Feldern erscheinen sofort. Die Druckfunktion nutzt die Browserfunktion „Als PDF speichern“, keinen direkten PDF-Download. Anders gewählte Vorlagen bleiben im Dossier-JSON erhalten und werden nicht als Modern ausgegeben.

Geprüft: acht Modultests und Chromium im Unterordner bei 390 und 1280 px; Beispiel geladen, Feld bearbeitet, Druck als PDF mit drei A4-Seiten, Text pro Seite extrahiert, Seiten visuell geprüft. Keine externen Ressourcen beim Beispiel. Keine Aussage zur 2-mm-Übereinstimmung: Vorlagentreue, vollständig editierbarer DOCX und formatierter Brieftext sind noch offen. Nächster Schritt ist der native DOCX-Prototyp aus dem gemeinsamen Dokumentmodell, danach Vergleich mit der echten Modern-Vorlage.

### Dritter Zwischenstand: nativer Word-Textentwurf

Der Browser erzeugt für Modern einen echten DOCX-Textentwurf aus demselben Dokumentmodell. Vorhandene andere Vorlagen werden nicht ausgegeben. Der Export ist bewusst als Textentwurf benannt: Fotos, Rich-Text-Formatierung, Gestaltung und freie Positionen sind noch nicht übertragen. Der bestehende ZIP-Schreiber wurde ohne TypeScript oder Abhängigkeiten in die statische Version übernommen.

Geprüft: 10 Modultests, bei 390 px Dossier lokal geöffnet, Text geändert und DOCX heruntergeladen; keine externen Requests. ZIP-Integrität geprüft und einen nativen Absatz bearbeitet, gespeichert und wieder geöffnet. LibreOffice rendert das Beispieldossier auf drei A4-Seiten; alle drei gerenderten Seiten visuell geprüft. Microsoft Word nicht getestet. Nächster Schritt: echte Modern-Geometrie und Typografie aus dem Original übernehmen und DOCX und Web damit abgleichen. Noch 0/39 Vorlagen vollständig portiert.
