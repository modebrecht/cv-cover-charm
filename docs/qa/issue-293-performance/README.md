# Standalone #293 – Startpaket und Favicon

Basis: `f349a01d9a025bf1e50c65f0cbd172ef7069a1d4` (Standalone Dev, 27. Dezember 2026).
Diese Änderung optimiert nur den statischen Paketbau der Versuchsbranch. Die
Quelldateien bleiben wartbare ES-Module. Keine Frameworks, externen Bibliotheks-
Requests zur Laufzeit, PHP- oder Server-Abhängigkeiten für die App. Keine
Speicherformat- oder Vorlagenänderung.

![Tatsächliche Startseite bei 390 und 1280 px vor und nach der Paketoptimierung](startup-before-after.jpg)

## Wie viel wird wirklich geladen?

Gemessen im echten Chromium auf einem lokalen HTTP-Host unter einem gewöhnlichen
verschachtelten Pfad (`/school/tools/cvcc/...`). Gleiches Browserprofil bzw.
jeweils derselbe Ausgangszustand und dasselbe synthetische Dossier. Leerer Start:
3 kalte/warm wiederholte Messpaarungen pro Auflösung und Encoding. Gespeichertes
Dossier: 1 Messpaarung pro Auflösung und Encoding (HTTP-Cache nach dem Import
geleert, IndexedDB nicht gelöscht). Kein Dev-Server, keine Netzwerk-Throttling-
Simulation. Gzip (Stufe 6) bzw. Brotli (Stufe 5) bereits vor dem Timing komprimiert.

**Leeres Dossier, erster Seitenaufruf (390 und 1280 px identische Bytewerte):**

| Asset | Vorher | Nachher |
|---|---:|---:|
| HTML | 1 / 36'227 B | 1 / 36'622 B |
| JavaScript (unkomprimiert) | 39 / 774'127 B | 9 / 504'808 B |
| CSS (unkomprimiert) | 6 / 209'717 B | 1 / 187'059 B |
| Beispielbilder (SVG mit WebP) | 3 / 61'666 B | 3 / 61'666 B |
| **Summe** | **49 / 1'081'737 B** | **14 / 790'155 B** |

**−71,4 % HTTP-Requests; −26,95 % unkomprimierte Nutzlast.**

| Ausgangszustand / Kodierung | Vorher (Nutzlast / Transfer inkl. Header) | Nachher (Nutzlast / Transfer inkl. Header) | Nutzlast gespart |
|---|---:|---:|---:|
| Leer / identity | 1'081'737 / 1'096'437 B | 790'155 / 794'355 B | 26,95 % |
| Leer / gzip | 315'625 / 330'325 B | 239'726 / 243'926 B | 24,05 % |
| Leer / Brotli | 302'278 / 316'978 B | 225'596 / 229'796 B | 25,37 % |
| Gespeichert / identity | 2'222'446 / 2'237'446 B | 1'930'864 / 1'935'364 B | 13,12 % |
| Gespeichert / gzip | 619'238 / 634'238 B | 543'339 / 547'839 B | 12,26 % |
| Gespeichert / Brotli | 572'937 / 587'937 B | 496'255 / 500'755 B | 13,38 % |

Beim gespeicherten Dossier sinkt die Requestzahl **50 → 15**; der bestehende
native Renderer lädt dann wie zuvor für die tatsächliche Vorschau.
Beim leeren Start werden Word-, PDF-, PDF-Merge- und Viewer-Assets nicht geladen.
Beim erneuten Navigieren im selben Browserprofil mit normalem HTTP-Cache
(`max-age=600` im Messserver) hatten beide Versionen in allen Messungen **0
Netzwerktransfers / 0 übertragene Bytes**. Die Resource-Timing-Einträge erfassen
dennoch 49/50 bzw. 14/15 Ressourcen, die aus dem Cache kamen.

### Ladezeit

Zeit bis zur aktivierten Dossierverwaltung (MutationObserver), Millisekunden
nach Navigationsbeginn. Leere Ausgangslage, Median über drei Messpaarungen:

| Kodierung | 390 px vorher → nachher | 1280 px vorher → nachher |
|---|---:|---:|
| Identity, kalt | 160 → 98 ms | 175 → 161 ms |
| Gzip, kalt | 186 → 115 ms | 203 → 182 ms |
| Brotli, kalt | 210 → 117 ms | 268 → 181 ms |
| Identity, warm | 44 → 43 ms | 53 → 39 ms |
| Gzip, warm | 51 → 47 ms | 89 → 65 ms |
| Brotli, warm | 59 → 50 ms | 81 → 100 ms |

Für DCL, DOMInteractive, Largest Contentful Paint (LCP) und die gespeicherte
Ausgangslage siehe [Messwerte](startup-summary.json). Alle kalten Leerdossier-
Mediane waren in dieser Messung schneller. Einzelne warme / gespeicherte
Ladezeiten schwanken; lokale CPU- und Scheduling-Messungen sind keine
Garantiewerte für echtes Mobilfunkinternet oder jedes Hosting. Die gesparten
Bytes und Requests hingegen sind deterministische Paketmessungen.

## Architektur

- `scripts/standalone/bundle-static-assets.mjs` nutzt denselben esbuild-
  Compiler wie die existierenden Standalone-Engines. Mehrere ESM-Einstiegspunkte
  teilen die gleichen Implementierungen über gehashte Chunks; diese liegen
  absichtlich neben dem Einstiegspunkt (relative Modul- und Worker-URLs
  bleiben auf statischen Unterpfaden korrekt). Keine doppelte Runtime.
- Die sechs bestehenden Stylesheets werden exakt in der ursprünglichen
  Reihenfolge zusammengeführt und minifiziert. Relative Font-URLs, Medienabfragen,
  Druckregeln und Themes bleiben erhalten.
- Der PDF-Organizer fordert seine UI erst beim ersten Klick an. Der
  Dateinamenhelfer ist auch ohne die Beilagensicherungs-Engine nutzbar.
  Gerätewechsel, Beilagensicherung, Word/PDF/Merge und PDF.js bleiben lazy.
  Der Build weist versehentlich initial importierte optionale Engines oder
  fremde Module zurück.
- Öffentliche Paketpfade für `project.mjs`, `local-dossiers.mjs`,
  `pdf-attachment-library.mjs`, `device-backup.mjs`, `dossier-validation.mjs`
  funktionieren weiterhin. Der Validator ist ein kurzer Reexport seiner
  Funktionen aus dem Projektgraphen, keine separate Kopie oder zusätzliche
  Startressource. Der Build prüft weiterhin den generierten Validator gegen
  die gemeinsame ursprüngliche Validierungsquelle.
- Das Favicon ist eine kleine, am bestehenden Farbverlauf-Herz orientierte
  SVG-Bildmarke als Data-URL im HTML. Kein `favicon.ico`-Request, von der
  bestehenden `img-src data:`-CSP abgedeckt. Tatsächlich dekodierte Darstellung
  bei 16/32/64 px auf heller und dunkler Fläche:

  ![SVG-Favicon hell und dunkel](favicon-light-dark.png)

  Hinweis: Headless Chromium rendert den SVG-Inhalt und prüft den Icon-Link,
  nicht die sichtbare Chrome-Tableiste. Der separate Browser-Tab wurde hier
  nicht als Screenshot vorgetäuscht.
- Die drei Beispielbilder bleiben separat cachebar. Sie enthalten bereits
  komprimierte WebP-Bilder; das Inlining würde das HTML unnötig vergrössern
  und den unabhängigen Bildcache aufheben.
- Die bereits gebauten `native-docx.mjs`, `browser-pdf.mjs` und
  `pdf-merge.mjs` waren beim Performance-Vergleich jeweils SHA-256-identisch
  mit der Basis. Kein Export-Engine-Code wurde für #293 verändert.

## Regressionen und Reproduktion

`test-bundled-startup.mjs` läuft neu in der bestehenden CI: maximal 15
HTTP-Ressourcen beim leeren Start, ein Stylesheet, SVG-Favicon ohne zusätzlichen
Request, keine optionalen Engines bis zu Benutzeraktionen, geteilte Validator-API.

Aus identisch gebauten Paketen kann der Vergleich reproduziert werden:

```sh
# Installierte, gepinnte Werkzeuge wie in der bestehenden Standalone-CI.
PLAYWRIGHT_MODULE=/pfad/playwright/index.mjs CHROMIUM_BIN=/pfad/chromium \
  node scripts/standalone/measure-static-startup.mjs \
  /pfad/baseline-static /pfad/optimiert-static /pfad/messwerte

# Beide Pakete unter eigenen statischen HTTP-Unterpfaden hosten:
PLAYWRIGHT_MODULE=/pfad/playwright/index.mjs CHROMIUM_BIN=/pfad/chromium \
  node scripts/standalone/test-bundled-startup.mjs http://localhost:8000/optimiert/
```

Die echten Standard-Vorschauflächen werden ausserdem für den gesamten vorhandenen
38×2-Fixturesatz verglichen (alle Textfragmente, sichtbaren Boxen, berechneten
Schrift-, Layout- und Farbeigenschaften). Die separate vollständige PDF/DOCX-
1-mm-Standardmatrix wird bei der Integration zusammen mit den beiden Word-
Korrekturen #263 und #274 erneut durchgeführt.

### Konkrete Prüfresultate

- **76/76** Standarddossiers (38 Vorlagen × kompakter und Kontakt-Kopf)
  haben zwischen den beiden gebauten Paketen exakt dieselbe Vorschaugeometrie:
  228 Seiten, 7'200 Textfragmente, 14'574 Boxen, maximale Verschiebung
  **0,00000 mm**, keine Struktur- oder Stilabweichung. Die aus der vollständigen
  erfassten Geometrie berechneten Hashes sind in jedem einzelnen Fall identisch.
  [Einzelwerte](geometry.json). Dies ist eine direkte Web-zu-Web-Regressionsprüfung
  des Paketbaus, kein Ersatz für die gesonderte 1-mm-Word-Renderabnahme.
- Jeweils vor/nach bei 390 und 1280 px: bei drei der vier Home-Screenshots
  (leer/gespeichert) 100 % identische Pixel; beim leeren 390-px-Bild nur
  26 unterschiedliche Antialias-Pixel von 329'160. Keine UI-Umgestaltung.
- 93/93 Standalone-Unit-Tests.
- Zwei im sichtbaren Editor veränderte dreiseitige Dossiers wurden vor/nach tatsächlich exportiert: alle PDF-Wortpositionen und Rasterpixel identisch, alle Dateiinhalte innerhalb der DOCX-ZIP-Container byteidentisch. Sieben von zehn Editor-Screenshots pixelidentisch, die drei anderen zeigen lediglich 6/60/188 Antialias-Pixel Unterschied. Der Editor-Shell-Test bestand in beiden Paketen.
- Tatsächliche Browserprüfungen des endgültigen Pakets: neuer Startup-Test,
  statischer Wechsel zwischen zwei Hostpfaden (JSON/ZIP mit Fotos und separaten
  Datenbanken, MIME-Prüfung, echte PDF-/DOCX-Downloads), kaputte Importdateien,
  PDF-Organizer inkl. Vorschau und echter PDF-Ausgabe, vollständiger Gerätewechsel,
  PDF-Beilagensicherung, Dossier-Export (PDF, mit/ohne Beilagen, Word),
  Action-Menü und Home in sechs Viewports/Theme-Zuständen bestanden.
- Direkt nach dem Bundling wurden zusätzlich Beilagenverwaltung und -vorschau,
  Autozoom und Scrollverhalten, Tablet-Druckoptionen, Editor-Verlauf,
  Titelblatt-Beispieldaten, Anschreiben- und CV-Werkzeuge, freie Elemente und
  Paletten getestet. Ein zuerst fehlender fester Validator-Pfad wurde bemerkt,
  statt den Test zu entfernen als gemeinsamer Reexport ergänzt und der
  Migrations-Test erfolgreich am endgültigen Paket wiederholt.
- Die statische Quellversion, Main, Render und die vorhandene Stable-Version
  wurden nicht verändert oder veröffentlicht; Dev-Veröffentlichung und
  abschliessende Gesamtmatrix übernimmt der gemeinsame Integrationslauf.
  Kein physisches iPad oder Microsoft Word Desktop stand für diesen
  Performance-Durchgang zur Verfügung.

## Gemeinsame Integration mit den Word-Korrekturen

Die kombinierte Fassung mit #263/#274 wurde noch einmal auf dem gleichen statischen Unterpfad über HTTP getestet: 49 → 14 Startrequests, 1'081'737 → 792'931 Bytes unkomprimiert (−26,7 %), gzip 315'625 → 240'551 (−23,8 %), Brotli 302'278 → 226'429 (−25,1 %); bereits gespeichertes Dossier: 15 Requests. Der zusätzliche native Word-Code bleibt bei leerem Start lazy. [Messwerte](integrated-startup-summary.json). Einzelmessung pro Kombination; wegen paralleler Last sind lokale Zeitwerte lediglich ergänzend.
