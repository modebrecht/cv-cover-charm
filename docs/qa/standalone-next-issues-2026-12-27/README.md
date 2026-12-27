# Standalone: weitere Issues – Abnahme 27.12.2026

Basis: `c4083c924971ec030311034fcb8b68823ebf693b` (Premium-App #289 abgeschlossen). Neue Funktionen #290/#291 werden getrennt entwickelt; keine Änderung an Main/Dev/Render oder dem stabilen Standalone-Paket. Die nachfolgenden Messungen verwenden ausschliesslich synthetische Bewerbungen.

## Ausgangsvergleich #286

Das vollständige statische Paket wurde mit den CI-Versionen der Build-Abhängigkeiten erzeugt und über zwei unterschiedliche Unterordner eines gewöhnlichen HTTP-Servers ausgeliefert. Kein Rewrite, keine API und kein Upload. Test: `scripts/standalone/test-static-host-migration.mjs`.

- Chromium 158.0.8127.0: bestanden; zwei Dossiers mit unterschiedlichen Fotos, JSON- und ZIP-Transfer in denselben Browser auf anderem Pfad, isolierte Speicherbereiche, drei Ziel-Dossiers, Reload, tatsächlicher PDF-/DOCX-Download. Vier JavaScript-Dateien an beiden Pfaden mit korrektem MIME-Type; keine externen Anfragen oder Browserfehler. PDF 3 A4-Seiten, intaktes DOCX-ZIP.
- WebKit 26.5 (Linux/WPE, keine echte Safari/iPadOS-Geräteausgabe): dieselben Tests vollständig bestanden, Fotos werden im Byte-Speicher korrekt erhalten. PDF 3 A4-Seiten. Kein echter Word-Desktop-Test.
- 87/87 Standalone-Unit-Tests der Ausgangsversion bestanden.

[Chromium-Messdaten](migration-chromium-baseline.json) · [WebKit-Messdaten](migration-webkit-baseline.json)

#286 und #287: Die Implementierung ist bereits weitgehend abgenommen, Microsoft Word Desktop wurde nicht durchgeführt. Die historische LibreOffice-Abnahme bleibt gültig für die damals getesteten Fälle; die physische Geräteprüfung wird nicht vorgetäuscht. Die neue integrierte Version wird separat geprüft.

Ergänzende reale Chromium-Regressionen: Entwurf (PDF/DOCX/Drucken, 390/1280 px), 8-seitiger Lebenslauf inklusive DOCX-Download, physischer Überlauf mit speicherbarer Dossier-Datei, Wiederherstellung bei PDF-Fehler mit weiterhin verfügbarem Word-Export und kombiniertes Langdossier mit Bildern bestanden. Tablet-Test an aktuellen Bedienweg «Download → Export prüfen → Drucken» angepasst (bisher veralteter Menü-Selektor); 820×1180 Touch, echte Chromium-Druckausgabe und PDF-Direktdownload jeweils **4 A4-Seiten mit allen 14 Praxisstationen**, ohne Browserfehler/externe Anfragen. Kein tatsächliches iPad.

## Gemeinsamer Stand #290 und #291

Die drei bisherigen Dossierteile und die 3D-Vorschau bleiben unverändert. Beide neuen Werkzeuge stehen gruppiert unterhalb auf der Startseite, mit zwei gleichwertigen Schaltflächen. [Tatsächlicher Vorher-Nachher-Vergleich (mobil)](home-before-after-device.jpg).

Erster integrierter Build: 89/89 Standalone-Unit-Tests, tatsächliche Chromium-Interaktionen für den PDF-Organizer auf 320/390/1280 px mit Maus/Touch und unverändertem gespeicherten Dossier sowie persistierter Beilage; alle drei Ausgabeprüfungen (Text, Seitenboxen, Drehung) bestanden. Gerätesicherung in frisches Profil/anderen Pfad, ZIP-Prüfung, Zusammenführen, explizites Ersetzen, reale Tab-Unterbrechungen, Fehler in den einzelnen Speicherschritten sowie veralteter Tab bestanden. [Gerätesicherung](device-combined-chromium.json). Bestehender JSON-/ZIP-Transfer, beide Formate und Pfadisolation erneut bestanden: [Messdaten](migration-combined-chromium.json).

Der identische integrierte Code bestand auch in **WebKit 26.5 (WPE/Linux)**: vollständige Gerätesicherung inklusive PDF-Dateien, Original-Hashes, Wiederherstellung, Merge, Absturz-Rollback und Sperre alter Tabs. [Messdaten](device-combined-webkit.json). Die frühere Beilagen-Blob-Schwäche der WPE-Umgebung wurde durch kompatiblen Byte-Speicher behoben; bestehende Blob-Einträge bleiben lesbar. PDF-Organizer jeweils 320/390/1280 px in beiden Engines mit tatsächlich persistierter Beilage, ohne Änderungen vorhandener Daten. Präziser PyMuPDF-Vergleich: **24/24 Seiten mit exakt gleichen Wortkoordinaten und Rasterpixeln** (12 Chromium, 12 WebKit). Alter JSON-/ZIP-Transfer samt Foto und PDF-/DOCX-Download erneut in WebKit bestanden. [Messdaten](migration-combined-webkit.json). Kein iPad oder Microsoft Word Desktop vorgetäuscht.

13 weitere Browserregressionen am integrierten Stand bestanden: PDF-Beilagen, Beilagenarchiv, portable Auswahl, Auswahl in zwei Tabs, Dossier-Speichersicherheit, Bewerbungsstatus, Verlauf, Dossier-UI, Navigation, Startseite, Export, Sprache/Barrierefreiheit und Dialoge.

**Finale Randfallkorrektur:** Im HTTP-Fallback ohne Web Locks kann ein suspendierter Browser-Tab seinen Wiederherstellungs-Lease verlieren. Jede Speicherphase und der Abschluss des Journals werden jetzt zusätzlich auf Besitzerwechsel geprüft. Ein während der Wiederherstellung suspendierter Test-Tab durfte nach der übernommenen Rücksicherung keine Daten mehr schreiben. Alte Werte und Hash des 28-MB-Scans blieben exakt erhalten. Vollständige Chromium- und WebKit-Geräteabnahme nach dieser Korrektur wiederholt, beide bestanden; 93/93 Standalone-Unit-Tests im gemeinsamen Code. [Detailbericht zur Sicherung](../device-transfer-291/README.md) und [PDF-Organizer](../pdf-organizer-290/README.md).
