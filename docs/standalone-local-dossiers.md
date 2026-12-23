# Mehrere lokale Dossiers – Architekturvorschlag

Stand: 23.12.2026. Architektur und Umsetzungsstand (siehe unten).

## Ausgangslage
- `standalone/app.mjs`: `saveLocal(next, message)` schreibt das gesamte, validierte v1-Dossier synchron in den pfadbezogenen Local-Storage-Schlüssel `cvcc-standalone:v1:<Pfad>`. Beim Start wird derselbe Schlüssel gelesen.
- Dateiimport, Neudossier und Auto-Save ersetzen diesen einen Arbeitsstand. JSON-Import/-Export und PDF-/DOCX-Modelle verwenden bereits dieselbe Projektdatenstruktur. Diese Schnittstellen sollen erhalten bleiben.
- Fotos werden im Browser zu JPEG mit höchstens 1200 Pixel Kantenlänge verkleinert; sie sind im JSON enthalten. Der bisherige Speicher kann deshalb bei vielen Dossiers schnell voll werden.

## Optionen und Empfehlung

| Speicher | Eignung |
|---|---|
| Local Storage (Web Storage) | Einfach, synchron; typischerweise 5 MiB pro Origin, Textdaten. Für Einstellungen und Rückwärtskompatibilität. |
| Session Storage (Web Storage) | Nur für einen Tab bzw. die Sitzung; nicht als Dossierablage. |
| Cookies | Kleine Datenmengen; werden bei Requests mitgesendet. Bewerbungsdaten gehören nicht hinein. |
| IndexedDB | Browser-native asynchrone Datenbank; strukturierte Datensätze, Transaktionen, deutlich mehr Kapazität je nach Browser. **Empfehlung.** |
| OPFS | Lokales Dateisystem pro Origin; brauchbar für grosse Dateien, mehr Verwaltungsaufwand. |
| SQLite/WASM | SQL und lokaler Speicher via OPFS; zusätzlicher Code, Worker/Kompatibilitätsaufwand. Kein Gewinn für dieses einfache Datensatzmodell. |
| Cache API | Für Web-Ressourcen, nicht als primäre Dossierdatenbank. |

Quellen: [MDN: Browser-Speicher und Quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [SQLite: WASM-Persistenz](https://sqlite.org/wasm/doc/trunk/persistence.md).

## Migrationspfad (keine Änderung an Dokumentrenderern)
1. IndexedDB-Datenbank pro App-Pfad mit Stores `dossiers` und `meta`. Primärschlüssel UUID, Anzeigename, Änderungszeit, Revisionsnummer, v1-Projekt-JSON. In `meta` ID des letzten aktiven Dossiers. Die bestehende Theme-Einstellung bleibt in Local Storage.
2. Erster Start: existierenden v1-Entwurf über `parseProject` validieren. Nur bei fehlendem Migrationsmarker vollständig in einer Transaktion kopieren und als aktiv kennzeichnen. Alten Schlüssel nicht voreilig löschen. Bei fehlgeschlagener Migration alten Modus weiterführen und Fehlermeldung ausgeben. Niemals still leeres Dossier erzeugen, wenn alter Entwurf existiert.
3. Editor arbeitet wie bisher mit genau einem `project` im Speicher. Die neue Speicheradapter-Funktion schreibt serialisierte Snapshots, geordnet und mit festgehaltener Dossier-ID; niemals erst nach dem asynchronen Schreiben die aktuelle ID abfragen. Bei Wechsel offene Schreibvorgänge abschliessen; Konflikte durch mehrere Tabs erkennen (Revisionen/Transaktionen). Fehler sichtbar machen, Editor und JSON-Export verfügbar lassen. Kein falsches «gespeichert».
4. Neue Oberfläche «Meine Dossiers»: Dossier öffnen, neu, duplizieren, umbenennen, löschen mit Bestätigung; Dateiimport als weiteres Dossier. Kein automatischer Überschreibvorgang. Einzeldossier-JSON bleibt unverändert (auch für Transfer zur Schul-Webseite); optional separate JSON-Sammlung erst als eigener Schritt.
5. Persistenz-Freigabe per `navigator.storage.persist()` kann angefragt werden, ist aber nicht garantiert. Speicherplatz/Fehler abfangen. Daten bleiben auf diesem Browserprofil und dieser Origin; kein Sync, keine Verschlüsselung gegen andere Nutzer desselben Browserprofils. Auf gemeinsam genutzten Schulgeräten klare Hinweise, JSON als Backup. Adresswechsel weiterhin über JSON-Export/-Import.

## Abnahme vor Freigabe
- Altentwurf mit Foto und Design-Overrides beim Upgrade vollständig identisch; mehrfacher Reload erzeugt kein Duplikat.
- Mindestens drei Dossiers mit verschiedenen Namen/Vorlagen/Fotos anlegen, importieren, duplizieren, unabhängig editieren, wechseln und neu laden.
- Abbruch, Quota-Fehler, Schreibfehler, konkurrierende Browser-Tabs, fehlerhaftes JSON und bewusstes Löschen prüfen. Kein Datenverlust bei fehlender IndexedDB.
- Bestehende JSON/PDF/DOCX-Tests samt 2-mm-Format-Parität und echte iPadOS/Safari-Prüfung vor allgemeiner Freigabe.

## Umgesetzter Stand, 23.12.2026

- Neue Startseiten- und Menüaktion **Meine Dossiers**: Liste mit automatisch erzeugtem Namen, letzter Änderung und aktivem Dossier. Titel anklicken, um direkt zu bearbeiten. Umbenennen, Kopieren und Löschen (mit Rückfrage) sind möglich.
- **+ Neues Dossier** erstellt einen separaten Datensatz, übernimmt das vorhandene Bewerbungsfoto (bei zwei verschiedenen Bildern bleiben beide bewusst erhalten; fehlt eines, wird das andere verwendet). Alle übrigen Daten und Gestaltung starten leer. Eine neue Fotoauswahl oder Löschung ändert nur das aktive Dossier.
- IndexedDB `dossiers`, `photos`, `meta` sind pro App-Pfad getrennt. Neue Fotos sind JPEG-Blobs, bestehende kanonische JPEG/PNG/WebP-Daten werden ebenfalls binär ausgelagert. SHA-256 über Bildbytes und MIME dedupliziert identische Daten auf HTTPS/localhost. Auf unsicheren Alt-HTTP-Origin ohne SubtleCrypto wird binär gespeichert, aber Deduplizierung ist auf den laufenden Browser-Cache begrenzt. Alte Nichtstandard-Daten bleiben verlustfrei im JSON. Referenzen, Datensatz und Foto-Löschung werden transaktional gesichert. Fotos ohne Referenz werden entfernt.
- Das alte Local-Storage-Dossier wird einmalig kopiert und erst nach erfolgreichem Laden als migriert markiert; der unveränderte alte JSON-Wert bleibt als Sicherheitskopie für die Übergangsphase erhalten. Neue Änderungen werden nicht nochmals in Local Storage geschrieben. Wenn der neuere Speicher fehlt und eine alte Sicherung vorhanden ist, wird die ältere Version eindeutig als solche bezeichnet. Ohne IndexedDB bleibt der alte Einzeldossier-Modus verfügbar (sofern bisher keine IndexedDB-Migration erfolgte). Der Browser kann lokale Daten löschen; kein Hosting-/Server-Upload und kein Kontosync.
- Feldänderungen werden in Reihenfolge gespeichert. Ein Revisionsvergleich verhindert stilles Überschreiben, wenn zwei Tabs dasselbe Dossier ändern. Bei Speicherfehlern bleibt der Arbeitsstand exportierbar; ein erneuter gültiger Speichervorgang kann den Fehler beheben. Beim Wechsel warten noch laufende Foto-Decodes und Schreibvorgänge ab.
- **Alle als ZIP sichern** erstellt separat lesbare v1-JSONs mit eindeutigen Dateinamen; wenn der Browser den nativen RAW-DEFLATE-Stream unterstützt, werden sie komprimiert, sonst als gültige unkomprimierte ZIP-Einträge gespeichert. Jede JSON-Datei enthält das jeweilige Foto wieder vollständig, ohne Datenbank-IDs. Doppelte Fotos in einem Backup sind deshalb absichtlich einzeln enthalten. Import unterstützt einzelne ältere JSON-Dateien wie bisher, mehrere JSONs sowie normale gespeicherte/deflate-ZIPs. Mehrfachimport validiert sämtliche Dateien vor atomarer Anlage neuer Datensätze; keine bestehenden Datensätze werden überschrieben. ZIP/Mehrfachimport bis 100 Dossiers/100 MiB entpackt, max. 20 MiB je JSON; einzelne JSON-Dateien behalten ihren bisherigen Importpfad. Dateisignaturen, CRC, Grenzen und Pfadnamen werden geprüft; kein Entpacken auf das Dateisystem, verschlüsselte/ZIP64-Archive werden nicht unterstützt. Fehlermeldung nennt betroffene Datei und bestätigt unveränderte bestehende Dossiers; fehlerhafter Batch wird nicht teilweise importiert.
- Abnahme: reale Chromium-IndexedDB, 390 px/1280 px; Migration mit synthetischem Foto, Neudossier, Fotoentfernung/-ersetzung ohne Auswirkungen auf andere Dossiers, Deduplizierung, ZIP-Rundreise in frischem Profil, Mehrfach-JSON, fehlerhafter Batch, fremdes ZIP, kaputtes JSON, Konflikt zwischen zwei Tabs, JSON-Rettung, Quota-Fehler und erneutes Speichern, Fallback ohne IndexedDB. Echte Safari-/iPadOS-Annahme bleibt offen. Keine Änderungen am öffentlichen v1-Dokumentmodell oder Layout der PDF-/Word-Renderer.

### UI-Überarbeitung nach Nutzertest, 13:34 CET
- Statt Bewerbername als Haupttitel nun automatisch **Berufsbezeichnung · Lehrbetrieb**, auch aus Briefangaben falls nur dort vorhanden; nummerierter Fallback für wirklich leere Dossiers. Bestehende gespeicherte Datensätze erhalten die bessere automatische Anzeige ohne Eingriff in Dokumentdaten; manuelle Titel bleiben erhalten und können durch einen leeren Namen zurückgesetzt werden. Dateinamen aus neuen Mehrfachimporten dienen nur als Fallback.
- Normaler Neudossier-Dialog: kein redundanter Speichern-Knopf, nur «Abbrechen» und «Erstellen» im gleichmässigen Raster. Beim alten Einzeldossier-Fallback bleibt «Entwurf sichern» sichtbar, da Ersetzen dort eine andere Konsequenz hat.
- Einheitliche Aktionstexte «Dossier öffnen» (ein Dateiauswahldialog für beide Formate), «Alle sichern», «Name ändern». Technische Formate bleiben intern und in der tatsächlichen Datei, nicht als Platzhalter in der Schüler-Navigation.
- 5 Modals (Neudossier, Übersicht, Löschen, Fehler, Download) haben denselben runden roten 44×44-px-Schliessen-Knopf mit weissem X. Löschbestätigung und Name-ändern-Bedienung in der gemeinsamen Optik; Abbrechen und X sind sicher und nicht destruktiv.
- 28 Buttonraster-Prüfungen und 20 Modal-X-Prüfungen auf 320/390/768/1280 px, nochmals 90/90 Scrollprüfungen und 20 Einheitentests bestanden. ZIP-, Speicher-, PDF- und DOCX-Regressionen bestanden. Rohdaten: [Dossier-UI-Abnahme](qa/standalone-dossier-ui-2026-12-23.json).

## Main-kompatible Dateivalidierung und Wiederherstellung (#288)

- Der explizite JSON-/ZIP-Import benutzt die originalen Main-Validatoren aus `src/lib/dossier-project-validation.ts`, als 14,6-KiB-ESM ohne UI-/Server-Abhängigkeit gebaut. Paketbuild regeneriert und prüft die Übereinstimmung mit dem versionierten Modul. Alte unbekannte additive Werte bleiben verlustfrei; fehlerhafte verschachtelte Werte werden vor einem Schreibvorgang verweigert.
- Bereits lokal gespeicherte Entwürfe werden intern nicht gelöscht/automatisch korrigiert. Streng ungültige Stände werden nicht aktiviert: Wiederherstellung erneut versuchen, ursprüngliche Sicherung herunterladen und andere intakte Dossiers öffnen. Veraltetes unlesbares Local-Storage-JSON kann bytegenau gesichert werden; kein falscher Migrationsmarker. Auch erneute Auswahl einer beschädigten Bibliotheksdatei ändert das aktive Dossier nicht.
- Main kann beim Export eines einzelnen CV/Briefs durch die Schrift-Synchronisierung einen reinen Font-Platzhalter für ein nicht vorhandenes Dokument mitschicken. Nur exakt `{version,design:{font}}` mit gültiger Version und identischer Schrift im echten Geschwisterdokument wird als nicht vorhanden behandelt; alle anderen kaputten supplied parts werden abgelehnt. Keine zusätzliche leere Seite.
- 67/67 historische eingefrorene v1-Projekte anhand SHA256 und Struktur unverändert lesbar, 24 defekte Datenmuster abgelehnt; 28/28 Einheiten. Reale Main- und Standalone-Browserprofile rundgereist (vollständig und CV-only), inklusive eigener Rubrik, Foto, Briefbild, Feldtypografie, Header, Seitenränder, CV-Sidecars; Main normalisiert bewusst den CV-Bodenrand auf 1 mm. Mobile/Desktop: beschädigter Einzel-/Mehrfach-/ZIP-Import lässt Bestand unverändert; beschädigter alter Stand bleibt sicherbar, andere Dossiers verwendbar, Retry funktioniert. Bestehende Speicher-/Quota-/Mehrtab-/ZIP-/Inhaltsaktionsregressionen bestanden. [QA](qa/standalone-import-validation-2026-12-23.json).
