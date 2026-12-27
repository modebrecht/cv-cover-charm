# #263 – Natürlicher Word-Zeilenumbruch im Standalone
## Reproduktion und Fix
Ausgang: Standalone `f349a01d9a025bf1e50c65f0cbd172ef7069a1d4`. Das
synthetische Contact/Brief-Dossier mit «Supportaufgaben» wird über die
normalen Download-Knöpfe als PDF und DOCX exportiert. Der PDF-Textanker
steht am linken Anfang der zweiten Textzeile (x 56,685 / y 343,909 pt).
Im nativen Word-Dokument, gerendert mit LibreOffice/Liberation Sans,
stand derselbe Anker rechts am Ende der ersten Zeile
(x 457,764 / y 332,398 pt). Drei Seiten in beiden Dateien, aber ein klar
abweichender natürlicher Umbruch.

Der Standalone-Word-Export übernimmt nun die tatsächlich gemessenen
A4-Zeilengrenzen und vergleicht browser-typisch gerundete Textlaufweiten
mit hochauflösenden, ungehin­teten Canvas-Laufweiten. Die native
Laufweite darf nur eng begrenzt angepasst werden (96–104 %,
Tracking −0,1 bis +0,15 pt). Ein Kandidat muss die natürlichen
Zeilengrenzen vorhersagbar erreichen, statt den nächsten Begriff
hineinzuzwingen. Eine einheitliche Laufweite wird bevorzugt; wenn keine
einzelne Laufweite passt, bleiben die gemessenen Abschnitte normale
editierbare Runs desselben Word-Absatzes mit den originalen Leerzeichen.
Keine manuell eingefügten Zeilenumbrüche, keine Rastertexte, keine
geänderte Schriftgrösse, keine Veränderung des gespeicherten Dossiers
oder von Web/PDF. Richtext, Bilder, ausdrücklich gestaltete Felder,
abweichende Schriftfamilien oder uneindeutige Messungen bleiben auf dem
bestehenden Exportpfad. Main bleibt unverändert.

## Geprüfte Sonderfälle (27.12.2026)
Alle acht Contact-Dossiers benutzen den alternativen Beispieltext, reale
Standalone-UI-Downloads und echte Word→PDF-Renderings. Alle enthalten
drei Seiten und 98 Wörter des Brieftextes in gleicher Reihenfolge.
Für die Baselineprüfung wird der untere Rand der suchbaren Wortbox
verglichen, weil Word und die PDF-Textebene unterschiedliche obere
Glyphbox-Metriken haben.

| Vorlage | Vorher X ≤ 1 mm | Vorher Baseline Y ≤ 1 mm | Nachher X und Y ≤ 1 mm | Max X (mm) | Max Y (mm) |
|---|---:|---:|---:|---:|---:|
| Brief | 42/98 | 88/98 | 98/98 | .942 | .126 |
| Modern | 51/98 | 96/98 | 98/98 | .42 | .09 |
| Seriös | 51/98 | 96/98 | 98/98 | .42 | .13 |
| Human | 51/98 | 96/98 | 98/98 | .42 | .13 |
| Aurora | 51/98 | 96/98 | 98/98 | .42 | .12 |
| Sonne | 32/98 | 97/98 | 98/98 | .45 | .13 |
| Sunrise | 48/98 | 96/98 | 98/98 | .96 | .13 |
| Studio 2 | 48/98 | 96/98 | 98/98 | .88 | .13 |

**784/784 Wörter** bei 1 mm horizontal und auf der Baseline. Der
zusätzliche mobile Reproduktionstest (390 px) erzeugt PDF und DOCX erneut,
prüft die drei nativen Quellabsätze bytegenau in OOXML und stellt sicher,
dass kein einziger manueller Zeilenumbruch eingefügt wurde.

## Ausführen
```sh
node --test tests/standalone/letter-wrap-calibration.test.mjs
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node scripts/standalone/test-letter-native-wrap.mjs http://localhost:8000/ /tmp/cvcc-letter-wrap
mkdir -p /tmp/cvcc-letter-wrap/writer
soffice --headless --convert-to pdf --outdir /tmp/cvcc-letter-wrap/writer /tmp/cvcc-letter-wrap/dossier.docx
python scripts/standalone/check-letter-native-wrap.py /tmp/cvcc-letter-wrap
```

Microsoft Word Desktop sowie echte installierte Trebuchet-MS-/Noto-
Varianten konnten in dieser Cloud-Umgebung nicht separat verifiziert
werden. Die definierte Standardmatrix bleibt eine zusätzliche
Regression, nicht ein Ersatz für diese Sonderfallprüfung.

## Gemeinsamer Paketbau

Der identische Contact/Brief-Fall wurde mit ungebündeltem Kandidaten und gebündeltem Kombinationspaket in Chromium erneut getestet. Im normalen Mehrprozess-Browser sind PDF-Text und Wortkoordinaten zwischen beiden exakt identisch; beide DOCX-Exporte erreichen 98/98 Wörter innerhalb 1 mm (max. X 0,510 mm, Baseline Y 0,126 mm). Der Einzelprozess-Browser verwendet die eingebettete kompatible Schrift mit leicht anderen Laufweiten, erreicht aber ebenfalls 98/98 (X 0,942 mm, Baseline Y 0,126 mm). Ein einzelner früher PDF-Textebenen-Lauf hatte zwei zusammenhängende Suchwörter; bei der unabhängigen Wiederholung beider Paketarten nicht reproduzierbar. Die Quelle bleibt in beiden Browserarten nativ und vollständig editierbar.

## PDF-Suchtext: Originalzeichenpositionen bewahren

Der frühere Leerzeichenfehler ist reproduzierbar bei lokal verfügbarer Arial:
auf dem 390-px-Direktexport wurden «TagHerr» und «Teamum» als vereinte
Wörter erkannt. Der Standalone-Exporter benutzt jetzt explizit den Modus
`word-width`: gemessene Wortbreite bleibt unverändert, der unsichtbare
Leerraum wird getrennt eingetragen. Der bisherige Standardpfad des
gemeinsamen Hilfsmoduls und seine boolesche Option bleiben unverändert;
Main-Branch bleibt unverändert.

Realer Vorher-Nachher-Vergleich im integrierten Paket (390 px, normaler
Chromium-Mehrprozess-Browser): 1'902 Nicht-Leerzeichen-Glyphboxen exakt
gleich (0,000 mm), alle drei Seiten bei 144 dpi pixelidentisch; die
Suchphrasen «Guten Tag», «Herr Weber» und «Team um» einzeln auffindbar.
Auch die alternative eingebettete Schrift im Einzelprozess-Modus wurde
gegen den ursprünglichen nicht gedehnten Zeichensatz geprüft: 1'902/1'902
Glyphboxen, drei Rasterseiten exakt gleich. Die native Word-Regression
bestand im fertigen integrierten Paket mit 98/98 Wörtern innerhalb 1 mm
(max. X 0,510 mm, Baseline Y 0,126 mm). Citrus/Cabin, direkter PDF-Export
und Druck, fünfseitiger individueller Brief mit Bildern und 17 Absätzen:
Texte vollständig und Suchmarkierungen geprüft, keine externen Requests.
Reproduzierbarer Vergleich: `scripts/standalone/check-pdf-space-geometry.py`.
