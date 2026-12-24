# CV-Layout-Abnahme: automatische Personenbreiten und Legacy-Speziallayouts

**24. Dezember 2026, ausschliesslich `standalone-php`.** Dies ist die
letzte Funktionsabnahme von Issue #280. Main/Dev/Render bleiben unverändert.
Es wurde keine neue globale Layoutauswahl eingeführt.

## Implementierte Funktionen

- Persönliche Angaben: automatische oder freie Position, Seite 1/2 und
  halbe/volle Breite für Classic, Modern/Executive sowie die importierten
  Minimal-, Timeline- und Magazin-Layouts. Der Wechsel zwischen freier und
  automatischer Position erhält die gewählte Seite/Breite; freie Koordinaten
  können separat zurückgesetzt werden. Das ursprüngliche Dossier bleibt
  unangetastet. Andere Rubriken behalten ihre bereits portierte Bereichs-,
  Seiten-, Breiten-, Reihen-, Masonry- und Freiplatzierungsauswahl.
- Native Word-Tabellen und bearbeitbare Absätze aus der tatsächlich
  gemessenen A4-Geometrie; alle persönlichen Texte und das Portrait bleiben
  eigenständig. Ohne Foto erscheint **kein** Platzhalter im DOCX. Ein
  privates Kalibrierungsbild wird vor Serialisierung vollständig entfernt.
- Die alten Layout-IDs bleiben erhalten. Timeline-Einzüge und frei
  positionierte Rubriken verwenden ihre jeweilige tatsächliche Seiten- bzw.
  native Tabellenbreite. Die Kopf-/Fusszeilen bleiben unabhängig. Der
  native Validator prüft weiterhin die echte physische Regelbegrenzung:
  ein zulässiger Tabellenbesitzer wurde akzeptiert, vier künstlich
  ungültige Varianten wurden abgewiesen.
- Bei halber Breite und schmalem Personenblock wird das normale Portrait
  oberhalb des Namens angeordnet; die Kontaktspalten sind ausgewogen.
  Dadurch bleibt auch in schmalen Studio-2-/Modern-Rails die E-Mail
  lesbar. Main bricht die E-Mail/Adresse bei derselben Einstellung
  teilweise zeichenweise um und erzeugt zusätzliche Seiten. Diese
  bewusst lesbare Abweichung ist im direkten Main-Quercheck dokumentiert;
  normale Standardlayouts wurden nicht geändert.

## Tatsächliche A4-Ausgaben

Die [Messdaten](standalone-person-flow-and-legacy-combinations-2026-12-24.json)
enthalten alle Dossiers, Ergebnisse pro Vorlage, Seitenzahl, nicht
registrierte Anker und die getesteten Build-Stufen. Gemessen wurden
tatsächliche Web-Positionen, heruntergeladene PDFs und native Word-Dateien
in **LibreOffice Writer**, jeweils bei 2 mm. Keine Veränderung des
Messverfahrens oder Ausschluss fehlender Anker.

### Kanonische Standardregression (38 × 2)

| Variante | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|--|--:|--:|--:|
| Kompakt | 1938/1938 | 1938/1938 | 1938/1938 |
| Kontakt | 1938/1938 | 1937/1938 | 1937/1938 |
| Gesamt | **100 %** | **99,97 %** | **99,97 %** |

Alle 76 Dossiers haben identische Seitenzahlen und dieselben
Trefferzahlen pro Vorlage wie die vorherige Veröffentlichung. Die
abschliessende, auf Diagonal/automatische halbe Personenbreite
beschränkte v10-Korrektur hat keine Auswirkung auf diese Standardpfade.
Zwölf exakte finale Standardregressionen bestätigen zusätzlich
612/612 Treffer in allen drei Paaren.

### Individuelle Layoutkombinationen

- Automatische halbe Personenbreite: 38 Classic- und 38
  Modern-Vorlagen mit echten PDF/Word-Exporten. Alle 38 Modern-Dossiers
  haben gleiche Seitenzahlen; 1928/1938 Web–DOCX und 1927/1938 PDF–DOCX.
  Classic v9: 37/38 gleiche Seitenzahlen; die einzige zusätzliche
  Diagonal-Word-Seite wurde im finalen v10-Fall gezielt korrigiert:
  3/3/3 Dossierseiten und 51/51 Anker je Paar. Zusammen mit den unveränderten
  übrigen 37 Fällen: 38/38 gleiche Seitenzahlen, 1900/1938 Web–DOCX,
  1895/1938 PDF–DOCX. Keine ungetestete Änderung am normalen Layout.
- Automatische volle Personenbreite auf Seite 2: 38/38 Classic und
  38/38 Modern mit gleichen Seitenzahlen in früheren Kandidaten;
  gezielte Nachprüfung Neon/Modern/Brief/Citrus 204/204 und
  Ribbon/Ledger/Studio 3 152/153 native Anker. Die vorher grösseren
  Studio-3-Railabweichungen wurden behoben. Sechs Executive-Fälle
  je voller Seite 2 und halber Breite im finalen Build ergeben 12/12
  gleiche Seitenzahlen; 305/306 bzw. 301/306 Web–DOCX. Drei halbe
  Seite-2-Fälle (Blockig/Studio/Studio 2) 153/153 in allen Paaren.
- Drei Classic-Personenfälle ohne Foto: 3/3 gleiche Seitenzahlen und
  153/153 Anker je Paar. Kein künstliches Foto in Word-XML oder Medien.
- Drei Legacy-IDs × 38 Vorlagen: **114/114** tatsächlich exportierte
  Dossiers mit kompakten halben Masonry-Rubriken, gleiche Seitenzahlen.
  Minimal 1938/1938 alle Paare; Timeline 1938/1938 Web–PDF,
  1935/1938 Web–DOCX, 1934/1938 PDF–DOCX; Editorial entsprechend
  1938/1938, 1926/1938, 1918/1938.
- Drei Legacy-IDs × 38 Vorlagen: **114/114** frei platzierbare
  normale Rubriken auf einer gültigen Seitenposition, gleiche
  Seitenzahlen. Minimal und Timeline 1938/1938 je Paar; Editorial
  1938/1938, 1935/1938, 1935/1938. Bewusste Überlappungen bleiben
  abgesichert, kein stilles Umwandeln in normales Layout.
- Drei Legacy-IDs × 38 Vorlagen: **114/114** frei platzierbare
  Personenblöcke mit gleichen Seitenzahlen. Je Variant 1938/1938
  Web–DOCX und 1936/1938 PDF-Paare (zwei tatsächlich vorhandene
  Telefon-Rasteranker nicht registrierbar). Automatische kombinierte
  Legacy-Personenlayouts in 27 realen repräsentativen Dossiers,
  jeweils Seite 2 voll sowie halbe Seite 1/2, alle tatsächlich erfolgreich
  in drei Formaten und mit gleicher Seitenzahl. Timeline-Versatz der
  automatischen Person und ihrer Folgerubriken auf 153/153 in beiden
  gezielt überprüften Fällen korrigiert; Studio 2 halbe Seite 2 im
  finalen Build 51/51.

Die individuellen Spezialfälle haben noch einzelne gemessene
Abweichungen über 2 mm. Sie werden offen dokumentiert; sie sind nicht
gleichbedeutend mit dem kanonischen Standardwert und werden nicht aus
dem jeweiligen Nenner entfernt. Ziel war funktionale sichere
Umsetzung der abgefragten Layoutkombinationen, nicht absolute
Buchstabenkanten-Gleichheit für beliebige Sonderfälle.

## Bedienung und Portabilität

Fünf finale responsive UI-Abnahmen (390/768/1280 px, Classic, Modern,
Minimal, Timeline, Editorial): Seite 1/2 und halbe/volle Breite,
freie/automatische Position, Speichern/Reload, JSON-Download und frischer
JSON-Import, tatsächliche CV-PDF-/DOCX-Downloads. Alle fünf Downloads
haben gleiche PDF-/Writer-Seitenzahl (2/2, 2/2, 2/2, 1/1, 2/2) und
native Word-Textfelder inklusive Name, Schulbildung, Referenz und
Geburtstag. 61 Standalone-Unit-Tests.

Aus dem exakt getesteten statischen Uploadpaket wurde zusätzlich der
Wechsel zwischen zwei normalen lokalen Host-Unterordnern geprüft:
JSON mit Foto, ZIP mit zwei Dossiers, drei wiederhergestellte Dossiers
und getrennte Speicherbereiche, Reload, PDF/Word und acht gültige
JavaScript-MIME-Antworten; keine externen Requests oder Browserfehler.
Das separate synthetische QA-ZIP mit drei Dossiers wurde ebenfalls
tatsächlich importiert. Acht veröffentlichungsrelevante Module stimmen
bytegenau mit dem endgültigen Testpaket überein.

Reproduktion: `generate-person-flow-and-legacy-fixtures.mjs`,
`test-person-auto-placement.mjs`, `test-positioned-rubric-rule-owner.ts`,
`capture-person-flow-reference.mjs`, `measure-internal-triads.mjs`,
`score-internal-triads.py`, `test-static-host-migration.mjs`.

**Physische Endabnahme bleibt separat:** Microsoft Word Desktop,
Safari auf echtem iPad und Schulserver wurden nicht simuliert als
erledigt markiert. Siehe [Geräte- und Host-Checkliste](standalone-real-device-acceptance-2026-12-24.md).
