# Mehrere lokale Dossiers – Architekturvorschlag

Stand: 23.12.2026. Untersuchung, noch keine Umstellung der produktiven Speicherung.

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
