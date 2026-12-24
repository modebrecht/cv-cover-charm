# Frei platzierbare persönliche Angaben im Classic-Lebenslauf

Nur `standalone-php`, 24. Dezember 2026.

Der persönliche Block (Dokumenttitel, Name, Adresse, Telefonnummer,
E-Mail, Geburtstag, optionale weitere Angaben und Portrait) kann nun
auch in den 38 Classic-Vorlagen frei platziert, verschoben, auf Seite 1/2
gesetzt, in der Breite/Höhe geändert und wieder in den normalen
Dokumentfluss zurückgeführt werden. Der Geburtstag bleibt im
Kontaktblock. Das Formular, gespeicherte Dossier und die beiden anderen
Dossierteile bleiben konsistent. Die gesonderte Fotoposition wird
respektiert.

Die native Word-Ausgabe verwendet bearbeitbare Absatzrahmen für die
freien Textfelder und einen echten nativen Bildanker für das Portrait,
keine Rasterseite. Eine fehlende Fotodatei wird nicht als künstliches
Bild exportiert. Die vorsorgliche interne Bildmarkierung zur Wahl der
passenden Körpertextgeometrie wird vor der Serialisierung entfernt.
Kombinierte freie Textblöcke und halbe Rubriken behalten die gemessenen
Seiten und Tabellen.

## Messung

- Vorstufe v9: 38/38 freie Classic-Dossiers auf Seite 1, 1'937/1'938
  Web↔PDF und PDF↔DOCX, 1'938/1'938 Web↔DOCX bei 2 mm. Alle Seitenzahlen
  stimmen. Die unverankerte PDF-Telefon-Rasterregistrierung wird als
  Fehler gezählt, nicht aus dem Nenner entfernt.
- v9: 6/6 ohne Foto, 6/6 halbe freie Personenbreite, 6/6 mit unabhängig
  positioniertem Foto, 2/2 mit zweiter freier Rubrik und 2/2 mit halben
  normalen Rubriken, je 100 % in allen drei Paaren. Alle sechs separat
  positionierten Fotos erscheinen einmal als echter Word-Anker bei
  x=150 mm, y=215 mm; alle sechs Dossiers ohne Foto haben keinen
  Personenbildanker bzw. temporäres Bild in Word.
- v9: 6/6 nicht ausgerichtete persönliche Angaben, 306/306 Web↔DOCX,
  305/306 beide PDF-Paare: ein nicht registrierter Citrus-Telefonanker,
  dessen tatsächlicher Text im PDF auf der korrekten Seite vorhanden ist.
- Finale v10-Korrektur: Die frei platzierbaren Personen beziehen ihre
  physischen Seitenbegrenzungen direkt aus Main's `cvContentBox` statt
  aus dem dekorativ verschobenen Classic-Textbereich. Bei Studio 2
  betrug die Abweichung zuvor rund 47 mm; im direkten Vergleich Main vs.
  Standalone nun 0,864 mm. Über zwölf Vorlagen sind alle 84 persönlichen
  Textfelder auf derselben Seite und maximal 1,251 mm auseinander.
- V10: 12/12 freie Personen auf Seite 1, 612/612 alle drei Paarungen;
  12/12 auf Seite 2, 612/612 Web↔DOCX, 611/612 beide PDF-Paare
  (Citrus-Telefonanker, 0,131 mm Web↔DOCX; sichtbarer PDF-Text vorhanden).
  Alle Seitenzahlen stimmen. 12/12 unveränderte Standarddossiers
  (6 kompakt, 6 Kontakt) im exakt finalen v10-Paket, 612/612 Positionen
  je Paar. 60 Unit-Tests; sechs responsive tatsächliche UI-Tests in v9
  (390/768/1280 px) inklusive Word/PDF, Tastatur/Drag, Reload, Warnung
  bei Überlappung und Rücksetzen. Die sechs geprüften finalen
  ausgelieferten JavaScript-Module stimmen bytegenau mit dem separaten
  v10-Testpaket überein.

Alle nicht registrierten Rasteranker bleiben in der [Messdatei](standalone-classic-person-free-2026-12-24.json)
als Fehler enthalten; kein Wechsel der Messmethode. Die native Datei
wurde tatsächlich mit LibreOffice Writer geprüft, nicht mit Microsoft
Word Desktop. Die automatische Personenbreite/Seitenauswahl und
kombinierte ältere Layoutvarianten werden separat vervollständigt;
Issue #280 bleibt bis dahin offen.

Reproduktion: `generate-classic-person-fixtures.mjs`,
`measure-internal-triads.mjs`, `score-internal-triads.py`,
`capture-classic-person-reference.mjs`, `test-portable-sidebar-person-free.mjs`.

V9-Standardmatrix: 76/76 dossiers tatsächlich exportiert/verifiziert,
mit pro Vorlage identischen Seitenzahlen und Trefferzahlen gegenüber
dem vorherigen veröffentlichten Stand: Web↔PDF 3'876/3'876 (100 %),
Web↔DOCX und PDF↔DOCX je 3'875/3'876 (99,97 %).
Die V10-Änderung greift ausschliesslich bei explizit frei platzierten
persönlichen Angaben, daher bleiben die normalen Layouts unverändert;
die zwölf finalen Standardregressionen bestätigen dies.
Die vollständige V9-Seite-2-Wiederholungsmessung läuft getrennt;
die finalen zwölf Seite-2-Fälle sind bereits verifiziert.
