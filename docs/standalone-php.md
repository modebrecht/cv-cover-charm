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

**Stand:** Branch und Migrationsplan vorhanden. Die App selbst ist noch nicht portiert oder auf statischem Hosting getestet.
