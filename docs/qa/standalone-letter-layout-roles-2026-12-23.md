# Standalone #282 – Brieflayout und Schriftrollen

## Umsetzung
- Layout im Gestalten-Bereich: vertikale Firmenposition ±12 mm, drei unabhängige Ausrichtungen und kurze, getrennte Schalter für Trennlinien nach Absender, Empfänger und Betreff. Alle Werte verwenden Main-Schlüssel, keine zweite Datenablage.
- Schriftwahl und 5–30-pt-Regler bei den sechs Inhaltsrollen im Ausfüllen-Bereich, automatische Rücksetzung. Fett/Kursiv/Unterstrichen und eigene Farbe für Absender, Empfänger und Betreff dort, wo Main sie anbietet. Keine wieder eingeführten Felder für Anrede oder Gruss; der eigentliche Brieftext bleibt einheitlich. Kontaktkopf und Detail-Fussleisten verwenden die bestehenden Chrome-Werte; bei Synchronisierung ist das im UI sichtbar.
- Native Word-Ausgabe nutzt bei individuell formatierten Briefen gemessene A4-Rollenpositionen, native Absatzränder und editierbare Runs. Eine leere dekorative Kopfzeile darf nicht den Brief herunterschieben. Mehrseitige einfache Absätze übernehmen die gemessene Seitengrenze nur, wenn die vollständigen Absatztexte und Reihenfolge übereinstimmen. Ein schmaler Kontaktbrief kann den gemessenen einzelnen Schlusswort-Umbruch als editierbaren weichen Umbruch erhalten. Komplexe und nicht zuordenbare Blöcke bleiben erhalten. PDF-Unterstreichung wird direkt auf die Textzeilen angewandt.
- Tatsächlich kollidierende Adress-/Briefkopfzeilen werden im Formular und beim Export gemeldet. Eingabetext bleibt erhalten; nach Positionsreset wieder freigegeben.

## Nachweise
- `test-letter-layout-roles.mjs` bei 390/768/1280 px (Modern kompakt, Citrus Kontaktkopf, zweitseitiger Human, Modern Kontaktkopf mit Detail-Fusszeile). Je sechs Schriftrollen, drei Layout-Ausrichtungen, drei Trennlinien, Farben, Format, Eingaben und Geschwisterdokumente erhalten, Speichern/Neuladen und Reset. Modern zusätzlich tatsächlicher JSON-Download und unabhängige Wiedereinfuhr.
- `check-letter-layout-roles.py`: vier echte PDF- und native DOCX-Downloads; Seitenzahlen 1/1, 1/1, 2/2, 1/1. Die XML-Prüfung findet alle vorhandenen Briefabsätze, Schriftgrössen, Schriftart, Fett/Kursiv/Unterstrich, Textfarbe und native Trennlinien. Die gerenderten PDF- und Writer-Seiten enthalten die gleichen Absatz-/Beilagenmarker auf denselben Seiten. Im Human-Langbrief rückte vor der Korrektur ein Absatz auf die falsche Seite; jetzt gleicher Absatzumbruch. Für die drei normalen Briefvarianten lagen 35 eindeutige verglichene Textpositionen in der durchsuchbaren PDF-Textebene und im Writer-PDF bei ≤2 mm (separater Textbox-Diagnosetest, nicht kanonische Rastermessung). Die Unterstreichung im PDF wurde zudem sichtbar kontrolliert.
- Modern mit Detail-Fusszeile: Schriftart/-grösse für Kopf und Beilagen tatsächlich im Word-XML korrekt. Der ältere Native-Pfad stellt die Beilagen noch im Textbereich dar, nicht an der PDF-Fussleistenposition. Die eigentliche Header/Footer-Platzierung und weitere Chrome-/Randoptionen bleiben in #283 offen; sie sind nicht Gegenstand einer geschlossenen Layout-Schriftrollen-Funktion.
- `test-letter-layout-preflight.mjs`: kollidierender Briefkopf, Inline-Warnung und gestoppter Export; vollständiger Text bleibt gespeichert; Reset behebt Warnung.
- 38/38 Standalone-Unit-Tests, 78/78 Scroll-Kontrollen. Die Standarddossiers wurden separat mit unverändertem 2-mm-Scorer gemessen; siehe unten.

Keine Word-Desktop- oder echte iPadOS-Abnahme. Kein Main-/Dev-/Render-Eingriff.

## Separate unveränderte 2-mm-Regression
Aus dem finalen Paket 38 Kompakt- und 38 Kontaktkopf-Dossiers, echte Downloads, 76/76 identische Seitenzahlen; je Modus 1'938 semantische Anker. Kanonische Kompakt-Fixtures über `CV_CANONICAL=1` neu erstellt; Kontakt-Varianten explizit Header 32 mm, Abstand 12 mm, 14 pt. Letzteres ist ein eigener wiederholbarer Prüfzustand und nicht zwangsläufig der alte, vor dem Cloud-Reset erzeugte Kontaktkopf-Fall.

| Modus | Web/PDF | Web/DOCX | PDF/DOCX |
| --- | ---: | ---: | ---: |
| Kompakt | 1938/1938 (100 %) | 1938/1938 (100 %) | 1938/1938 (100 %) |
| Kontakt explizit | 1938/1938 (100 %) | 1893/1938 (97,68 %) | 1892/1938 (97,63 %) |

**Exakter Regressionsvergleich:** vorheriges Live-Commit `ba230af16c9df180bd52bc49ad562d6ae8c40515` mit exakt denselben 38 Kontakt-JSONs neu gebaut und erneut gemessen. Sämtliche 1'938 Einzelmessungen, Seitenzahlen und Confidence-Werte sind mit dem finalen Paket identisch (vollständige Score-JSON-Gleichheit). Das 99,9-%-Ziel ist für diese explizite Kontaktvariante also noch offen, aber nicht durch die neuen Schrifteinstellungen verschlechtert. 9 Brief- und 36/37 CV-Anker liegen in den nativen Paaren ausserhalb 2 mm. Diese gehören zur folgenden Chrome-/Randabnahme #283. Ein zusätzlicher 4-mm-Kontaktabstand zeigte deutlich schlechtere Native-Übereinstimmung und eine abweichende Seitenzahl; diesen Zustand zuerst gegen den vorherigen Build abgrenzen und danach verbessern. Keine Toleranz oder Scorer-Regel verändert.

Rich-Text-Kombination mit neuen Rollen (`CV_CUSTOM_LETTER_ROLES=1 test-letter-rich-tools.mjs`): 390 und 1280 px, Tabellen, Spalten, Listen, Formatierungen, einzelne echte PDF/DOCX je 1 Seite, alle vier Tabellenzellen und Schlussabsatz im Writer-PDF vorhanden.
