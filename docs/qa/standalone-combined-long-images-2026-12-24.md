# Standalone – lange Dossiers mit mehreren Bildern (#284 / #287)

**Nur standalone-php; reale PDF-/native DOCX-Downloads aus dem Browser. DOCX
mit LibreOffice Writer gerendert. Microsoft Word Desktop wurde nicht ausgeführt.**

## Ursache und Korrektur

Der reproduzierbare Altfall (17 Briefabsätze, 12 Praxisstationen, acht
Bildobjekte, separate Anrede/Gruss/Unterschrift, eigene Brief- und CV-Ränder)
erzeugte 5 Web/PDF-Seiten und 6 Writer-Seiten. Die Textflussbilder standen im
nativen Brief 14,46 mm tiefer. Ohne Briefbilder gab es 5/5 Seiten. Zusätzlich
fehlten bei individuellen Modern-Briefrändern die farbigen Kopf-/Fussbänder:
der weisse Kontakttext war auf hellem Papier kaum lesbar.

- Modern-Kontaktbrief mit manuellen Bildern: derselbe native Zeilenrhythmus
  für Alt- und neue Briefe, ohne Datenmigration, Schriftverkleinerung oder
  Verlust der getrennten Felder.
- Bei exakt zuordenbaren einfachen Absätzen übernimmt der native Abschnitt
  den tatsächlich vermessenen Seitenwechsel und Folgeseitenrand. Im unmittelbaren
  Textumflussbereich werden gemessene Umbrüche als editierbare Word-Softbreaks
  übernommen; keine harte Bild-/Text-Rasterung und kein Änderungen am JSON.
- Bildanker bleiben einzeln als native umflossene Bilder erhalten; die optische
  Baseline des Word-Bildankers wird korrigiert. Weitere freie Bilder auf dem
  Titelblatt/CV behalten ihre ursprünglichen Anker.
- Die physischen Modern-Kopf-/Fussbänder bleiben auch mit individuellen
  Briefseitenrändern sichtbar. Kein zusätzliches Standard-Fusszeilentextfeld.

## Abnahme

| Fall | Web / PDF / Writer | Native Bildobjekte | Briefabsätze innerhalb 2 mm (alle drei Paare) |
|---|---:|---:|---:|
| Acht Bilder, Altbrief | 5 / 5 / 5 | 8 | 17/17 |
| Ohne eigene Briefränder | 5 / 5 / 5 | 8 | 17/17 |
| Ein Textflussbild | 5 / 5 / 5 | 7 | 17/17 |
| Kurzer Brief | 4 / 4 / 4 | 8 | 3/3 |
| Unified-v1, gleicher Wortlaut | 5 / 5 / 5 | 8 | 17/17 |
| Ohne Textflussbilder | 5 / 5 / 5 | 6 | 17/17 |

Alle 88 Absatzstart-Anker auf der richtigen physischen Seite; Web↔PDF
max. 1,634 mm, Web↔DOCX max. 1,394 mm und PDF↔DOCX max. 1,255 mm.
33 farbige Zusatzbild-Objekte im Web/PDF/Writer sichtbar, max. 0,353 mm
Kantenabweichung PDF↔Writer; 45 native unabhängige Bildobjekte einschliesslich
Portraits. Kopf-/Fussband-Farbproben auf jeder Briefseite höchstens 1 RGB-Stufe
abweichend. Altbriefrollen, Anlagen und alle nummerierten Absatztexte auch
im nativen Word-XML und den gerenderten Dateien nachgewiesen. Keine externen
HTTP-Anfragen, keine Browserfehler. Die tatsächlichen beiden Briefseiten
visuell nebeneinander geprüft; kein abgeschnittener Text, Kontakt wieder lesbar.
Kein Anspruch auf eine Messung jedes einzelnen Buchstabens.

Frischer 15-pt-UI-Regressionstest (1280 px, Bild links und frei+Textfluss,
Drag, fehlerhafte Datei, Export, JSON-Roundtrip): 5/5 Seiten in beiden Varianten,
drei Bildobjekte, maximal 0,413 mm zu Web, native Bildanker. 44 Unit-Tests.

## Reproduzieren

```sh
node scripts/standalone/test-combined-long-images.mjs http://localhost:8000/ out combined
mkdir -p out/writer
soffice -env:UserInstallation=file:///tmp/qa-combined --headless --convert-to pdf --outdir out/writer out/dossier.docx
python scripts/standalone/score-combined-long-images.py out
```

Weitere Varianten: `default-letter-margins`, `one-letter-image`,
`short-letter`, `unified`, `without-letter-images`. Browserpfad und
Playwright-Modul wie die übrigen Standalone-Tests setzen. Rohmessungen in
[JSON](standalone-combined-long-images-2026-12-24.json).

Microsoft Word Desktop bleibt #287 / #286 separat. Die früher dokumentierten
extremen CV-Rand- und übernommenen Citrus-Layoutfälle sind nicht Gegenstand
dieser Abnahme.

## Kanonischer Regressionsschutz (2 mm)

A/B mit frisch generierten, identischen Fixtures auf Ausgangscommit und
Endbuild: 38 kompakte + 38 Kontakt-Dossiers, 76/76 mit gleicher Seitenzahl
in allen drei Formaten; **alle Zähler pro Vorlage exakt unverändert**.

| Variante | Web↔PDF | Web↔DOCX | PDF↔DOCX |
|---|---:|---:|---:|
| Kompakt | 1938/1938 (100 %) | 1938/1938 (100 %) | 1938/1938 (100 %) |
| Kontakt | 1938/1938 (100 %) | 1937/1938 (99,95 %) | 1937/1938 (99,95 %) |
