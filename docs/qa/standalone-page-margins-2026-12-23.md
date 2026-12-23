# Standalone — Seitenränder und Folgeseiten (#283)

**Basis:** `faf81ad7eeca5750bc631ecc33bfd16608651e44`. Ausschliesslich `standalone-php`.

## Funktionsabnahme

- CV und Motivationsschreiben: vier physische Seitenränder in mm, Vorlagenwerte, vorlagenspezifische Mindestwerte, halbe Millimeter, Reset pro Dokument; CV unten unveränderlich 1 mm. Die Inhaltsvorschau berücksichtigt den zusätzlichen Header-/Footer-Schutz.
- Separate Folgeseiten-Abstände und Reset; bestehender Zusatzabstand nach dem CV-Header und Brief-Empfängerposition bleiben an einem Ort und sind direkt erreichbar.
- Web/PDF verwenden die Original-Geometriefunktionen aus Main. Native Word-Abschnitte werden an tatsächlich beobachteten Rubrik-/Eintrags-/Absatzgrenzen angelegt, nicht als Bilder. Die semantische Inhaltsprüfung verhindert den Verlust von Rubriken, auch wenn diese explizit auf Seite 2 gesetzt sind.
- Drei UI-Breiten (390/768/1280): Modern Sidebar, Citrus, Human; Enter/Blur, Escape, Minimum, Reset, eigene Werte im echten JSON-Roundtrip und nach Reload, Verlauf-Wiederherstellung mit unverändertem Geschwisterdokument. 41 Unit- und 90 Scrollchecks.
- Sechs echte Fünfseiten-Dossiers mit individuellen Rändern bzw. Folgeseiten: alle 17 Briefabsätze und 12 Praxisstationen jeweils auf derselben Seite in Web/PDF/LibreOffice-DOCX. Die Folge-Seite des CV verschob sich nach Änderung um **13,0 mm** (PDF 12,996; DOCX 13,000 mm); Brief **11,0 mm** (PDF 10,996; DOCX 10,989 mm), jeweils alle drei Breiten. Alle 3 zusätzlichen expliziten Seite-2-Rubriken-Fälle behalten fünf Seiten und Referenzen/Stärken auf der richtigen Seite. Der Reset ist in Druck-PDF und Writer visuell pixel-identisch mit dem vorherigen Live-Build (3/3); dessen vorhandene Abweichung bei einem langen Standardbrief-Absatz und CV-Einträgen bleibt dokumentiert, keine neue Regression.

## Kanonischer Positionsvergleich

Gleiche 38 Vorlagen, 51 Anker je Dossier, tatsächliche Web-/PDF-/DOCX-Ausgaben, unveränderte Prüfmethode und 2-mm-Toleranz. Die individuellen Ränder sind: Vorlagenwert +4 mm für oben/links/rechts, Brief unten 12 mm, tatsächliche Schutzgrenzen.

| Konfiguration | Gleiche Seitenzahl | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|---:|
| Standard kompakt | 38/38 | 100,00 % | 100,00 % | 100,00 % |
| Standard Kontakt | 38/38 | 100,00 % | 97,68 % | 97,63 % |
| Individuelle Ränder, vorher | 36/38 | 99,79 % | 62,85 % | 62,75 % |
| Individuelle Ränder, jetzt | 38/38 | 99,79 % | 80,50 % | 82,30 % |

Der Terracotta-Word-Export vorher abgebrochen, jetzt erfolgreich; Citrus vorher zusätzlicher nativer Seite, jetzt gleiche Seitenzahl. Im Standard sind alle Zähler **je Vorlage** exakt unverändert. Die individuellen Ränder verbessern sich um 342 bzw. 379 Word-Anker, aber verbleibende Abweichungen in CV-Rubrik-/Eintragsrhythmus und Brief sind ausdrücklich **offen**. Die 99,9-%-Abnahme ist noch nicht erreicht. Keine Änderung am Messverfahren. Microsoft Word Desktop nicht getestet. Die letzte integrierte #283-Abnahme bleibt offen, bis gemeinsame Einstellungen und verbleibende Exportunterschiede überprüft sind.

[Messdaten, Seiten/Positionen und konkrete Ausreisser](standalone-page-margins-2026-12-23.json)
