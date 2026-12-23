# Individueller Citrus-Lebenslauf nach Titelblatt-Übernahme (#279/#287)

Der in #279 dokumentierte Altfall (Citrus, Cabin/Trebuchet, 110 % Titel/Rubrik/
Fliesstext, rundes Foto mit eigenem Zuschnitt, Untertitel und Nationalität)
liefert auf `eefce84` noch 3 Web/PDF- und 4 Writer-Seiten. Es fehlten zudem
die farbigen Kopf-/Fussflächen und die Rubriklinien. Kein Fehler in der
gespeicherten Übernahme: Die generische native CV-Flusskomposition verwendete
andere Schriftrollen, Zeilenabstände, Kontaktspalten und Kopfzeilen.

## Korrektur

Für einen geeigneten einseitigen Classic-Citrus mit individuellen Skalen
oder zusätzlichen Identitätsfeldern werden die tatsächlichen Web-Felder
anhand ihrer semantischen IDs vermessen. Der native Export übernimmt die
Quellschriftgrössen, Farbe, Zeilenrhythmik, lesbaren Kontaktzeilen,
vollständige Rubriken und originalen Bildanker. Nur eine eindeutige
Eins-zu-eins-Zuordnung, einzeilige Felder und das unterstützte reguläre
Layout werden so projiziert; andere Varianten bleiben im bestehenden
adaptiven Export. Keine Schriftverkleinerung, keine Datenmigration und
kein gerasterter Lebenslauf. Einzelne Word-Felder bleiben editierbar.

Der tatsächliche gemeinsame Kopf/Fuss auf einer gemischten Citrus-
Vorlage bleibt farblich erhalten. Die Rubriklinien erscheinen auch bei
individueller Schriftgrösse, der längere Sprachname bleibt ungeteilt und
die Geburtstags-/Nationalitätszeilen stehen im selben Block wie im Web.
Feste Wortbreiten weichen fontbedingt ab; die Lesbarkeit und die
physischen Textpositionen stimmen.

## Messung

| Variante | Web/PDF/Writer | Geprüfte CV-Textpositionen (alle drei Paare) |
|---|---:|---:|
| Übernommene 110 %-Skalierung | 3/3/3 Seiten | 49/49 |
| 110 % nur Fliesstext | 3/3/3 Seiten | 49/49 |
| 100 % mit zusätzlichen Personendetails | 3/3/3 Seiten | 49/49 |
| Einzelexport CV (110 %) | 1/1/1 Seite | 49/49 |

**196/196** semantische Anker je Vergleich innerhalb 2 mm, max.
Web–PDF 0,117 mm, Web–DOCX 1,533 mm, PDF–DOCX 1,508 mm.
Vier native Einzelportrait-Anker; sichtbare Bildkanten max. 0,471 mm
PDF/Writer. Farbproben Kopf/Fuss maximal 1 RGB-Stufe abweichend.
Visueller Seitenvergleich: korrekt gefärbte Kopf-/Fussflächen,
sieben horizontale Rubriklinien und lesbare, nicht abgeschnittene Zeilen.

Die ursprüngliche UI-Übernahme wurde frisch bei 390/768/1280 px
getestet (Auswahl, alles, Abbrechen, Verlauf/Restore, andere Dossierteile
unverändert). Der neue Transfer ergibt auch als vollständiges Dossier
3/3/3 Seiten. 44 Unit-Tests. Keine externen Browseranfragen.

## Reproduzieren

```sh
node scripts/standalone/test-citrus-transfer-scaled.mjs http://localhost:8000/ out scaled
mkdir -p out/writer
soffice -env:UserInstallation=file:///tmp/qa-citrus --headless --convert-to pdf --outdir out/writer out/dossier.docx
python scripts/standalone/score-citrus-transfer-scaled.py out
```

Weitere Varianten: `body-only`, `unscaled`; für CV-Einzelexport
`CV_ONLY=1`. [Rohdaten](standalone-citrus-transfer-2026-12-24.json).
Echte Microsoft Word Desk­top-Abnahme bleibt #287/#286 separat;
dieser Test verwendet LibreOffice Writer.

## Regressionsschutz

Identische, frisch exportierte kanonische 76 Testdossiers im A/B mit
dem vorherigen freigegebenen Stand: gleiche Seitenzahlen und identische
Zähler für jede Vorlage. Kompakt Web/PDF, Web/DOCX und PDF/DOCX je
1938/1938 (100 %); Kontakt 1938/1938 (100 %), 1937/1938 (99,95 %) und
1937/1938 (99,95 %). Das lange Achtbild-Dossier aus #284 erneut erfolgreich:
5/5/5 Seiten, 17/17 Absatzanker in allen drei Paaren und sechs geprüfte
Zusatzbildkanten. Keine Änderung an Main, Dev oder Render.
