# 03 – Meine Dossiers / Bewerbungsübersicht

Basis: 285bf11b73fb4e8d39570aaa58758fffb9d720f8. Gleiche fünf synthetische Bewerbungen, Status, feste Zeitstempel, Viewports und Farbschemata; echte Browser-Screenshots. Keine Änderung an den Dokumentvorlagen, PDF-/Word-Renderern, gespeicherten Dossiertiteln oder Datenformaten.

| Element / Zustand | Entscheidung und Grund |
| --- | --- |
| Dialogkopf | Floskel durch Anzahl Dossiers ersetzt; kurzer, nützlicher Status. |
| Leere Liste | Verständlicher Hinweis, klarer Leerzustand; «Dossiers sichern» deaktiviert, da nichts vorhanden ist. Neues Dossier und Öffnen bleiben verfügbar. |
| Automatischer Titel | Firma prominent (Auswahlziel), Berufsbezeichnung separat in zurückhaltender Schrift. Fehlt die Firma, bleibt der Beruf bzw. der vorhandene Dossiername. Interner Titel und zugänglicher Öffnen-Name bleiben gleich. |
| Eigener Titel | Beruf und Firma darunter sichtbar; vorher fehlte die Zuordnung am Bildschirm. |
| Aktiv / Zuletzt bearbeitet | Bestehender farbiger Aktivpunkt, Datum und Uhrzeit beibehalten; Statusbadge kann bei genügend Platz in dieselbe Zeile. Statusänderung verändert nicht den Dokument-Zeitstempel. |
| Suche | Akzentunabhängige Suche nach Titel, Beruf, Firma, Status erhalten. Trefferzahl nur mit Suchbegriff; leeres Suchfeld deaktiviert X. Suchergebnisse und Bearbeiten verschieben Dialogkopf/Fussbereich bei mindestens vier Dossiers nicht mehr (0 px Veränderung der Dialoggrenzen). |
| Karte / Öffnen | Grosses Klickziel samt Pfeil behalten; kein zweiter Öffnen-Button. Lange Firmennamen und Status umbrechen statt abgeschnitten zu werden. |
| Bleistift | Status und drei gleich grosse Aktionen nur im Bearbeitungsmodus. Aktivzustand und Fokus unverändert. |
| Status | Farbige, beschriftete Badges und frei definierbare Status behalten. Änderungen, benutzerdefinierter Status, Reload und Verlauf geprüft. |
| Name ändern | Speichern/Abbrechen, automatische Benennung bei leerem Namen, Enter/Escape und Fokus behalten. |
| Kopie | Eigener Titel, unabhängige ID, Status Entwurf und bestehende Beilagenauswahl erhalten. |
| Löschen | Roter Text, separate Bestätigung mit X/Abbrechen; kein versehentliches Löschen. Beim echten Löschen nur zugehörige Auswahl entfernen. |
| Meine Beilagen | Zugang in der Übersicht behalten, insbesondere wenn sie aus dem Editor geöffnet wird; kein zweites Verwaltungssystem. |
| Fussbereich | Drei gleich breite Aktionen, ein Dateiauswahldialog für Einzel-/Mehrfachimport, Sicherungs-ZIP ohne Begriffszwang, bestehendes Schliessen-X. |
| Rückmeldung | Fehler und Hinweistexte mit rotem X bleiben; fehlerhafter Import ändert keinen Bestand. |

## Vorher/Nachher
- [Leer 390px](dossiers-initial-390.jpg)
- [Liste 390px](dossiers-list-390.jpg)
- [Suche 390px](dossiers-custom-390.jpg)
- [Bleistift 390px](dossiers-edit-390.jpg)
- [Dunkel 320px](dossiers-dark-320.jpg)
- [Desktop 1280px](dossiers-list-1280.jpg)

## Abnahme lokal
- 84/84 Unit-Tests.
- Neu: vier Viewports 320/390/768/1280, Leerzustand, lange Namen, Suchtreffer und keine Treffer, stabile Dialoggrenzen, Bleistift/Status, kein horizontaler Überlauf, hell/dunkel.
- Status: 390/1280, eigene Statuswerte, Reload, Änderungen am aktiven Dokument, unveränderter Dokumentverlauf, JSON und ZIP-Wiederherstellung, Kopie startet als Entwurf; keine externen Anfragen.
- Library-Workflow: 320px Suche, Name, Status, individuelles JSON, ZIP, Kopie mit korrekter Beilagenauswahl, reales PDF mit 4 Seiten, Löschbereinigung, fehlerhafter Import, Import in frischem Browserkontext.
- Premium-Library: vier Viewports, hell/dunkel, Bedienflächen, Beilagenreihenfolge, PDF-Auswahl und Exportdialog.
- Dossier-UI: gleiche Button-Grössen, rotes X in 5 Dialogen, Neu/Abbrechen, Umbenennen auf automatisch, Löschen abbrechen, ungültigen Import ablehnen; 4 Viewports.
- Renderer und Gestaltung unverändert. Kein physisches iPad oder Microsoft Word Desktop getestet.
