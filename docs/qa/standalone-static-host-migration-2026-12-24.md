# Statischer Upload und URL-Wechsel – Abnahme 24.12.2026
Getesteter App-Code: `697a4c6f58e04bdeadee9a10b6f11bb45bb1d0ba` (Standalone).
Das tatsächlich gebaute Paket wurde unverändert in zwei Ordner eines lokalen Standard-HTTP-Servers kopiert: `/bo-test/` und `/bo/`. Kein Rewrite, PHP, Node-Server oder Dossier-Upload. Chromium blockierte und protokollierte alle etwaigen externen Netzwerkzugriffe; es gab keine.

- Zwei eigenständige synthetische Dossiers mit verschiedenen Fotos auf der alten URL.
- Tatsächlicher JSON-Download und ZIP-Gesamtbackup; neue URL im **gleichen Browserprofil** zunächst leer, dann JSON und ZIP importiert. Alle drei importierten Einträge und beide unterschiedlichen Fotos in Titelblatt und CV nachgewiesen; alte URL unverändert.
- Neuladen behält die drei Einträge. Alle acht Prüfungen der vier JS-Module auf beiden URLs lieferten HTTP 200 und `text/javascript`.
- Auf der neuen URL tatsächlicher vollständiger PDF- und DOCX-Download im Exportdialog. PDF: 3 A4-Seiten; DOCX: 3 A4-Seiten nach LibreOffice-Render. Bewerbung/Praktikum in beiden PDFs suchbar, im Word-XML als echte editierbare Absätze; ZIP intakt, 8 eingebettete Media-Dateien.
- Null externe Requests/keine Browser-Fehler.
- Testet normalisierte Modern-Standardgestaltung, nicht alle möglichen Speziallayouts. Echte Word-Desktop-/Trebuchet-, iPadOS-Safari- und reale Schulhost-Abnahme bleiben offen. Es wurde kein Schulserver verändert.

Reproduzieren: `node scripts/standalone/package-static.mjs <neuer Ordner>`; Paket in zwei getrennte Unterverzeichnisse eines reinen HTTP-Servers kopieren, dann `PLAYWRIGHT_MODULE=… CHROMIUM_BIN=… node scripts/standalone/test-static-host-migration.mjs <url/bo-test/> <url/bo/> <result-dir>`. Der Test nutzt ausschliesslich synthetische Dossiers. [Messdaten](standalone-static-host-migration-2026-12-24.json).
