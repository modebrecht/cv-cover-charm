# Modern Sidebar: frei positionierbare persönliche Angaben

Der Personenblock im gespeicherten Modern-/Executive-Aufbau ist eine
zusammengehörige, frei positionierbare A4-Box mit Dokumenttitel, Name,
Untertitel, Kontakt, Geburtsdatum und optionalem Foto. Die gespeicherten
Daten, Schriften und individuellen Werte bleiben bestehen. Positionierung,
Seite 1/2, Breite, Mindesthöhe, numerische mm-Koordinaten, Drag/Keyboard und
Reset zur automatischen Platzierung sind in den persönlichen Angaben
bedienbar. Separat frei platziertes Foto bleibt unabhängig. Die
Personenbox wird in Word als nativ bearbeitbare, gemessene Textframes und
eigenes Bild ausgegeben; kein Textbild. Überlappungen erklären den
Word-Exportblock, PDF bleibt verfügbar.

## Abnahme

- 10 vollständige Dossiers: **510/510** Anker je Paar bei 2 mm,
  alle drei Formate gleiche Seitenzahl. 74 tatsächlich frei positionierte
  Felder (inkl. Titel, Name, zusätzliche persönliche Informationen)
  auf der richtigen CV-Seite nachgewiesen; native Word-Textframes.
- Acht Fotos: unabhängige physische Positions- und Grössenprüfung
  in den tatsächlichen A4-Dokumenten (max. .334/.334/.472 mm Lage).
- Drei gemischte Personen-/Rubrikfälle: zusätzlich **153/153** je Paar.
  13 bestehende Free/Masonry-Regressionsfälle: **663/663** je Paar.
- Direkter Main-Web-Quercheck: 10/10 CV-Seitenzahlen identisch und
  übereinstimmende persönliche Feldpositionen innerhalb 2 mm (nicht
  gespiegelte Fälle). Bei Spiegelung klemmt Main x=22 mm fälschlicherweise
  auf die alte ungespiegelte Hauptspalte bei ~84 mm; Standalone hält
  die tatsächliche linke Hauptspalte x=22 mm ein. Die vereinheitlichte
  Geburtstagszeile und entfernten Standardlinien bleiben bewusst bestehen.
- Echte UI auf 390/768/1280: neue freie Box auf Seite 2,
  PDF- und native DOCX-Downloads, Tastatur, Drag auf Desktop/Tablet,
  Neuladen, Überschneidung blockiert nur Word, Rückkehr in den
  Fluss. Daten und Geschwisterdokumente unverändert. 52 Unit-Tests.
- 76/76 kanonische Standarddossiers pro Vorlage exakt unverändert:
  kompakt 1938/1938 jedes Paar; Kontakt 1938/1938, 1937/1938,
  1937/1938. Damit kombiniert Web/PDF 100 %, Web/DOCX und PDF/DOCX
  99,97 %. Keine Änderung an Main, Dev oder Render.

[Messwerte](standalone-modern-sidebar-person-free-2026-12-24.json).

Reproduktion: `generate-modern-sidebar-person-fixtures.mjs`,
`capture-modern-sidebar-person-reference.mjs`,
`check-modern-sidebar-person-results.py` und
`test-modern-sidebar-person-free.mjs` (tatsächliche Exporte durch
`measure-internal-triads.mjs` und `score-internal-triads.py`).
Word Desktop/iPad, freie Personenblöcke ausserhalb dieser Vorlage und
weitere portable Sidebar-/Sonderlayouts bleiben offen.
