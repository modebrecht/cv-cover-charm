# Premium-Nachprüfung 26. Dezember 2026

Ausschliesslich experimenteller Branch `standalone-pdf-beilagen`, Ausgangspunkt `a7de9bc069107410501b501bc701a06e778a2bde`. Nach der gestalterischen Abnahme vom Vortag lag der Fokus auf der Benutzbarkeit und Robustheit der neuen Funktionen.

## Behobene Schwachstellen

1. Interaktive PDF-Formulare ohne gespeicherte Darstellung konnten dem Nutzer zunächst als gültige Beilage angeboten werden, scheiterten jedoch beim Zusammenführen. Der Import prüft jetzt die tatsächliche Übernahme der Formularfelder in einer temporären Kopie. Fehlende oder ausdrücklich neu zu berechnende Darstellungen werden erzeugt; bei wiederhergestellten Textfeldern wird die Schrift automatisch eingepasst, sodass die Werte nicht abgeschnitten werden. Bereits vorhandene Formulardarstellungen bleiben unverändert. Nicht zuverlässig importierbare dynamische oder sonstige Formulare werden einzeln mit konkreter Anleitung abgewiesen, ohne andere Beilagen oder das Dossier zu sperren.
2. Importhinweise erschienen unterhalb der Liste. Bei mehreren Dateien waren sie am Mobiltelefon leicht zu übersehen. Sie stehen nun vor der Liste, mit farbigem Hinweiszähler und einem gut erreichbaren, roten X. Passwortgeschützte PDFs erhalten eine eigene Meldung. Die gültigen Dateien bleiben ausgewählt und exportierbar.

## Prüfung mit tatsächlich heruntergeladenen Dateien

| Prüfung | Resultat |
|---|---|
| Synthetischer 21'187'429-Byte-Scan: 12 Seiten, unterschiedliche Seitengrössen, Hoch-/Querformat und 180° | 15 Seiten nach Zusammenfügung (3 Dossier + 12 Scan); alle 12 Beilagenseiten bei gerenderter Pixelprüfung exakt identisch zu den Originalen; auch 3/3 Dossierseiten identisch zur Einzel-PDF. |
| Normale 1-/2-seitige PDF-Beilagen, eine Seite um 90° gedreht | 6-seitiges Dossier, Reihenfolge, Grössen und Drehung unverändert. |
| Ausgefülltes PDF-Formular mit vorhandener Darstellung | Vollständiger Wert im fertigen PDF sichtbar und auslesbar. |
| PDF-Formular ohne Appearance-Stream und mit NeedsAppearances | Gesamter Testtext nach Wiederherstellung sichtbar und auslesbar, 4 Seiten. Vorher scheiterte der Export. |
| Echte passwortgeschützte PDF, beschädigte PDF, XFA-Formular | Alle drei einzeln verständlich abgewiesen; gültige Dateien bleiben verfügbar. Hinweise schliessbar. |
| Identische Datei unter anderem Namen, Neuladen, gespeicherte Beilagen, Auswahl und Reihenfolge | Kein Duplikat; Beilagen wieder verfügbar. |
| IndexedDB durch Browser blockiert | Sitzungsspeicher mit klarer Meldung; Dossier mit Beilage exportierbar, nach Reload keine irrtümliche Behauptung dauerhafter Speicherung. |
| Bewerbungstatus, Dossierarchiv, Verlauf, Exportdialog, Wiederherstellung, schliessbare Hinweise | Alle gezielten Browser-Regressionstests bestanden. |
| 320/390/768/1280 px, Dark und Light | 8/8 Kombinationen ohne horizontales Überlaufen und mit sichtbarem Download. |
| Netzwerk | Kein externer Request in der Beilagenprüfung. |

Import und Download des 21-MB-Scans benötigten in der letzten parallelen Cloud-Browserprüfung ungefähr 8,1 s und 4,6 s. Das ist kein Leistungsversprechen für alle Geräte.

**70/70 Unit-Tests und 9/9 gezielte Browser-Testskripte bestanden** (`test-pdf-attachment-stress`, `test-pdf-attachments`, `test-library-premium`, `test-application-status`, `test-dismissable-notices`, `test-free-element-history`, `test-dossier-ui-layout`, `test-export-dialog`, `test-export-recovery`). Die 57 Dateien des erzeugten Pakets wurden gegen den Ausgangsbuild verglichen: ausschliesslich `index.html`, `home.css`, `pdf-attachments.mjs` und `pdf-merge.mjs` unterscheiden sich; beide Dokumentrenderer und alle Vorlagen sind byteidentisch geblieben. Die 76-Dossier-1-mm-Matrix vom Vortag wurde daher nicht neu ausgeführt; sie ist kein neuer Messwert. Reales iPad, Microsoft Word und beliebige extrem grosse oder speziell kodierte PDF-Dateien sind nicht Gegenstand dieser Prüfung.

## Reproduktion

1. Statisches Paket mit `scripts/standalone/package-static.mjs` bauen und per HTTP lokal bereitstellen.
2. `python scripts/standalone/pdf-attachment-stress-fixtures.py <fixture-dir>` (PyMuPDF, Pillow, NumPy, pypdf).
3. Mit `PLAYWRIGHT_MODULE` und `CHROMIUM_BIN` wie bei bestehenden Browser-Tests: `node scripts/standalone/test-pdf-attachment-stress.mjs <url-mit-abschliessendem-slash> <fixture-dir> <download-dir>`.
4. `python scripts/standalone/pdf-attachment-stress-fixtures.py <fixture-dir> <download-dir>` prüft alle zwölf gerenderten Scanseiten und den vollständigen Formulartext.

Keine Live-Veröffentlichung; Main, Dev, Render und standalone-php unverändert.

## Ergänzung – Textebene und Umbenennen

Nachträgliche Stichprobe der fünf zusammengefügten PDFs (normal, mobiler Export, 21-MB-Scan, zwei Formularfälle): 1’360 Wortpositionsvergleiche der drei CVCC-Dokumente (vor und nach dem Zusammenfügen), maximale Koordinatenänderung 0,00 mm. Alle 272 Wortmarkierungen der drei Seiten einer Modern-Testvorlage zusätzlich über das gerenderte PDF gelegt und visuell geprüft. Titelblatt, Motivationsschreiben, Lebenslauf und textbasierte Beilagen sind weiterhin durchsuchbar; reine Bildscans ohne OCR nicht.

Umbenennen von Beilagen: eigener Bleistift pro Datei, Inline-Eingabe mit Speichern/Abbrechen (Enter/Escape), Dateiendung wird bei Bedarf ergänzt. Nur Metadaten im Browser ändern sich; ID, Fingerabdruck, Reihenfolge, Auswahl und PDF-Dateibytes bleiben bestehen. Kein neues Modal. Die temporäre Speicherung bei blockiertem IndexedDB unterstützt die gleiche Bedienung.

`test-pdf-attachment-rename.mjs` bestanden bei 320/390/768/1280 px und mit blockiertem IndexedDB (5/5 Fälle): leere Eingabe, Abbrechen, Umbenennen, Auswahl, identischer Datei-Hash (4 persistente Fälle), Duplikatimport, Reload/Dossierwechsel, tatsächliches 4-seitiges PDF mit textbasierter Beilage. In allen fünf Downloads waren auch die CVCC-Textpositionen unverändert. Bestehende Beilagen- und Premium-Layouttests bestanden (2/2 Exportfälle, 8/8 responsive Theme-Kombinationen); 70/70 Unit-Tests grün. Nur drei Dateien des statischen Pakets verändert: `home.css`, `pdf-attachment-library.mjs`, `pdf-attachments.mjs`. Dokumentrenderer und Vorlagen unverändert.

## Ergänzung – getrennte Beilagenverwaltung

Auf Wunsch sind die Download-Auswahl und die Verwaltung der PDF-Beilagen getrennt. Im Download erscheinen die Dateinamen, Seitenzahl und Auswahlhäkchen; die Verwaltungsaktionen (Hinzufügen, Umbenennen, Sortieren, Entfernen) erscheinen ausschliesslich im separaten Fenster «Meine Beilagen». Einstieg unabhängig vom Download über «Meine Dossiers → Meine Beilagen», oder direkt über «Beilagen verwalten» im Download. Beim Rücksprung bleibt die bisherige Auswahl erhalten; neu hinzugefügte PDFs sind standardmässig ausgewählt.

Die bestehende lokale Sammlung und Dateibytes werden unverändert verwendet. Tests aktualisiert für die bewusst getrennten Bedienwege; neue Prüfung des Einstiegs aus der Dossierbibliothek, keine Bearbeitungsbuttons im Download, keine Auswahlhäkchen in der Verwaltung. Browser-Regressionen: Umbenennen inkl. Bildschirme 320/390/768/1280 px und temporär gespeichertem Modus (5/5), Standard-Beilagenexport (2/2), Premium-Layout (8/8 Light/Dark-Breiten), PDF-Belastungstest mit 21-MB-Scan, Formularen, defekten und verschlüsselten PDFs. Alle 12 Scanseiten pixelidentisch; Formulartext vollständig. 70/70 Unit-Tests. Vorlagen und Dokumentrenderer unverändert; keine Live-Veröffentlichung.
