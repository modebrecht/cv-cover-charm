# Gerätewechsel – Abnahme #291
Stand: 27.12.2026. Alle Tests mit synthetischen Dossiers und PDF-Prüfdateien, keine echten Bewerbungsdaten.

## Funktion
Auf der Startseite findet sich **Gerätewechsel**. «Alles sichern» lädt eine Datei mit dem gesamten Arbeitsstand herunter. Auf einem anderen Gerät wird die Datei über «Sicherung öffnen» geprüft; eine Vorschau nennt Anzahl Dossiers, PDF-Beilagen, Fotos und Verlaufsstände. In einem leeren Browser lässt sie sich direkt wiederherstellen. Bei vorhandenem Inhalt ist Zusammenführen die nichtdestruktive Vorgabe; geänderte gleichnamige Dossiers werden als zusätzliche Kopien geöffnet, identische PDF-Inhalte werden nicht doppelt gespeichert. Bestehende Reihenfolge/Namen/Einstellungen bleiben dann erhalten. Neue fremde Beilagen bleiben in den jeweiligen Dossiers abgewählt. «Alles ersetzen» verlangt eine zweite ausdrückliche Bestätigung; zuvor kann eine Sicherung der bisherigen Daten heruntergeladen werden. Die App lädt nach der Wiederherstellung neu.

Die Sicherung wird nicht hochgeladen. Sie enthält die persönlichen Daten unverschlüsselt und sollte entsprechend sicher abgelegt werden. Die bisherigen Dossier-JSON/ZIP- und Beilagen-ZIP-Funktionen bleiben erhalten. Ein vollständiges Archiv wird dort erkannt und an Gerätewechsel verwiesen, auch bei grossen Dateien.

## Speicher-Inventar
| Speicher | Übertragener Zustand |
|---|---|
| IndexedDB `:dossiers/dossiers` | Alle Dossier-Modelle, benutzerdefinierte Namen, Bewerbungsstatus, Erstellungs-/Bearbeitungsdaten, Revisionsstand, History und History-Burst-Metadaten |
| IndexedDB `:dossiers/photos` | Originale Portraitbytes, MIME-Typ, bestehende Referenzen |
| IndexedDB `:dossiers/meta` | Aktives Dossier; die Migration bereits abgeschlossener Bestände bleibt beim Wiederherstellen abgeschlossen |
| IndexedDB `:pdf-attachments/entries`, `:pdf-attachments/files` | PDF-Originalbytes, Namen, Grösse, Seitenzahl, Signaturindikator, Fingerabdruck und Reihenfolge |
| LocalStorage | Dossierbezogene Beilagen-Ausschlüsse, Darstellung, automatische Sortierung der Praxiseinträge, Formularbreite, alter lokaler Sicherheitsstand |

Die im Quelltext bereits vorhandenen Breiten-Einstellungen bekamen einen pfadbezogenen Schlüssel mit Lese-Fallback auf den alten globalen Schlüssel. Eine Gerätesicherung verändert damit nicht unbeteiligte App-Versionen. Temporäre Daten, die wegen blockierter IndexedDB oder fehlgeschlagener Speicherung nur im offenen Tab vorliegen, werden **nicht** stillschweigend als vollständig gesichert ausgegeben.

## Format und Robustheit
`manifest.json` trägt Typ `cvcc-browser-backup` und Version 1. Die ZIP-Datei enthält die PNG/JPEG/WebP-Portraits und PDF-Originaldateien unter fest definierten, nummerierten Pfaden. Vor dem Schreiben werden zentrale und lokale ZIP-Header, Pfade, Eindeutigkeit, CRC, SHA-256, Referenzen, Dossier-/Historymodell und tatsächliche PDF-Struktur/Seitenzahl geprüft. Es gibt keine willkürliche 20-/100-/200-MB-Produktgrenze; die Grenzen des klassischen ZIP-Formats und real verfügbarer Speicher bleiben bestehen.

Ein eigener, temporärer IndexedDB-Journal-Eintrag hält den alten Zustand vor der Datenänderung fest. Die beiden Datenbanken und die gezielt betroffenen LocalStorage-Schlüssel werden nach erfolgreicher Prüfung wiederhergestellt. Bei Fehlern wird der vorige Zustand aus dem Journal zurückgesetzt; nach geschlossenem Tab erfolgt die Wiederherstellung vor erneutem Öffnen der Dossiers. Web Locks sperren Schreiboperationen während der Übertragung; ein Generationswert verhindert veraltete Änderungen nach der Wiederherstellung. Bei HTTP ohne Web Locks sichern der atomar beanspruchte Journal-Eintrag, Besitzer-Token und das nach jeder Phase geprüfte Token-Fencing den Restore. Ein abgelöster Hintergrund-Tab darf die abgeschlossene Recovery nicht wieder überschreiben. Alte Blob-PDFs sind weiterhin lesbar; bei fehlender Blob-Persistenz (WebKit) werden unveränderte ArrayBuffer gespeichert.

## Tatsächliche Abnahme
- Chromium und Playwright WebKit (Linux/WPE): vollständiger UI-Roundtrip mit getrenntem Browserkontext **und anderem Hostpfad**; zwei Dossiers, zwei Fotos, drei PDF-Beilagen, Status, kundenspezifische Namen, aktives Dossier, individuelle Ausschlüsse, Reihenfolge, gespeicherte Darstellung/Formularbreite/Praxissortierung, editierbarer Verlauf.
- Nach dem Transfer echter PDF-Download mit sechs Seiten und durchsuchbarer Textebene; Reihenfolge und Firmenbezogenheit der Originalbeilagen geprüft. DOCX heruntergeladen, XML auf editierbare Texte und Firmennamen geprüft. Das ist kein Test in Microsoft Word Desktop.
- Fremde/beschädigte ZIPs, verfälschte Manifest-Version/PDF-Seitenzahl trotz gültiger CRC, doppelte und unzulässige Pfade, falscher Importknopf: keine Datenänderung.
- Konflikte, Dubletten, Sicherheitskopie, Abbruch und ausdrückliches Ersetzen: vorhandene Daten behalten bzw. nur mit Bestätigung ersetzt.
- Simulierte Fehler nach Dossier-, Beilagen- und LocalStorage-Schreibphase inklusive QuotaExceededError: Rollback exakt; real geschlossenes Browserfenster nach Dossierschreiben bzw. Schlussphase: beim nächsten Start exakter Rollback. Veralteter anderer Tab kann Dateien nicht überschreiben.
- Zusätzlicher Chromium-Test ohne Web Locks: lokales Dossier + 28'448'010 Byte grosses synthetisches Mehrseiten-Scan-PDF, Zusammenführen mit zwei weiteren Dossiers; Dossiers behalten genau ihre Beilagen. ZIP mit 28'482'109 Byte auf neuem Profil geöffnet. SHA-256 des grossen PDFs vor/nachher identisch: `f5ebf1b445f749d270bc31aac70f1dde61c89c190e7cb78cc0ed8eeaba233de6`. Alte App-Namensräume und fremde LocalStorage-Werte unverändert. Ein absichtlich pausierter Tab mit abgelaufenem Besitzer-Token wurde nach Übernahme des Journals und Rollback daran gehindert, seine Operation fortzusetzen. Simulierte blockierte PDF-IDB: klare Fehlermeldung statt scheinbar vollständiger Sicherung.
- Mobile 390×844 und Desktop 1280×850, Hell/Dunkel, keine Seitenfehler und keine Anfragen ausserhalb der App. Kein physisches iPad/iPhone getestet.

Maschinenlesbar: [Chromium](chromium.json), [WebKit](webkit.json), [HTTP/Scan/Sicherheit](chromium-edge.json).

Reproduktion: `node --test tests/standalone/*.test.mjs`; statisches Paket mit `node scripts/standalone/package-static.mjs <new-output>` bauen und unter zwei unterschiedlichen URL-Pfaden bereitstellen. Playwright-Modul und Chromium-Pfad via `PLAYWRIGHT_MODULE` und `CHROMIUM_BIN`; für WebKit `BROWSER_ENGINE=webkit`.

```sh
node scripts/standalone/test-device-backup.mjs <url> <zweite-url> <qa-output>
node scripts/standalone/test-device-backup-edge.mjs <url> <zweite-url> <qa-output>/complete-device.zip <synthetischer-scan-ueber-20MiB.pdf> <edge-output>
```

## Vorher / Nachher
Referenz vor der Erweiterung: [Startseite c4083c9](before-home-dark-desktop.jpg). Während der isolierten Feature-Abnahme: [neuer Einstieg](after-feature-home-desktop.jpg); der kombinierte Feature-Branch kann PDF-Werkzeug und Gerätewechsel gemeinsam auf der Startseite anordnen.

Neue Dialoge:
- [Gerätewechsel Desktop dunkel](after-dialog-dark-desktop.jpg) · [Mobil hell](after-dialog-mobile.jpg)
- [Geprüfte Sicherung vor Wiederherstellung](after-restore-preview-mobile.jpg)
- [Zusammenführen mit Konflikt](after-merge-conflict-mobile.jpg) · [Bestätigung beim Ersetzen](after-replace-confirm-mobile.jpg)
- Nach Wiederherstellung: [Dossierübersicht](after-restored-overview-mobile.jpg) · [übertragener Verlauf](after-restored-history-mobile.jpg)
