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
