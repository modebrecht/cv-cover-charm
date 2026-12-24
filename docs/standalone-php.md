# CVCC als statische Standalone-App

## Ziel

Ein uploadfähiger Ordner, der direkt in einem Unterverzeichnis eines gewöhnlichen Webhostings läuft. Das Hosting liefert nur statische Dateien aus. Kein PHP, kein Node/Bun auf dem Server, kein React oder TanStack, keine Datenbank und keine externen Dienste. Die Oberfläche nutzt HTML, CSS und Vanilla JavaScript. Kleine lokale Bibliotheken für den Export sind kein UI-Framework und dürfen wiederverwendet werden.

## Aktueller Stand (23.12.2026)

38 sichtbare Vorlagen sind in Web, PDF und nativem DOCX exportierbar. In beiden Standard-Messsätzen (Kompakt/Kontaktkopf) liegen alle 1’938 Textanker je Vergleich innerhalb 2 mm. Der Direkt-PDF-Download enthält jetzt ebenso wie der Browser-Druck eine durchsuchbare Textebene; beide geben die Dokumente in der Reihenfolge Titelblatt, Motivationsschreiben, Lebenslauf aus. Der Word-Export ist editierbar und mit LibreOffice verifiziert. Die optische Annäherung an Main und die vollständige Editor-/Word-Desktop-/Hosting-Abnahme bleiben offen. Nachfolgend sind die Entwicklungsmeilensteine chronologisch dokumentiert; frühere Aussagen zu fehlenden Funktionen beschreiben ihren damaligen Stand.

## Migration

1. Bestehenden Dossier-JSON-Import und -Export sowie den Browser-Speicher als Schnittstellen übernehmen. Echtdaten, Bilder und Entwürfe bleiben im Browser; fürs Testen nur Beispieldaten verwenden. Bei Wechsel von Domain **oder Unterordner** einmal per JSON sichern und im neuen System öffnen; der lokale Entwurf ist an Origin und Ordnerpfad gebunden. Kanonische Hosting-Adresse mit abschliessendem Schrägstrich beibehalten.
2. Die drei Dokumenteditoren und die Vorschau ohne React umsetzen. Layoutdaten, Fonts, Vorlagen und frameworkfreie Logik möglichst unverändert übernehmen. Mit einer repräsentativen Vorlage durchgängig beginnen, danach alle Vorlagen portieren.
3. PDF und editierbares DOCX für alle drei Dokumente und fürs ganze Dossier prüfen. Alle Exporte laufen vollständig im Browser. Serverseitige Exportpfade werden nicht übernommen. Ein Ersatz ist erst fertig, wenn er bei Inhalt, Seitenumbrüchen und Bearbeitbarkeit besteht.

## Abnahme vor einem Umzug

- Tatsächlich auf einem gewöhnlichen Webhosting mit rein statischer Auslieferung in einem Unterverzeichnis starten, ohne Build-Schritt auf dem Server, Rewrite-Regeln oder Shell-Zugriff vorauszusetzen.
- Bestehendes JSON laden, alle drei Dokumente bearbeiten, neu speichern, neu laden sowie PDF und bearbeitbares DOCX herunterladen. Auf Handy und Desktop testen.
- Gegen die aktuelle Main-Version vergleichen: alle Vorlagen, gleiche Seitenzahl und keine abgeschnittenen Inhalte; Web/PDF/DOCX mit derselben 2-mm-Messung prüfen. Repräsentative DOCX-Dateien zusätzlich in Microsoft Word bearbeiten.
- Keine Änderungen an dev, render oder main und kein Deployment aus diesem Branch ohne separate Freigabe.

## Entwicklungsstand

- `standalone/` enthält einen statischen Einstieg ohne Framework. Nur dessen Dateien sind für den Host bestimmt. Die bestehenden App-Dateien im Repo bleiben die Referenz, nicht Teil des Uploads.
- Dossier-JSON v1 lässt sich lokal öffnen und erneut herunterladen. Erste Textfelder in allen drei Dossierteilen sind bearbeitbar. Einstellungen, unbekannte Felder, Formatierung und nicht bearbeitete Daten bleiben im JSON erhalten. Der Browserentwurf hat einen separaten Speicherschlüssel.
- Geprüft: vier Modultests (`node --test tests/standalone/project.test.mjs`) und Chromium bei 390 px auf einem statisch ausgelieferten Unterordner. Ein Beispieldossier geöffnet, ein Feld bearbeitet, ungültige Datei abgewiesen, neu geladen und die heruntergeladene JSON-Datei mit dem Original verglichen.
- Noch offen: vollständige Importvalidierung, neues Dossier und vollständige Editoren, A4-Vorschau mit echten Vorlagen, direkter PDF- und DOCX-Export sowie Abnahme aller Vorlagen. Nächster Schritt: mit der Modern-Vorlage einen vollständigen Testfall für alle drei A4-Dokumente bauen. Noch kein Deployment.

### Zweiter Zwischenstand: Modern-A4-Prototyp

Modern-Dossiers haben eine erste statische A4-Ansicht für Titelblatt, Lebenslauf und Motivationsschreiben. Änderungen an den verfügbaren Feldern erscheinen sofort. Die Druckfunktion nutzt die Browserfunktion „Als PDF speichern“, keinen direkten PDF-Download. Anders gewählte Vorlagen bleiben im Dossier-JSON erhalten und werden nicht als Modern ausgegeben.

Geprüft: acht Modultests und Chromium im Unterordner bei 390 und 1280 px; Beispiel geladen, Feld bearbeitet, Druck als PDF mit drei A4-Seiten, Text pro Seite extrahiert, Seiten visuell geprüft. Keine externen Ressourcen beim Beispiel. Keine Aussage zur 2-mm-Übereinstimmung: Vorlagentreue, vollständig editierbarer DOCX und formatierter Brieftext sind noch offen. Nächster Schritt ist der native DOCX-Prototyp aus dem gemeinsamen Dokumentmodell, danach Vergleich mit der echten Modern-Vorlage.

### Dritter Zwischenstand: nativer Word-Textentwurf

Der Browser erzeugt für Modern einen echten DOCX-Textentwurf aus demselben Dokumentmodell. Vorhandene andere Vorlagen werden nicht ausgegeben. Der Export ist bewusst als Textentwurf benannt: Fotos, Rich-Text-Formatierung, Gestaltung und freie Positionen sind noch nicht übertragen. Der bestehende ZIP-Schreiber wurde ohne TypeScript oder Abhängigkeiten in die statische Version übernommen.

Geprüft: 10 Modultests, bei 390 px Dossier lokal geöffnet, Text geändert und DOCX heruntergeladen; keine externen Requests. ZIP-Integrität geprüft und einen nativen Absatz bearbeitet, gespeichert und wieder geöffnet. LibreOffice rendert das Beispieldossier auf drei A4-Seiten; alle drei gerenderten Seiten visuell geprüft. Microsoft Word nicht getestet. Nächster Schritt: echte Modern-Geometrie und Typografie aus dem Original übernehmen und DOCX und Web damit abgleichen. Noch 0/39 Vorlagen vollständig portiert.

### Vorlagentreuer DOCX: bestehende Engine statt Neuentwicklung

Der vollständige Produktions-Einstieg hängt an React für Browser-Messungen. Sein unabhängiger DOCX-Renderer und die Original-Designmodelle lassen sich dagegen ohne UI-Framework als Browser-Modul bauen. Der Entwicklungsversuch unter `scripts/standalone/` prüft, dass kein React, TanStack, JSX und keine externen Modulimporte im kompilierten Modul landen. Das Modul wird nicht ausgeliefert, ist noch nicht mit dem Editor verbunden, und setzt für den Versuch das Modern-Sidebar-Profil. Einstellungen wie Seitenränder, Chrome und zusätzliche Layout-Overrides werden vom Adapter noch nicht vollständig übertragen.

Reproduzieren: Lokal esbuild 0.28.2 (Pfad optional über ESBUILD_BIN) und Playwright/Chromium bereitstellen. Node und diese Entwicklungswerkzeuge werden nur zum Entwickeln und Testen benötigt, nie auf dem Webhosting.

```sh
node scripts/standalone/build-native-docx-probe.mjs /tmp/cvcc-native-docx.mjs
node scripts/standalone/test-native-docx-probe.mjs /tmp/cvcc-native-docx.mjs /tmp/cvcc-modern.docx
```

Geprüft: 216 Eingabemodule ohne UI-Framework; statischer Chromium-Test mit bereits eingechecktem vollständigem Modern-Sidebar-JSON, ohne ausgehende Anfragen. Ergebnis mit 3 Word-Dokumentabschnitten, 84 nativen Textläufen und 6 Medienobjekten (Fotos und Gestaltung), ZIP-Integrität bestanden. LibreOffice zeigt 4 A4-Seiten; alle vier angesehen. Der Lebenslauf verteilt sich auf zwei Seiten und der Test ist kein Paritätsnachweis oder Microsoft-Word-Test. Zehn bisherige Standalone-Modultests bleiben grün. Nächster Schritt: Portabler Projektstatus → Original-Engine ohne UI-Messungen; erst anschliessend den Word-Download umhängen und gegen Main vergleichen.

### Statisches Beta-Paket mit Original-Word-Renderer

`standalone/` bleibt ein direkt lauffähiger Basis-Prototyp. Für das Beta-Paket mit Original-Word-Renderer einmal lokal aus demselben Branch kompilieren. Nur den Ausgabeordner hochladen; er enthält ausschliesslich HTML, CSS und JavaScript und benötigt auf dem Hosting weder Node noch PHP oder Konfiguration für Server-Routen. Der Word-Renderer wird erst beim Klick geladen.

```sh
node scripts/standalone/package-static.mjs /tmp/cvcc-package/bo
python -m http.server 8000 --directory /tmp/cvcc-package
# In einem zweiten Terminal (lokale Testwerkzeuge Playwright/Chromium):
node scripts/standalone/test-package-docx.mjs http://127.0.0.1:8000/bo/ /tmp/modern-beta.docx
```

Der zusätzliche Beta-Knopf ist nur bei einem vollständigen Modern-Dossier aktiv; gemischte Vorlagen bleiben unverändert. Der Adapter übernimmt jetzt gespeicherte Kopf-/Fusszeilen, Ränder, CV-Layout, Seitenwahl, Rubrikzuordnung, Textausrichtung und Fotoeinstellungen. Noch nicht übernommen sind insbesondere projektspezifische Schriftstile und die vermessenen Zeilen- und Seitenumbrüche des Produktions-Editors.

Geprüft: tatsächliches Paket per HTTP unter `/bo/` bei 390 px gestartet, Mischdossier blockiert, Modern-Beispiel bearbeitet, DOCX aus dem sichtbaren Knopf heruntergeladen und ZIP geprüft. 3 native Dokumentabschnitte und 6 eingebettete Medien; geänderter Berufstext blieb erhalten. Kein externer Request. Gespiegelte Sidebar und 25-mm-Briefrand am Adapter geprüft. LibreOffice zeigt 4 A4-Seiten, visuell geprüft. Kein Deployment, kein Microsoft-Word- oder 2-mm-Abgleich. Nächster Schritt: direkte PDF-Ausgabe und Referenzvergleich mit der bestehenden App.

### PDF-Direktdownload (Modern-Beta)

Das Paket baut zusätzlich ein lokales PDF-Modul aus den im Projekt bereits verwendeten Versionen `jspdf@4.2.1` und `html2canvas-pro@2.3.0`. Diese Pakete müssen lokal beim Paketbau installiert sein. Dafür kann auch ein separater Node-Modulordner mit `NODE_PATH` angegeben werden. Der Host benötigt weiterhin nur die statischen Dateien. Die PDF-Bibliothek lädt erst beim Klick. Die CSP erlaubt das von html2canvas-pro erzeugte Stylesheet über dessen festen Hash und einen gleichursprünglichen Basis-URL für den Klon; ausgehende Verbindungen bleiben blockiert.

Der PDF-Knopf nutzt die statische A4-Ansicht in voller A4-Breite, unabhängig von der Gerätebreite. Längere Teile werden an freien Stellen umgebrochen; bei mehr als fünf Seiten pro Teil oder einem nicht trennbaren, zu hohen Abschnitt verweist die App auf den Browserdruck. Das Direkt-PDF enthält gerasterte Seiten, keinen markierbaren Text. Für markierbaren Text bleibt die Druckfunktion. Die Rasterausgabe ist nicht mit der Original-PDF-Engine gleichzusetzen und löst die 2-mm-Abnahme nicht ein.

```sh
node scripts/standalone/test-package-pdf.mjs http://127.0.0.1:8000/bo/ /tmp/modern-beta.pdf
pdfinfo /tmp/modern-beta.pdf
```

Geprüft: Chromium bei 390 px unter `/bo/`; Modern-Beispiel bearbeitet und über den sichtbaren Knopf heruntergeladen. Vier A4-Seiten, alle visuell geprüft. Gemischte Vorlagen blockiert, Überlänge ohne Datei abgefangen, kein ausgehender Request und keine Browserfehler; der Word-Download funktioniert weiterhin. Nächster Schritt: Modern-Geometrie und Darstellung aus Main übernehmen und die erste Vorlage messen. Weiterhin 0/39 vollständig portiert.

### Erstes Layout gegen Main geprüft: Modern-Titelblatt

Das Beta-Paket rendert das Modern-Titelblatt jetzt aus der Original-Normalisierung und denselben gemessenen Text- und Ankerpositionen wie Main. Das statische HTML zeichnet die Elemente ohne React. Das gilt für die Web-Ansicht, den Browserdruck und den PDF-Direktdownload; die alte Annäherung bleibt nur im unkompilierten Prototyp. Vorlagenspezifisches CSS, eingebettete Schriftprofile und frei gezeichnete Verläufe sind noch nicht vollständig abgeglichen.

Verglichen mit dem unveränderten Main-Renderer (`edd62e18933c26670f22901b2b19057d7240ae53`): je 8/8 Textblöcke bei 390 und 1280 px innerhalb 2 mm, grösste Abweichung von X, Y oder Breite 0,097 mm. Die Texte waren identisch. Das ist ein Vergleich der Web-Ansicht eines Titelblatts, **keine** PDF-/DOCX-Paritätsmessung und weiterhin 0/39 vollständige Vorlagen. Vier PDF-Seiten als A4 bestätigt, das neue Titelblatt gerendert und visuell geprüft. Browser-Downloads und zehn Modultests bestanden. Der Test nutzt die Main-App-Abhängigkeiten nur lokal; sie sind nicht Teil des statischen Pakets.

```sh
node scripts/standalone/test-cover-against-main.mjs http://127.0.0.1:8000/bo/
```

Nächster Schritt: Für den Modern-Lebenslauf die gespeicherte Sidebar (Breite, Seite, Rubrikzuordnung) und Original-Satzspiegel übernehmen und dieselbe Referenzmethode auf den CV ausweiten.

### Modern-Lebenslauf: Sidebar und Satzspiegel

Für Modern mit Sidebar verwendet das statische Paket jetzt die Original-Berechnungen für Schiene und Hauptspalte. Es übernimmt gespeicherte Sidebar-Breite, Spiegelung, Grundfarben und Rubrikzuordnung sowie Fotoform und Ausschnitt. Das Geburtsdatum läuft als normale Zeile im Kontaktblock. Andere CV-Layouts behalten den vereinfachten Beta-Renderer.

Gegen Main geprüft: Standard-Sidebar links bei 390 px sowie auf 36 % verbreitert und gespiegelt bei 1280 px. X, Y und Breite von Sidebar und Hauptspalte: 12/12 Werte innerhalb 2 mm (maximal 0,049 mm). Die Rubrik Sprachen wechselte mit ihrer gespeicherten Zuordnung den Bereich. Beide Browser-Downloads und 10 Modultests bestanden. Das Beispiel-PDF hat drei Seiten; CV-Seite visuell geprüft. Der Test umfasst den Satzspiegel der ersten CV-Seite, nicht alle Textpositionen, keine Produktions-Paginierung und keine Word-Parität. Weiterhin 0/39 vollständige Vorlagen abgenommen.

```sh
node scripts/standalone/test-cv-against-main.mjs http://127.0.0.1:8000/bo/
```

Als Nächstes: die originale Brief-Geometrie für Modern übernehmen und den Vergleich aus der Web-Ansicht auf die exportierten Seiten erweitern.

### Modern-Motivationsschreiben: Satzspiegel und Empfängerblock

Modern verwendet jetzt auch für das Motivationsschreiben die Original-Seitengeometrie. Kontaktkopf, Empfänger, Datum, Betreff und Haupttext werden separat gesetzt; gespeicherte Ränder, Schriftrollen und grundlegende Textformatierungen (z. B. fett, kursiv, Farben) bleiben im Browser nutzbar. Der vorhandene sichere Brief-Formatter wird wiederverwendet. Das Layout bleibt ohne serverseitige Laufzeit oder React im Paket.

Geprüft gegen Main: Standardränder bei 390 px und gespeicherte benutzerdefinierte Ränder bei 1280 px. Je 12/12 Positions- und Breitenwerte von Satzspiegel, Empfänger, Datum und Betreff innerhalb 2 mm (maximal 0,057 mm); verglichene Texte identisch. Beide Browser-Downloads und 10 Modultests bestanden. Die Briefseite des PDF wurde visuell geprüft. **Wichtiger offener Befund:** PDF hat 3 A4-Seiten, DOCX unter LibreOffice 4. Die drei Teilmessungen in der Web-Ansicht sind gut, aber keine vollständige 2-mm-Abnahme: 0/39 vollständige Dossiers. Nächster Schritt: die zusätzliche DOCX-Seite anhand der erzeugten Seiten eingrenzen und Web/PDF/DOCX zuerst für diese Modern-Datei abgleichen.

```sh
node scripts/standalone/test-letter-against-main.mjs http://127.0.0.1:8000/bo/
```

### Modern-Seitenbruch: Ursache auf den nativen CV eingegrenzt

Gleiche Modern-Beispieldatei mit drei Dokumentteilen auf Main (`edd62e18`) und auf dem statischen Stand (`69ef8b5a`), mit produktiven Main-Layoutschaltern und derselben LibreOffice-Installation:

| Weg | Seiten |
| --- | ---: |
| Main Web-Ansicht | 3 (je eine pro Dokumentteil) |
| Main PDF-Download | 3 |
| Main DOCX, in LibreOffice gerendert | 3 |
| Standalone PDF-Download | 3 |
| Standalone DOCX, in LibreOffice gerendert | 4 |

Die vierte Seite ist **keine Leerseite**: Sie enthält den Rest der Stärken und die Referenzen. Die DOCX-Seiteneinstellungen geben dem CV im statischen Export oben und unten zusammen rund 50 mm weniger Platz als Main (80/26,7 mm statt 52/5 mm). Das ist ein konkreter Anhaltspunkt, kein Nachweis, dass nur die Ränder verantwortlich sind: Main nutzt auch vermessene Kopf-/Fussbereiche und einen anderen nativen Sidebar-Aufbau. Nächster Schritt: Satzspiegel und Header-/Footer-Reserve aus dem Browser an das native Modell übergeben, nicht pauschal verkleinern oder Text entfernen. Danach die Seitenzahl und die Position der betroffenen Rubriken erneut prüfen. Microsoft Word Desktop nicht geprüft. Abnahme weiterhin 0/39.

```sh
# Nur lokal für QA; die React-Referenz gehört nicht zum Hosting-Paket.
node scripts/standalone/report-main-pagination.mjs /tmp/main-reference.docx /tmp/main-reference.pdf
soffice --headless --convert-to pdf --outdir /tmp/docx-reference /tmp/main-reference.docx
pdfinfo /tmp/docx-reference/main-reference.pdf
```

### Modern-Standarddossier: zusätzliche DOCX-Seite beseitigt

Für den normalen Modern-Sidebar-Lebenslauf übernimmt der statische DOCX-Export den berechneten Beginn des Web-Satzspiegels, statt den Kopfbereich zusätzlich zu reservieren. Am unteren Rand behält er Platz für die native Fusszeile. Abweichende Layouts, freie Fotopositionen und explizite Folgeseitenränder bleiben unverändert.

Geprüft: Modern-Standarddossier hat im PDF und im editierbaren DOCX wieder je drei A4-Seiten. Seite 3 enthält weiterhin Stärken und Referenzen und wurde in der LibreOffice-Ausgabe visuell geprüft. Der neue Seitentest prüft Seitenzahl und Text; er ist keine 2-mm-Messung. Positionen in der Sidebar und das Layout von längeren CVs sind noch nicht abgenommen. Word Desktop ungeprüft, weiterhin **0/39 vollständig abgenommen**.

```sh
node scripts/standalone/test-package-docx.mjs http://127.0.0.1:8000/bo/ /tmp/modern.docx
node scripts/standalone/test-modern-docx-pagination.mjs /tmp/modern.docx
```

### Modern: Export-Reihenfolge und längere Dossiers

Der direkte Browser-PDF-Download übernimmt die Reihenfolge des Main-Exports und des editierbaren DOCX: Titelblatt, Motivationsschreiben, Lebenslauf. Die Reihenfolge in der Bearbeitungsansicht bleibt unverändert.

Zwei zusätzliche reproduzierbare Beispiele mit Main (`edd62e18`) verglichen. DOCX-Seitenzahl jeweils aus LibreOffice, nicht Microsoft Word Desktop:

| Modern-Beispiel | Main Web / PDF / DOCX | Standalone PDF / DOCX |
| --- | --- | --- |
| Zwölf Praxisstationen | 4 / 4 / 4 | 4 / 5 |
| Benutzerdefinierte CV-Ränder | 3 / 3 / 3 | 4 / 4 |

Im langen Beispiel sind alle zwölf Praxisstationen im Standalone-DOCX vorhanden; die letzte und die Referenzen stehen auf Seite 5. Im Browser-PDF folgen Praxisstationen 5 bis 12 und die Referenzen auf Seite 4. Bei den benutzerdefinierten Rändern ist die Zusatzseite in beiden Formaten keine Leerseite. Die Abweichung betrifft also nicht nur DOCX. Nächster Ansatz: für den mehrseitigen Modern-CV die beiden Textspalten anhand derselben Seitengeometrie wie Main umbrechen, statt die lange Browser-Ansicht als Streifen zu schneiden. Weiterhin 0/39 vollständig abgenommen.

```sh
# Optionales letztes Argument: standard, long oder margins.
node scripts/standalone/report-static-pagination.mjs http://127.0.0.1:8000/bo/ /tmp/standalone-long long
node scripts/standalone/report-main-pagination.mjs /tmp/main-long.docx /tmp/main-long.pdf long
```

### Modern: Einträge und Sidebar näher an Main gesetzt

Schulbildung und Praktika verwenden in der Hauptspalte eine eigene Datumsspalte (23 mm) mit 4 mm Abstand zum Eintrag. Titel, Ort und Beschreibung haben getrennte Schriftrollen. Ein leeres Datum lässt die Eintragsspalte unverändert. Die Sidebar übernimmt bei Sprachen, Hobbys und Stärken die abgestuften Zeilenabstände von Main.

Im statischen Browserpaket geprüft: Datumsspalte und Abstand innerhalb 0,1 mm ihrer Sollwerte, Eintragstexte unverändert, alle zwölf Praktika des langen Testdossiers vorhanden. Standard-PDF weiterhin 3 Seiten, langer CV 4, eigene Ränder 4. Das native DOCX-Standarddossier besteht den LibreOffice-Seitentest weiterhin. Die Positionsverbesserungen betreffen die Web-Ansicht und den direkten Browser-PDF-Download; native Word-Typografie wurde nicht geändert. Die Seitenzahl mit benutzerdefinierten Rändern und die abweichenden Fortsetzungsseiten sind noch offen. Nächster Schritt: Seitenwechsel pro Textspalte anstelle des gemeinsamen Bildschnitts. Abnahme 0/39.

### Modern: sauberer Seitenwechsel im direkten PDF-Download

Bei einem überlangen Modern-CV werden Hauptspalte und Sidebar separat auf A4-Seiten verteilt. Einträge bleiben ganz, eine Rubriküberschrift bleibt bei ihrem ersten Eintrag, und Folgeseiten verwenden die Main-Geometrie statt eines pauschalen 12-mm-Einzugs. Überlange Einzelblöcke und überlange CVs mit frei positioniertem Foto werden nicht stillschweigend beschnitten.

Statischer Browsertest: Standard-PDF mit 3 Seiten im gerenderten Vergleich pixelgleich zum bisherigen Branch; langes PDF mit 4 Seiten, Praxisstationen 7–12 und Referenzen auf Seite 4. Ganze Einträge und Überschriften in beiden Spalten der Varianten «long» und «margins» auf Vollständigkeit und Reihenfolge geprüft. Eigene Ränder bleiben bei 4 statt 3 Seiten. Die PDF-Änderung gilt nur für den Direktdownload; Web-Ansicht und nativer DOCX-Umbruch für lange CVs bleiben offen. Der Standard-DOCX-Seitentest in LibreOffice und 10 Node-Tests sind grün. Keine Microsoft-Word- oder gesamte 2-mm-Abnahme; 0/39 vollständig abgenommen. Nächster Schritt: den zusätzlichen Seitenwechsel im langen nativen DOCX untersuchen.

### Modern: langes Word-Dossier von fünf auf vier Seiten

Für Modern-Sidebar-Lebensläufe mit normal fliessenden Rubriken verwendet der Standalone-DOCX-Export nun den gemeinsamen editierbaren Sidebar-Aufbau von Main. Kurze, datierte Schul- und Praxiseinträge erhalten eine native Tabellenzeile mit Datum links, Inhalt rechts. Lange Beschreibungen dürfen weiterhin umbrechen. Frei positionierte Fotos, explizite Folgeseitenränder und individuell positionierte Rubriken behalten ihren bisherigen Exportweg. Der gemeinsame Aufbau verwendet die Geometrie aus dem Projekt, noch ohne alle Schriftmesswerte von Main.

Am langen Beispiel in LibreOffice nachgemessen: 4 statt 5 Dossierseiten, wie Main; alle 12 Praxisstationen einschliesslich Datum, Ort und Beschreibung bleiben je auf derselben Seite. Beide Lebenslaufseiten visuell geprüft. Standard weiterhin 3 Seiten; eigene Ränder weiterhin 4 statt 3. Browser-PDF und Web-Ansicht unverändert. 3 Seitentests und 10 Node-Tests bestanden; Microsoft Word Desktop und die vollständige 2-mm-Abnahme stehen aus. Nächster Schritt: Zusatzseite mit eigenen Rändern untersuchen. 0/39 vollständig abgenommen.

### Modern: eigene Ränder im direkten PDF-Download korrigiert

Die vierte Seite des Beispiels mit eigenen Rändern enthielt nur den letzten Stärken-Eintrag. Die Standalone-Web-Ansicht wiederholte die Anschrift in der Sidebar, während Main diese Angaben ausschliesslich in der Kopfzeile führt. Der Modern-Lebenslauf rendert jetzt Kopf- und Fusszeile, übernimmt die Main-Regel für Kontaktfelder und behält das Geburtsdatum im Lebenslauf. Ohne Kontaktkopf bleiben die Angaben im Lebenslauf. Hat der Lebenslauf eigene Kontaktdaten, gehen diese im Kopf für dieses Dokument vor. Folgeseiten bekommen ihre eigene Kopfzone.

Vergleich desselben Rand-Beispiels: Main Web/PDF/DOCX 3/3/3; Standalone Browser-PDF jetzt 3 statt 4, editierbares DOCX unverändert 4 (DOCX jeweils in LibreOffice gerendert). Standard-PDF weiter 3 Seiten, langes PDF weiter 4. Die vier Cabin-Schriftdateien und ihre Lizenz liegen neu im statischen Paket; alle vier Schnitte wurden lokal im Unterordner getestet, ohne externe Anfragen. Sechs Browserbeispiele, drei LibreOffice-Seitentests und zehn Node-Tests bestanden. Das native Rand-DOCX war im ZIP-Inhaltsvergleich unverändert; dessen zusätzliche Seite bleibt der nächste Schritt. Weiterhin 0/39 vollständig abgenommen.

### Modern: eigene Ränder jetzt auch im editierbaren DOCX bei drei Seiten

Die zusätzliche Seite entstand durch grössere native Zwischenräume, den 12-mm-Fusszeileneinzug und zusätzliche Word-Absätze im verschachtelten Tabellenrahmen einer einzelnen Referenz. Der normale Modern-Sidebar-Export übernimmt nun die Zwischenräume von Main für die Sidebar und die datierten Zeilen. Einzelne Referenzen benötigen keinen Tabellenrahmen mehr; gepaarte Referenzen bleiben gepaart. Die einfache Standard-Fusszeile bleibt editierbar und sitzt näher am Papierrand; eine individuell eingestellte Fusszeile behält ihren bisherigen Abstand. Schriftgrössen und Seitenränder werden beim Fix nicht herabgesetzt.

Geprüft im statisch gehosteten Paket: eigene Ränder 3 Seiten im Browser-PDF und neu 3 statt 4 im editierten Dateiformat DOCX (mit LibreOffice geöffnet). Letzte Stärken, Name und Nummer der Referenz und beide Schnupperlehren vollständig auf der Lebenslaufseite; Seite visuell geprüft. Standard-DOCX 3, langes DOCX 4 Seiten; alle 12 Stationen behalten Datum, Ort und Beschreibung auf derselben Seite. 10 Node-Tests grün. Das entspricht der bekannten Main-Seitenzahl für alle drei Beispiele, aber noch keiner vollständigen 2-mm-Abnahme. Nächster Schritt: dokumentübergreifender Positionsvergleich auf denselben Textankern und anschliessend die verbleibenden Web-/Export-Paritätslücken gezielt beheben. Microsoft Word Desktop weiterhin nicht geprüft; 0/39 vollständig abgenommen.

### Erster reproduzierbarer 2-mm-Positionsvergleich für Modern

Gleicher synthetischer Standard-Datensatz auf Standalone und dem unveränderten Main-Renderer (`edd62e18`). Gemessen wurde der Anfang von 24 fest vorgegebenen Textankern auf A4, mit maximal 2 mm Luftlinie. Web-Daten kommen aus sichtbaren Browser-Textfeldern, DOCX-Daten aus Textboxen der von LibreOffice gerenderten Datei. Fehlende oder mehrdeutige Anker bleiben im Nenner. Die Browser-PDFs wurden ebenfalls heruntergeladen, enthalten aber ein Rasterbild: Sie wurden hier **nicht** per OCR bewertet. Der Vergleich ist eine Diagnose und kein Ersatz für die vollständige Abnahme.

| Vergleich | Innerhalb 2 mm | Eindeutig gefunden |
| --- | ---: | ---: |
| Main Web ↔ Standalone Web | 12/24 | 23/24 |
| Main DOCX ↔ Standalone DOCX | 1/24 | 23/24 |
| Standalone Web ↔ Standalone DOCX | 0/24 | 23/24 |

Die gleiche Seitenzahl verdeckt noch sichtbare Abstände: Die geprüften Titelblatt-/Briefanker treffen in der Web-Ansicht 11/11. Im Lebenslauf summiert sich der Abstand bis zur letzten Referenz auf rund 39 mm. Im DOCX sitzt die Briefanschrift rund 41 mm tiefer als auf Main und der Kontaktblock auf dem Titelblatt rund 38 mm höher. Nächster Schritt: die DOCX-Briefanschrift zuerst an die bereits passende Web-Geometrie anbinden, danach Titelblatt und Lebenslauf. Abnahme weiterhin 0/39.

```sh
node scripts/standalone/report-main-pagination.mjs /tmp/main.docx /tmp/main.pdf standard /tmp/main-web.json
node scripts/standalone/report-static-pagination.mjs http://127.0.0.1:8000/bo/ /tmp/static standard /tmp/static-web.json
mkdir -p /tmp/writer
soffice --headless --convert-to pdf --outdir /tmp/writer /tmp/main.docx /tmp/static.docx
python scripts/standalone/measure-modern-anchors.py /tmp/main-web.json /tmp/static-web.json /tmp/writer/main.pdf /tmp/writer/static.pdf /tmp/modern-anchors.json
```

### Modern-Anschreiben: Briefanschrift im nativen DOCX angeglichen

Bei einem einfachen Modern-Anschreiben mit Kontaktkopf übernimmt der native Export nun den Seitenbeginn aus derselben Geometrie wie die Web-Ansicht. Der Kontaktkopf reserviert den Platz bereits; der alte zusätzliche Empfänger-Einzug fällt dort weg. Die Main-Komposition für den einfachen Brief setzt die Zeilenabstände und den mitwachsenden Empfängerblock. Text und Felder bleiben editierbar. Rich Text, eigene Typografie, freie Bilder oder abweichende Kopfeinstellungen behalten den bisherigen Exportweg.

Gleicher Standard-Datensatz nachgemessen (in LibreOffice): Die Adresse ist statt rund 41 mm noch 0,88 mm von Main entfernt. Alle 6 Briefanker liegen sowohl gegen Main-DOCX als auch innerhalb Standalone Web ↔ DOCX im 2-mm-Fenster (max. 1,67 mm bzw. 0,44 mm). Den Test sichert neu `--require-letter-parity`. Das gesamte kleine Stichprobenpanel verbessert sich im Vergleich DOCX ↔ Main von 1/24 auf 7/24; Standalone Web ↔ DOCX von 0/24 auf 6/24. Standard, eigene CV-Ränder und langer CV behalten 3/3/4 Seiten; Variante ohne Kontaktkopf und jene mit Cabin blieben exportierbar. Briefseite visuell geprüft, zehn Node-Tests grün. Raster-PDF, Microsoft Word Desktop und alle übrigen Anker sind nicht damit abgenommen. Nächstes Ziel: der tiefe Kontakt-/Beilagenblock des Main-Titelblatts im Standalone-DOCX. Weiterhin 0/39 vollständig abgenommen.

### Modern-Titelblatt im editierbaren DOCX näher an Main

Bei unterstützter Schrift und normalem Modern-Titelblatt misst der Browser die gespeicherten Blöcke frisch und verwendet die editierbaren Rahmen samt Lehrbeginn-Pille aus dem Main-Export. Kontakt und Beilagen verwenden dadurch ihre vorgesehenen A4-Koordinaten statt des älteren linearen Word-Aufbaus. Keine externen Font-Anfragen; nicht unterstützte Schriften oder freie Elemente behalten den bisherigen Word-Export. Ausgeblendete Beilagen und Empfängerangaben bleiben ausgeblendet.

Standardfall, gegen Main-DOCX in LibreOffice: Kontakt 0,93 statt rund 38 mm Abweichung, «Zeugnis» 1,06 statt rund 37 mm. Alle fünf Titelblattanker liegen jetzt innerhalb 2 mm zu Main (max. 1,88); mit den sechs Briefankern sind es 11/24 im gesamten Test. Standalone Web ↔ DOCX liegt bei 10/24. Die Berufszeile hat dort noch 2,49 mm Abweichung. `--require-cover-main-parity` sichert den Vergleich mit Main-DOCX, `--require-letter-parity` den bisherigen Brief-Fix. Sechs Browser-/LibreOffice-Testdossiers und zehn Node-Tests bestanden; Titelblatt visuell geprüft. Seitenzahl der drei Standardfälle bleibt 3/3/4. Nächster Schritt: vertikale Abstände im Modern-Lebenslauf und Datumsspalte nachziehen. Kein Raster-PDF-Textvergleich, kein Microsoft Word Desktop; 0/39 vollständig abgenommen.

### Modern-Lebenslauf: Browser-Abstände an Main angeglichen

Die Hauptspalte übernimmt jetzt den 90%-Zeilenrhythmus des Modern-Renderers auf Main, ohne Papier, Spalten oder gespeicherte Ränder zu skalieren. Titel, Name, Datumsspalte, Familie und Referenzen verwenden eigene Schrift- und Abstandsrollen. Die Sidebar übernimmt die kompakteren Rubriken-, Sprach- und Listenzwischenräume. Die PDF-Erstellung verwendet dieselben Seitenblöcke; der native DOCX-Export wurde nicht verändert.

Im festen 24-Anker-Test verbessert sich Main Web ↔ Standalone Web von 12/24 auf 23/24. Alle zwölf eindeutig zugeordneten CV-Anker liegen im 2-mm-Fenster; «Primarschule» kommt mehrfach vor und bleibt als mehrdeutig im Nenner. Letzte Referenznummer statt rund 39 mm noch 0,09 mm versetzt. Der Regressionstest `--require-cv-main-web-parity` sichert diese Stichprobe. In drei statisch gehosteten Testdossiers behält PDF die 3/3/4 Seiten (Standard/eigene Ränder/lang), mit vollständigen Einträgen; Standard-CV im PDF visuell geprüft. Drei DOCX-Seitentests in LibreOffice und zehn Node-Tests bestanden. Main DOCX ↔ Standalone DOCX bleibt bei 11/24. Nächster Schritt: dieselben CV-Anker im editierbaren Export angleichen. Keine vollständige Raster-PDF-Positionsmessung oder Word-Desktop-Abnahme; 0/39 vollständig abgenommen.

### Modern-DOCX: Hauptspalte und Datumsschiene im 2-mm-Fenster

Der normale Modern-Sans-Lebenslauf übernimmt jetzt im editierbaren Export die Schriftrollen und den 90%-Zeilenrhythmus aus der Main-Hauptspalte. Die Datumsschiene ist physisch 24,3 mm inklusive Abstand, ohne zusätzliches Word-Zellpolster. Die kurzen Datumszeilen bleiben zusammen; Schriftzeilen können weiterhin wachsen. Standardfoto, Kontakt und Sidebar erhalten eigene Schriftrollen. Abweichende Schrifteinstellungen und freie Layouts verbleiben auf dem bisherigen Pfad.

Im 24-Anker-Test gegen Main-DOCX jetzt **20/24** statt 11/24 innerhalb 2 mm: alle acht eindeutigen Anker der Hauptspalte plus Geburtsdatum. Die Datumsschiene trifft die drei eindeutigen Eintragstitel horizontal; die letzte Referenznummer liegt 0,57 mm neben Main-DOCX statt rund 35 mm. Standalone Web ↔ DOCX: 14/24 statt 10/24. Main Web ↔ Main DOCX wurde neu als Kontrollvergleich aufgenommen und erreicht selbst nur 12/24; bei «Arbeitet gern im Team» liegen die beiden Main-Wege rund 11 mm auseinander. Eine einzige Standalone-Position kann nicht gleichzeitig im 2-mm-Fenster zu beiden liegen. Deshalb den Sidebar-Befund getrennt behandeln statt die Web-Ansicht weg von ihrer Main-Referenz zu verschieben.

Neuer Prüf-Schalter: `--require-cv-main-docx-main-column`. Fünf DOCX-Testvarianten in LibreOffice und zehn Node-Tests bestanden; Standard-CV visuell geprüft. Seitenzahlen für Standard, eigene Ränder und lange Variante bleiben 3/3/4. Nächster Schritt: tatsächlichen Browser-PDF-Export mit sichtbaren Ankern verifizieren, danach verbleibende Funktionslücken (u. a. mehrseitige Web-Ansicht und Editieren) priorisieren. Microsoft Word Desktop nicht geprüft, 0/39 vollständig abgenommen.

### Modern: tatsächlichen Browser-PDF-Download ohne OCR vermessen

Für das gleiche Standarddossier prüft der Test jetzt die sichtbaren Textausschnitte im tatsächlich heruntergeladenen PDF. Ein Browser-Screenshot liefert die Vergleichsausschnitte, die PDF-Seite wird davon unabhängig gerendert. Der Test sucht die Textausschnitte in einem begrenzten Umfeld auf derselben A4-Seite und misst die Verschiebung. Unsichere Treffer zählen nicht als bestanden. Die Bildsuche dient nur zur Positionsbestimmung und bewertet keine Buchstabenkanten als Layoutfehler. Kontrollfälle mit positiven und negativen Beispielen prüfen unter anderem Verschiebung, unsichtbaren Inhalt und doppelte Treffer.

| Vergleich für das Standarddossier | Innerhalb 2 mm |
| --- | ---: |
| Standalone Web ↔ Standalone PDF | 23/24 |
| Main PDF ↔ Standalone PDF | 23/24 |
| Main DOCX ↔ Standalone DOCX (LibreOffice) | 20/24 |
| Standalone PDF ↔ Standalone DOCX (LibreOffice) | 14/24 |

«Primarschule» bleibt bei allen Vergleichen mehrdeutig. Im eigenen Web↔PDF-Vergleich lag die grösste gemessene Abweichung bei 0,34 mm. Der separat bei 390 px ausgelöste Download erreichte ebenfalls 23/24 gegen den Desktop-Web-Referenzstand. Die gerenderten Downloads sind dabei nicht pixelgleich. Noch keine vollständige Template-/Word-Abnahme (0/39); nächster Schritt: PDFs und Web-Ansicht bei mehrseitigen Lebensläufen angleichen, dann den Editor von der bestehenden JSON-Kopie zum vollständigen Dossier-Workflow ausbauen.

```sh
node scripts/standalone/report-main-pagination.mjs /tmp/main.docx /tmp/main.pdf standard /tmp/main-web.json /tmp/main-shot
node scripts/standalone/report-static-pagination.mjs http://127.0.0.1:8000/bo/ /tmp/static standard /tmp/static-web.json /tmp/static-shot
python scripts/standalone/measure-modern-raster.py /tmp/main-web.json /tmp/main-shot /tmp/main.pdf /tmp/main-raster.json
python scripts/standalone/measure-modern-raster.py /tmp/static-web.json /tmp/static-shot /tmp/static.pdf /tmp/static-raster.json
# Nach derselben LibreOffice-Konvertierung wie oben:
python scripts/standalone/measure-modern-anchors.py /tmp/main-web.json /tmp/static-web.json /tmp/writer/main.pdf /tmp/writer/static.pdf /tmp/modern-full.json --main-raster /tmp/main-raster.json --standalone-raster /tmp/static-raster.json --require-standalone-web-pdf-parity
```

### Mehrseitiger Modern-Lebenslauf auch in der Web-Ansicht

Web-Ansicht und direkter PDF-Download verwenden jetzt dieselbe A4-Seiteneinteilung. Die beiden CV-Spalten fliessen unabhängig; ein ganzer Eintrag wechselt auf die nächste Seite, und eine Rubriküberschrift bleibt beim ersten Eintrag. Die Einteilung wird mit festem A4-Satzspiegel berechnet, nicht aus der Breite des Handys geraten. Sie wird nach Änderungen neu bestimmt. Passt ein einzelner Block nicht auf eine Seite, warnt die Web-Ansicht und zeigt weiterhin den vollständigen Inhalt. Der native DOCX-Export bleibt unverändert.

Getestet: 12 Praxisstationen und alle Rubriken bleiben in derselben Reihenfolge; zwei sichtbare CV-Seiten und vier PDF-Seiten bei 390 und 1280 px. Die letzte Seite des direkten PDFs mit den letzten Praktika und Referenzen visuell geprüft. Auch der Chrome-Druck ergibt vier Seiten; die letzte Praxisstation ist als Text extrahierbar. Nach zwei raschen Änderungen bleibt nur der aktuelle Name sichtbar. Der Test mit einem überlangen Eintrag zeigt den vollständigen Text samt Warnung. Standard/eigene CV-Ränder behalten je drei Seiten. Drei DOCX-Seitentests in LibreOffice und zehn Node-Tests grün.

Noch offen: Web-Seitenwechsel für lange Anschreiben, kompletter Editor einschliesslich Neu-Erstellung, weitere Vorlagen und Microsoft Word Desktop. Nächster Schritt: Modern ohne bestehende JSON-Datei anlegen und als JSON/PDF/DOCX speichern. 0/39 vollständig abgenommen.

```sh
node scripts/standalone/test-visible-cv-pages.mjs http://127.0.0.1:8000/bo/ /tmp/modern-print.pdf
```

### Modern ohne bestehende JSON-Datei starten

«Neues Dossier» öffnet einen leeren Modern-Entwurf mit drei Dokumentteilen im bestehenden v1-Format. Es werden keine Beispieldaten übernommen. Die Formularfelder für Adresse, Kontakt, Lehrbeginn und die wesentlichen Briefteile sind direkt bearbeitbar. Ein bereits offener Entwurf wird erst nach ausdrücklicher Bestätigung ersetzt; derselbe Dialog bietet vorher den JSON-Download an. Abbrechen und Esc lassen den bisherigen Stand unverändert.

Auf 390 px von Anfang bis Ende geprüft: neuen Entwurf angelegt, ausgefüllt und nach Neuladen wiederhergestellt, JSON/PDF/DOCX ohne externe Anfragen exportiert. Der unveränderte Main-Parser akzeptiert den JSON-Export und übernimmt seine Daten für alle drei Dokumentteile unverändert. PDF und in LibreOffice geöffnetes DOCX haben je drei Seiten; die DOCX-Seiten wurden visuell geprüft. Elf Node-Tests und der bestehende Import/PDF-Test sind grün.

Nächster Schritt: Schule, Praktika, Sprachen, Stärken und Referenzen im Editor hinzufügen, bearbeiten und löschen können. Foto-Upload, komplette Gestaltung, lange Briefansicht und weitere Vorlagen sind ebenfalls offen. Weiterhin 0/39 vollständig abgenommen.

```sh
node scripts/standalone/test-new-modern-dossier.mjs http://127.0.0.1:8000/bo/ /tmp/modern-neu
```

### Lebenslauf: Einträge im Browser bearbeiten

- Schulbildung, Praktika, Sprachen, Hobbys, Stärken und Referenzen lassen sich ohne JSON-Vorlage erfassen, bearbeiten, verschieben und entfernen. Änderungen werden lokal gespeichert. Strukturierte IDs und unbekannte Felder bleiben erhalten; ältere positionsbasierte Hobbys-/Stärken-IDs wandern mit ihren Zeilen.
- Geprüft: 12 Komponententests und 390-px-Browsertest (alle sechs Rubriken, Verschieben/Entfernen, Reload, JSON, Web-Ansicht, PDF/DOCX-Download ohne externe Requests). PDF und in LibreOffice geöffnete DOCX je drei Seiten; alle sechs Testeinträge sind im nativen DOCX enthalten. Word Desktop und volle Vorlagen-Abnahme bleiben offen (0/39).
- Als Nächstes lokale Fotoauswahl ohne Versand mit Vorschau, gespeichertem JSON und Export prüfen.

### Bewerbungsfotos lokal wählen, ersetzen und entfernen

- Titelblatt und Lebenslauf bekommen je eine eigene Fotoauswahl (JPG, PNG, WebP, bis 20 MB). Der Browser verkleinert grosse Bilder auf maximal 1’200 Pixel Kantenlänge und speichert ein JPEG ohne Metadaten. Ein nicht lesbares Bild ersetzt nichts. Kein Upload.
- Geprüft: 12 Tests sowie 390-px-Browsertest mit zwei verschiedenen synthetischen Fotos, Fehlerversuch, Browser-Neuladen, JSON und unabhängigem Entfernen des CV-Fotos. Beide Fotos wurden auf der richtigen Seite im gerenderten PDF und im aus LibreOffice gerenderten DOCX nachgewiesen. Beide Dossiers hatten drei Seiten; keine externen Requests. Word Desktop und vollständige Vorlagenabnahme weiterhin offen (0/39).
- Nächster Schritt: mehrseitige Motivationsschreiben in der Web-Ansicht und im PDF konsistent umbrechen.

### Lange Modern-Motivationsschreiben in Web und PDF

- Die Web-Ansicht und der Direktdownload verwenden dieselbe A4-Einteilung für Modern-Briefe ohne Inlinebilder. Ganze Absätze bleiben zusammen, Empfänger und Betreff erscheinen nur auf der ersten Seite, Gruss und Unterschrift zusammen mit dem letzten Absatz. Beilagen im Fuss erscheinen nur auf der letzten Seite.
- Geprüft am 390-px-Viewport: 40 Testabsätze genau einmal über drei Briefseiten; Standard-Direktdownload drei Dossierseiten, langer Direktdownload und Browser-Druck je fünf. Im Browser-Druck waren alle 40 Absätze als Text vorhanden. Der Test benutzt jetzt gültige Main-JSON-Briefdaten (vorher setzte der Überlauftest einen nicht vorgesehenen bodyMode). 12 Unit-Tests grün, keine externen Requests.
- Sehr grosse Einzelabsätze sowie überlange Briefe mit Inlinebildern behalten ihren Inhalt in der Web-Ansicht, aber der Direktdownload warnt statt Zeilen abzuschneiden. Grenze weiterhin fünf Seiten pro Dokument. Noch keine Abnahme der langen DOCX-Briefe, keine Word-Desktop-Prüfung, 0/39 Vorlagen vollständig abgenommen. Als Nächstes denselben langen Brief im nativen DOCX prüfen.

### Langer Modern-Brief: DOCX-Vergleich

Der 390-px-Browsertest lädt nun auch die native DOCX desselben 40-Absatz-Dossiers herunter. Als reproduzierbarer zweiter Schritt: DOCX in LibreOffice als PDF rendern, dann `python scripts/standalone/check-long-letter-exports.py <Browser-Druck.pdf> <gerendertes DOCX.pdf>`. Beide Ausgaben haben fünf Dossierseiten, davon drei Briefseiten. Alle 40 Absätze sind in richtiger Reihenfolge vollständig vorhanden, Begrüssung und Grussformel jeweils genau einmal. Der direkte PDF-Export hat ebenfalls fünf Seiten.

Die genauen Umbrüche unterscheiden sich: Web/PDF nach Absatz 15 und 36, Writer nach 13 und 32. Web zeigt wie der Editor Titelblatt/Lebenslauf/Brief; die beiden Direktdownloads folgen Main mit Titelblatt/Brief/Lebenslauf. Kein Grund, für den Test Leer- oder Zwangsumbrüche in den editierbaren Export einzubauen. Nächster Schritt: vertikale Abstände und effektive Inhaltsfläche pro Seite vergleichen, ohne den kurzen Brief zu verschieben. 12 Unit-Tests grün; Microsoft Word und die vollständige Abnahme (0/39) stehen aus.

### Modern-Brief: nativen Seitenumbruch angeglichen

Der DOCX-Export platzierte die kurze, editierbare Namenszeile im Standardfuss 12 mm über dem Rand und reservierte dadurch 26,7 mm. Nur beim unterstützten Modern-Brief mit unverändertem Kompaktfuss und einfacher Namenszeile sitzt sie jetzt näher am Rand. Eigene Fusstexte, Abstände, Typografie und Beilagen folgen weiter dem bestehenden Pfad.

Im 40-Absatz-Test enden die ersten beiden Briefseiten jetzt in Browser und LibreOffice-DOCX nach Absatz **15 und 36**. Alle 40 Absatzanfänge sind auf derselben relativen Briefseite und liegen innerhalb von 2 mm (maximal 1,50 mm, Textboxposition im Browser-Druck und LibreOffice-PDF; kein OCR). Das gesamte Testdossier hat weiterhin fünf Seiten, das neue Modern-Beispiel mit Fotos weiterhin drei. 12 Unit-Tests und beide Browsertests grün. Der Abgleich ist ein Teiltest, keine Vorlagenabnahme (0/39), Word Desktop ist offen. Als Nächstes den wiederverwendbaren Exportpfad für eine zweite Vorlage aufbauen.

### Zweite Vorlage: Citrus-Motivationsschreiben im gemischten Dossier

- Unterstützung wird je Dokument freigegeben. Modern bleibt für alle drei Teile verfügbar. Das Citrus-Motivationsschreiben verwendet seine eigenen gespeicherten Farben, Schrift und Geometrie; es erscheint erst mit seinem geladenen Renderer. Der Word-Export setzt bei einer unterstützten Mischung native Einzelmodelle zusammen. Modern-Titelblatt und -Lebenslauf behalten ihre gemessene Gestaltung und Zeilenabstände. Nicht unterstützte Dokumentvorlagen werden nicht still als Modern ausgegeben; der vollständige Direktdownload bleibt gesperrt.
- Geprüft bei 390 px: reines Modern-Dossier bleibt exportierbar, Modern-Titelblatt und -Lebenslauf plus Citrus-Brief exportieren PDF und editierbares DOCX, Orbit-Brief bleibt gesperrt. Gemischtes PDF und LibreOffice-DOCX je drei Seiten; Citrus-Betreff im DOCX auf Seite zwei, Lebenslauf auf Seite drei. Keine externen Requests. Modern-Langbrief weiterhin 40/40 innerhalb 2 mm.
- Citrus ist erst für den Brief portiert, noch ohne visuelle 2-mm-Abnahme. 0/39 Vorlagen vollständig abgenommen. Als Nächstes Citrus-Titelblatt und anschliessend Lebenslauf getrennt hinzufügen.
- Vor einer Hosting-Migration zusätzlich den lokalen Wechsel von `/bo-test/` nach `/bo/` mit zwei lokalen Fotos, JSON-Export/-Import und beiden Downloadformaten prüfen. Die Entwürfe sind absichtlich nach Browser-Adresse und Pfad getrennt. Auf einem später autorisierten Testhost das gepackte Ergebnis verwenden und JS-Content-Type aller drei `.mjs`-Einstiegspunkte separat prüfen; kein Deployment in diesem Branch.

### Citrus-Titelblatt im gemischten Dossier

- Das Citrus-Titelblatt verwendet im Browser die Originalpositionen und gespeicherten Farben, einschliesslich 155°-Verlauf und der originalen abgerundeten Karte. Papiergrafik und Texte erscheinen auch im PDF-Direktdownload. Für DOCX wird das native Citrus-Einzelmodell mit dem Citrus-Brief und dem bereits portierten Modern-Lebenslauf verbunden.
- Geprüft: die Mischung mit eigener Citrus-Palette bei 390 px, drei Seiten im PDF und im editierbaren DOCX (in LibreOffice gerendert), Reihenfolge Titelblatt/Brief/Lebenslauf, keine externen Requests. Modern-Standard und langer PDF-Brief exportieren weiterhin; 12 Unit-Tests grün.
- **Noch keine optische Abnahme:** Der native Citrus-Titelblatt-Export fällt bei der Testdatei auf das editierbare Flusslayout zurück, weil die gemessene Kopfzeile den Sicherheitsbereich der gerundeten Kartenkante schneidet. Dadurch stehen insbesondere Titel und Kontakt im DOCX deutlich höher, und das Initialenfeld fehlt. Als Nächstes diese Abweichung gegen Main prüfen und den nativen Citrus-Titelblattpfad angleichen; danach Citrus-Lebenslauf. 0/39 vollständig abgenommen, Word Desktop nicht geprüft.

### Citrus-Titelblatt: native Positionen statt Flusslayout

Der native Export misst Citrus-Anker und Textbreiten wie Main. Für die Titelblattkarte wird der echte gerundete Kartenrand geprüft statt eines kleineren Rechtecks. Text, der über den Rand reicht, bleibt ausgeschlossen. Der gemischte Testexport behält drei Seiten und das editierbare Initialenfeld.

Beispiel bei 390 px, Browser-Druck gegen LibreOffice: vertikale Abweichung des Titels von 84,31 auf 1,34 mm und der Adresse von 81,72 auf 0,41 mm verbessert. Titel, Adresse, erste Beilage und Initialen sind vertikal innerhalb 2 mm. Das ist **keine 2D-Abnahme**: Die Textkante des Titels liegt noch 3,34 mm vom Web-Anker entfernt (Typografie/Textbreite). Reproduzierbar mit `check-citrus-cover-exports.py` und `test-package-docx.mjs`; 12 Unit-Tests und der 390-px-Pakettest bestanden. Word Desktop noch offen. Nächstes: Citrus-Lebenslauf portieren und danach den vollständigen 2D-Abgleich durchführen. 0/39 vollständig abgenommen.

### Citrus Classic: alle drei Dokumente exportierbar

Die statische App zeigt den klassischen Citrus-Lebenslauf mit eigener warmer Fläche, Foto, Kontakt und einer Lesespalte. Rubriken sind standardmässig linksbündig und ohne Pille; gespeicherte Rubrikoptionen bleiben erhalten. Automatische Web-Seiteneinteilung und PDF benutzen dieselben ungeteilten Zeilen und die eigene ruhige Folgeseite. DOCX exportiert ein separates natives Citrus-Lebenslaufmodell, ohne den unterstützten Citrus-Titelblattpfad zu verlieren. Für andere Citrus-CV-Aufbauten und freie Elemente bleibt der vollständige Export bewusst gesperrt.

Geprüft bei 390 px: komplett Citrus mit Titelblatt, Brief und zweiseitigem CV (vier Dossierseiten im Direkt-PDF und in LibreOffice); Referenz und beide Praktika im gerenderten, editierbaren DOCX. Foto, Lesefläche, Folgeblatt und vollständiger Inhalt im Direkt-PDF visuell geprüft. Modern und gemischte Varianten blieben exportierbar; zwölf Modultests grün, keine externen Requests. **Noch keine Abnahme (0/39):** unterschiedliche Umbrüche trotz gleicher Seitenzahl. Im Test beginnen die Sprachen in Word/LibreOffice auf CV-Seite 2, im Web/PDF noch auf Seite 1. Als Nächstes Citrus-Abschnittsverteilung und Positionsvergleich gegen Main, nicht nur die Seitenzahl. Word Desktop ungetestet.

### Citrus Classic: Referenzvergleich und einseitiger Web-Lebenslauf

Die identische Citrus-Testdatei läuft jetzt auch im unveränderten Main-Checkout `edd62e18933c26670f22901b2b19057d7240ae53`. Dort hat das Dossier **3 Seiten in Web/PDF und 4 im in LibreOffice gerenderten DOCX**. Nicht den Web-Umbruch künstlich an die vier Seiten des DOCX anpassen: Der erste Standalone-Lebenslauf war gegenüber Main bereits eine Seite zu lang.

In der statischen Web-Ansicht wurden Original-Fotobreite, Datenspalte, kompakte Kopfzone, horizontale Sprachzeilen und Listenabstände nachgezogen. Direkter PDF-Export jetzt 3 statt 4 Seiten wie Main, alle Referenzen auf CV-Seite 1; DOCX bleibt editierbar und bei vier Seiten. Von 13 festen DOM-Textankern gegenüber Main **2/13 innerhalb 2 mm statt 0/13** (eine doppelte Primarschule bleibt unverrechnet); der Abstand der Referenzzeilen innerhalb der nun passenden Seite beträgt noch rund 14 mm. Das ist ein Teiltest, keine Abnahme. Nächster Schritt: verbliebene Web-Abschnittsabstände und native DOCX-Datenspalte/Typografie getrennt prüfen.

Reproduzierbar: `report-main-pagination.mjs ... citrus <main-web.json>` im unveränderten Main-Checkout mit den QA-Skripten, `test-package-docx.mjs` auf dem statischen Paket, dann `compare-citrus-web-cv.py <main-web.json> <output-citrus-web.json>`. Keine Messung des gerasterten PDFs mit Textanker-Positionen oder Microsoft-Word-Prüfung. 0/39 vollständig abgenommen.

### Citrus Classic: Rubrik- und Zeilenrhythmus im Browser angeglichen

Statt fixer Seitenumbrüche verwenden die Citrus-Abschnitte jetzt den sichtbaren Rubrik- und Listenrhythmus aus Main. Gespeicherte Schriftgrössen und Rubrikabstände bleiben massgebend; Modern bleibt unverändert. Bei 390 px gegen den frisch gerenderten Main-Checkout: **12/13 statt 2/13 Anker innerhalb 2 mm**, bei den zwölf eindeutigen Ankern maximal **0,73 mm**. Der doppelt vorkommende Text «Primarschule» bleibt als nicht eindeutig gezählt. Positionsvergleich Web↔Web, kein OCR und keine PDF-/DOCX-Abnahme.

Standard-PDF weiterhin 3 Dossierseiten. Ein zweites Citrus-Beispiel mit 14 Praktika zeigt alle 14 genau einmal in der Web-Ansicht über mehrere CV-Seiten und exportiert als 4-seitiges Direkt-PDF. Der Pakettest (einschliesslich Modern und gemischtem Dossier) und 12 Modultests bestanden. Native DOCX-Datenspalte, Abschnittsverteilung und Formatabgleich sind der nächste Schritt; 0/39 vollständig abgenommen.

### Citrus Classic: editierbare Datenspalte im DOCX

Für Citrus Classic mit persönlichen Angaben am Anfang nutzt der Browser-DOCX-Export den bestehenden nativen Lesefluss mit zweiteiligen Datumszeilen und kompakten Tabellenübergängen. Die Daten stehen neben den zugehörigen Schul- und Praktikumstiteln, nicht mehr darüber. Bei umsortierten persönlichen Angaben bleibt der bisherige Exportweg erhalten. Keine Änderungen an Web, PDF oder Modern.

Der Standardfall bleibt in LibreOffice bei vier Dossierseiten; Geburtsdatum und Referenzen bleiben erhalten. `check-citrus-native-cv.py` prüft zwei Datum/Titel-Paare in den editierbaren DOCX-Tabellen und ihre sichtbare Anordnung anhand des aus LibreOffice exportierten PDFs. Erster Schultitel und Praktikumstitel rücken vertikal näher an die Web-Ansicht, horizontal bleibt eine Abweichung. Damit ist Citrus DOCX weder gegen Web abgenommen noch mit Microsoft Word geprüft. Nächster Schritt ist die native Kopfzone (Kontakt und Geburtsdatum an der Fotokante ausrichten), danach Abstände und Seitenverteilung erneut prüfen. 0/39 vollständig abgenommen.

### Citrus Classic: Kontakt am Fotostreifen im DOCX

In Citrus mit fliessendem erstem Personenblock reservieren native Kontakt- und Detailtabellen den Platz für das Foto genau wie die Textabsätze. Bei Foto links rückt die Tabelle nach rechts, bei Foto rechts endet sie vor dem Foto; alle Werte bleiben editierbar. Kein Eingriff ohne Foto oder bei umsortiertem Personenblock.

Im dokumentierten Standardfall in LibreOffice reduziert sich der horizontale Versatz zwischen CV-Titel und Geburtsdatum von **35,77 auf 1,24 mm**. Die Datumszeile bleibt auf gleicher Höhe und das Dossier bei vier Seiten. Gegen die Web-Ansicht liegt das Datum noch rund 13 mm zu weit rechts und 28 mm zu tief; das ist ein lokaler DOCX-Fix, keine formatübergreifende Abnahme. Der Guard in `check-citrus-native-cv.py` schlägt vor der Änderung fehl und besteht danach. Pakettest und zwölf Modultests grün, Web-Textanker vor/nach identisch. Rechts platziertes Foto und Microsoft Word wurden nicht separat geprüft. Nächster Schritt: Höhe und Ursprung der nativen Kopfzone aus der vorhandenen Citrus-Geometrie nachziehen vor der nächsten Seitenzählung. 0/39 vollständig abgenommen.

### Citrus Classic: native Kopfzone näher an die Web-Ansicht

Bei normal fliessendem Classic-Lebenslauf mit Kontakt-Header übernimmt das native DOCX die berechnete Körperposition der statischen A4-Fläche, soweit die native Word-Kopfzeile Platz lässt. Gespeicherte eigene Ränder und Folgeumbruch-Einstellungen behalten den bisherigen Pfad; der Header wird nicht verschoben und kein Text entfernt.

Im Standardbeispiel in LibreOffice rücken Titel, Geburtsdatum und erste Schulrubrik jeweils **15 mm nach oben**. Die Geburtsdatum-Zeile liegt bei 90,50 statt 105,52 mm ab Blattkante (Browser-Druck 77,28 mm). Die E-Mail-Adresse in der nativen Kopfzeile bleibt unverändert; zwischen ihrer Unterkante und dem Titel bleiben gut 21 mm. Vier Dossierseiten in LibreOffice, weiterhin editierbar; Web/PDF-Anker unverändert und zwölf Modultests grün. Die Regression schlägt im Vorher-Export fehl. Kein 2-mm-Pass gegen die Web-Ansicht und keine Word-Desktop-Prüfung. Nächstes: den verbleibenden Abstand durch Abgleich der nativen Kopf- und Fusszeile verringern, ohne die Sicherheitsreserve für längere Kontakte zu verlieren. 0/39 vollständig abgenommen.

### Citrus Classic: gestapelte Kontakt-Kopfzeile höher gesetzt

Der native Export richtet die gestapelte Kontakt-Kopfzeile ohne eigenen Versatz oder Zusatztext nach der vorhandenen Web-Bandhöhe aus. Schriftgrössen bleiben erhalten; die native Textreserve wird mit dem tatsächlichen Text und der verbleibenden Breite neu berechnet. Eigene Kopfposition, individuelle erste Kopfzeilen und abweichende Seitenränder bleiben vom Abgleich ausgenommen.

Im Standardfall rücken Kontaktzeilen, Titel und Geburtsdatum in LibreOffice um weitere **11 mm** nach oben. Geburtsdatum: 79,52 mm statt 90,50 mm, gegenüber 77,28 mm im Browser-Druck (vertikal noch 2,24 mm; horizontal noch rund 13 mm). Die letzte Kontaktzeile endet bei 35,90 mm, der Titel beginnt bei 57,16 mm. Vier Seiten und editierbare Inhalte bleiben; Web-Textanker unverändert, Pakettest und 12 Modultests bestanden. Die neue Prüfung der Kopfzeile scheitert vor der Änderung und ist danach grün. Als Nächstes Breite und linken Rand des nativen Citrus-Textbereichs angleichen, damit die Datumsspalte und die obere Textkante auch horizontal an die Web-Ansicht heranrücken; die separate Fusszone und Seitenzahl bleiben danach zu prüfen. Keine Word-Desktop-Abnahme, 0/39 vollständig abgenommen.

### Citrus Classic: gemeinsame horizontale Text- und Fotoränder

Citrus-DOCX ohne eigene Ränder übernimmt die linke und rechte Textkante der statischen A4-Fläche. Bei automatisch platziertem Foto benutzen Web und nativer Export dieselbe Breite und denselben horizontalen Abstand. Freigegebene Höhe und eigener Fotomodus werden nicht überschrieben; Tabellen und Bilder bleiben editierbar.

Im Standardfall hat der CV-Titel **0,07 mm**, die E-Mail-Adresse **0,04 mm** und das Geburtsdatum **1,30 mm** horizontalen Abstand zum Browser-Druck. Beim Geburtsdatum bleiben vertikal **2,24 mm** (kombiniert etwa 2,6 mm); «Schulbildung» liegt jetzt auf beiden Achsen zusammen innerhalb 2 mm. Der erste Schultitel ist noch rund 3,2 mm horizontal und 2,8 mm vertikal versetzt. Vier Seiten in Writer gegenüber drei im Browser-Druck; die Referenz steht weiterhin auf CV-Seite 2. Das ist keine Abnahme. Der Vergleich `check-citrus-native-cv.py … --web-print …` schlägt vorher fehl und besteht nachher. 12 Modultests und Pakettest grün, Web-Anker vor/nach identisch. Nächstes: die grosse Fussreserve in der Standard-CV mit kurzem kompaktem Fuss abgleichen und prüfen, ob die vollständige Referenz auf Seite 1 passt. Kein Word-Desktop-Test; 0/39 vollständig abgenommen.

### Citrus Classic: Standard-Dossier jetzt drei Seiten auch im DOCX

Bei einem kurzen, unveränderten kompakten Fuss mit einem Namenszug übernimmt das native Citrus-DOCX dessen Abstand vom Blattrand und die vorhandene Web-Textreserve. Der Fuss bleibt editierbar; längere oder individuelle Füsse und eigene Ränder sind ausgenommen.

Standard: **3 statt 4 Dossierseiten in LibreOffice**, nun wie Web und direktes PDF. Name, Funktion und Telefonnummer der Referenz stehen vollständig auf derselben CV-Seite und über der Fusszeile. Die Positionsprüfung für Titel, Kontakt und Schulrubrik besteht weiterhin. Langfall: **4 Seiten im DOCX und PDF**, alle **14/14** Praxisstationen und Referenz genau einmal im Writer-Ergebnis. Kein erzwungener Seitenumbruch, keine entfernten Inhalte. Der neue Standardseiten-Test schlägt auf dem vorherigen Commit fehl. Pakettest, 12 Modultests, Vergleich der unveränderten Web-Anker und Prüfung der Writer-Ausgaben bestanden. Das 2-mm-Ziel ist noch nicht vollständig erreicht (Referenzfunktion z. B. etwa 32 mm tiefer als im Browser-Druck); Microsoft Word nicht geprüft, 0/39 vollständig abgenommen. Nächster Schritt: alle eindeutigen Citrus-CV-Anker jetzt auf derselben Seite vermessen und die grössten systematischen Zeilenabstände statt einzelner Wörter korrigieren.

### Citrus Classic: nativer Zeilenrhythmus vermessen und korrigiert

`compare-cv-printed-anchors.py <citrus-print.pdf> <Writer-PDF> <citrus-web.json>` vergleicht 13 feste CV-Textstarts im Browser-Druck und in der aus dem DOCX gerenderten Writer-Datei. Nur eindeutige Treffer auf derselben CV-Seite zählen; «Primarschule» bleibt uneindeutig. Kein OCR- oder Pixeltest.

Die relativen Zeilenhöhen im Citrus-Standardlayout wurden getrennt für Datumszeilen, Rubriken, Sprachen, Listen und Referenzen angeglichen. Grössere Textzeilen bleiben flexibel, keine fixen Absatzhöhen und keine Änderung bei individuellen Schrift-/Abschnittsabständen. Vertikale Abweichung der Referenzrubrik **29,90 → 12,56 mm**, Telefonnummer dort **32,96 → 13,24 mm**. 2-mm-Zähler bleibt **1/13**, da die übrigen Abstände noch über der Schwelle liegen. «Familie» bleibt ~33 mm seitlich versetzt, Datentitel und Sprachwerte ~3,2 mm seitlich. Standard weiterhin drei Seiten, 14/14 Praktika auf vier Seiten im Langfall. Paket- und zwölf Modultests grün; Web-Anker unverändert. Nächstes: den verbleibenden Abschnittsursprung und die horizontale Datenspalte korrigieren. 0/39 vollständig abgenommen, kein Word-Desktop-Test.

### Citrus Classic: Datums- und Sprachspalten auf gemeinsamer Textkante

Die statische Web-Ansicht und der native DOCX-Export teilen dieselben A4-Masse für die Datums- und Sprachspalten. Nur die unveränderten nativen Standardzeilen werden angepasst; beide Spalten bleiben editierbar und können umbrechen. Die vier geprüften Titel und Sprachwerte sind seitlich von etwa **3,24 mm auf 0,05 mm** ans Web gerückt. Der Schultitel liegt damit auch insgesamt innerhalb 2 mm; der strenge Zähler steigt von **1/13 auf 2/13**. Grössere vertikale Abweichungen und der seitliche Versatz von «Familie» bleiben.

Pakettest, zwölf Modultests und Writer-Prüfung bestanden. Standard weiterhin drei Seiten; Langfall weiterhin vier Seiten mit 14/14 Praxisstationen. Microsoft Word Desktop nicht geprüft. **0/39 vollständig abgenommen.** Nächstes: den Beginn des Familienabschnitts aus der Fotorandzone lösen, ohne die folgenden Rubriken zu verschieben; danach die vertikale Abweichung der Listen und Referenzen eingrenzen.

### Citrus Classic: Familienrubrik sitzt unter dem Foto

Bei unveränderter kompakter CV-Eröffnung mit automatisch platziertem linken Foto und «Familie» als erster Rubrik wird der vertikale Umflussabstand in den Rubrikabstand verschoben. Der echte Fotoumfluss bleibt erhalten. Relative Zeilenhöhe statt fixer Boxen hält die Familienzeilen editierbar und kompensiert den zusätzlichen Rubrikabstand. Andere Fotooptionen und eigene Textabstände sind ausgenommen.

«Familie» liegt jetzt **0,12 statt 33,49 mm** vom Web-Textstart entfernt und unterhalb des Fotos. «Schulbildung» und «Sekundarschule» bleiben innerhalb 2 mm. Insgesamt **3/13** feste Anker innerhalb 2 mm (vorher 2/13). Neuer Positionstest scheitert vor dem Fix und besteht danach. Standard und Langfall weiterhin 3/4 Seiten, alle 14 Praktika erhalten; Web-Anker unverändert, Pakettest und 12 Modultests grün. Weiter offen: wiederholte vertikale Abstände in Praxis, Sprachen, Listen und Referenzen, dann Briefvergleich. Kein Word-Desktop-Test; **0/39 vollständig abgenommen**.

### Citrus Classic: weniger kumulierter Abstand in nativen Standardzeilen

Der Standard-Export nutzt kürzere Absatzabstände bei datierten Einträgen, Sprachen, Listen und zwischen regulären Rubriken. Datierte Zeilen bleiben mit einfacher relativer Zeilenhöhe editierbar und können umbrechen; individuelle Schriften, Abschnittsabstände und Seitenränder werden nicht überschrieben.

«Schnupperlehre Mediamatik» liegt neu **0,84 mm** und «Muttersprache» **1,39 mm** vom Textstart im Browser-Druck entfernt. Die Referenzrubrik rückt von **12,53 auf 3,94 mm**. Strenger CV-Zähler nun **5/13** innerhalb 2 mm (vorher 3/13). Familie und Schulrubrik bleiben in der Toleranz. Standard- und Langdossier in Writer weiterhin 3/4 Seiten mit 14/14 Praktika im Langfall. Pakettest, zwölf Modultests und die strengere Positionsprüfung grün. Weiter offen: Kontakt, Listen und Referenzzeilen, der Briefvergleich und Word Desktop. **0/39 vollständig abgenommen.**

### Citrus: Anschrift im Motivationsschreiben auf Web-Höhe

Beim Citrus-Brief mit integriertem Kontaktheader nutzt die native Ausgabe den aufgelösten Web-Textbeginn statt die Kontaktzone und den Empfängerabstand doppelt einzurechnen. Ein kompakter oberer Einzug hilft beim gestapelten Kontaktheader. Der Export bleibt beim bisherigen adaptiven Layout, wenn der Header zu viel Platz braucht oder eigene Abstände, Seitenränder oder freie Elemente vorliegen.

«Industriestrasse 8» liegt jetzt **1,11 statt 42,59 mm** von der Position im Browser-Druck entfernt. `compare-citrus-letter.py <Browser-Druck.pdf> <Writer-PDF> --verify-opening` misst sechs feste Textstarts; der neue Abstands- und Header-Test besteht für Citrus und für Citrus-Brief mit Modern-CV, schlägt aber auf der Basis vor dem Fix fehl. **1/6 bei 2 mm**, die übrigen Briefanker liegen noch 3,59–9,93 mm entfernt. CV-Paket- und Langtest sowie zwölf Modultests bestanden; CV-Web-Anker unverändert. Nächstes: Empfängerblock, Betreff und Beginn des Brieftexts angleichen. Kein Word-Desktop-Test, **0/39 vollständig abgenommen**.

### Citrus: Standard-Motivationsschreiben erreicht 6/6 Messpunkte

Für den einfachen Citrus-Brief mit integrierter Kontaktzeile verwendet der Standalone-Export jetzt dieselben Abstandsregeln wie die Web-Ansicht: mitwachsender Empfängerblock, Abstände für Datum, Betreff und Anrede sowie editierbarer Textfluss. Das ist ausschliesslich im Standalone-Aufruf aktiviert; Rich Text, eigene Typografie und sonstige nicht abgedeckte Varianten bleiben beim bisherigen nativen Export.

`compare-citrus-letter.py … --verify-flow` besteht für das vollständige Citrus-Dossier und die Kombination Citrus-Brief/Modern-CV: **6/6 statt 1/6** feste Brief-Textstarts innerhalb 2 mm, grösste Differenz **0,32 mm**. Standarddossier weiterhin drei Seiten; der lange CV bleibt bei vier Dossierseiten und enthält 14/14 Praktika. Pakettest, LibreOffice-Prüfung und zwölf Modultests grün. Das ist keine Abnahme des ganzen Dossiers: langer Citrus-Brief, Word Desktop und die übrigen Citrus-CV-Abstände sind noch offen. **0/39 vollständig abgenommen.**

### Citrus: langer Brief mit identischem Seitenumbruch

Der kompakte native Citrus-Namensfooter verwendet den Web-Seitenrand statt des alten doppelten Fussabstands. Der Name bleibt editierbar und sichtbar. Die Änderung ist auf den Standalone-Citrus-Standard mit einem passenden, einzeiligen Footer begrenzt; überschriebenen Footer-Abstand, Footer-Höhe und Layoutvarianten behält der native Fallback bei.

Regression: `test-package-pdf.mjs <URL> <PDF> citrus`, danach `check-long-letter-exports.py <Browser-Druck.pdf> <Writer-PDF> --citrus`. Das lange Dossier hat in beiden Formaten fünf Seiten. Der dreiseitige Brief verteilt seine 40 Absätze jetzt gleich (1–15, 16–36, 37–40), zuvor begann der native Umbruch schon nach Absatz 13. **40/40** Absatzstarts innerhalb 2 mm, maximal **1,50 mm**. Kompakter Namensfooter auf allen drei Briefseiten ohne Überlappung sichtbar. Der direkte PDF-Download hat ebenfalls fünf Seiten; die Textpositionen wurden mit dem Browser-Druck verglichen. Standard- und Mischbrief weiterhin 6/6, Modern-Langbrief weiterhin 40/40; Paket-, Citrus-CV- und zwölf Modultests bestanden. **0/39 vollständig abgenommen**; als Nächstes Citrus-Lebenslauf und Titelblatt gegen die Referenzen abschliessen, Word Desktop weiterhin offen.

### Citrus: Standard-CV bei 12/13 Positionsmesspunkten

Im nativen Standalone-CV folgen Sprachen, Hobby-/Stärkenlisten und Referenzen dem engeren Web-Rhythmus. Der Abstand nach der Praktika-Rubrik ist leicht reduziert. Die Zeilen bleiben mitwachsend, und eigene Schriftgrössen und Abstände bleiben ausserhalb der Anpassung.

**12/13 statt 6/13** eindeutige CV-Textstarts innerhalb 2 mm gegenüber Browser-Druck (derselbe Messsatz vor und nach dem Fix; «Primarschule Hubersdorf» ersetzt den doppelten Treffer «Primarschule»). «Referenzen» liegt neu **0,96 statt 3,94 mm** daneben. Nur «Geburtsdatum» liegt in diesem Messsatz noch ausserhalb (**2,59 mm**); die Kopfzeile, der Titelbereich und das Titelblatt benötigen separate Abnahme. Der strenge Vergleich besteht mit dem neuen DOCX und scheitert mit der Basis. Browser-Druck behält dieselbe Textgeometrie, Standard- und Langdossier weiterhin 3/4 Seiten, mit 14/14 Praktika im Langfall. Standard-/Mischbrief weiterhin je 6/6, Pakettest und zwölf Modultests bestanden. **0/39 vollständig abgenommen**, kein Word-Desktop-Test.

### Citrus: Titelblatt bei 4/4 Positionsmesspunkten

Der einzeilige, mittig gesetzte Berufstitel im nativen Citrus-Titelblatt übernimmt die engere gespeicherte Laufweite des Browser-Titelblatts statt der breiteren Word-Rollenvorgabe. Die Änderung gilt nur für die vermessene native Einzeile auf dem Standalone-Branch; mehrzeilige Titel behalten den vorhandenen Umbruch. Der Titel bleibt nativer, editierbarer Text.

`check-citrus-cover-exports.py` prüft neu den zweidimensionalen Abstand statt nur der Höhe und scheitert mit der alten Ausgabe: **4/4 statt 3/4** Messpunkte bei 2 mm, Titel **1,40 statt 3,34 mm**. Im vollständigen Citrus-Dossier und im Mischdossier jeweils bestätigt (Browser-Druck gegen in LibreOffice geöffnetes DOCX). Standardbrief 6/6, Standard-CV 12/13 und 14/14 Praktika im langen Dossier unverändert; Pakettest und zwölf Modultests bestanden. Noch offen: CV-Kopf und Geburtsdatum, längere Titelfälle und Word Desktop. **0/39 vollständig abgenommen.**

### Citrus: Geburtsdatum und Standard-CV-Positionstest

Das einzelne Geburtsdatum im Standard-CV steht im nativen Export näher beieinander und bündig zur Personenspalte. Die beiden Felder bleiben separat editierbar; die Beschriftung erhält etwas Reserve gegen unerwarteten Zeilenumbruch. Bei der normalen einzeiligen Namenszeile wandert ein Teil des Abstands von oberhalb der Geburtstagszeile nach unterhalb. Eigene Elementstile, Seitenränder, andere Detailkombinationen und manuell platzierte Porträts behalten ihr bestehendes Layout.

Der feste CV-Test steht neu bei **13/13 statt 12/13** (Browser-Druck gegen LibreOffice-DOCX, 2 mm). Das Label liegt bei **1,49 statt 2,59 mm**, der Datumswert bei **1,60 mm** und bleibt auf derselben Zeile. Der strengere Test prüft beide. Standard-/Lang-CV weiterhin eine/zwei Seiten mit allen 14 Langfall-Praktika; Standard-/Mischbrief weiterhin je 6/6, Titelblatt je 4/4. Pakettest und zwölf Modultests bestanden. Dies ist noch keine Vollabnahme: separater CV-Kopf, längere Titelvarianten, Main-Vergleich und Microsoft Word Desktop bleiben offen. **0/39 vollständig abgenommen**.

### Citrus: Kontakt-Kopfzeile im Lebenslauf

Die fünf nativen Kontaktabsätze im 32-mm-Standardkopf mit 14 pt bleiben editierbar und übernehmen eine engere, automatische Zeilenhöhe. Das gilt nur für kurze, gestapelte Standardfelder ohne Positions- oder Textanpassungen; die Reserve des CV-Haupttexts bleibt unverändert.

Der separate Kopfzeilentest misst zweidimensional nur innerhalb des Kontaktbands, damit gleichlautender Text im Hauptteil nicht als Treffer zählt. Der Standard-CV verbessert sich von **2/5 auf 5/5 innerhalb von 2 mm**; im langen CV bestehen beide Kopfzeilen (**10/10**). Grösster gemessener Abstand **0,37 statt 6,54 mm** im Standardfall (Browser-Druck gegen LibreOffice-DOCX). CV-Hauptteil inklusive Geburtsdatum weiter 13/13, alle 14 Praktika im Langfall, Titelblatt 4/4 und Brief 6/6 in Standard- und Mischdossier. Statischer Pakettest und zwölf Modultests bestanden. Die separate CV-Titel-/Namenszeile im Hauptteil, Vergleich mit Main und Word Desktop sind damit nicht abgenommen. **0/39 vollständig abgenommen.**

### Citrus: reproduzierbarer Vergleich mit Main

Das Standarddossier aus derselben gespeicherten Testdatei wurde auf Standalone und dem unveränderten Main-Stand `edd62e18933c26670f22901b2b19057d7240ae53` gerendert. Der getrennte Web-Positionslauf misst A4-relative Textanfänge, nicht Buchstabenkanten. Mehrdeutige und fehlende Stellen zählen nicht als Treffer.

| Web-Ansicht: Main ↔ Standalone | Innerhalb von 2 mm |
| --- | ---: |
| Titelblatt | 3/4 |
| Lebenslauf, inkl. Dokumenttitel und Name | 15/15 |
| Motivationsschreiben | 5/6 |
| Summe (Standarddossier) | 23/25 |

Offene Web-Stellen: Berufstitel auf dem Titelblatt (2,87 mm) und „begeistert“ im Brief (2,33 mm innerhalb der Zeile; der Absatzanfang ist weiterhin bündig). Web und heruntergeladene PDFs haben je drei Seiten. In der gleichen LibreOffice-Umgebung hat Main DOCX vier Seiten (der CV bricht vor «Sprachen» um), Standalone DOCX drei. Der direkte Standalone-PDF ist gerastert; diese Messung bestätigt dafür nur die Seitenzahl, keine Textkoordinaten. Nächster sinnvoller Positionsvergleich: CV-Dokumenttitel und Name zwischen Standalone-Web und dem bearbeitbaren DOCX. Nicht mit dem guten Web-zu-Web-Ergebnis verwechseln.

Reproduktion: Im statischen Paket `test-package-docx.mjs` ausführen und die Datei `*-citrus-main-probe.json` behalten. Im separaten Checkout des gepinnten Main-Stands die Referenzskripte verwenden und `report-main-pagination.mjs main.docx main.pdf citrus main-web.json` ausführen. Dann auf dem Standalone-Branch `python scripts/standalone/compare-citrus-main-web.py main-web.json *-citrus-main-probe.json`. Pakettest und zwölf Modultests bestanden; Microsoft Word Desktop nicht geprüft. **0/39 vollständig abgenommen.**

### Visuelle Abnahme: Original als Vorlage

Nach dem Web-Screenshotvergleich möchte Matthias Standalone optisch 1:1 wie Main oder möglichst nahe daran, auch auf Handy und Desktop. Dazu die vorhandene Struktur, Farben und CSS-Regeln übernehmen, soweit sie ohne React funktionieren. Textanker allein reichen nicht: dieselben Testdaten im Browser nebeneinander prüfen, insbesondere Farbverläufe, Kopf, Fuss, Rubriklinien und Typografie. Das gilt auch für die Oberfläche der Webapp. Nächster sichtbarer Unterschied in Citrus: Main-Kopf und -Fuss von CV und Brief sowie die Standalone-Bedienoberfläche.

Citrus Classic übernimmt wieder die auslaufenden Rubriklinien, nach dem Aufbau von Main (Titel und Linie nebeneinander, verbleibende Breite) sowie dessen Auflösung der Einstellung `headingRule`. Explizites Ausschalten wird respektiert. Die Linie bleibt in der Web-Ansicht und beim Export mit der Rubrik verbunden. Die angepasste Web-/PDF-Darstellung lässt den nativen DOCX-Renderer unverändert. Direkt im Desktop-Bild geprüft, Pakettest inkl. mobilem Langfall und zwölf Modultests grün. Die Main-Web-Messung bleibt 23/25, CV 15/15. **0/39 vollständig abgenommen.**

### Citrus: Kopf- und Fussfarben aus Main

Die Web-Ansicht und der Browser-PDF verwenden für Citrus nun die von Main aufgelöste Palette, einschliesslich der Farbhoheit des Briefs bei synchronisierten Seiten. Im Lebenslauf übernimmt der Kopf den 112°-Verlauf und die angeschnittene Citrus-Scheibe aus `chrome-policy.css`; der Kontaktkopf des Briefs bleibt wie in Main einfarbig. Der Fuss übernimmt den gegenläufigen Verlauf. Beim kompakten Fuss erscheint wie in Main kein automatisch eingesetzter Name mehr; ausdrücklich gespeicherter Titel und Text bleiben sichtbar. Gespeicherte Farbwerte behalten Vorrang. Der Word-Renderer bleibt in diesem Schritt unverändert.

Direkter Screenshotvergleich mit Main auf demselben Citrus-Muster bestätigt den Verlauf, die Scheibe und die Fussfarben im CV. Browser-PDF weiterhin 3 Seiten im Standardfall und 4 im langen Fall, Kopf-/Fussfarben im gerasterten Export geprüft. Main-Web-Positionen unverändert: 23/25, CV 15/15 innerhalb 2 mm. Standalone-Browserdruck gegen LibreOffice-DOCX: 5/5 bestehende Kontaktpositionen im Standardfall und CV-Textprüfung bestanden; zwölf Modultests und der mobile Pakettest grün. Noch sichtbar offen: im Main-Kopf sind Adresse/Ort und Telefon/Mail paarweise gesetzt; Standalone stapelt weiterhin fünf Zeilen. Diese Änderung zusammen mit der nativen Kopfzeile angehen, nicht als unverbundene CSS-Korrektur. Die Standalone-Bedienoberfläche ist ebenfalls noch nicht wie Main. **0/39 vollständig abgenommen.**

### Citrus: Kontaktzeilen wie im Main-Lebenslauf

Im gestapelten CV-Kopf stehen Name, Adresse mit Ort sowie Telefon mit E-Mail auf drei Zeilen wie in Main. Die Web-Ansicht übernimmt den Standard-Einzug und die kompakten Trenner. Im Standard-DOCX hat jedes Feld weiterhin sein eigenes editierbares Steuerelement, auch wenn zwei Felder auf derselben Zeile stehen; die bisherigen Platzreserven für den CV-Text bleiben erhalten. Sonderkonfigurationen im nativen Kopf sind von der Kalibrierung ausgenommen; der Briefkopf ist unverändert.

Mobilen Pakettest, Desktop-Dokumentbild und zwölf Modultests geprüft. Alle 5/5 Kontaktfelder im Standardfall und 10/10 im langen Fall liegen im Browserdruck gegenüber LibreOffice-DOCX innerhalb von 2 mm (maximal 1,52 mm). Seitenzahl und CV-Textprüfung unverändert. Microsoft Word nicht geprüft. Als Nächstes den Briefkopf und die Oberfläche näher an Main bringen. **0/39 vollständig abgenommen.**

### Citrus: Briefkopf wie in Main

Im Motivationsschreiben ist der Kontakt jetzt ebenfalls auf drei Zeilen gruppiert. Die Web-Ansicht und der Browser-PDF verwenden für die erste Briefseite den 50-mm-Hintergrundverlauf aus Main, hinter der einfarbigen Kontaktfläche; Folgeseiten erhalten keinen zusätzlichen Verlauf. Im nativen DOCX bleiben die fünf Kontaktdaten einzeln editierbar. Die Seitenaufteilung und der Platz für den Brieftext bleiben unverändert. Individuelle native Kopfvarianten und die dekorative DOCX-Darstellung sind noch nicht vollständig abgestimmt.

Direkt mit Main und demselben Citrus-Dossier verglichen: Kontaktanordnung und Verlauf übernommen; im Standardfall bleiben 23/25 der bisherigen Web-Textanker im 2-mm-Korridor (Titelblatt 3/4, Lebenslauf 15/15, Brief 5/6). Browserdruck gegen LibreOffice-DOCX im Brief: 5/5 Kontaktfelder, 6/6 Textanker und 40/40 Absatzanfänge im Langfall innerhalb 2 mm; gleiche Seitenumbrüche im langen Brief. Auf der Web-Oberfläche als Nächstes die echte Main-Startansicht übernehmen, statt weitere kleine Textdifferenzen in Citrus zu polieren. **0/39 vollständig abgenommen.**

### Standalone-Startansicht nach Main

Der Start verwendet die ursprüngliche responsive Blatt-Staffelung direkt aus `DossierSheetStack.module.css` (beim Paketieren nur auf eigene Klassennamen umgestellt). Ohne Dossier zeigt die Bühne die drei Studio-3-Beispielblätter aus Main; sie sind eingebettete, lokal servierte Bilder der synthetischen Demo und werden nie in einen Entwurf übernommen. Bei importierten oder gespeicherten Daten stehen stattdessen Kopien der echten ersten A4-Seiten in der Bühne, separat von den unverändert messbaren und exportierbaren Originalen. Maus und Touch heben das Blatt an; Klick oder kurzer Tap öffnet den zugehörigen bestehenden Formularbereich. Die drei klar beschrifteten Tastaturziele bleiben darunter.

Die Startansicht direkt mit Main bei 390 und 1280 px verglichen. Fächer, Proportionen, Licht und Navigation stimmen weitgehend überein. Import, Live-Änderung der Blätter, Touch/Klick, Theme-Speicherung und fehlende externe Requests im paketierten Browser getestet; bestehender Blanko-, PDF- und DOCX-Test grün. Der Downloadknopf führt derzeit zu den bestehenden Exportoptionen; Main-Dialog und Main-Editoren sind noch nicht portiert. Unverändert **0/39 vollständig abgenommen.**

### Download-Dialog wie in Main

Der Downloadpfeil öffnet die druck- und tastaturtaugliche Standalone-Version des Main-Dialogs. PDF- und Word-Karten, rote X-Schaltfläche, Esc, Fokus und Höhenbegrenzung entsprechen der Startansicht. «Drucken / als PDF speichern» bleibt als Alternative im aufklappbaren Hinweisbereich. Ein erfolgreicher Download schliesst den Dialog; ein abgelehnter Export zeigt den Fehler im Dialog, ohne Daten zu ändern. Die bisherige JSON-Sicherung und der Word-Textentwurf bleiben im Editor erreichbar. Standalone übernimmt nicht ungeprüft die Main-Meldung «Alles bereit».

Direkter Vergleich bei 390 px und 1280 px; mobil PDF aus dem Dialog, am Desktop editierbares Word, Tastaturwechsel, Fokus, Druckaufruf und Fehlerfall im lokalen Browser getestet. Bestehender Start-, Leerentwurf-, PDF- und DOCX-Pakettest bleiben grün. Die nächste deutlich sichtbare Differenz liegt in der Editor-Oberfläche. **0/39 vollständig abgenommen.**

### Editor-Rahmen und echte Einzelansicht

Titelblatt, Lebenslauf und Motivationsschreiben öffnen jetzt aus der Übersicht im gemeinsamen Editor-Rahmen: schmale Kopfleiste wie Main, separates Formularpanel, nur der gewählte Dossierteil in der Vorschau. Auf dem Handy liegt das Formular wie in Main über dem Blatt; am Desktop steht es links, mit Auto- und manuellem Zoom rechts. Für die Vorschau werden gemessene A4-Seiten kopiert und skaliert, ohne die Druck- und Exportseiten zu ändern. Die Browser-Zurück-Navigation, lokale Entwürfe, PDF/Word und JSON bleiben nutzbar. Der Titelblatt-Editor gruppiert die vorhandenen Felder nach Bewerbung, Betrieb, persönlichen Angaben und Foto.

Bei 390 und 1280 px direkt mit dem Main-Titelblatt-Editor verglichen. Der Rahmen und die Blattaufteilung sind nahe dran; die vollständigen Main-Formulare, Übernahme aus anderen Dossierteilen, «Gestalten», die Beilagen-Eingabe und bestimmte typografische Abstände bleiben offen. Zuerst die tatsächlich unterstützten Main-Funktionen übernehmen, keine wirkungslosen Schaltflächen. **0/39 vollständig abgenommen.**

### Titelblatt: Lehrbetrieb und Beilagen

Firma, Ansprechperson und Betriebsadresse sind bearbeitbar. «Auf Titelblatt anzeigen» blendet den Betrieb oder die Beilagen unabhängig aus, ohne Inhalte zu löschen. Die Beilagen können wie in Main ergänzt, sortiert und entfernt werden. Alte JSON-Dateien ohne diese Liste behalten ihre Standardbeilagen; eine ausdrücklich leere Liste bleibt leer.

Live-Ansicht und lokales Speichern bei 390 und 1280 px mit Citrus getestet, inklusive Ein- und Ausblenden, Sortieren und Neuladen. Modern-Blanco- und PDF-/DOCX-Pakettests sowie 13 Einzeltests bestanden. Die Datenübernahme aus anderen Dossierteilen und «Gestalten» sind noch offen. **0/39 vollständig abgenommen.**

### Titelblatt: «Alles übernehmen»

Übernimmt auf Klick die persönlichen Angaben aus dem Lebenslauf, ergänzt fehlende Angaben aus dem Motivationsschreiben und übernimmt Betrieb und Lehrberuf aus dem Motivationsschreiben. Ein lokal eingebettetes Lebenslauffoto kann mit übernommen werden. Leere Quellen überschreiben keine Eingaben; Lehrbeginn, Beilagen und Gestaltung werden nicht geändert. Der Knopf zeigt die vorhandenen Quellen an und ist bei leerem Dossier ausgeblendet.

Paketierter Editor mit Citrus bei 390 und 1280 px geprüft: Übernahme ändert Formular und Blatt; Tastaturfokus bleibt am Knopf. Modern-Leerentwurf, PDF-/DOCX-Pakettests und 14 Einzeltests bestanden. «Gestalten» und vollständige Vorlagenabnahme bleiben offen. **0/39 vollständig abgenommen.**

### Titelblatt: «Ausfüllen» / «Gestalten» und Vorlagenfarben

Die beiden zugänglichen Register übernehmen Main's Formularstruktur. «Gestalten» bietet die tatsächlich unterstützten Farbfelder der geöffneten Modern-/Citrus-Vorlage aus Main's gemeinsamer Palette. Änderungen sind live und im JSON gespeichert. «Farben zurücksetzen» setzt nur diese Vorlagenfarben zurück; Texte, Foto, andere Vorlagen und sonstige Einstellungen bleiben erhalten.

Mit Citrus bei 390 und 1280 px getestet: Tastaturwechsel, Live-Änderung, Neuladen und Zurücksetzen. Der geänderte Verlauf erscheint im direkten PDF und im editierbaren DOCX (in LibreOffice gerendert); beide bleiben bei drei Seiten. Die normale Export-Suite und 14 Einzeltests bestanden. Den Schriftgrössenregler noch nicht freigegeben: Im Test mit 110 % lehnt der native DOCX-Renderer die erzeugte Mindestzeilenhöhe ab. Keine Schutzprüfung abgeschaltet. **0/39 vollständig abgenommen.**

### DOCX: konkreter Grund bei Titelblatt-Kollisionen

Beim Citrus-Test mit 110 % kollidieren die nativen Felder «Beilagen» und «Lehrbeginn». Die bisherige Meldung zur Tabellenzeilenhöhe entstand erst im Rückfallpfad. Der Word-Export zeigt jetzt die betroffenen Bereiche, statt bei einem bekannten Geometriefehler auf das alternative Tabellenlayout umzuschalten. PDF bleibt verfügbar; Texte und Einstellungen bleiben erhalten.

Browser-Regressionsfall: dieselbe Citrus-Datei mit 110 % meldet beide Felder und liefert weiterhin ein PDF; mit 100 % lädt sie ein editierbares DOCX. Die übrigen PDF-/DOCX-Pakettests, der Editor-Browsertest und 14 Einzeltests bestanden. Die geometrische Anpassung für grössere Schrift bleibt offen. **0/39 vollständig abgenommen.**

### Citrus: geprüfter Export mit 110 % Schriftgrösse

Im betroffenen Citrus-Titelblatt war nicht die sichtbare Schrift das Problem, sondern das zu breite, transparente Feld um «Beilagen». Standalone misst die unveränderte Überschrift und verkleinert nur dieses Feld, wenn es auf Höhe der Lehrbeginn-Pille liegt. Rechter Rand, Schriftgrösse, Text und Positionen bleiben erhalten. Bei 100 % oder manuell platzierten Feldern greift die Korrektur nicht; echte Kollisionen werden weiterhin gemeldet.

Gleiche Citrus-Datei bei 110 %: PDF und editierbares DOCX exportiert, beide mit drei Seiten. Seite 1 in den beiden Dateien visuell geprüft, DOCX mit LibreOffice gerendert. Manueller Überlappungstest und der 100-%-Gegentest bestanden; Standard-Paket-, Editor- und 14 Einzeltests grün. Die Variante wurde nicht in Microsoft Word geprüft. Der allgemeine Grössenregler bleibt bis zu breiterer Prüfung aus. **0/39 vollständig abgenommen.**

### Titelblatt: Vorlagenwechsel im Gestalten-Panel

Der Vorlagenbereich übernimmt die Namen und das Raster aus Main. Er bietet nur die beiden derzeit in Standalone unterstützten Titelblattvorlagen Modern und Citrus an. Beim Wechsel bleiben Inhalt, Foto und gespeicherte Vorlagenfarben erhalten; die ausgewählten Vorlagen von Lebenslauf und Motivationsschreiben ändern sich nicht.

Citrus → Modern → Citrus im Browser bei 390 und 1280 px geprüft, inklusive sofortiger A4-Ansicht, Tastaturfokus und Neuladen. Das gemischte Dossier Modern/Citrus/Citrus hat drei Seiten im Browser-PDF und im editierbaren DOCX (LibreOffice). Beide Titelblätter visuell gegengeprüft; typografische Details unterscheiden sich noch. Die normale Export-Suite und 14 Einzeltests bestanden. **0/39 vollständig abgenommen.**

### Citrus: Lehrbeginn-Pille wie im Original

Die Web-Ansicht übernimmt für «Lehrbeginn» dieselbe dezente Deckkraft, Strichstärke und Zeilenhöhe wie Main; explizit gespeicherte Werte gehen vor. Vergleich mit Main (edd62e1) anhand desselben Musterdossiers: Die Abweichung der Pillenbreite sank am Desktop von 3,50 mm auf 0,02 mm; bei 390 px Bildschirmbreite beträgt sie 0,07 mm. Position und Höhe stimmen in beiden Ansichten bis auf weniger als 0,08 mm überein. Vorher/Nachher und Main als Screenshots geprüft.

Direkter PDF- und editierbarer DOCX-Export mit 110 % bleiben bei drei Seiten; das Titelblatt beider Dateien wurde visuell geprüft (DOCX in LibreOffice). Pakettest, 14 Einzeltests und manueller Überlappungstest bestanden. Andere Titelblatt-Schriftdetails und Microsoft Word bleiben offen. **0/39 vollständig abgenommen.**

### Citrus: Typografie von Überzeile, Berufstitel und Name

Die drei Titeltexte verwenden in Standalone dieselben Gewichte, Laufweiten und Zeilenhöhen wie Main; gespeicherte Elementwerte behalten Vorrang. Mit identischem Citrus-Standarddossier (Main edd62e1) auf Handy und Desktop geprüft. Grösster Versatz unter den drei Textanfängen am Desktop: von 8,69 mm auf 0,08 mm, am Handy nach der Änderung 0,32 mm. Seitenbilder vor und nach der Änderung direkt mit Main verglichen. Die bestehende Lehrbeginn-Messung bleibt grün.

Die Dossier-Exporte und der 110-%-Fall mit drei Seiten funktionieren weiterhin, inklusive Gegenprobe mit einer echten Überlappung. Das Titelblatt im gerasterten PDF und im LibreOffice-DOCX visuell geprüft. Die DOCX-Geometrie wurde nicht geändert. Standard-Pakettest und 14 Einzeltests bestanden. Randbeschriftungen und Word-Abnahme bleiben offen. **0/39 vollständig abgenommen.**

### Citrus: Kopf- und Fussbeschriftungen wie in Main

Die Standalone-Web- und Browser-PDF-Ansicht übernimmt jetzt auch die vorhandenen Main-Schriftrollen für Ort/Datum, Kopfzeile, Kontakt, Beilagen und Lehrbetrieb. Kontakt und Beilagen haben dieselbe Grossschreibung und ungesperrte Schrift wie im Original. Die gespeicherten Gestaltungseinstellungen und die native DOCX-Geometrie bleiben unangetastet.

Mit identischem Citrus-Standardmuster inklusive sichtbarem Lehrbetrieb sind alle 11 geprüften Textanfänge auf Handy und Desktop innerhalb 2 mm von Main. Am Desktop sank der grösste Versatz bei den Beschriftungen von 6,40 mm auf 0,10 mm; auf dem Handy liegt er bei 0,54 mm. Vorher/Nachher mit Main als Seitenbilder geprüft. Der separate Lehrbeginn-Test, der 110-%-Exportfall, das Standardpaket und 14 Einzeltests sind grün. Die DOCX-Abnahme in Microsoft Word steht aus. **0/39 vollständig abgenommen.**

### Motivationsschreiben: Vorlagenwechsel im Gestalten-Panel

Die Briefansicht nutzt dieselben Register und das Vorlagenraster wie Main. Modern und Citrus sind auswählbar. Der Wechsel übernimmt wie im Original die Vorlagenfarben sowie Citrus' Kopfzeilenempfehlung und respektiert die Synchronisierung. Brieftext, Foto und die Vorlagenauswahl der anderen Dossierteile bleiben unverändert.

Bei 390 und 1280 px geprüft: Tastaturbedienung, sofortige Web-Ansicht, Neuladen und Rückwechsel. Das Dossier Modern/Citrus/Modern wurde als PDF und editierbares DOCX mit drei Seiten exportiert. Brieftext in LibreOffice geprüft. Im direkten Bildvergleich bleibt ein klarer Unterschied: DOCX malt noch den alten ganzseitigen Citrus-Rahmen statt des 50-mm-Verlaufs mit Kontaktbalken im Web/PDF. Diese native Briefgestaltung als Nächstes korrigieren; der Vorlagenwechsel ist funktional geprüft, nicht visuell abgenommen. Editor-, Paket- und 14 Einzeltests bestanden. **0/39 vollständig abgenommen.**

### Citrus: Original-Briefkopf und Fussleiste im editierbaren DOCX

Für die Citrus-Kontaktvariante ersetzt der Standalone-Export den alten ganzseitigen Rahmen durch die originale Papierfarbe, den Kontaktbalken, den dezenten Verlauf der ersten Seite und die kompakte Verlaufsleiste unten. Bei einer leeren Fusszeile wird der Kontaktname nicht mehr wiederholt. Text und Kontaktfelder bleiben editierbar; die Abmessungen des Textbereichs wurden nicht verändert. Andere Kopfmodi und Varianten mit aktivem Rahmen bleiben unverändert.

Im direkten Seitenbildvergleich der gemischten Vorlage und beim Citrus-Standard geprüft. Browserdruck und LibreOffice-DOCX stimmen an acht Farbmesspunkten überein; 6/6 Text- und 5/5 Kontaktpositionen liegen innerhalb von 2 mm (max. 1,52 mm). Standard und gemischte Dossiers behalten drei Seiten, der lange Citrus-Lebenslauf vier. Die direkte PDF-Datei zeigt die Fussleiste etwas blasser als der Browserdruck. Mehrseitiger Citrus-Brief, Microsoft Word und die vollständige Abnahme bleiben offen. **0/39 vollständig abgenommen.**

### Citrus: dreiseitiger Brief und Direkt-PDF-Fussleiste

Die feine obere Kante der Citrus-Fussleiste wird als eigenes Element gezeichnet. So hellt der Direkt-PDF-Export nicht mehr die ganze Leiste auf. Die Farben an beiden Leistenenden stimmen im Standardmuster mit dem Browserdruck auf rund einen RGB-Wert überein; die Antialiasing-Kante kann weiterhin leicht abweichen.

Im langen Citrus-Brief behalten Browserdruck und DOCX (LibreOffice) die gleichen Seitenumbrüche: Absätze 1–15, 16–36 und 37–40. Alle 40 Absatzanfänge liegen innerhalb von 2 mm, maximal 1,50 mm. Sichtprüfung der ersten Seite und Folgeseite im Direkt-PDF und LibreOffice, dazu Farbmessungen auf allen drei Briefseiten: Verlauf nur auf der ersten Seite, Kontaktbalken und korrekte Fussleiste auf allen Seiten. Standard-Paket, Mobil-Export und 14 Einzeltests bestanden. **0/39 vollständig abgenommen.**

### Citrus: Kontaktbalken und Fussleiste im editierbaren Lebenslauf

Beim Classic-Lebenslauf mit Standard-Kontaktbalken verwendet das DOCX neu das warme Papier, den Farbverlauf mit Ring, die dezente Farbe auf dem ersten Blatt und die umgekehrte Fussleiste der Web-Ansicht. Leere Fussleisten zeigen keinen zweiten Namen. Andere Kopfmodi, individuelle Rahmen und Farbflächen behalten ihr bisheriges Verhalten. Die Änderungen betreffen nur die Gestaltung; Text, Felder und Fotos bleiben eigenständig.

Browserdruck und LibreOffice-DOCX direkt verglichen: neun Farbmesspunkte auf der Standardseite bestanden, bei zwei Lebenslaufseiten 10/10 Kontaktanker innerhalb von 2 mm (max. 1,52 mm). Das lange Dossier bleibt vierseitig und enthält alle 14 Praktika. Der Seitenumbruch liegt aber an einer anderen Stelle: Im Web beginnt Praktikum 10 auf Seite 2, während Writer den letzten Teil davon auf die Folgeseite zieht. Rubrikenlinien, der feine Strich im Ring und die Typografie der Lebenslaufüberschrift stimmen noch nicht überein. Paket- und 14 Einzeltests bestanden. Kein Microsoft Word geprüft; **0/39 vollständig abgenommen.**

### Citrus: Praktika bleiben beim Seitenwechsel zusammen

Kurze Schul- und Praktikumseinträge bleiben im editierbaren DOCX als eine Zeile mit Datum, Titel, Ort und Beschreibung zusammen. Aussergewöhnlich lange Texte bleiben umbrechbar. Beim langen Citrus-Muster mit je einer eindeutig markierten Beschreibung stimmen die Seiten aller 14 Praktika mit der Web-Ansicht überein: 01–09 auf der ersten Lebenslaufseite, 10–14 auf der zweiten. Kein Eintrag wird mehr zwischen den Seiten getrennt. Standarddossier weiterhin drei Seiten, langes Dossier vier; bestehende CV- und Briefprüfungen sowie 14 Einzeltests grün. Rubrikenlinien, Typografie und Textpositionen der zweiten CV-Seite bleiben offen. **0/39 vollständig abgenommen.**

### Citrus: Rubrikenlinien im editierbaren Lebenslauf

Der klassische Lebenslauf übernimmt die dünnen Linien rechts neben den Rubrikentiteln. Die Linie folgt ihrem editierbaren Titel bei einem Seitenumbruch und verbraucht keine zusätzliche Zeile. Gespeicherte Auswahl «keine» bleibt respektiert; Sonderformatierungen werden nicht umgeschrieben.

Beim Standarddossier wurden 7/7 Linien im DOCX geprüft. Stichproben der Position neben dem Text in LibreOffice auf der ersten und zweiten Lebenslaufseite bestanden; der Export mit deaktivierter Linie enthält keine davon. Die 14 Praktika bleiben auf denselben Seiten wie im Browser. Paket- und 14 Einzeltests bestanden. Typografie und exakte Positionen der zweiten Seite bleiben offen. **0/39 vollständig abgenommen.**

### Citrus: Grossschrift und Laufweite im DOCX

Der klassische Citrus-Lebenslauf nutzt im DOCX die Grossbuchstaben und Laufweite der Web-Ansicht für den Standardtitel und die Rubriken. Das ist editierbare Word-Formatierung: Der zugrunde liegende Text bleibt unverändert. Die Rubrikenlinie beginnt erst nach dem breiteren Titel. Explizite Titelformatierung wird nicht überschrieben.

Sechs Testtitel und Rubriken im Word-Dokument auf unveränderten Text und passende Formatierung geprüft. Das Seitenbild in LibreOffice bestätigt den Stil; die Position des Lebenslauftitels und der Name neben dem Foto sind noch nicht deckungsgleich. Standarddossier weiterhin drei Seiten, langer Lebenslauf vier Dossierseiten und 14/14 ungeteilte Praktika wie im Browser. Paket- und 14 Einzeltests bestanden. **0/39 vollständig abgenommen.**

### Citrus: Portrait auf derselben Höhe wie im Browser

Beim Standard-Kontaktkopf mit links platziertem Portrait und Geburtsdatum reserviert das DOCX Platz für die drei sichtbaren Kontaktzeilen statt für fünf. Im Vergleich Standalone-Browserdruck ↔ LibreOffice liegen die sichtbaren Kanten des Portraits nun auf gleicher Höhe (vorher rund 5 mm tiefer). Der Titel liegt noch 2,66 mm und der Name 3,1 mm tiefer; beides ist deutlich näher an der Web-Ansicht, aber noch nicht im 2-mm-Ziel. Geburtsdatum und folgende Rubriken behalten ihre Abstände. Fotoeinstellungen ausserhalb der geprüften Standardkonfiguration bleiben unverändert.

Visueller Seitencheck, 10/10 Kontaktpositionen innerhalb von 2 mm auf beiden CV-Seiten und identische Seitenzuordnung aller 14 Praktika. Standard bleibt dreiseitig, langes Dossier vierseitig. Paket- und 14 Einzeltests bestanden. Als Nächstes auch dieselben Ansichten und Touch-Gesten direkt mit Main vergleichen. **0/39 vollständig abgenommen.**

### Direkter UI-Vergleich mit Main, Mobilgesten und Downloadfenster

Dasselbe synthetische Citrus-Dossier in Main (edd62e1) und Standalone bei 390 und 1280 px aufgenommen: Startseite, Lebenslaufeditor und Downloadfenster. Position und Grösse von Blattstapel und Navigation stimmen in beiden Breiten exakt überein. Das Downloadfenster ist gleich breit und 4 px höher; der Stapel wird dahinter jetzt wie in Main ausgeblendet.

Im mobilen Chromium-Test: 750 ms halten öffnet den Editor nicht und markiert keinen Text. Ein senkrechter Wisch scrollt ohne Navigation. Der Verlust des Pointer-Captures räumt die Neigung auf, ein normaler Tap öffnet das richtige Blatt. Desktop-Klick, Neuladen und lokale Daten geprüft. Keine Prüfung auf einem physischen Handy.

Die Bilder zeigen noch klare Unterschiede: Unter der Standalone-Startseite sind nach dem Laden technische Aktionen sichtbar, die Main nicht zeigt. Der Lebenslaufeditor hat in Main gruppierte Karten und die Register «Ausfüllen/Gestalten»; Standalone ist dort noch flacher. Das ist der nächste UI-Schritt, bevor die Oberfläche abgenommen werden kann. **0/39 Vorlagen vollständig abgenommen.**

### Lebenslaufeditor: gruppierte Felder und Ausfüllen/Gestalten

Der Lebenslauf verwendet neu dieselbe Grundstruktur wie Main: Register «Ausfüllen» und «Gestalten», aufklappbare persönliche Angaben, Foto und Rubriken. Im Gestalten-Register kann der Dokumenttitel ein- oder ausgeblendet werden; Citrus bietet zusätzlich die Rubrikenlinien zum Ein- und Ausschalten. Änderungen wirken sofort in der Web-Ansicht und bleiben nach Neuladen gespeichert. Andere Dossierteile und Inhalte bleiben unverändert.

Bei 390 und 1280 px mit Tastaturwechsel, lokalem Import, Aufklappen und Einstellungen geprüft. Der Bildvergleich importiert jetzt dieselbe vollständige Citrus-JSON in beide Apps statt blosser Übergabe der drei Inhaltsblöcke; damit stimmt auch die Fotoanordnung der CV-Web-Ansicht. Die Register und erste Karte liegen sichtbar näher an Main; Feldreihenfolge, Desktop-Spalten, einige Originalfelder und weitere Gestaltungsoptionen fehlen noch. Neueingabe, Foto, PDF-/Word-Download und 14 Einzeltests bestanden. Technische Aktionen unter der Startseite bleiben noch offen. **0/39 vollständig abgenommen.**

### Startseite ohne technische Bedienleiste

Nach dem Import zeigt die Startseite wie Main nur Blattstapel und Navigation. Die Entwurfs- und JSON-Aktionen sind weiterhin im Editormenü, PDF und DOCX im normalen Downloadfenster. Die Druckvorlage bleibt vorhanden, erzeugt aber keine zweite sichtbare Vorschau unter der Startseite. Fehlermeldungen bleiben auf der Startseite sichtbar.

Gleiche vollständige Citrus-JSON bei 390 und 1280 px in Main und Standalone geöffnet und Startseite, Editor und Downloadfenster erneut verglichen. Der zusätzliche Block unter der Navigation ist weg; Stapel und Navigation behalten exakt ihre Abmessungen. Die Dokument-Miniaturen unterscheiden sich noch: Main zeigt beim importierten Citrus-Beispiel im Stapel eine andere Titelblatt-Anordnung und keinen gefüllten Initialenkreis. Die Einzelansichten und der Stapel müssen getrennt weiter geprüft werden.

Getestet: neuer Entwurf, JSON-Sicherung und Wiederherstellung, Startgesten, Downloadfenster, PDF und editierbares DOCX, Browserdruck mit 3/4/5 Seiten je Testfall und 14 Einzeltests. **0/39 vollständig abgenommen.**

### Ältere Titelblatt-Layouts bleiben beim Import erhalten

Der Unterschied im Citrus-Blattstapel kam nicht vom 3D-Effekt. Die ältere Test-JSON enthält auf oberster Ebene ein flaches Positionsraster; Main wandelt es beim Öffnen in vorlagenspezifische Einstellungen um. Standalone übernimmt jetzt dieselbe Umwandlung beim Import und beim Öffnen bereits lokal gespeicherter Entwürfe. Andere Dossierteile und die eingegebenen Inhalte bleiben unverändert. Die Citrus-Basisprüfungen verwenden bewusst Standardpositionen; der Altimport hat einen eigenen Vergleich.

Der direkte Vergleich in Main und Standalone bei 390 und 1280 px prüft Rahmenposition und -breite für Foto, Berufstitel, Überzeile, Name und Kontakt. Alle 5/5 Elemente lagen in beiden Breiten innerhalb von 2 mm; die grösste gemessene Abweichung betrug rund 0,27 mm. Gestapeltes Seitenbild direkt verglichen. Standalone-Paket, Vorschaugesten, allgemeine PDF-/DOCX-Exporte, Briefeditor und 14 Einzeltests bestanden. Keine Abnahme des Legacy-Fixtures im Word-Desktop. **2/39 Vorlagen nutzbar, 0/39 vollständig abgenommen; Gesamtfortschritt weiterhin rund 35 % geschätzt.**

### Drittes Titelblatt: Brief

Das weisse Brief-Titelblatt ist jetzt als dritte Deckblattvorlage importierbar und im Gestalten-Register auswählbar. Die Vorschau nutzt die ursprünglichen Brief-Blöcke einschliesslich des schmalen Rahmens um die Initialen. Brief kann im Moment mit einem Modern- oder Citrus-Lebenslauf und -Motivationsschreiben kombiniert werden. Die beiden eigenen Brief-Innenseiten werden nicht als unterstützt angezeigt.

Bei 390 und 1280 px gegen Main geprüft: fünf Rahmenpositionen des Titelblatts liegen im 2-mm-Fenster, mit maximal rund 0,27 mm Abweichung. Gemischtes Dossier mit Brief-Titelblatt: Browserdruck, Direkt-PDF und editierbares LibreOffice-DOCX haben jeweils drei Seiten. 4/5 Textpositionen im DOCX innerhalb 2 mm, der Lehrberuf liegt noch 2,54 mm tiefer. Visueller Vergleich; Editor und 14 Einzeltests grün. **3/39 Titelblätter, 2/39 Vorlagen in allen drei Bereichen nutzbar, 0/39 vollständig abgenommen. Gesamtfortschritt weiterhin rund 35 % geschätzt.**

### 20.12.2026: Brief-Motivationsschreiben

Brief ist jetzt auch als Motivationsschreiben im Standalone-Editor wählbar. Import und Vorlagenwechsel mit unverändertem Brieftext bei 390 und 1280 px geprüft. Das gemischte Standarddossier exportiert drei Seiten als Browser-PDF und editierbares DOCX; auch ein Test mit kompakter Kopfzeile exportiert. Brief mit Kontaktkopf überträgt die schlichte Farbfläche ohne fremdes Briefpapier; die Absatzformatierung bleibt nativ. Im Standard-Kontaktkopf-Test liegen 7/7 Brief-Textanker zwischen Browserdruck und LibreOffice-DOCX innerhalb von 2 mm (max. 0,57 mm); sechs Farbstichproben für Papier, Kopf und Fuss stimmen auch mit dem direkten PDF überein. Paketregression und 14 Einzeltests bestanden. Der direkte Vergleich mit Main zeigt weiterhin Unterschiede in der Formulardarstellung; er ist keine visuelle Abnahme für die gesamte Vorlage oder Microsoft Word.

8/117 Dossierteile bereits nutzbar (3 Titelblätter, 2 Lebensläufe, 3 Motivationsschreiben). Zwei Dossiers mit allen drei Teilen, noch keine vollständige Vorlagenabnahme. Brief-Lebenslauf folgt.

### 20.12.2026: Brief-Lebenslauf (klassisches Layout)

Dritte Vorlage mit allen drei Teilen nutzbar: Brief. Der klassische Lebenslauf verwendet die ruhige weisse Seite, Brief-Farben, Kontaktzeilen, Rubrikenlinien, Sprachspalten sowie Aufzählungen der Originalvorlage. Bereits gespeicherte Dossiers werden eingelesen; Titel und Rubrikenlinien können getrennt geschaltet werden. Andere Brief-CV-Layouts und frei platzierte Elemente bleiben gesperrt statt in ein Ersatzlayout exportiert zu werden.

Web-Ansicht direkt mit Main bei 390 und 1280 px verglichen. Das Blatt ist visuell ähnlich, die Abstände zwischen den Rubriken sind noch nicht identisch. Standarddossier 3 Seiten, Langdossier 4 Seiten in Browserdruck, Direkt-PDF und LibreOffice-DOCX; bei letzterem bleiben alle 14 Praktika und die Referenzen erhalten. Papier-/Kopfbalken-/Fussbalken-Farben stichprobenartig über alle drei geprüft. Abstände im editierbaren DOCX noch nicht innerhalb 2 mm (zum Beispiel beginnt «Familie» etwa 10 mm zu früh gegenüber dem Browserdruck). Kein Microsoft Word Desktop geprüft. **9/117 Dossierteile nutzbar, 3/39 Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.**

### 20.12.2026: Brief-DOCX, Kontaktblock und Spalten

Der editierbare Brief-Lebenslauf übernimmt die Grossschreibung der Rubriken als Word-Formatierung, ohne den gespeicherten Text umzuschreiben. Der kompakte Kontaktblock richtet die zweite Spalte an der Textbreite der ersten aus; bei längeren oder nicht passenden Feldern bleibt das bisherige Word-Layout. Die Inhaltsspalte von Schulbildung und Praktika sitzt jetzt am gleichen linken Rand wie in der Web-Ansicht, ohne die Datumsspalte zu verschmälern. Das Geburtsdatum rückt im Standardfall von rund 8,2 mm horizontaler Abweichung auf rund 0,02 mm. 6/6 geprüfte linke Textkanten liegen innerhalb 0,5 mm zwischen Standalone-Browserdruck und LibreOffice-DOCX. Der Test misst hier nur die X-Achse: Vertikal beginnt «Familie» weiterhin rund 9,8 mm zu früh. Das bleibt offen. Standarddossier 3 und Langdossier 4 Seiten in Browserdruck, Direkt-PDF und LibreOffice-DOCX; 14/14 Praktika im Langdossier erhalten. Kein Word Desktop geprüft. Stand weiterhin 9/117 nutzbare Teile, 0/39 vollständig abgenommen.

### 20.12.2026: Brief-Lebenslauf mit Standardporträt

Beim klassischen Brief-Layout mit Standardporträt rechts hält das editierbare DOCX nach der Kontaktzeile den Platz bis unter das Foto frei. Das Porträt übernimmt die Web-Breite. Datierte Einträge und Listen bleiben editierbar und können in der Höhe wachsen. Der Ausgleich gilt für das geprüfte Kontaktkopf-Layout mit eigener Geburtszeile und Standardtypografie, nicht für freie Fotopositionen oder andere Kopfzeilen. Vorher stand die Rubrik «Familie» rund 9,8 mm zu weit oben; im Standardtest stimmt ihre Position jetzt. 7/7 geprüfte Rubrik-/Kontakttextpositionen innerhalb 2 mm (max. 1,08 mm; Browserdruck ↔ LibreOffice-DOCX). Die 6/6 horizontalen Spaltenprüfungen bleiben grün. Standard- und Langdossier behalten 3 bzw. 4 Seiten in Browserdruck, Direkt-PDF und LibreOffice-DOCX; alle 14 Praktika verbleiben im Langdossier. Die Web-Linien stehen neben dem Rubriktitel, die DOCX-Linien noch etwas darunter. Keine vollständige Paritätsabnahme und kein Word-Desktop-Test. Weiterhin 9/117 Teile nutzbar, 0/39 vollständig abgenommen.

### 20.12.2026: Viertes Titelblatt, Seriös

Seriös lässt sich im Titelblatteditor auswählen, aus einem Dossier-JSON einlesen und zusammen mit schon unterstützten Innenseiten lokal als PDF und editierbares DOCX ausgeben. Marineblaue Bänder, Linien, Originalpositionen und Rahmen um die Initialen werden aus der bestehenden Vorlage übernommen. Ein separat geladenes Beispiel mit Bewerbungsfoto funktioniert ebenfalls. Der Word-Export misst auch den im Original verwendeten Schriftschnitt 500 und behält dadurch die editierbaren A4-Positionen statt eines Ersatzlayouts.

Web-Ansicht bei 390 und 1280 px direkt mit Main verglichen: 6/6 geprüfte Rahmenpositionen und -breiten liegen pro Bildschirmbreite innerhalb von 0,27 mm. In Browserdruck und LibreOffice-DOCX liegen 5/5 geprüfte Textpositionen innerhalb 2 mm (max. 0,83 mm), sowohl mit Foto als auch mit Initialen. Beide Testdossiers bleiben dreiseitig, und die Farben von Papier und Bändern stimmen stichprobenartig auch im Direkt-PDF. Kleine typografische Unterschiede zur Main-Web-Ansicht bleiben sichtbar. Paketregression, Brief-Titelblatt und 14 Einzeltests grün. Kein Word Desktop geprüft. **10/117 Dossierteile nutzbar, vier Titelblätter, drei Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.** Als Nächstes fehlen bei Seriös die beiden eigenen Innenseiten.

### 20.12.2026: Seriös-Motivationsschreiben

Das Motivationsschreiben von Seriös lässt sich im Browser auswählen, bearbeiten und als PDF oder editierbares DOCX ausgeben. Der geteilte Textsatz übernimmt die ursprünglichen Seitenränder und die marineblaue Kopfzeile ohne zusätzliches Briefpapier. Word übernimmt bei einfachen Briefen die Positionen sowohl mit Kontaktkopf als auch mit kompaktem Kopf und Absender im Textbereich. Individuell formatierte Briefe behalten die allgemeinen nativen Exportregeln.

Direkter Web-Vergleich mit Main bei 390 und 1280 px: 7/7 geprüfte Positionen bei beiden Breiten innerhalb 2 mm, maximal 0,05 mm. Browserdruck ↔ LibreOffice-DOCX: je 8/8 Textpositionen innerhalb 2 mm, maximal 0,57 mm mit Kontaktkopf und 0,23 mm mit kompaktem Kopf. Farben an sechs Stellen auch im Direkt-PDF geprüft. Beide Standarddossiers bleiben dreiseitig. Brief- und Paketregression sowie 14 Einzeltests grün. Keine Abnahme in Word Desktop oder für komplexe mehrseitige Seriös-Briefe. **11/117 Dossierteile nutzbar, drei Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.** Bei Seriös fehlt noch der Lebenslauf.

### 20.12.2026: Seriös-Lebenslauf (klassisches Layout)

Seriös ist jetzt als vierte Vorlage in allen drei Dossierteilen nutzbar. Das klassische CV-Layout verwendet die Kopf- und Fussfarben aus der gemeinsamen Dossierpalette, das linke Porträt und die schlichten Rubriklinien. Das Geburtsdatum bleibt im Kontaktbereich. Vorhandene Seriös-Dossiers werden importiert; Titel und Rubriklinien sind einstellbar. Andere Seriös-CV-Layouts und frei platzierte Elemente bleiben gesperrt. Der native DOCX-Fluss hält die erste Rubrik unter dem Porträt, ohne Text oder Abschnitte in Bilder zu verwandeln.

Web-Ansicht gegen Main bei 390 und 1280 px direkt angesehen. Kopf-/Fussfarben und Porträt sind nah am Original; die Abstände im CV sind noch nicht ganz identisch. Standarddossier mit 3 und Langdossier mit 4 Seiten in Browserdruck, Direkt-PDF und LibreOffice-DOCX. Alle 14 Praktika und die Referenzen bleiben im Langdossier erhalten. Im Standardvergleich Standalone-Browserdruck ↔ LibreOffice-DOCX liegen 6/7 geprüfte Positionen innerhalb 2 mm; «Referenzen» weicht 2,67 mm ab. Kontaktkopf geprüft, keine vollständige Kopfzeilen-Matrix und kein Word Desktop. Brief- und Paketregression sowie 14 Einzeltests bestanden. **12/117 Teile nutzbar, 4/39 Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.**

### 20.12.2026: Vorlagenwahl im Lebenslauf-Editor

Modern, Citrus, Brief und Seriös sind jetzt im Lebenslauf unter «Gestalten → Vorlage» direkt wählbar. Main liefert Namen, Standardfarben und die vorhandene Empfehlung für synchronisierte Kopfzeilen. Modern verwendet im Standalone das Seitenleistenlayout, die anderen das klassische Layout. Die Auswahl ersetzt die Vorlagenfarben wie in Main, nicht aber eingetragene Daten, Fotos, Rubriken, Ränder oder Schrift-Einstellungen. Die Vorlagen von Titelblatt und Motivationsschreiben bleiben unverändert. Kann das neue Layout nicht vollständig dargestellt werden, bleibt der bisherige Lebenslauf erhalten.

Bei 390 und 1280 px durch alle vier Vorlagen gewechselt; Vorschau, aktive Schaltfläche, Tastaturfokus, Browser-Speicherung nach Neuladen und unveränderte Dossier-Inhalte geprüft. Testdossier mit neu gewähltem Seriös-CV: Direkt-PDF und in LibreOffice geöffnetes editierbares DOCX haben je drei Seiten. Kein neuer Vorlagenport, kein Word Desktop. **12/117 Dossierteile nutzbar, 4/39 Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.**

### 20.12.2026: Fünftes Titelblatt, Human

Human ist im Standalone-Titelblatteditor auswählbar und mit bereits unterstützten Innenseiten als PDF oder editierbares DOCX exportierbar. Originalfarben, zwei angeschnittene Farbflächen sowie Initialenrahmen und Foto stammen aus der Main-Vorlage. Die native DOCX-Ausgabe übernimmt dazu die Messung des mittleren Schriftschnitts und der kursiven Lehrbeginn-Zeile.

Web-Ansicht direkt mit Main bei 390 und 1280 px verglichen: alle sechs geprüften Rahmenpositionen und -breiten je Bildschirmbreite innerhalb 2 mm (max. 0,27 mm). Kleine typografische Unterschiede bleiben sichtbar. Je 5/5 Textpositionen im Browserdruck und LibreOffice-DOCX innerhalb 2 mm (max. 0,94 mm), mit und ohne Foto. Alle Testausgaben haben drei Seiten; die Farben der beiden Flächen und des Papiers stimmen auch im Direkt-PDF an sechs Stichproben. Seriös-Regression und 14 Einzeltests grün. Kein Microsoft Word Desktop geprüft. **13/117 Teile nutzbar, fünf Titelblätter, vier Vorlagen in allen drei Teilen, 0/39 vollständig abgenommen.** Human-Lebenslauf und Human-Motivationsschreiben folgen.

### 20.12.2026: Human-Motivationsschreiben

Human lässt sich als Motivationsschreiben importieren und im Editor auswählen. Web und Direkt-PDF verwenden die beiden bestehenden unteren Farbmotive; der native DOCX-Export übernimmt sie ohne den Brieftext in ein Bild umzuwandeln. Anders als beim bisherigen generischen Export übernimmt der einfache Brief die gemessenen Inhaltsränder und den regulären Absatzfluss. Der Test umfasst die Kontaktkopfzeile und die kompakte Kopfzeile.

Direkter Web-Vergleich des Kontaktkopfs mit Main bei 390 und 1280 px: **7/7 geprüfte Textpositionen innerhalb 2 mm** je Bildschirmbreite (max. 0,05 mm). Browserdruck ↔ LibreOffice-DOCX: je 8/8 Textpositionen innerhalb 2 mm (max. 0,57 mm für Kontakt, 0,23 mm für kompakt). Acht Farbstichproben prüfen Papier, Bänder und untere Motive auch im Direkt-PDF. Beide gemischten Standarddossiers bleiben dreiseitig. Seriös-Kontaktkopf und 14 Einzeltests grün. Kein Word Desktop und keine vollständige Prüfung komplexer mehrseitiger Human-Briefe. **14/117 Teile nutzbar, 4/39 Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.** Bei Human fehlt der Lebenslauf.

### 20.12.2026: Human-Lebenslauf

Das fünfte Dossier ist in allen drei Teilen nutzbar. Human-Lebensläufe mit klassischem Layout lassen sich importieren, auswählen, bearbeiten und als PDF sowie editierbare DOCX ausgeben. Der Kopf übernimmt Main-Farbverlauf und zwei angeschnittene Flächen; das Papier verwendet die Motive des Human-CV-Profils. Foto, Kontakt und Rubriken bleiben im Textfluss; frei platzierte Elemente sind nicht abgedeckt.

Standard und Langfassung stimmen in der Seitenzahl über Browserdruck, Direkt-PDF und LibreOffice-DOCX überein (3/4); alle 14 Praktika blieben in der Langfassung im editierbaren Fluss. Im Standardfall liegen 5/6 gemessene Textpositionen zwischen Browserdruck und LibreOffice innerhalb 2 mm (Schulbildung 2,60 mm). Direkte Web-Screenshots bei 390/1280 px zeigen den ähnlichen Kopf, aber im Standalone stehen die Rubriken gegenüber Main noch 3,3 bis 4,7 mm tiefer; auch die Papiermotive sind nicht exakt gleich. Seriös und Modern regressionsgeprüft, 14 Einzeltests grün. Microsoft Word Desktop nicht geprüft. **15/117 Teile nutzbar, 5/39 Vorlagen mit allen drei Teilen, 0/39 vollständig abgenommen.** Als Nächstes den vertikalen Rhythmus des Human-Lebenslaufs an Main angleichen und Direkt-PDF/DOCX mitprüfen.

### 20.12.2026: Human-Lebenslauf, Rubriken angeglichen

Die Standardabstände im klassischen Human-Lebenslauf folgen dem Original jetzt enger. Der zusätzliche Leerraum unter dem Foto ist weg; Ausbildung, Praktika und Sprachen wurden im Standardrhythmus dichter gesetzt. Individuelle Rubrikengrössen und -abstände behalten Vorrang. Der native Word-Fluss zieht den ersten Abschnitt ebenfalls nach oben, ohne das Geburtsdatum zu verschieben.

Gleiche Testdaten bei 390 und 1280 px: Main-Web ↔ Standalone-Web **6/6 innerhalb 2 mm**, maximal **0,86 mm** statt 4,65 mm. Standalone-Browserdruck ↔ LibreOffice-DOCX **6/6 innerhalb 2 mm**, maximal **1,62 mm** statt 2,60 mm. Direkt-PDF an sicheren Farbstichproben mitgeprüft; alle drei Ausgaben behalten 3/4 Seiten, die Langfassung alle 14 Praktika. Die Papiermotive unterscheiden sich noch sichtbar. Modern/Seriös-Regression und 14 Einzeltests grün. Kein Word Desktop geprüft. Unverändert **15/117 Teile nutzbar; 0/39 vollständig abgenommen**. Nächster Vorlagenport: Warm 2 (`warm2`), mit Main-Original und nativen Exporten vergleichen.

### 20.12.2026: Warm-2-Titelblatt

Warm 2 ist als sechstes Titelblatt auswählbar und funktioniert mit den bereits unterstützten Lebensläufen und Motivationsschreiben. Die Standalone-Webansicht verwendet die zwei sichtbaren Originalflächen: die geschwungene Teal-Fläche und die darin angeschnittene Amber-Ecke. Foto und Initialen verwenden dieselben editierbaren Cover-Blöcke. DOCX nutzt die vorhandenen nativen Cover-Rahmen; wenn das unveränderte Datumsfeld die Farbkante kreuzt, bleibt es durch deckende Schrift editierbar, ohne es zu verschieben oder die Vorlage im JSON umzuschreiben.

Main-Web ↔ Standalone-Web, 390 und 1280 px: **7/7 Rahmen innerhalb 2 mm**, max. **0,26 mm**. Kleine Unterschiede in Typografie und Lehrbeginn-Badge bleiben sichtbar. Browserdruck ↔ LibreOffice-DOCX mit Foto und mit Initialen je **5/5 geprüfte Textpositionen innerhalb 2 mm**, max. **1,77 mm**. Direkt-PDF und beide anderen Ausgaben dreiseitig; sechs Farbstichproben übereinstimmend innerhalb der Testtoleranz. Human-Cover-Regression und 14 Einzeltests grün. Microsoft Word Desktop nicht geprüft. **16/117 Teile nutzbar, 5/39 Vorlagen in allen drei Teilen, 0/39 vollständig abgenommen.** Als Nächstes Warm-2-Motivationsschreiben und Warm-2-Lebenslauf.

### 20.12.2026: Warm-2-Motivationsschreiben

Warm 2 lässt sich als Motivationsschreiben importieren, im Editor auswählen und als PDF und editierbares DOCX ausgeben. Die Kontaktkopfzeile und die kompakte Kopfzeile verwenden die bestehenden Abstände, den Teal-Kopf und den korallfarbenen Fuss von Main. Der einfache Brief nutzt den nativen, wachsenden Textfluss; für weitergehende Layouts greift weiterhin der allgemeine Export.

Main-Web ↔ Standalone-Web mit beiden Kopfvarianten bei 390 und 1280 px: je **7/7 geprüfte Textpositionen innerhalb 2 mm**, max. **0,05 mm**. Acht Farbstichproben in den Handyansichten stimmen überein. Standalone-Browserdruck ↔ LibreOffice-DOCX je **8/8 innerhalb 2 mm**, max. **0,57 mm** (Kontakt) bzw. **0,23 mm** (kompakt); die Farbstichproben stimmen auch im Direkt-PDF innerhalb der Testtoleranz, alle Testdossiers bleiben dreiseitig. Human-Kontaktkopf als Regression und 14 Einzeltests grün. Keine Abnahme komplexer oder mehrseitiger Warm-2-Briefe und kein Word Desktop-Test. **17/117 Teile nutzbar, 5/39 Vorlagen mit allen Teilen, 0/39 vollständig abgenommen.** Als Nächstes Warm-2-Lebenslauf, ohne den entfernten goldenen Streifen wieder einzuführen.

### 20.12.2026 · Warm 2: Lebenslauf

Warm 2 ist jetzt auch als klassischer Lebenslauf nutzbar. Die Webansicht übernimmt den Teal-Kopf, den korallfarbenen Fuss, die 22-mm-Textkante, den dezenten Innenrahmen und die Rubriklinien aus Main, ohne die Amber-Fläche des Titelblatts. Für Word bleibt der Inhalt ein editierbarer Fliesstext mit nativen Tabellen. Die eigene Warm-2-Option nutzt die vorhandene DOCX-Vorlage auch ohne Main-Editor; alle anderen Aufrufer behalten die bisherige Prüfung der gemessenen Rubriken.

Standardtest mit Foto und Kontaktkopfzeile: Main-Web ↔ Standalone-Web 6/6 Textanker innerhalb 2 mm bei 390 und 1280 px, max. 0,75 mm. Standalone-Browserdruck ↔ LibreOffice-DOCX 6/6, max. 1,20 mm. Browserdruck, Direkt-PDF und DOCX haben 3 bzw. 4 Seiten im Standard- und Langfall, mit allen 14 Praktika und passenden Papier-/Bandfarben an den sechs Stichproben je CV-Seite. Die dünnen Linien und der Innenrahmen sind im Word-Export noch nicht visuell abgenommen. Word Desktop und weitere Kopfvarianten wurden nicht geprüft. Stand: **18/117 nutzbare Dossierteile, 6 vollständige Grundvorlagen, 0/39 vollständig abgenommen**.

### 20.12.2026 · Horizon: Titelblatt

Das siebte Titelblatt ist importierbar und auswählbar. Es übernimmt die navy-blaue Kopffläche von Main, die mittig gesetzte Fotobox mit Originalrahmen und die hellblaue Lehrbeginn-Pille. Die vorhandenen Layoutwerte und gespeicherten Foto- und Farboptionen bleiben erhalten. Der Direkt-PDF-Export zeichnet ausschliesslich das lokale Hintergrund-SVG vor dem Aufnehmen der Seite in ein PNG, damit Verlauf und runde Kante nicht verloren gehen. Für Word wird das native Horizon-Titelblatt mit editierbarem Text verwendet.

Mit identischer Fotodatei liegen **7/7** Rahmen zwischen Main-Web und Standalone-Web bei 390 und 1280 px innerhalb von 2 mm (max. **0,12 mm**). Browserdruck ↔ LibreOffice-DOCX: **5/5** Textpositionen pro Fall (Foto und Initialen), max. **1,11 mm**. Drei Seiten und sechs Farbstichproben pro Fall stimmen in Browserdruck, Direkt-PDF und LibreOffice-DOCX. Kein Word Desktop geprüft. Horizon-Lebenslauf und -Motivationsschreiben sind nicht portiert. Stand **19/117 nutzbare Dossierteile, 6 vollständige Grundvorlagen, 0/39 vollständig abgenommen**.

### 20.12.2026 · Horizon: Lebenslauf

Der klassische Horizon-Lebenslauf ist importierbar, auswählbar und in PDF/DOCX ausgebbar. Der blau verlaufende Kontaktkopf nutzt wie in Main die Farbwerte des Lebenslaufs, nicht die Farbe eines anderen Dossierteils. Das Papier erhält den abgerundeten weichen Innenbereich und die kompakten Rubriklinien; der Fuss bleibt wie in Main unsichtbar. Die DOCX-Abschnitte und Kontaktdaten bleiben editierbar.

Standard mit Foto: **6/6** Textanker Main-Web ↔ Standalone-Web bei 390 und 1280 px innerhalb 2 mm (max. **0,51 mm**), **6/6** Browserdruck ↔ LibreOffice-DOCX (max. **1,73 mm**). Alle drei Ausgaben haben 3/4 Seiten im Standard-/Langfall; alle 14 Praktika und sechs Farbstichproben je geprüfter CV-Seite stimmen. Feine Schattierung und Kontakttypografie sind nicht pixelgleich; Word Desktop, abweichende Kopfvarianten und vollständige Vorlagenabnahme bleiben offen. Stand **20/117 nutzbare Dossierteile, 6 vollständige Grundvorlagen, 0/39 vollständig abgenommen**. Nächster Schritt: Horizon-Motivationsschreiben.

### 20.12.2026 · Horizon: Motivationsschreiben

Horizon ist jetzt auch als Motivationsschreiben importierbar und auswählbar. Die Kontaktkopfzeile übernimmt den Verlauf und die weisse Schrift aus Main. Die kompakte Kopfzeile bleibt flach; der unsichtbare Fuss behält seinen Platz. Der PDF-Direktdownload und der native editierbare DOCX-Export funktionieren für das vollständige Horizon-Standarddossier. Die kompakte Briefvariante wurde separat mit unveränderter Kontaktkopfzeile im Lebenslauf geprüft.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: **7/7** Textanker bei beiden Briefkopfvarianten innerhalb 2 mm, max. **0,05 mm**; dazu je acht übereinstimmende Farbstichproben. Browserdruck ↔ LibreOffice-DOCX: je **8/8**, max. **0,57 mm** (Kontakt) bzw. **0,23 mm** (kompakter Briefkopf). Beide Fälle bleiben in allen drei Ausgaben dreiseitig, auch nach Speichern und Wiederöffnen in LibreOffice. Warm-2-Brief und 14 Standalone-Einzeltests bleiben grün.

Wenn die kompakte Kopfzeile stattdessen für das ganze Horizon-Dossier synchronisiert wird, kann der Lebenslauf im DOCX noch eine zusätzliche Seite erzeugen; dafür wurde eine doppelte Kennung zwischen Header- und Papierdekor beseitigt, der CV-Umbruch bleibt offen. Kein Word Desktop geprüft. **21/117 nutzbare Dossierteile, 7 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### 20.12.2026 · Horizon: gemeinsamer Kompaktkopf ohne DOCX-Zusatzseite

Die kompakte Kopfzeile im Horizon-Lebenslauf übernimmt jetzt wie Main die gemeinsame Dossierfarbe statt des Verlaufs der Kontaktkopfzeile. Beim editierbaren DOCX zählt der unsichtbare Standardfuss nicht länger als zusätzliche Textzeile; der Browser-Seitenrand bleibt gewahrt. Das normale Kontaktraster bleibt für abweichende oder längere Angaben erhalten.

Das synchronisierte Standarddossier hat im DOCX **3 statt 4 Seiten**; die Referenz-Telefonnummer bleibt auf der Lebenslaufseite. Das Langdossier hat in Browserdruck, Direkt-PDF und LibreOffice-DOCX **4 Seiten**, alle 14 Praxisstationen bleiben vorhanden. Beides nach LibreOffice-Speichern und Wiederöffnen bestätigt (Textvergleich ohne die Darstellung des Aufzählungszeichens). Main-Web ↔ Standalone-Web mit Kompaktkopf bei 390 und 1280 px: **6/6** CV-Textanker innerhalb 2 mm, max. **1,97 mm**. Browserdruck ↔ LibreOffice-DOCX: **6/7** innerhalb 2 mm, die Referenz-Telefonnummer liegt noch **2,64 mm** tiefer; das Geburtsdatum weicht nur **0,19 mm** ab. Kopf- und Papierfarben stimmen in vier sicheren Stichproben im Standardexport; feine Innenrahmenschatten sind nicht pixelgleich. Alle drei Horizon-Briefvarianten und 14 Standalone-Einzeltests grün. Kein Word Desktop geprüft. Unverändert **21/117 nutzbare Teile, 7 vollständige Grundvorlagen, 0/39 vollständig abgenommen**.

### 20.12.2026 · Orbit: Titelblatt

Orbit ist als achtes Titelblatt importierbar und auswählbar. Die einzelne indigo-blaue Kreisfläche übernimmt Grösse, Position und Farbe von Main. Foto und Texte bleiben editierbar; ohne Foto erscheint bei unverändertem Layout kein Initialenfeld. Gespeicherte Vorlagenfarben und Positionen behalten Vorrang.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: sieben geprüfte Elementrahmen liegen innerhalb 2 mm, sechs Farbproben stimmen an beiden Breiten. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto je **5/5** Textpositionen innerhalb 2 mm (max. **1,54 mm**). Browserdruck, Direkt-PDF und editierbares DOCX bleiben dreiseitig; der Titeltext bleibt nach LibreOffice-Speichern und Wiederöffnen unverändert positioniert. Der Horizon-Titelblatttest und 14 Einzeltests bleiben grün. Kleine Unterschiede in der Typografie bleiben sichtbar. Word Desktop, lange individuelle Texte und vollständige Abnahme sind offen. Stand **22/117 nutzbare Teile, 7 vollständige Grundvorlagen, 0/39 vollständig abgenommen**. Als Nächstes Orbit-Motivationsschreiben.

### 21.12.2026 · Orbit: Motivationsschreiben

Das Orbit-Motivationsschreiben ist importierbar, auswählbar und als Direkt-PDF sowie editierbares DOCX exportierbar. Wie in Main bleibt der Kontaktkopf einfarbig; der Kompaktkopf erhält den dezenten Verlauf mit zwei angeschnittenen Ringen. Papier und violetter Fuss verwenden die Vorlagenfarben. Im DOCX wird die vorhandene Orbit-Form für den Kompaktkopf wiederverwendet; die Textabsätze bleiben bearbeitbar.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: in beiden Kopfvarianten **7/7** Textanker innerhalb 2 mm, max. **0,05 mm**, acht übereinstimmende Farbstichproben pro Vergleich. Browserdruck ↔ LibreOffice-DOCX: je **8/8** Textanker innerhalb 2 mm (max. **0,57 mm** Kontaktkopf, **0,23 mm** Kompaktkopf). Das gemischte Testdossier bleibt in Browserdruck, Direkt-PDF und DOCX dreiseitig, auch nach Speichern und Wiederöffnen; Text und Positionen im Brief sind unverändert. 14 Standalone-Einzeltests grün. Orbit-Lebenslauf, Langfall und vollständige Abnahme bleiben offen; Word Desktop nicht geprüft. Stand **23/117 nutzbare Teile, 7 vollständige Grundvorlagen, 0/39 vollständig abgenommen**.

### 21.12.2026 · Orbit: Lebenslauf

Der klassische Orbit-Lebenslauf ist importierbar, auswählbar und als Direkt-PDF sowie editierbares DOCX exportierbar. Der Kopf übernimmt Main-Verlauf und Kreisformen, der Fuss das Violett. Die Rundungen bleiben auf den Kopf beschränkt. Die 20-mm-Textkante, die Fotoabmessungen und der kompakte Rubrikrhythmus entsprechen der klassischen Webansicht. DOCX verwendet editierbare Absätze und Tabellen; der kompaktere Absatzrhythmus gilt nur für die passende Standardkonfiguration.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: **6/6** Textanker innerhalb 2 mm (max. **1,67 mm**) und sieben passende Farbstichproben je Breite. Browserdruck ↔ LibreOffice-DOCX, Standard: **6/6** innerhalb 2 mm (max. **0,71 mm**). Standard und Langdossier bleiben dreiseitig bzw. vierseitig in Browserdruck, Direkt-PDF und LibreOffice-DOCX; alle 14 Praxisstationen und die editierbaren Texte bleiben nach Speichern und Wiederöffnen erhalten. Die Standalone-Oberfläche ist nicht vollständig visuell abgenommen. Kein Word Desktop geprüft. Stand **24/117 nutzbare Teile, 8 vollständige Grundvorlagen, 0/39 vollständig abgenommen**.

### 21.12.2026 · Diagonal: Titelblatt

Das neunte Titelblatt ist importierbar und auswählbar. Diagonal übernimmt die beiden blauen Dreiecke, den abgesetzten Bewerbungstitel und den dünnen Fotorahmen aus Main. Ohne Foto erscheint kein Initialenfeld. Für DOCX wird die kleine Vorzeile getrennt vermessen; ein gespeichertes Datum am Rand des Dreiecks bleibt editierbar und am selben Ort. Wenn genau die unveränderte Datumszeile an der Farbkante liegt, nutzt DOCX einen festen Farbton statt Transparenz, ohne die gespeicherten Daten zu verändern.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: **8/8** Elementrahmen innerhalb 2 mm, sechs Farbstichproben je Breite. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto **6/6** Textpositionen innerhalb 2 mm, maximal **0,97 mm**. Browserdruck, Direkt-PDF und DOCX bleiben dreiseitig; der Titelblatttext und seine Positionen sind nach Speichern und Wiederöffnen in LibreOffice unverändert. Kein Word Desktop geprüft. **25/117 nutzbare Teile, 8 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Diagonal-Lebenslauf und -Motivationsschreiben folgen.

### 21.12.2026 · Diagonal: Motivationsschreiben

Das Diagonal-Motivationsschreiben übernimmt den eingerückten blauen Kontaktkopf (34 mm links, 24 mm rechts), das helle Papier und beide diagonalen Eckflächen aus Main. Der Kompaktkopf bleibt ohne Farbband. Der Text bleibt im DOCX editierbar, der Direkt-PDF-Export enthält beide Ecken. Geprüft mit einem gemischten Standarddossier (Diagonal-Titelblatt und -Brief, Citrus-Lebenslauf).

Main-Web ↔ Standalone-Web bei 390 und 1280 px: in beiden Kopfvarianten **7/7** Textanker innerhalb 2 mm (max. **0,05 mm**) und neun passende Farbstichproben je Vergleich. Browserdruck ↔ LibreOffice-DOCX: **10/10** beim Kontaktkopf (max. **1,36 mm**), **9/9** beim Kompaktkopf (max. **0,23 mm**). Browserdruck, Direkt-PDF und DOCX bleiben dreiseitig; Brieftext und Positionen sind nach Speichern und Wiederöffnen unverändert. Orbit-Brief und 14 Standalone-Einzeltests bleiben grün. Langfälle und Word Desktop sind nicht geprüft. **26/117 nutzbare Teile, 8 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes Diagonal-Lebenslauf.

### 21.12.2026 · Diagonal: Lebenslauf

Das neunte Grunddossier hat alle drei Teile. Der Classic-Lebenslauf übernimmt Main-Eckflächen, Kontaktkopf ohne Farbband, Portrait, Datumsspalten und Rubriken. Beide PDF-Wege zeigen die Eckflächen auch auf Folgeseiten. In DOCX bleiben Kontakt- und Lebenslaufinhalte editierbar, einschliesslich Geburtsdatum in derselben Wertespalte wie die übrigen Kontaktdaten im Kompaktmodus.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: in beiden Kopfvarianten **6/6** Textanker innerhalb 2 mm (max. **1,21 mm**) und sieben passende Farbstichproben je Vergleich. Browserdruck ↔ LibreOffice-DOCX: je **6/6** bis 2 mm (max. **1,29 mm** mit Kontaktkopf, **1,75 mm** mit Kompaktkopf). Standard und Langfall haben in Browserdruck, Direkt-PDF und DOCX drei bzw. vier Dossierseiten. Alle 14 Praxisstationen bleiben erhalten; die CV-Texte auch nach Speichern und Wiederöffnen. Diagonal-Briefexport und 14 Standalone-Einzeltests grün. Word Desktop und vollständige Abnahme offen. **27/117 nutzbare Teile, 9 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### 21.12.2026 · Violet Pulse: Titelblatt

Das zehnte Titelblatt ist in der Vorlage auswählbar und importierbar. Es übernimmt den geneigten Violettverlauf mit zwei weichen Farbfeldern, den runden Fotorahmen und die Platzierung von Name und Beruf aus Main. Ohne Foto erscheint wie in Main der Initialenkreis. Die Farben der Titelseite bleiben unabhängig vom Innenakzent; die von Main vorgegebene Titelblattpalette wurde nicht geändert.

Main-Web ↔ Standalone-Web bei 390 und 1280 px: alle **7/7** geprüften Elementrahmen innerhalb von 2 mm und neun passende Farbstichproben je Breite. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto je **6/6** Textpositionen innerhalb 2 mm, maximal **0,97 mm**. Browserdruck, Direkt-PDF und DOCX: drei Dossierseiten, neun passende Farbproben; der editierbare Titelblatttext behält seine Positionen nach dem Speichern und Wiederöffnen. Diagonal-Titelblattregression und 14 Einzeltests grün. Word Desktop nicht geprüft. **28/117 nutzbare Teile, 9 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Die beiden Innenseiten von Violet Pulse folgen.

### 21.12.2026 · Violet Pulse: Motivationsschreiben

Der Brief verwendet die gemeinsame Dossier-Kopfzeile aus Main: Indigo mit violettem Verlauf beim Kontaktkopf, ein ruhiges Indigoband beim Kompaktkopf. Das frühere Pink wird bei den Innenfarben nicht wieder eingeführt; ausdrücklich anders gespeicherte Farben bleiben möglich. Die Dateien wurden mit demselben gemischten Standarddossier geprüft (Violet Pulse für Titel und Brief, Citrus für den Lebenslauf).

Main-Web ↔ Standalone-Web: **7/7 Textanker** innerhalb 2 mm, maximal **0,05 mm**, jeweils bei 390 und 1280 px für beide Kopfvarianten. Neun Farbstichproben pro Vergleich stimmen überein. Browserdruck ↔ LibreOffice-DOCX: **10/10** beim Kontaktkopf (max. **1,36 mm**), **9/9** beim Kompaktkopf (max. **0,23 mm**). Browserdruck, Direkt-PDF und DOCX bleiben dreiseitig; der editierbare Text behält nach Speichern und Wiederöffnen seine Positionen. Diagonal-Briefregression und 14 Einzeltests grün. Kopfmodus «Keiner», Langfälle und Word Desktop sind hier nicht abgenommen. **29/117 nutzbare Teile, 9 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes Violet-Pulse-Lebenslauf.

### 21.12.2026 · Violet Pulse: Lebenslauf

Violet Pulse steht jetzt mit Titelblatt, Lebenslauf und Motivationsschreiben zur Verfügung. Der Classic-Lebenslauf übernimmt den violetten Kopf, die feine Rahmung, die linksbündigen Rubriken und die gemeinsame Ausrichtung von Geburtsdatum und Kontaktzeilen. Der kompakte Kopf hatte im DOCX zuerst eine zusätzliche Seite; der bearbeitbare Text passt jetzt auf dieselbe Seitenzahl wie bei Browserdruck und Direkt-PDF.

Main-Web ↔ Standalone-Web: in beiden Kopfvarianten bei 390 und 1280 px je **6/6** Textanker bis 2 mm (max. **0,42 mm**) und sieben übereinstimmende Farbstichproben je Vergleich. Browserdruck ↔ LibreOffice-DOCX: je **6/6** bis 2 mm (max. **1,57 mm** mit Kontaktkopf, **0,92 mm** mit Kompaktkopf). Standard und Langfall haben drei bzw. vier Seiten; alle 14 Praxisstationen bleiben im Langfall erhalten. Die DOCX-Texte bleiben nach Speichern und Wiederöffnen erhalten. Word Desktop, individuelle Varianten und vollständige Abnahme bleiben offen. **30/117 nutzbare Teile, 10 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### 21.12.2026 · Ribbon: Titelblatt

Der Titel übernimmt den 48-mm-Waldgrünstreifen, das rechts gerundete Goldband, den runden Fotorahmen und die dunkle Fläche hinter «Bewerbung» aus Main. Das Foto bleibt separat austauschbar; ohne Foto erscheinen wie im Original die Initialen. Die Web-Ansicht übernimmt auch die ausgeglichene Umbruchlogik des Bewerbungstitels. Der editierbare DOCX-Titel kann innerhalb derselben Zeilenzahl anders umbrechen; das ist noch keine visuelle Vollabnahme.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px je **7/7** Elementrahmen innerhalb 2 mm. Elf Farbstichproben je Breite stimmen überein. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto je **7/7** geprüfte Textpositionen innerhalb 2 mm (max. **1,06 mm**); einzelne Zeilen des Bewerbungstitels sind nicht Teil dieser Kennzahl. Alle Exporte dreiseitig; nach Speichern und Wiederöffnen bleibt der editierbare Titelblatttext erhalten. Violet-Pulse-Titelblatt und 14 Standalone-Einzeltests weiterhin grün. Kein Word Desktop. **31/117 nutzbare Teile, 10 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Ribbon-Innenseiten folgen.

### 21.12.2026 · Ribbon: Motivationsschreiben

Der Brief übernimmt den waldgrünen Kopf und den goldenen Fuss aus Main. Geprüft ist ein gemischtes Standarddossier: Ribbon-Titelblatt und -Motivationsschreiben, Citrus-Lebenslauf. Der Kompaktkopf fügt keinen zweiten Farbstreifen über der Anschrift ein.

Main-Web ↔ Standalone-Web mit Kontakt- und Kompaktkopf: je **7/7** Textanker bis 2 mm (max. **0,05 mm**) und neun passende Farbstichproben bei 390 und 1280 px. Browserdruck ↔ LibreOffice-DOCX: **10/10** beim Kontaktkopf (max. **1,36 mm**), **9/9** beim Kompaktkopf (max. **0,23 mm**). Browserdruck, Direkt-PDF und DOCX bleiben dreiseitig; Text und Positionen bleiben nach Speichern und Wiederöffnen in LibreOffice erhalten. Violet-Pulse-Brief und 14 Einzeltests grün. Der Modus ohne Kopfzeile, Langfälle und Word Desktop sind nicht abgenommen. **32/117 nutzbare Teile, 10 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Ribbon-Lebenslauf folgt.

### Ribbon: Classic-Lebenslauf

Ribbon nutzt jetzt auch im CV das grüne Kopfband, den goldenen Abschluss, das kleinere Foto und den Classic-Satzspiegel von Main. Das Geburtsdatum bleibt editierbar im Kontaktfluss; kein zusätzlicher Rahmen. Kontaktkopf und Kompaktkopf behalten ihre unterschiedlichen Inhalte.

Main-Web ↔ Standalone-Web: je **6/6** Anker bis 2 mm bei 390 und 1280 px in beiden Kopfvarianten (max. **0,47 mm**). Je sieben Farbstichproben stimmen überein. Browserdruck ↔ LibreOffice-DOCX: je **6/6** innerhalb 2 mm (max. **1,14 mm** mit Kontaktkopf und **1,84 mm** mit Kompaktkopf). Der Kompaktkopf erzeugt keine zusätzliche DOCX-Seite mehr. Browserdruck, Direkt-PDF und DOCX behalten drei Seiten im Standard und vier im Langfall; alle 14 Praxisstationen bleiben vorhanden, und der DOCX-Text bleibt nach Speichern und Wiederöffnen erhalten. Die Messung ist keine vollständige 1:1-Abnahme; individuelle Layouts, Modus ohne Kopfzeile und Microsoft Word Desktop sind offen. **33/117 nutzbare Teile, 11 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Cove: Titelblatt

Der pflaumenfarbene 54-mm-Kopf und die abgerundete Korallecke, die Fotoposition und der Lehrbeginn als dezente Textzeile folgen Main. Das Titelblatt verwendet die gespeicherten Farben und Original-Blockgeometrien. Mit und ohne Foto steht der native DOCX-Export zur Verfügung; ohne Foto bleiben die Initialen sichtbar.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px je **7/7** Elementrahmen innerhalb von 2 mm (maximal **0,11 mm**), elf passende Farbproben und gleicher gedämpfter Lehrbeginn-Text. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto je **7/7** editierbare Textanfänge innerhalb von 2 mm (maximal **0,92 mm**). Der Rand der Korallenkurve weicht an fünf Höhen über Browserdruck, Direkt-PDF und DOCX um höchstens **0,5 mm** ab. Alle Varianten bleiben dreiseitig, der Titelblatttext unverändert nach Speichern und Wiederöffnen. Ribbon-Titelblattregression und 14 Einzeltests grün. Cove-Lebenslauf und Motivationsschreiben folgen; Word Desktop und vollständige Abnahme offen. **34/117 nutzbare Teile, 11 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Cove: Motivationsschreiben

Der Kontaktkopf ist wie in Main durchgehend pflaumenfarben. Der Kompaktkopf hat die separate, 8 mm hohe Korallecke; der Fuss wechselt bei 76 % Seitenbreite hart von Pflaume auf Koralle. Web und Direkt-PDF nutzen die gleichen Farben; DOCX übernimmt die originalen nativen Farbflächen, der Text bleibt editierbar.

Main-Web ↔ Standalone-Web: bei beiden Kopfmodi und bei 390/1280 px je **7/7** Textanfänge innerhalb 2 mm (max. **0,05 mm**) und neun passende Farbstichproben. Browserdruck ↔ LibreOffice-DOCX: **10/10** bis 2 mm mit Kontaktkopf (max. **1,36 mm**), **9/9** mit Kompaktkopf (max. **0,23 mm**). Das gemischte Testdossier bleibt im Browserdruck, Direkt-PDF und DOCX dreiseitig; Brieftext und Positionen bleiben nach Speichern und Wiederöffnen erhalten. Ribbon-Brief und 14 Einzeltests grün. Cove-Lebenslauf, Modus ohne Kopfzeile, Langfälle und Word Desktop bleiben offen. **35/117 nutzbare Teile, 11 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Cove: Classic-Lebenslauf

Das dritte Cove-Blatt übernimmt den Classic-Satzspiegel und den zweifarbigen Abschluss. Der Kontaktkopf des Lebenslaufs hat wie in Main die volle runde Korallecke; der Kompaktkopf behält die kleine Ecke. Das Motivationsschreiben behält dagegen seinen einfarbigen Kontaktkopf. Der native Export verwendet die passenden Farbflächen mit editierbarem Text.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px sowie beiden Kopfmodi je **6/6** Textanfänge innerhalb 2 mm (max. **0,47 mm**) und sieben übereinstimmende Farbstichproben. Browserdruck ↔ LibreOffice-DOCX: je **6/6** bis 2 mm, maximal **1,14 mm** mit Kontaktkopf und **1,84 mm** mit Kompaktkopf. Browserdruck, Direkt-PDF und DOCX bleiben im Standard dreiseitig und im Langfall vierseitig; alle 14 Praxisstationen und der editierbare Text bleiben auch nach Speichern und Wiederöffnen erhalten. Ribbon-CV und 14 Einzeltests grün. Individuelle Layouts, der Modus ohne Kopfzeile und Word Desktop sind hier nicht abgenommen. **36/117 nutzbare Teile, 12 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Sunrise: Titelblatt

Sunrise übernimmt die aktuelle Main-Gestaltung: warmer Kopf mit weichem Pfirsichton, goldene untere Farbfläche, versetztes Foto und dezenter Lehrbeginn. Der Direkt-PDF-Export rastert die lokale SVG-Grafik vor der Seitenaufnahme; dadurch bleiben Verlauf und Unschärfe erhalten. Im nativen DOCX werden die Farbfelder als Hintergrund gerendert; Titel, Kontakt und Beilagen bleiben editierbar.

Main-Web ↔ Standalone-Web: je **7/7** geprüfte Elementrahmen innerhalb 2 mm bei 390 und 1280 px. Elf Farbstichproben liegen in Web, Direkt-PDF und LibreOffice-DOCX innerhalb von neun RGB-Stufen je Kanal. Browserdruck ↔ LibreOffice-DOCX: mit und ohne Foto je **7/7** Textanfänge innerhalb 2 mm (max. **1,03 mm**). Exporte dreiseitig; Titelblatttext nach Speichern und Wiederöffnen positionsgleich. Cove-Titelblatt und 14 Einzeltests grün. Word Desktop nicht geprüft. **37/117 nutzbare Teile, 12 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Sunrise-Innenseiten folgen.

### Sunrise: Motivationsschreiben

Sunrise nutzt im Brief die einfarbige korallrote Kopfzeile und den goldenen unteren Abschluss von Main. Kontakt- und Kompaktkopf behalten ihre unterschiedlichen Inhalte; es kommt kein zusätzlicher Verlauf oder Dekostreifen dazu.

Main-Web ↔ Standalone-Web: in beiden Kopfmodi bei 390/1280 px je **7/7** geprüfte Textanfänge im 2-mm-Fenster (max. **0,05 mm**) und neun passende Farbstichproben. Browserdruck ↔ LibreOffice-DOCX: **10/10** bis 2 mm mit Kontaktkopf (max. **1,36 mm**), **9/9** mit Kompaktkopf (max. **0,23 mm**). Das gemischte Testdossier bleibt in Browserdruck, Direkt-PDF und DOCX dreiseitig. Brieftext und Positionen ändern sich nach Speichern und Wiederöffnen nicht. Cove-Brief und 14 Einzeltests grün. Sunrise-Lebenslauf, Langbrief, Modus ohne Kopfzeile und Word Desktop bleiben offen. **38/117 nutzbare Teile, 12 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Sunrise: Classic-Lebenslauf

Die korallrote Kopfzeile, der goldene Fuss, die abgerundete Schreibfläche, die weichen Hintergrundformen und die Rubriklinien orientieren sich am Main-Web. Der Standard-Satzspiegel hat 17 mm Seitenabstand; gespeicherte Ränder und Schriftoptionen bleiben Vorrang. Der DOCX-Export hält die Hintergrundgrafik vom editierbaren Inhalt getrennt.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px und beiden Kopfmodi je **6/6** geprüfte Textanfänge innerhalb 2 mm (max. **1,43 mm**) und sieben passende Farbstichproben je Vergleich. Die Vergleiche verwenden denselben importierten synthetischen Beispieldatensatz.

Im Standarddossier bleiben Browserdruck, Direkt-PDF und LibreOffice-DOCX dreiseitig, im Langfall vierseitig. Die 14 Praxisstationen und der editierbare Text bleiben im DOCX auch nach Speichern und Wiederöffnen erhalten. Im Standard mit Kontaktkopf liegen **6/6** geprüfte Textanfänge Browserdruck ↔ LibreOffice-DOCX innerhalb von 2 mm (max. **1,36 mm**). Individuelle Layouts, Modus ohne Kopfzeile und Word Desktop sind nicht abgenommen.

Der Kompaktkopf bleibt nun ebenfalls dreiseitig, mit **6/6** Textanfängen im 2-mm-Fenster (max. **1,19 mm**). Sieben Farbstichproben je Seite bestehen in Browserdruck, Direkt-PDF und gerendertem DOCX. Cove-CV und alle 14 Standalone-Einzeltests grün. **39/117 nutzbare Teile, 13 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Ledger: Titelblatt

Das Titelblatt übernimmt aus dem bestehenden Profil den 26-mm-Masthead und die 72-mm-Indexfläche. Die Web-Ansicht übernimmt zudem die aus Main gemessenen Verschiebungen für Foto, Titel und Kontakt. Foto, Text und Lehrbeginn bleiben getrennte Elemente; das DOCX verwendet native Textfelder statt eines Seitenbildes.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px je **7/7** geprüfte Rahmen innerhalb von 2 mm. Browserdruck ↔ LibreOffice-DOCX: mit Foto und mit Initialen je **6/6** Textanfänge bis 2 mm, max. **1,04 mm**. Neun Farbstichproben passen in Main-Web, Standalone-Web, Direkt-PDF und gerendertem DOCX. Die drei Seiten und der Titelblatttext bleiben beim Speichern und Wiederöffnen erhalten. Sunrise-Titelblattregression und 14 Einzeltests grün. Ledger-Innenseiten und vollständige Abnahme offen; Word Desktop nicht geprüft. **40/117 nutzbare Teile, 13 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**
### Ledger: Motivationsschreiben

Die Web-Ansicht übernimmt den dunkelblauen Kopf aus Main mit einem 9-mm-Sandindex im Kompaktmodus. Der leere Standardfuss bleibt ohne Farbbalken, aber sein Platz bleibt reserviert. Explizite Farben und Fusszeilentext werden nicht ausgeblendet. Word nutzt separat editierbaren Text und reine Dekorformen.

In beiden Kopfmodi bei 390/1280 px: je **7/7** geprüfte Textanfänge Main-Web ↔ Standalone-Web innerhalb 2 mm, max. **0,05 mm**. Browserdruck ↔ LibreOffice-DOCX: **10/10** mit Kontaktkopf (max. **1,36 mm**), **9/9** mit Kompaktkopf (max. **0,23 mm**). Neun Farbstichproben pro Modus passen in Main-Web, Standalone-Web, Direkt-PDF und gerendertem DOCX. Gemischtes Testdossier (Citrus-CV) überall drei Seiten; DOCX-Textpositionen bleiben nach Speichern/Wiederöffnen gleich. Sunrise-Brief-Regressionsprobe und 14 Einzeltests grün. Ledger-CV, Langbrief, individuelle Layouts und Word Desktop bleiben offen. **41/117 nutzbare Teile, 13 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

### Ledger: Classic-Lebenslauf

Ledger ist als dreiteiliges Grunddossier nutzbar. Der Lebenslauf übernimmt den einspaltigen Satzspiegel (20 mm), den kleineren Porträtblock, das dunkle Band und den Sandindex im Kompaktkopf. Rubriken sind im Standard linksbündig und ohne Linien oder Pillen. Der DOCX-Export verwendet editierbare Tabellen für Kontakt, Datums- und Sprachspalten, keine Seitenbilder.

Main-Web ↔ Standalone-Web: bei 390/1280 px und in beiden Kopfmodi je **6/6** geprüfte Textanfänge innerhalb von 2 mm (max. **0,94 mm**) und sieben passende Farbstichproben. Browserdruck ↔ LibreOffice-DOCX: **8/8** mit Kontaktkopf (max. **1,85 mm**), **8/8** mit Kompaktkopf (max. **1,19 mm**). Browserdruck, Direkt-PDF und gerendertes DOCX zeigen dieselben geprüften Farbflächen und bleiben bei drei Standardseiten bzw. vier Seiten im Langfall mit 14 Praktika. Text bleibt beim Speichern/Wiederöffnen erhalten. Sunrise-Lebenslauf-Regressionsprobe und 14 Einzeltests grün. Individuelle Layouts und Word Desktop sind nicht abgenommen. **42/117 nutzbare Teile, 14 vollständige Grundvorlagen, 0/39 vollständig abgenommen.**

Nächster Schritt: Prism-Titelblatt gegen Main abgleichen; erst Web, dann Direkt-PDF und natives DOCX mit Foto und ohne Foto.

### Prism: Titelblatt

Die zwei diagonalen Flächen stammen aus demselben Prism-Profil wie der native Export. Das Foto folgt der Main-Position und Skalierung; Name, Berufstitel und Lehrbeginn stehen links auf der hellen Fläche. Ohne Foto bleiben die Initialen erhalten. Ort und Datum bleiben als Text editierbar: Für die unterschiedlichen Blautöne misst der Export die Zeichenbreiten und setzt die passende Textfarbe pro Teil der Zeile.

Main-Web ↔ Standalone-Web: bei 390/1280 px je **7/7** geprüfte Rahmen innerhalb von 2 mm. Browserdruck ↔ LibreOffice-DOCX: mit Foto und Initialen je **7/7** geprüfte Textpositionen innerhalb von 2 mm (max. **1,17 mm**). Neun Farbstichproben passen in beiden Web-Ansichten, Direkt-PDF und gerendertem DOCX. Drei Seiten und editierbarer Titelblatttext bleiben nach Speichern und Wiederöffnen gleich. Ledger-Titelblatt-Regressionsprobe und 14 Einzeltests grün. **43/117 nutzbare Teile, 14 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Prism-Motivationsschreiben und Lebenslauf folgen; Word Desktop noch nicht geprüft.

### Prism: Motivationsschreiben

Kontakt- und Kompaktkopf übernehmen die dunkelblau-königsblaue Diagonale aus Main, der Fuss bleibt hellblau. Die Standalone-Web-Ansicht und der DOCX-Export verwenden dieselben dekorativen Flächen und Verlaufsstopps. Der Brief und die Kontaktdaten bleiben editierbarer Text, die Dekoration ist davon getrennt.

Main-Web ↔ Standalone-Web: bei 390/1280 px und in beiden Kopfmodi je **7/7** geprüfte Textanfänge innerhalb von 2 mm (max. **0,05 mm**). Browserdruck ↔ LibreOffice-DOCX: **10/10** mit Kontaktkopf (max. **1,36 mm**), **9/9** mit Kompaktkopf (max. **0,23 mm**). Zehn Farbstichproben passen in beiden Web-Ansichten, Direkt-PDF und gerendertem DOCX. Das Testdossier mit Citrus-CV bleibt dreiseitig; der editierbare Brieftext bleibt beim Speichern und Wiederöffnen unverändert. Ledger-Brief-Regressionsprobe und 14 Einzeltests grün. **44/117 nutzbare Teile, 14 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Prism-Lebenslauf, Langbrief, individuelle Kopflayouts und Word Desktop sind noch offen.

### Prism: Classic-Lebenslauf

Das dritte Prism-Dokument nutzt den klassischen einspaltigen Satzspiegel des Originals: 20 mm seitlicher Einzug, kompakter Porträtblock und linksbündige Rubriken mit durchgehender Linie. Kontakt- und Kompaktkopf übernehmen das blau geteilte Prism-Band. Automatisch aus der Vorlage eingesetzte Farben gelten nicht als Benutzerüberschreibung; bewusst gesetzte Kopffarben behalten Vorrang. Web und Direkt-PDF nutzen das gleiche SVG mit Gradienten in A4-Proportionen. Das DOCX enthält einen nativen, editierbaren Textfluss mit Kontakt-, Datums- und Sprachspalten.

Main-Web ↔ Standalone-Web: je **6/6** Textpositionen bei 390 und 1280 px in beiden Kopfmodi innerhalb von 2 mm (max. **1,07 mm**). Browserdruck ↔ LibreOffice-DOCX: **8/8** Kontaktkopf (max. **1,64 mm**) und **8/8** Kompaktkopf (max. **1,87 mm**). Farbstichproben in beiden Web-Ansichten, Direkt-PDF und DOCX abgeglichen. Standarddossiers bleiben dreiseitig, das lange Dossier vierseitig mit allen 14 Praktika; Text und Seitenzahl bleiben beim Speichern und Wiederöffnen erhalten. Ledger-CV-Regressionsprobe und 14 Einzeltests grün. Abweichende importierte Positionierungen, individuelle Kopflayouts und Word Desktop sind noch nicht vollständig abgenommen.

**45/117 nutzbare Teile, 15 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Nächster Schwerpunkt: Gallery, beginnend mit dem visuellen Abgleich des Titelblatts.

### Gallery: Titelblatt

Die Standalone-Ansicht verwendet dieselben beiden abgerundeten Farbflächen wie der native Export: das pflaumenfarbene Namensband und die halbtransparente Sandfläche. Die Main-Geometrie für das quadratische Foto und die verschobene Orts-/Datumszeile ist übernommen. Ohne Foto bleiben Initialen sichtbar. Im Original ist die Orts-/Datumszeile mit der Standardpalette auf dem Namensband kaum lesbar; die Standalone-Webansicht bildet diesen bestehenden Zustand nach. Die Zeile bleibt im DOCX editierbar. Die Lesbarkeit ist als offener Punkt der finalen visuellen Abnahme festgehalten, nicht als neue Gestaltung dieses Ports.

Main-Web ↔ Standalone-Web: bei 390/1280 px je **8/8** geprüfte Rahmen innerhalb von 2 mm, maximale Achsabweichung **0,12 mm**. Browserdruck ↔ LibreOffice-DOCX: mit Foto und mit Initialen je **8/8** editierbare Textpositionen innerhalb von 2 mm (max. **1,54 mm**). Zehn Farbstichproben passen in den Web-Ansichten, im Direkt-PDF und im gerenderten DOCX. Drei Seiten, Foto bzw. Initialen und editierbarer Titelblatttext sind geprüft; Seitenzahl und Text blieben beim Speichern/Wiederöffnen erhalten. Prism-Titelblatt-Regressionsprobe und 14 Einzeltests grün. Word Desktop nicht geprüft.

**46/117 nutzbare Teile, 15 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Gallery-Motivationsschreiben mit der Main-Kopf-/Fussgestaltung.

### Gallery: Motivationsschreiben

Der Brief übernimmt die schmale Pflaumenleiste am rechten Rand und den abgerundeten, leicht transparenten Sandfuss aus Main. Der Kompaktkopf bleibt unauffällig; der Kontaktkopf zeigt wie im Main-Test das pflaumenfarbene Band mit dunklem Text. Dessen Kontrast ist bei der endgültigen visuellen Abnahme noch zu prüfen. Der DOCX-Export nutzt native, bearbeitbare Absätze und Textfelder; nur die Seitendekoration ist als Hintergrund umgesetzt.

Main-Web ↔ Standalone-Web: in beiden Kopfmodi bei 390 und 1280 px je **7/7** geprüfte Textanfänge innerhalb von 2 mm (max. **0,05 mm**). Browserdruck ↔ LibreOffice-DOCX: **10/10** im Kontaktkopf-Modus (max. **1,36 mm**), **9/9** im Kompaktkopf-Modus (max. **0,23 mm**). Zehn Farbstichproben je Modus in den beiden Web-Ansichten, im Direkt-PDF und im gerenderten DOCX abgeglichen. Das Testdossier mit Citrus-CV bleibt dreiseitig und der Brieftext bleibt nach Speichern/Wiederöffnen unverändert. Prism-Brief-Regressionsprobe und 14 Einzeltests grün.

**47/117 nutzbare Teile, 15 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Nächster Schritt: Gallery-Lebenslauf. Langbriefe, abweichende Kopf-/Fusseinstellungen und Word Desktop bleiben für die vollständige Abnahme offen.

### Gallery: Classic-Lebenslauf

Der Lebenslauf übernimmt die graue Seitenleiste, den gerundeten Fuss, den transparenten Standardkopf und den Satzspiegel des Main-Web. Der Text bleibt linksbündig und editierbar. Der native Export hält Datum und Titel sowie die Sprachspalten in regulären Tabellen. Die verbreiterte Sprachspalte verhindert den unerwünschten Umbruch von «Französisch». Gespeicherte Ränder, Folgeseitenabstände und eigene Farbwerte bleiben erhalten.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px in beiden Kopfmodi je **6/6** geprüfte Textanfänge bis 2 mm, maximal **0,49 mm**. Browserdruck ↔ LibreOffice-DOCX: je **8/8** geprüfte Textanfänge bis 2 mm mit Kontakt- und Kompaktkopf (max. **1,73 mm**). Die geprüften Farbflächen stimmen zwischen Web-Ansichten, Browserdruck, Direkt-PDF und gerendertem DOCX überein. Das Standarddossier bleibt dreiseitig, der Langfall vierseitig mit allen 14 Praktika; der Text blieb nach Speichern und Wiederöffnen erhalten. Individuelle Layouts und Word Desktop sind noch nicht abgenommen.

**48/117 nutzbare Teile, 16 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Nächster Schwerpunkt: Edge-Titelblatt gegen Main abgleichen, dann Direkt-PDF und editierbares DOCX prüfen.

Re-Check des Modern-Editors: Ein alter, ungenutzter Cove-Ausdruck referenzierte beim Modern-Lebenslauf eine nicht definierte Variable. Nach dem Entfernen bestehen der vollständige Modern-Neu-/Wiederöffnen-/Exporttest sowie der Citrus-Editor-Test mit vier Vorlagenwechseln, PDF/DOCX und ohne ausgehende Requests.

### Edge: Titelblatt

Das Titelblatt übernimmt die drei Flächen des bestehenden Edge-Profils: die dunkle 24-mm-Kopfzeile, den schmalen blauen Index und die ausgesparte blaue Verlaufsecke. Die Geometrie kommt aus dem gemeinsamen Vorlagenprofil, die Schrift und die Felder aus dem bestehenden Editor. Das Standalone-PDF verwendet die gleiche Darstellung wie die Web-Ansicht. Foto bzw. Initialen bleiben getrennt vom Titel und den editierbaren Textfeldern.

Main-Web ↔ Standalone-Web: je acht Rahmen bei 390 und 1280 px mit Foto sowie Initialen innerhalb von 2 mm. Browserdruck ↔ LibreOffice-DOCX: mit Foto und Initialen je **8/8** geprüfte Textanfänge innerhalb von 2 mm (max. **0,85 mm**). Zehn Farbproben stimmen in den Web-Ansichten und Exporten überein. Das gemischte Dossier bleibt dreiseitig, der Titelblatttext bleibt nach Speichern und Wiederöffnen erhalten. Gallery-Titelblatt-Regressionsprobe und 14 Einzeltests grün. Word Desktop nicht geprüft.

**49/117 nutzbare Teile, 16 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Edge-Motivationsschreiben mit der Original-Innenseite abgleichen.

### Edge: Motivationsschreiben

Die dunkelblaue 7-mm-Seitenleiste und der kurze blaue Streifen folgen dem gemeinsamen Vorlagenprofil. Der Kontaktkopf liegt in einem eingerückten dunklen Feld mit heller Schrift. Im Kompaktmodus entfällt das Feld, nicht aber der Seitenakzent; der Absender bleibt im Brieftext. Der Standardfuss erhält keine zusätzliche Fläche. Eigene Kopf- und Fussfarben bleiben möglich.

Bei 390/1280 px stimmen die zehn Farbstichproben je Kopfmodus überein. Main-Web ↔ Standalone-Web: je 9/9 Textanfänge mit Kontaktkopf (max. **1,00 mm**) sowie 7/7 mit Kompaktkopf (max. **0,05 mm**). Browserdruck ↔ LibreOffice-DOCX: **10/10** mit Kontaktkopf (max. **1,36 mm**), **9/9** mit Kompaktkopf (max. **0,23 mm**). Browserdruck, Direkt-PDF und DOCX bleiben beim gemischten Standarddossier dreiseitig; im DOCX bleibt der Brieftext auch nach Speichern und Wiederöffnen erhalten. Gallery-Brief-Regressionsprobe und alle 14 Einzeltests grün. Individuelle und lange Briefvarianten sowie Word Desktop sind noch nicht abgenommen.

**50/117 nutzbare Teile, 16 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Nächster Schritt: Edge-Lebenslauf mit beiden Kopfmodi und langem Testdossier.

### Edge: Classic-Lebenslauf

Der Lebenslauf hat wie in Main den 17-mm-Satzspiegel, die graue linke Leiste, den feinen Rahmen und linksbündige Rubriken. Beim Kontaktkopf stehen die Angaben ohne dunklen Kasten auf dem Papier. Der Kompaktkopf verbindet die Leiste mit dem blauen Winkel. Der native Export trennt die Dekoration vom editierbaren Inhalt.

Main-Web ↔ Standalone-Web: in beiden Kopfmodi bei 390 und 1280 px je **6/6** Textanfänge bis 2 mm, max. **0,49 mm**. Browserdruck ↔ LibreOffice-DOCX: je **8/8** Textanfänge bis 2 mm, max. **1,73 mm**. Farbproben einschliesslich der blauen Kompaktakzente passen in beiden Web-Ansichten, Direkt-PDF und gerendertem DOCX. Das Standarddossier bleibt dreiseitig, der Langfall vierseitig; alle 14 Praktika bleiben beim Speichern und Wiederöffnen erhalten. Gallery-Lebenslauf-Regressionsprobe und 14 Einzeltests grün. Individuelle Layouts und Word Desktop sind noch nicht abgenommen.

**51/117 nutzbare Teile, 17 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Nächster Schwerpunkt: Petrol-Titelblatt mit Main abgleichen.

### Petrol: Titelblatt

Standalone verwendet den Verlauf und die Farbwerte direkt aus Main: Dunkelblau bleibt oben stehen, geht in Petrol über und läuft weich ins Papier aus. Fotorahmen und Initialenvariante folgen dem Original. Die Vorlage bleibt in gespeicherten Dossiers unter `colorful` lesbar.

Main-Web ↔ Standalone-Web: bei 390 und 1280 px, mit und ohne Foto, je **8/8** Rahmen unter 2 mm (max. **0,12 mm**). Browserdruck ↔ LibreOffice-DOCX: je **7/7** editierbare Textanfänge unter 2 mm (max. **0,88 mm**). Zehn Farbstichproben passen auf Mobil/Desktop und in den Exporten. Das gemischte Standarddossier bleibt in allen Exporten dreiseitig; der Titelblatttext bleibt beim Speichern und Wiederöffnen editierbar. Edge-Titelblatt und 14 Einzeltests grün. Benutzerdefinierte Anordnungen und Word Desktop noch nicht abgenommen.

**52/117 nutzbare Teile, 17 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt das Petrol-Motivationsschreiben.

### Petrol: Motivationsschreiben

Der Kontaktkopf übernimmt die drei gruppierten Zeilen aus Main; im Kompaktmodus stehen die Kontaktdaten im Brief und der dunkelblaue Kopf läuft über Petrol in den hellen Akzent aus. Die schmale Fussleiste erhält ohne benutzerdefinierte Beschriftung keinen zusätzlichen Namen.

Main-Web ↔ Standalone-Web: je **9/9** Textanfänge im Kontaktkopf-Modus und **7/7** im Kompaktmodus unter 2 mm (max. **0,05 mm**, 390/1280 px). Browserdruck ↔ LibreOffice-DOCX: je **10/10** unter 2 mm, maximal **1,36 mm** mit Kontaktkopf bzw. **0,23 mm** kompakt. Zehn Farbstichproben stimmen in den Vergleichsbildern und Exporten überein. Das gemischte Standarddossier bleibt dreiseitig, und der Brieftext bleibt beim Speichern und Wiederöffnen erhalten. Edge-Brief und 14 Einzeltests grün. Lange und individuell gestaltete Briefe und Word Desktop sind nicht abgenommen.

**53/117 nutzbare Teile, 17 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt der Petrol-Lebenslauf.

### Petrol: Classic-Lebenslauf

Das Original bleibt erkennbar: gemeinsamer dunkelblauer Kontaktkopf oder kompakter Petrol-Verlauf, darunter die helle Porträtkarte mit linkem Strich. Die schmale Fussleiste bleibt unbeschriftet. Der native Export behält das Geburtsdatum und den übrigen Text bearbeitbar.

Main-Web ↔ Standalone-Web: je **6/6** Positionen in beiden Kopfvarianten bei 390 und 1280 px unter 2 mm (max. **0,47 mm**). Browserdruck ↔ LibreOffice-DOCX: je **8/8** unter 2 mm (max. **1,82 mm** Kontaktkopf, **1,89 mm** Kompaktkopf). Farbstichproben einschliesslich Porträtkarte und Fussleiste passen in den Web-Ansichten und Exporten; feinere Unterschiede im Schriftsatz bleiben. Das Standarddossier bleibt dreiseitig, der Langfall vierseitig mit allen 14 Praxisstationen; Text bleibt nach Speichern und Wiederöffnen erhalten. Edge-Lebenslauf-Regressionsprobe und 14 Einzeltests grün. Individuelle Layouts und Word Desktop nicht abgenommen.

**54/117 nutzbare Teile, 18 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt das Studio-3-Titelblatt.

### Studio 3: Titelblatt

Standalone verwendet die Kontur des Originals mit schrägem dunkelgrünem Feld, gerundeter Teal-Fläche und rundem Foto bzw. Initialen. Im nativen DOCX liegen Fotoeinfassung und Initialenscheibe über dem Hintergrund; der Text bleibt editierbar. Beim Standarddatum, das die Farbkante berührt, verwendet der native Export die auf Teal abgestimmte Schriftfarbe ohne Text zu verschieben.

Main-Web ↔ Standalone-Web: je **8/8** Rahmen bei 390 und 1280 px mit und ohne Foto unter 2 mm (max. **0,12 mm**). Browserdruck ↔ LibreOffice-DOCX: je **7/7** editierbare Textanfänge unter 2 mm (max. **0,99 mm**). Zehn Farbstichproben passen in den Web-Ansichten und Exporten. Das gemischte Standarddossier bleibt in allen Formaten dreiseitig; Titelblatttext und Initialen bleiben beim Speichern und Wiederöffnen erhalten. Petrol-Titelblatt und 14 Einzeltests grün. Individuelle Anordnungen und Word Desktop nicht abgenommen.

**55/117 nutzbare Teile, 18 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt das Studio-3-Motivationsschreiben.

### Studio 3: Motivationsschreiben

Der breite dunkelgrüne Kontaktkopf und der kürzere zweifarbige Kompaktkopf folgen Main. Das Papier bleibt hellgrün, ohne dekorative Fussleiste. Beide Varianten sind als PDF und bearbeitbares DOCX verfügbar.

Main-Web ↔ Standalone-Web: je **7/7** Textpositionen bei 390 und 1280 px unter 2 mm (max. **0,05 mm**). Browserdruck ↔ LibreOffice-DOCX: je **10/10** unter 2 mm (max. **1,36 mm** Kontaktkopf, **0,58 mm** Kompaktkopf). Zwölf Farbstichproben je Variante passen in den Web-Vergleichen und Exporten. Das gemischte Testdossier bleibt dreiseitig, und der Brieftext bleibt beim Speichern und Wiederöffnen erhalten. Petrol-Brief und 14 Einzeltests grün. Individuell gestaltete und lange Briefe sowie Word Desktop sind nicht abgenommen.

**56/117 nutzbare Teile, 18 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt der Studio-3-Lebenslauf.

### Studio 3: Classic-Lebenslauf

Die gerundete Kopf-Fläche, der feine Rahmen und die Rubriken mit kurzen Teal-Akzenten und waagrechten Linien folgen dem Original. Der Text bleibt im DOCX bearbeitbar; die waagrechte Linie folgt ihrer Rubrik auch bei einem Seitenumbruch.

Main-Web ↔ Standalone-Web: je **6/6** geprüfte Textpositionen bei 390 und 1280 px unter 2 mm (max. **1,17 mm**). Browserdruck ↔ LibreOffice-DOCX: je **9/9** unter 2 mm (max. **1,58 mm** mit Kontaktkopf bzw. **1,49 mm** kompakt). Farbflächen und waagrechte Rubriklinie wurden in Web, PDF und DOCX geprüft; Unterschiede in einzelnen Schriftgrössen und im Schriftsatz bleiben. Standarddossier dreiseitig, Langfall vierseitig mit allen 14 Praxisstationen, auch nach Speichern und Wiederöffnen des DOCX. Petrol-Lebenslauf und Studio-3-Brief sowie 14 Einzeltests grün. Individuelle Anordnungen und Word Desktop sind nicht abgenommen.

**57/117 nutzbare Teile, 19 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes folgt das Studio-2-Titelblatt.

### Studio 2: Titelblatt

Nur das Titelblatt ist freigeschaltet; Studio-2-Lebenslauf und -Motivationsschreiben bleiben ausgenommen. Die zwei 96-mm-Farbflächen, die gerundete gelbe Ecke und der Fotoversatz folgen Main. Die Verläufe entsprechen studio-rework.css und sind in PDF und DOCX erhalten. Beim stock Datum, dessen Buchstaben die Farbgrenze berühren, wird transparentes DOCX-Standardtintenverhalten gegen die dominante gelbe Fläche berechnet; der Entwurf bleibt unverändert.

Geprüft mit demselben Dossier auf Main und Standalone, mit Porträt und mit Initialen, bei 390/1280 px: 8/8 Rahmen je Variante, maximal 0,12 mm. Zehn Farbproben stimmen in Web, Druckansicht, Browser-PDF und LibreOffice überein (max. acht RGB-Stufen). 7/7 editierbare Textanker je Variante innerhalb 2 mm, höchstens 1,04 mm; drei Seiten pro Export und unveränderte Titelblatt-Wortpositionen nach DOCX-Speichern und Wiederöffnen in LibreOffice. Studio-3-Titelblatt-Regressionsprobe und 14 Standalone-Unit-Tests grün; Microsoft Word Desktop und individuelle Studio-2-Layouts nicht geprüft.

**58/117 nutzbare Teile, 19 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes Studio 2 Motivationsschreiben.

### Studio 2: Motivationsschreiben

Der dunkelblaue Kopf und das gelbe Signal folgen Main: Der Kontaktkopf überdeckt den oberen Teil des gelben Feldes; der Kompaktkopf zeigt das Feld ab 18 mm, mit heller Fortsetzung auf dem Papier bis 40 mm. Keine zusätzliche Fussleiste. Der native Standard-Kontaktbrief nutzt den gemessenen editierbaren Textfluss statt der älteren Absatzabstände.

Bei 390/1280 px je 7/7 Main↔Standalone-Textpositionen innerhalb von 0,05 mm. Je 10/10 editierbare DOCX-Positionen innerhalb von 2 mm (Kontaktkopf maximal 1,36 mm, kompakt 0,58 mm). 16 Farbstichproben je Modus stimmen zwischen Main, Standalone, Browser-PDF und LibreOffice innerhalb acht RGB-Stufen überein. Gemischte Dossiers bleiben dreiseitig; Textpositionen des Briefs beim Speichern und Wiederöffnen in LibreOffice unverändert. Studio-3-Brief und 14 Standalone-Einzeltests grün. Individuelle und lange Studio-2-Briefe sowie Word Desktop nicht abgenommen.

**59/117 nutzbare Teile, 19 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes der Studio-2-Lebenslauf.

### Studio 2: Classic-Lebenslauf

Die rechte Schreibspalte, der graue Signalbereich über dem Kopf, die feine A4-Umrandung sowie goldene linke und dunkle waagrechte Rubriklinien folgen der tatsächlich gerenderten Main-Ansicht. Der Grundaufbau nutzt die vorhandene Classic-Paginierung. Die nativen Standard-Absätze bleiben editierbar; das kompakte Raster hält den Familienblock unter dem Foto und lässt zwischen Sprachen und Interessen den nötigen Abstand.

Bei 390 und 1280 px in beiden Kopfmodi 6/6 geprüfte Main↔Standalone-Textpositionen innerhalb von 2 mm (max. 1,94 mm). Im in LibreOffice gerenderten DOCX lagen je 9/9 Textpositionen innerhalb von 2 mm (mit Kontaktkopf max. 1,72 mm, kompakt max. 1,33 mm). Farbproben und waagrechte Rubriklinien in Web, PDF und DOCX geprüft; einzelne Schrift- und Umbruchdetails bleiben unterschiedlich. Standarddossier 3 Seiten, Langfall 4 Seiten mit allen 14 Praxisstationen, auch nach Speichern und Wiederöffnen. Studio-3-Lebenslauf-Regressionsprobe und 14 Einzeltests grün. Individuelle Layouts und Word Desktop noch nicht abgenommen.

**60/117 nutzbare Teile, 20 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Forest-Flow-Titelblatt.

### Forest Flow: Titelblatt

- Das Titelblatt übernimmt die Main-Geometrie und -Farben: durchgehender 16-mm-Rand, gerundetes Teal-Feld mit kurzer Sage-Naht, gerahmtes Rundfoto bzw. Initialen und weisser Lehrbeginn-Text in der grünen Pille. Farbwahl und Elemente bleiben separat bearbeitbar.
- Main-Web gegen Standalone-Web bei 390 und 1280 px: acht Feldrahmen mit/ohne Foto verglichen; maximale Achsenabweichung 0,13 mm. Der separate Export-Check prüft zehn Farbpunkte, das Foto bzw. Initialen und sieben editierbare Textanker (max. 0,76 mm Browser-Druck ↔ Writer). Beide Testdossiers behalten drei Seiten, auch nach DOCX-Speichern und Wiederöffnen in LibreOffice.
- Studio-2-Titelblatt-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Keine Veröffentlichung, keine Änderungen auf Main, Render oder Dev.

**61/117 nutzbare Teile, 20 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Forest-Flow-Motivationsschreiben.

### Forest Flow: Motivationsschreiben

- Die grüne 10-mm-Seitenleiste, der dezent getönte Kreis und das Kontaktfeld (x=34–187 mm) entsprechen dem Main-Layout. Im kompakten Modus bleibt das Feld frei; die Absenderangaben stehen im Brief. Keine zusätzliche kompakte Fusszeile.
- Main-Web gegen Standalone-Web auf 390/1280 px: 7/7 Textanker je Modus, maximal 0,05 mm. 19 Farbpunkte je Vergleich prüfen Papier, Leiste, Kreis, Kopf- und Fussbereich in beiden Modi. Direktes PDF und editierbares DOCX behalten drei Dossierseiten. 10/10 DOCX-Textanker je Modus innerhalb 2 mm (max. 1,36 mm Kontaktkopf / 0,23 mm kompakt); LibreOffice-Speichern und Wiederöffnen bestätigt unveränderte Textpositionen im Brief.
- Studio 2 Regression und 14 Modultests bestanden; Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**62/117 nutzbare Teile, 20 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Forest-Flow-Lebenslauf.

### Forest Flow: Classic-Lebenslauf

- Die linke Leiste, der dünne Rahmen und die Kontaktkopf-Grafik folgen Main. Kompakt bleibt der Kopf ohne gefüllten Balken; Rubrikentitel bleiben linksbündig ohne Pille und ohne führenden Strich. Die feine horizontale Linie rechts vom Titel bleibt sichtbar.
- Main-Web gegen Standalone-Web auf Handy und Desktop: 6/6 Textanker je Kopfmodus innerhalb 2 mm (höchstens 1,65 mm), mit Farbstichproben. Browser-Druck gegen editierbares DOCX: 9/9 je Kopfmodus (max. 1,72 mm Kontaktkopf / 1,81 mm kompakt). PDF und DOCX mit 3 Seiten im Standarddossier und 4 im Langdossier; alle 14 Praktika erhalten. LibreOffice-Speichern/Wiederöffnen und horizontale Rubriklinie geprüft.
- Forest-Flow-Brief-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**63/117 nutzbare Teile, 21 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Aurora-Titelblatt.

### Aurora: Titelblatt

- Originales blau-violettes Verlaufsfeld mit 60-mm-Rundung und separates editierbares Fussband. Rundfoto und Initialenvariante, Lehrbeginn-Pille und originaler Kontakt-/Beilagenblock bleiben erhalten.
- Acht Feldrahmen in Main-Web und Standalone-Web auf Handy und Desktop geprüft, mit und ohne Foto: maximal 0,11 mm Abweichung pro Achse. Acht editierbare Textanker im Browser-Druck ↔ LibreOffice-DOCX: maximal 1,11 mm je Variante. Zehn Farbpunkte über beide Web-Ansichten und die Exporte geprüft. Beide Dossiers behalten drei Seiten, auch nach DOCX-Speichern und Wiederöffnen in LibreOffice.
- Forest-Flow-Titelblatt-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**64/117 nutzbare Teile, 21 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Aurora-Motivationsschreiben.

### Aurora: Motivationsschreiben

- Main-konformer cyanfarbener Kontaktkopf mit dunkler Schrift und zusätzlichem Abstand zur Empfängeradresse. In der kompakten Ansicht bleibt der blau-violette Verlauf erhalten. In beiden Varianten schliesst ein 3-mm-Fussband die Seite ab.
- Bei 390 und 1280 px liegen sämtliche geprüften Main↔Standalone-Textpositionen innerhalb 0,05 mm (9 mit Kontaktkopf, 7 kompakt). Je 10/10 editierbare Textanker im Browser-Druck ↔ LibreOffice-DOCX innerhalb von 2 mm (max. 1,36 mm Kontaktkopf, 0,23 mm kompakt). 19 Farbpunkte pro Variante vergleichen Main, Standalone und Exporte. Beide Standarddossiers bleiben in Browser-Druck, PDF, DOCX und nach LibreOffice-Speichern und Wiederöffnen dreiseitig.
- Forest-Flow-Brief-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**65/117 nutzbare Teile, 21 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Aurora-Lebenslauf.

### Aurora: Classic-Lebenslauf

- Blau-violetter Kopfverlauf und violettes Fussband wie Main. Originale Foto-/Namensposition, ruhige Kontaktzeilen und linksbündige Rubriken mit horizontalem Strich dahinter. Kleinere Unterschiede bei Schriftgewicht und Rubrikgrösse bleiben sichtbar.
- Main-Web ↔ Standalone-Web bei 390/1280 px: je 6/6 Textanker innerhalb 2 mm (max. 1,48 mm). Browser-Druck ↔ editierbares DOCX: je 9/9 innerhalb 2 mm (max. 1,06 mm Kontaktkopf / 2,00 mm kompakt). In beiden Kopfmodi sind die Rubriklinien und Farbstichproben sichtbar; 3 Seiten im Standarddossier und 4 im langen Beispiel mit allen 14 Praktika, auch nach DOCX-Speichern und Wiederöffnen in LibreOffice.
- Aurora-Brief- und Forest-Flow-CV-Regression sowie 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**66/117 nutzbare Teile, 22 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Mono-Luxe-Titelblatt.

### Mono Luxe: Titelblatt

- Das cremefarbene Papier, der schwarze 32-mm-Kopf mit feiner Messinglinie, Rundfoto/Initialen und Lehrbeginn-Pille bleiben erhalten. Die statische Ansicht verwendet die vorhandenen Vorlagenfarben, Geometrie und Foto-Transformation.
- Main-Web ↔ Standalone-Web auf 390/1280 px: je acht Elementrahmen mit und ohne Foto, maximal 0,11 mm Abweichung pro Achse; zehn Farbstichproben je Vergleich. Browser-Druck ↔ editierbares DOCX: 8/8 Textpositionen je Variante innerhalb 2 mm (max. 1,06 mm). Browser-Druck, direktes PDF, DOCX und die in LibreOffice gespeicherte und wieder geöffnete Datei behalten je drei Dossierseiten.
- Aurora-Titelblatt-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**67/117 nutzbare Teile, 22 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Mono-Luxe-Motivationsschreiben.

### Mono Luxe: Motivationsschreiben

- Das Main-Briefpapier bleibt erhalten: cremefarbene Seite, schmaler schwarzer Kopf und versetzte Messinglinien. Der Kontaktmodus ergänzt ein schwarzes Feld mit weisser Schrift. Im kompakten Modus bleiben die Absender im Brieftext, ohne zusätzliches Farbfeld.
- Main-Web ↔ Standalone-Web auf 390/1280 px: alle 9 Kontakt- bzw. 7 Kompakt-Textanker maximal 0,05 mm versetzt; Farbflächen und Linien per Screenshot geprüft. Browser-Druck ↔ editierbares DOCX: 10/10 Textanker innerhalb 2 mm je Kopfmodus (max. 1,61 mm Kontakt / 0,23 mm kompakt). Direkt-PDF, DOCX und LibreOffice-Speichern/Wiederöffnen behalten drei Dossierseiten. Geprüft mit der gespeicherten Sans-Schriftwahl; abweichende Schriftwahl und komplexe Briefe sind nicht abgenommen.
- Aurora-Brief-Regression und 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**68/117 nutzbare Teile, 22 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Mono-Luxe-Lebenslauf.

### Mono Luxe: Lebenslauf

- Im Standalone-Lebenslauf bleiben die dezenten Rahmenlinien, linksbündigen Serifentitel und feinen horizontalen Rubriklinien aus Main erhalten. Die Kontakt- und Kompaktvarianten zeichnen keinen fremden Farbbalken ein.
- `test-shell-against-main.mjs` vergleicht beide Kopfmodi auf 390 und 1280 px. `check-mono-luxe-cv-exports.py` prüft danach die Muster aus dem Browser-Druck, dem Direkt-PDF und dem editierbaren DOCX (einschliesslich Speichern und Wiederöffnen in LibreOffice). Das Standarddossier hat drei Seiten; die Langfassung behält alle 14 Stationen und vier Seiten. Alle sechs Main-Web ↔ Standalone-Web-Anker liegen je Modus und Breite innerhalb 0,84 mm. Im Vergleich Browser-Druck ↔ LibreOffice-DOCX liegen 15/18 Textpositionen innerhalb 2 mm. Bei einzelnen Schul- und Spracheinträgen bleiben bis zu 2,17 mm vertikaler Versatz.
- Aurora-Lebenslauf und Mono-Luxe-Motivationsschreiben als Regression erneut exportiert; 14 Modultests bestanden. Word Desktop und Shared Hosting bleiben offen. Nur Standalone-Branch, nicht live.

**69/117 nutzbare Teile, 23 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Glow.

### Glow: Titelblatt

- Der abgerundete violett-blaue Verlauf, die transparente Kapsel, das Rundfoto bzw. die Initialen und die Lehrbeginn-Pille übernehmen das Main-Design. Beim Word-Export erhält die unveränderte Standard-Datumszeile anstelle der Transparenz eine aus dem lokalen Verlauf berechnete Volltonfarbe; Entwürfe werden dadurch nicht verändert.
- Main-Web ↔ Standalone-Web: Bei 390 und 1280 px mit und ohne Foto je acht Feldrahmen innerhalb 0,12 mm pro Achse; Verlauf, Kapsel und Papierton zusätzlich per Screenshot geprüft. Browser-Druck ↔ editierbares DOCX: 10/10 Textanker innerhalb 2 mm pro Variante (max. 1,06 mm). Browser-Druck, direktes PDF und LibreOffice vor/nach Speichern und Wiederöffnen behalten drei Seiten.
- Mono-Luxe-Titelblatt erneut exportiert; 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**70/117 nutzbare Teile, 23 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Glow-Motivationsschreiben.

### Glow: Motivationsschreiben

- Die Kontaktvariante behält den einfarbigen violetten Kopf, die Kompaktvariante den Verlauf mit sanftem Lichteffekt und feiner heller Linie. Wie in Main bleibt die kompakte Fusszeile unsichtbar. Der DOCX-Kopf verwendet die vorhandene Glow-Verlaufspalette; der Lichteffekt wird mit einer radialen Farbfläche angenähert, der Brieftext bleibt bearbeitbar.
- Main-Web ↔ Standalone-Web mit 390 und 1280 px: alle neun Kontakt- bzw. sieben Kompakt-Textanker maximal 0,05 mm versetzt. Farbfelder und Linie per Screenshot geprüft. Browser-Druck ↔ LibreOffice-DOCX: 10/10 Textanker innerhalb 2 mm je Variante (max. 1,36 mm Kontakt / 0,23 mm kompakt). Direkt-PDF, DOCX sowie Speichern und Wiederöffnen in LibreOffice behalten drei Dossierseiten.
- Glow-Titelblatt und Mono-Luxe-Motivationsschreiben erneut exportiert; 14 Modultests bestanden. Word Desktop und Shared Hosting nicht geprüft. Nur Standalone-Branch, nicht live.

**71/117 nutzbare Teile, 23 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Glow-Lebenslauf.

### Glow: klassischer Lebenslauf

- Der violette Kopfverlauf, die zwei dezenten Hintergrundflächen und der dünne Rahmen sind in beiden Kopfvarianten sichtbar. Die kompakten Fusszeilen bleiben wie im Original unsichtbar. Standardrubriken sind linksbündig und ohne Linie; explizite Regel-Einstellungen bleiben separat. Die A4-Hintergrundflächen werden im Browserdruck am Seitenrand abgeschnitten, ohne das Textlayout zu skalieren.
- Main-Web gegen Standalone-Web bei 390 und 1280 px: alle sechs Messpunkte je Kopfvariante höchstens 1,0 mm auseinander. Die Farbproben von Kopf, Papier und Hintergrundflächen stimmen im direkten Screenshot-Vergleich überein (maximal 2 RGB-Stufen Differenz).
- Standalone-Web gegen editierbares DOCX: in LibreOffice 17/18 Standard-Messpunkte innerhalb von 2 mm. Einzig „Muttersprache“ im kompakten Kopfmodus weicht um 2,07 mm ab. Standard bleibt in Web, PDF und DOCX bei drei Seiten; die lange Version bleibt bei vier Seiten und enthält alle 14 Praktika. DOCX speichert und öffnet in LibreOffice mit unverändertem Text. Glow-Brief und Mono-Luxe-Lebenslauf als Exportregressionen geprüft; 14 Modultests bestanden. Microsoft Word und Shared Hosting noch nicht geprüft.

**72/117 nutzbare Teile, 24 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Kolumne (interne Vorlagen-ID `terracotta`).

### Kolumne: Titelblatt

- Die linke Farbspalte, ihre feine Kante und der runde Foto- bzw. Initialenrahmen kommen aus dem vorhandenen Vorlagenlayout. Die statische Ansicht übernimmt auch die typografischen Rollen von Main, ohne gespeicherte Formatierungen zu ändern.
- Mit und ohne Foto: Main-Web gegen Standalone-Web bei 390 und 1280 px, 8/8 Rahmen pro Variante und Breite, höchstens 0,11 mm je Achse. Farbspalte, Kante und Papier entsprechen sich in den Stichproben im Web, Browser-PDF und DOCX.
- Standalone-Web gegen bearbeitbares DOCX (LibreOffice): 23/23 Textpositionen innerhalb von 2 mm, maximal 0,78 mm. Beide Beispieldossiers bleiben im PDF und im gespeicherten und erneut geöffneten DOCX dreiseitig. Word Desktop und Shared Hosting nicht geprüft.

**73/117 nutzbare Teile, 24 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Kolumne-Motivationsschreiben.

### Kolumne: Motivationsschreiben

- Der 17-mm-Streifen links bleibt in beiden Kopfvarianten. In der Kontaktvariante sitzt die Adresse auf dem separaten Feld zwischen 28 und 187 mm; in der Kompaktvariante fällt dieses Feld weg. Die kompakte Fusszeile bleibt wie in Main unsichtbar. Die Standalone-Version nutzt die vorhandene Brieffluss-Geometrie und erzeugt bearbeitbare DOCX-Absätze.
- Main-Web gegen Standalone-Web auf Handy und Desktop: 9/9 Anker in der Kontaktvariante, 7/7 in der Kompaktvariante, jeweils maximal 0,05 mm. Direkte Farbproben bestätigen den Streifen, das Kontaktfeld und das Papier in beiden Varianten.
- Standalone-Web gegen DOCX (LibreOffice): 20/20 Anker innerhalb von 2 mm (maximal 1,36 mm mit Kontaktkopf, 0,23 mm kompakt). Beide Dossiers bleiben in PDF und DOCX dreiseitig. Der Text bleibt beim Speichern und erneuten Öffnen in LibreOffice erhalten. Kolumne-Titelblatt und Glow-Motivationsschreiben erneut exportiert, 14 Modultests bestanden. Kein Word-Desktop- oder Shared-Hosting-Test, kein Deployment.

**74/117 nutzbare Teile, 24 vollständige Grundvorlagen, 0/39 vollständig abgenommen.** Als Nächstes: Kolumne-Lebenslauf.

### Kolumne: Lebenslauf (Classic)

- Übernimmt die dunkle 70-mm-Spalte, den Kontaktkopf in Terracotta bzw. die unsichtbare kompakte Kopffläche und die linksbündigen Rubriken. Adresse, Telefon, E-Mail und Geburtsdatum bleiben im editierbaren Personenblock. Sidebar- und frei positionierte CV-Varianten sind damit nicht abgenommen.
- Dieselben Beispieldaten gegen Main bei 390 und 1280 px geprüft: 24/24 gemessene Textpositionen innerhalb von 2 mm, grösster Abstand 1,02 mm. Rail, Kopf und Papier in Screenshots verglichen. Standalone-Web ↔ DOCX in LibreOffice: 20/20 Anker innerhalb 2 mm, maximal 1,90 mm. Direkt-PDF, Browserdruck und DOCX behalten sowohl mit Kontaktkopf als auch kompakt 3 Seiten im Standard und 4 im langen Beispiel. Alle 14 Praxisstationen im langen Web-/DOCX-Beispiel erhalten. Native Dokumente in LibreOffice gespeichert und erneut geöffnet. Kolumne-Brief und Glow-CV erneut exportiert; 14 Modultests grün. Kein Word-Desktop-Test, kein Deployment.
- Prüfer: `scripts/standalone/test-shell-against-main.mjs` mit `terracotta-cv`, `test-brief-cv.mjs` mit `terracotta`, `check-kolumne-cv-exports.py`.

**75/117 nutzbare Teile, 25/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: die nächste noch nicht abgedeckte Vorlagenfamilie, danach Varianten und Gesamtabnahme.

### Neon: Titelblatt

- Übernimmt das dunkle Papier, die drei pink-violetten Verlaufsflächen, das runde Foto mit Ring bzw. die editierbaren Initialen und den Lehrbeginn. Die Farben und Deckkraft stammen aus der Vorlage. Die Verlaufsflächen haben im Direkt-PDF nun dieselbe Deckkraft wie in der Web-Ansicht; der Rasterexport hatte sie sonst zu kräftig ausgegeben.
- Mit und ohne Foto bei 390 und 1280 px gegen Main verglichen: je 8/8 Rahmen, maximal 0,12 mm Abweichung je Achse. Farbproben für Papier, Verläufe und Lehrbeginn in Web, PDF und DOCX verglichen. Standalone-Web ↔ editierbares DOCX: 21/21 geprüfte Textanker innerhalb von 2 mm, maximal 1,57 mm. Beide gemischten Testdossiers bleiben dreiseitig. Speichern und Wiederöffnen in LibreOffice geprüft. Kolumne-Titelblatt-Regressionsprüfung und 14 Modultests bestanden. Kein Word-Desktop-Test oder Deployment.
- Prüfer: `test-shell-against-main.mjs`, `test-brief-cover.mjs` (Vorlage `neon`, Modi `photo` und `none`), `check-neon-cover-exports.py`.

**76/117 nutzbare Teile, 25/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Neon-Motivationsschreiben.

### Neon: Motivationsschreiben

- Übernimmt das weisse Briefpapier, Neons violetten 13-pt-Standardbetreff, den pinken Kontaktkopf bzw. die pflaumenfarbene kompakte Kopfzeile und den pflaumenfarbenen Fussstreifen. Gespeicherte eigene Farben und Betreffstile bleiben vorrangig.
- Dieselben Daten bei 390 und 1280 px gegen Main geprüft: 32/32 Textanker innerhalb von 2 mm, grösster Abstand 0,05 mm. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker, maximal 1,38 mm. Farben, Betreffgrösse und Seitenzahl geprüft; beide gemischten Dossiers bleiben in Browserdruck, Direkt-PDF und DOCX dreiseitig. Text und Positionen bleiben beim Speichern und Wiederöffnen in LibreOffice erhalten. Neon-Titelblatt, Kolumne-Brief und 14 Modultests erneut geprüft. Kein Word-Desktop- oder Shared-Hosting-Test, kein Deployment.
- Prüfer: `test-shell-against-main.mjs` mit `neon-letter` und `neon-letter-compact`, `test-brief-letter.mjs` mit `neon`, `check-neon-letter-exports.py`.

**77/117 nutzbare Teile, 25/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Neon-Lebenslauf.

### Neon: Lebenslauf (Classic)

- Übernimmt den Verlauf im Kontaktkopf, die kompakte pflaumenfarbene Alternative, den lavendelfarbenen Hintergrund auf Seite 1 sowie die dünnen Rubriklinien. Geburtsdatum, Angaben und Referenzen bleiben bearbeitbar. Sidebar und frei positionierte Layouts sind nicht mitabgenommen.
- Dieselben Beispieldaten bei 390 und 1280 px gegen Main geprüft: 24/24 Anker innerhalb von 2 mm (maximal 1,39 mm); Kopf- und Papierfarben im Screenshot abgeglichen. Standalone-Web ↔ editierbares DOCX: 20/20 innerhalb 2 mm (maximal 1,67 mm). Standarddossiers haben drei Seiten, lange vier; in beiden Modi bleiben alle 14 Praxisstationen im Web und DOCX vorhanden. PDF-Farbproben, Speichern und erneutes Öffnen in LibreOffice geprüft. Kolumne-Lebenslauf und Neon-Brief erneut exportiert, 14 Modultests grün. Kein Word-Desktop-Test, kein Deployment.
- Prüfer: `test-shell-against-main.mjs` (Variante `neon-cv`), `test-brief-cv.mjs` (Vorlage `neon`), `check-neon-cv-exports.py`.

**78/117 nutzbare Teile, 26/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf (`verlauf`).

### Verlauf: Titelblatt

- Übernimmt den Originalverlauf über die ganze Seite, die beiden editierbaren Hintergrundkreise und den Bildrahmen. Die Lehrbeginn-Pille bleibt unabhängig von der Farbe der Kreise weiss und behält die dezente Transparenz aus Main; im nativen DOCX wird ihre Hintergrundfarbe vorab mit dem Verlauf verrechnet.
- Mit Bild und mit Initialen bei 390 und 1280 px gegen Main geprüft: je 8/8 Rahmen, maximal 0,12 mm pro Achse. Web, Direkt-PDF und editierbares DOCX auf Farbproben geprüft. 21/21 Textanker innerhalb von 2 mm beim Vergleich Standalone-Web ↔ DOCX (maximal 0,97 mm). Beide Testdossiers bleiben dreiseitig; Text und Positionen in LibreOffice nach Speichern und erneutem Öffnen unverändert. Neon- und Brief-Titelblatt als Regression geprüft; 14 Modultests bestanden. Kein Word-Desktop-Test, kein Deployment.
- Prüfer: `test-shell-against-main.mjs`, `test-brief-cover.mjs` (Vorlage `verlauf`, Modi `photo` und `none`), `check-verlauf-cover-exports.py`.

**79/117 nutzbare Teile, 26/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf-Motivationsschreiben.

### Verlauf: Motivationsschreiben

- Übernimmt den dezenten 145°-Verlauf, die weisse abgerundete Karte und beide Original-Kopfvarianten (Kontakt und kompakt). Das Brieflayout nutzt die bestehende editierbare DOCX-Textstruktur.
- Dieselben Beispieldaten bei 390 und 1280 px gegen Main geprüft: 32/32 Textanker innerhalb von 2 mm (maximal 0,05 mm), dazu Farbproben von Verlauf, Karte, Kopf und Fuss. Standalone-Web ↔ editierbares DOCX: 22/22 innerhalb von 2 mm (maximal 1,36 mm). Drei Seiten in Web, Direkt-PDF und in LibreOffice, auch nach erneutem Speichern und Öffnen; PDF-Farbproben bestanden. Verlauf-Titelblatt und Neon-Brief erneut exportiert; 14 Modultests bestanden. Kein Word-Desktop-Test, kein Deployment.
- Prüfer: `test-shell-against-main.mjs` (Varianten `verlauf-letter` und `verlauf-letter-compact`), `test-brief-letter.mjs` (Vorlage `verlauf`), `check-verlauf-letter-exports.py`.

**80/117 nutzbare Teile, 26/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf-Lebenslauf.

### Verlauf: Lebenslauf (Classic)

- Übernimmt den 145°-Hintergrund, die abgerundete Lesefläche, die Originalfarben der Kontakt- und Kompaktköpfe sowie die sich zur Papierfarbe auflösenden Rubrikflächen. Auf Folgeseiten bleibt die Lesefläche durchgehend und vollbreit. Die DOCX-Rubriken bleiben normal editierbarer Text; die Hintergrundfläche ist eine nichtsemantische, zeilengebundene Dekoration ohne dunkle Alphakante.
- Zwei Paletten geprüft: gespeicherte, vollständig gesetzte Originalfarben und ein älterer leerer Farbzustand mit neutraler CV-Fläche. Main ↔ Standalone bei 390/1280 px und beiden Kopfvarianten: 48/48 Textanker innerhalb 2 mm (max. 1,76 mm), dazu Farbproben. Standalone-Web ↔ natives DOCX: 40/40 Textanker innerhalb 2 mm (max. 1,14 mm). Drei Seiten im Standard und vier im langen Dossier in allen Varianten; alle 14 Praxisstationen vorhanden, auch nach Speichern und Wiederöffnen in LibreOffice. PDF-Farbproben inklusive der auslaufenden Rubrikfläche und Anschlussseiten geprüft. Verlauf-Brief und Neon-CV erneut exportiert. 14 Modultests und 2 Tests zur nativen Rubrikfläche bestanden. Keine Abnahme von Sidebar/frei positionierten Feldern, Microsoft Word Desktop oder Shared Hosting; kein Deployment.
- Prüfer: `test-shell-against-main.mjs` (Variante `verlauf-cv`), `test-brief-cv.mjs` (Vorlage `verlauf`), `check-verlauf-cv-exports.py`; Farbvariante über `CV_VERLAUF_COLORS=1`.

**81/117 nutzbare Teile, 27/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 2 (eigenständige Vorlage `verlauf2`).

### Verlauf 2: Titelblatt

- Die vorhandenen Original-Profile liefern die Foto- und Texttransformationen. Der Browser zeichnet den Blau-Cyan-Verlauf und die beiden weichen Lichtflächen ohne Framework als lokales SVG. Die weisse Berufszeile bleibt editierbar und übernimmt die tatsächliche CSS-Farbe auch bei formatierten Textläufen; Kontakt und Beilagen bleiben dunkel. Für das native Word-Datum wird der geprüfte Verlauf mittels einer mittleren deckenden Schriftfarbe angenähert, statt bei variierender Hintergrundfarbe auf ein generisches Titelblatt zurückzufallen.
- Main-Referenz: unveränderter CoverCanvas aus `edd62e18933c26670f22901b2b19057d7240ae53`, lokal mit Main-CSS/Tailwind gebaut. Mit Foto und Initialen bei 390 und 1280 px je 8/8 Rahmen innerhalb 2 mm, insgesamt 32/32 (max. 0,10 mm pro Achse). Direkte visuelle Prüfung und 8 Farbmesspunkte pro Ansicht: maximale RGB-Kanalabweichung 8. Standalone-Web ↔ editierbares DOCX: 21/21 Textanker innerhalb 2 mm (max. 1,17 mm). Web-Druck, Direkt-PDF und LibreOffice-DOCX jeweils drei Seiten; Farbe und Text nach Speichern/Wiederöffnen geprüft; keine Netzwerkrequests vom Standalone. 14 Modultests und Verlauf-Titelblattregression bestanden. Die neue Modern-Dossier-Langprobe bleibt nach Neuladen im Testbrowser an der gleichen Pagination-Readiness-Abfrage hängen wie der unveränderte Vorgänger; kein neu nachgewiesener Modern-Fehler, aber die vollständige Regression bleibt offen.
- Prüfer: `test-brief-cover.mjs` (Vorlage `verlauf2`, Modi `photo`, `none`), `test-verlauf2-cover-reference.mjs` (lokale Main-QA-Referenz mit `renderReferenceCover` aus `main-cover-reference.tsx` und kompiliertem Main-CSS), `check-verlauf2-cover-exports.py`. Microsoft Word Desktop und echter Shared-Hosting-Test ausstehend. Kein Deployment.

**82/117 nutzbare Teile, 27/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 2 Motivationsschreiben.

### Verlauf 2: Motivationsschreiben

- Übernimmt die Originalfarben (Verlauf im Kontaktkopf, einfarbig tiefblauer Kompaktkopf, kühles Papier und hellcyanfarbener Fuss). Der native Export verwendet für den Kontaktkopf denselben editierbaren Quellen-Textfluss wie für die bereits geprüften Briefe. Beim unformatierten Fliesstext bleibt Main-typisch linksbündiger Satz statt unnötig gedehnter Blocksatz-Wortabstände; gespeicherte Rich-Text-Formate bleiben unverändert.
- Main-Referenz: unveränderter DossierPdfCanvas aus `edd62e18933c26670f22901b2b19057d7240ae53`, lokal mit Main-CSS/Tailwind gebaut. 32/32 Web-Textanker innerhalb 2 mm über Kontakt/Kompakt und 390/1280 px (max. 0,05 mm); 10 Farbmesspunkte pro Ansicht innerhalb eines RGB-Kanalwerts. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,36 mm), exportierte Farben innerhalb 2 RGB-Kanalwerten. Drei Seiten im Browserdruck, Direkt-PDF und LibreOffice-DOCX, auch nach Speichern/Wiederöffnen. Seiten optisch geprüft. Verlauf-Brief und Verlauf-2-Titelblatt erneut exportiert, 14 Modultests grün. Keine vollständige Modern-Regression, kein Word-Desktop- oder Shared-Hosting-Test, kein Deployment.
- Prüfer: `test-brief-letter.mjs` (Vorlage `verlauf2`, Modi `contact`, `compact`), `test-verlauf2-letter-reference.mjs` (lokale Main-QA-Referenz `renderReferenceLetter`), `check-verlauf2-letter-exports.py`.

**83/117 nutzbare Teile, 27/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 2 (Classic-Lebenslauf).

### Verlauf 2: Lebenslauf (Classic)

- Übernimmt den blau-cyanfarbenen Kontaktkopf, den einfarbigen Kompaktkopf, die abgerundete Lesefläche mit dezentem Rahmen und die Original-Rubrikoptik. Die native Word-Ausgabe erhält editierbare Textzeilen, Rubrikflächen mit Restlinien, die Kontaktspalten und den passenden Schriftrhythmus.
- Main ↔ Standalone bei 390 und 1280 px, Kontakt und Kompakt: 28/28 Textanker innerhalb 2 mm (max. 0,76 mm). Farbmessung anhand der vollständigen A4-Main-Referenz an beiden Standalone-Breiten bestanden. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,38 mm), 12 Farbmesspunkte pro Standardexport, drei Standardseiten und vier lange Seiten (alle 14 Praxisstationen erhalten) in Browserdruck, Direkt-PDF, DOCX sowie nach Speichern/Wiederöffnen in LibreOffice. Verlauf-CV erneut exportiert, 14 Modultests bestanden. Der Citrus-Editor-Test wartet beim Vorlagenwechsel auf Modern sowohl im unveränderten Vorgängerpaket als auch im neuen Paket vergeblich auf die Modern-Vorschau; der unveränderte Befund bleibt offen. Die vollständige Modern-Regression, Word Desktop, andere CV-Layouts und Shared Hosting bleiben offen. Kein Deployment.
- Prüfer: `test-verlauf2-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `verlauf2`, Kontakt/Kompakt und Standard/Lang), `check-verlauf2-cv-exports.py`.

**84/117 nutzbare Teile (71,8 %), 28/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 3 Titelblatt.

### Verlauf 3: Titelblatt

- Verwendet die Original-Transformationen und den warmen 162°-Berry-Orange-Verlauf mit zwei weichgezeichneten Lichtflächen (eigene Palette und eigene Positionen). Die gemeinsame Verlauf-2/3-Implementierung zeichnet nur den Hintergrund als lokales SVG; Text und Foto bleiben unabhängig und editierbar.
- Main-Web ↔ Standalone-Web bei 390/1280 px, mit Foto und Initialen: 32/32 Rahmen innerhalb 2 mm (max. 0,10 mm pro Achse), acht Farbproben je Ansicht (max. 6 RGB-Kanalwerte). Standalone-Web ↔ editierbares DOCX: 21/21 Textanker innerhalb 2 mm (max. 1,11 mm). Web-Druck, Direkt-PDF, DOCX und LibreOffice-Wiederöffnung jeweils drei Seiten, Farbproben max. 3 RGB-Kanalwerte, beide Varianten direkt visuell geprüft. Verlauf-2-Titelblatt erneut importiert, gewechselt und exportiert. 14 Modultests bestanden. Die bereits dokumentierte Modern/Citrus-Regressionsprüfung, Word Desktop und Shared Hosting bleiben offen. Kein Deployment.
- Prüfer: `test-brief-cover.mjs` (Vorlage `verlauf3`, Modi `photo`, `none`), `test-verlauf3-cover-reference.mjs` (Main-QA-Referenz `edd62e18`), `check-verlauf3-cover-exports.py`.

**85/117 nutzbare Teile (72,6 %), 28/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 3 Motivationsschreiben.

### Verlauf 3: Motivationsschreiben

- Originalfarben für den warmen Berry-Orange-Kontaktkopf, einfarbigen Berry-Kompaktkopf, helle Papierfläche und Pfirsich-Fuss. Die gemeinsame Verlauf-2/3-Briefstruktur erhält die editierbaren Textzeilen und den Original-Absatzfluss; keine zusätzliche Rubrikdekoration.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt und Kompakt: 32/32 Textanker innerhalb 2 mm (max. 0,05 mm), zehn Farbmesspunkte je Ansicht (max. 1 RGB-Kanalwert). Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,36 mm). Drei Seiten in Web-Druck, Direkt-PDF, DOCX und LibreOffice-Wiederöffnung; exportierte Farbproben max. 3 RGB-Kanalwerte, sichtbare Seiten direkt verglichen. Verlauf-2-Brief und Verlauf-3-Titelblatt erneut importiert, gewechselt und exportiert. 14 Modultests bestanden. Die dokumentierte Modern/Citrus-Regressionsprüfung, Word Desktop und Shared Hosting bleiben offen. Kein Deployment.
- Prüfer: `test-brief-letter.mjs` (Vorlage `verlauf3`, Kontakt/Kompakt), `test-verlauf3-letter-reference.mjs` (Main-QA-Referenz `edd62e18`), `check-verlauf3-letter-exports.py`.

**86/117 nutzbare Teile (73,5 %), 28/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Verlauf 3 Classic-Lebenslauf.

### Verlauf 3: Lebenslauf (Classic)

- Gemeinsame Verlauf-2/3-Classic-Struktur mit Original-Warmfarben, Berry-Orange-Kontaktkopf, Berry-Kompaktkopf, Pfirsich-Fuss, rundem Leseflächenrahmen und den Original-Rubriken. Die CV-Zeilen bleiben im DOCX editierbar.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt und Kompakt: 28/28 Textanker innerhalb 2 mm (max. 0,76 mm); 12 Farbpositionen je Ansicht mit der vollständigen A4-Main-Referenz geprüft. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,38 mm). Standard drei Seiten und Langdossier vier Seiten in Web-Druck, Direkt-PDF und LibreOffice-DOCX, jeweils auch nach Speichern und Wiederöffnen; alle 14 Praxisstationen erhalten. Farbproben und direkte visuelle Prüfung beider Kopfvarianten bestanden. Verlauf-2-CV und Verlauf-3-Brief erneut exportiert, 14 Modultests grün. Die dokumentierte Modern/Citrus-Regressionsprüfung, Word Desktop, andere CV-Layouts und Shared Hosting bleiben offen. Kein Deployment.
- Prüfer: `test-verlauf3-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `verlauf3`, Kontakt/Kompakt und Standard/Lang), `check-verlauf3-cv-exports.py`.

**87/117 nutzbare Teile (74,4 %), 29/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Klassisch Titelblatt.

### Editorial (klassisch): Titelblatt

- Original-Papierfarbe und 10-mm-Innenrahmen mit 15 % Deckkraft, echtes Foto mit Rahmen bzw. Initialenfeld, die Original-Titelpositionen und die zweispaltigen Fussangaben. Native Textmessung akzeptiert sowohl die gespeicherte Sans-Einstellung als auch Times New Roman; die Fussrubriken bleiben wie Main grossgeschrieben, ohne die gespeicherten Nutzerdaten zu ändern.
- Main-Web ↔ Standalone-Web: 64/64 Rahmen innerhalb 2 mm (max. 0,10 mm pro Achse), bei 390/1280 px, mit Foto/Initialen sowie gespeichertem Sans/Times. Acht Hintergrund-Farbproben je Variante identisch; Rahmen und Typografie direkt visuell verglichen. Standalone-Web ↔ editierbares DOCX: 42/42 Textanker innerhalb 2 mm (max. 1,07 mm). Vier Varianten jeweils drei Seiten in Web-Druck, Direkt-PDF und LibreOffice-DOCX, auch nach Speichern/Wiederöffnen, exportierte Hintergrund-Farbproben max. 1 RGB-Kanalwert. Verlauf-3-Titelblatt erneut exportiert; 14 Modultests bestanden. Word Desktop, Shared Hosting und dokumentierte Modern/Citrus-Regression offen. Kein Deployment.
- Prüfer: `test-brief-cover.mjs` (Vorlage `klassisch`, Modi `photo`, `none` und `CV_EDITORIAL_TIMES=1`), `test-klassisch-cover-reference.mjs`, `check-klassisch-cover-exports.py`.
- Messbasis abgeglichen: `tests/e2e/support/dossier-gallery-shared.ts` definiert 39 Produktvorlagen einschliesslich Warm 3 (aus der aktuellen Auswahl ausgeblendet, für gespeicherte Dossiers weiterhin relevant). Warm 4/5 sind nicht Teil dieser 39er-Galerie; ihre Import-/Legacy-Kompatibilität bleibt zusätzlich zu prüfen. EdelBlockig, Sonnig und Frame sind im Original stillgelegt; keine neue Auswahl dafür. Offene vollständige Produktfamilien nach Editorial: Freundlich, Edel, Blockig, Welle, Pastell, Sonne, Studio, Edel Dark und Warm 3.

**88/117 nutzbare Teile (75,2 %), 29/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Editorial Motivationsschreiben.

### Editorial (klassisch): Motivationsschreiben

- Übernimmt Papierfarbe, goldbraunen Kontakt- und Kompaktkopf sowie Fussband und die feine Original-Rahmenlinie mit dem gespeicherten Motiv-Deckkraftwert. Native Absatzmessung unterstützt die gespeicherte Sans- und die Times-Schrift; die Absatzstruktur bleibt editierbar und der unformatierte Fliesstext linksbündig.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt/Kompakt und Sans/Times: 64/64 Textanker innerhalb 2 mm (max. 0,05 mm), zehn Hintergrund-Farbproben je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,36 mm); drei Seiten in Browserdruck, Direkt-PDF, DOCX und nach LibreOffice-Speichern/Wiederöffnen, exportierte Farbproben max. 1 RGB-Kanalwert. Beide Schriften und Kopfvarianten direkt visuell verglichen. Verlauf-3-Brief und Editorial-Titelblatt erneut exportiert, 14 Modultests bestanden. Modern/Citrus-Regressionsprüfung, Word Desktop und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-brief-letter.mjs` (Vorlage `klassisch`, Kontakt/Kompakt und `CV_EDITORIAL_TIMES=1`), `test-klassisch-letter-reference.mjs`, `check-klassisch-letter-exports.py`.

**89/117 nutzbare Teile (76,1 %), 29/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Editorial Classic-Lebenslauf.

### Editorial (klassisch): Lebenslauf (Classic)

- Übernimmt die Original-Bandfarben, den feinen Rahmen, das kompakte 90%-Layout, die Foto- und Kontaktspalten, Rubriklinien und den zweispaltigen Datums-/Sprachenfluss. Die native Ausgabe bleibt editierbar; Serif- und gespeicherte Sans-Schrift respektieren ihre jeweiligen Textbreiten. Native Rubriklinien sind noch etwas kräftiger als die Web-Linien.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt/Kompakt und Sans/Times: 56/56 Textanker innerhalb 2 mm (max. 1,55 mm), je 12 Farbpositionen geprüft. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,89 mm). Je Schrift und Kopfvariante drei Seiten im Standard, vier im Langdossier; alle 14 Praxisstationen in Browserdruck, nativem DOCX und nach LibreOffice-Speichern/Wiederöffnen erhalten. Farbproben und direkter visueller Vergleich bestanden. Verlauf-3-CV und Editorial-Brief erneut exportiert, 14 Modultests bestanden. Modern/Citrus-Regressionsprüfung, Word Desktop, andere CV-Layouts und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-klassisch-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `klassisch`, Kontakt/Kompakt und Standard/Lang, `CV_EDITORIAL_TIMES=1`), `check-klassisch-cv-exports.py`.

**90/117 nutzbare Teile (76,9 %), 30/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Freundlich Titelblatt.

### Warm (freundlich): Titelblatt

- Originale editierbare Kopffläche und zwei Kreismotive, runder Fotorahmen, Initialen, Lehrbeginn-Pille, Kontakt/Beilagen und Original-Texthierarchie. Gespeicherte Sans-Schrift sowie Cabin aus dem lokalen statischen Font-Paket unterstützt; im DOCX bleibt die von Main vorgegebene Schriftzuordnung Trebuchet MS unverändert.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Sans/Cabin und Foto/Initialen: 64/64 Rahmen innerhalb 2 mm (max. 0,10 mm pro Achse), acht Farbproben pro Variante identisch. Sans: Standalone-Web ↔ editierbares DOCX 21/21 Textanker (max. 1,07 mm). Cabin: lokale LibreOffice-QA mit derselben Cabin-Schrift als ausdrücklich gekennzeichnetem Ersatz für das nicht installierte Trebuchet MS 21/21 Anker (max. 1,05 mm), alle Farbproben max. 2 RGB-Kanalwerte. Direkter visueller Vergleich aller vier Varianten. In der unveränderten LibreOffice-Umgebung ersetzt Noto Sans Trebuchet MS; 15/21 Anker innerhalb 2 mm, max. 10,87 mm (Breite des zentrierten Berufstitels). Alle Varianten behalten drei Seiten, editierbaren Text und identischen Text nach Speichern/Wiederöffnen. Echter Trebuchet-/Word-Desktop-Test offen; gleichschrifttypografische QA ist kein Nachweis für echte Trebuchet-Metriken. Editorial-Titelblatt erneut exportiert, 14 Modultests bestanden.
- Prüfer: `test-brief-cover.mjs` (Vorlage `freundlich`, Modi `photo`, `none`, `CV_WARM_CABIN=1`), `test-freundlich-cover-reference.mjs`, `check-freundlich-cover-exports.py`. Für die separate Same-Font-QA: `bash scripts/standalone/cabin-qa-fontconfig.sh <Paket>/fonts soffice ...` mit eigenem LibreOffice-Profil. Das Hilfsskript verändert weder Word-Dateien noch systemweite Fonts. Kein Deployment.

**91/117 nutzbare Teile (77,8 %), 30/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Warm Motivationsschreiben.

### Warm (freundlich): Motivationsschreiben

- Übernimmt den Original-Kontaktkopf mit drei Kontaktzeilen und separatem 12-mm-Empfängerabstand sowie den 52-mm-Kompaktkopf mit goldener Sonne und Ring. Im Kompaktmodus bleibt der Absender als editierbarer Word-Text im Kopf und nicht als zweite Tabelle im Fliesstext. Die Motive werden auf der ersten Seite gezeichnet; das Folgeband bleibt 14 mm. Original-Papier und Fussband, normaler Fliesstext linksbündig.
- Main-Web ↔ Standalone-Web: 80/80 Textanker (max. 0,05 mm), Kontakt/Kompakt, Sans/Cabin, 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: Sans 22/22 Anker max. 1,78 mm; Cabin-Gleichschriftkontrolle 22/22 max. 1,64 mm. Unverändertes LibreOffice mit fehlendem Trebuchet MS: Cabin 20/22 (max. 2,58 mm, Datum hinter Ortsname). Native DOCX behalten Main-Schriftzuordnung Trebuchet MS; echtes Word bleibt offen. Browserdruck, Direkt-PDF, DOCX und Speichern/Wiederöffnen je drei Seiten, Wortbestand unverändert (Textframe-Extraktionsreihenfolge kann variieren), Farbproben max. 7 RGB-Kanalwerte, visueller Vergleich. Editorial-Brief und 14 Modultests bestanden. Weitere Varianten, Langbrief und vollständige Editorregression offen.
- Prüfer: `test-freundlich-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `freundlich`, Kontakt/Kompakt, `CV_WARM_CABIN=1`), `check-freundlich-letter-exports.py`, separates Cabin-QA-Hilfsskript wie oben. Kein Deployment.

**92/117 nutzbare Teile (78,6 %), 30/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Warm Classic-Lebenslauf.

### Warm (freundlich): Lebenslauf (Classic)

- Übernimmt den originalen 32-mm-Kopf mit grosser Sonne und Ring im Kontaktmodus sowie kleiner goldener Sonne im Kompaktmodus, goldene Fussleiste, weissen Schreibbereich, Portrait, Kontakt-/Geburtsdatumraster, linksbündige Rubriken mit feinen Linien. Die nativ editierbaren Word-Absätze und Datumsraster bleiben im Fluss; kurze Praxisstationen bleiben zusammen. Der alte zusätzliche 12-mm-Kompaktkopf-Abstand verursachte eine Extraseite und wurde nur für den unveränderten Classic-Standard korrigiert.
- Main-Web ↔ Standalone-Web bei 390/1280, Kontakt/Kompakt, Sans/Cabin: 56/56 Textanker innerhalb 2 mm (max. 1,25 mm), 13 Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: Sans 22/22 (max. 1,12 mm), Cabin-Gleichschrifttest 22/22 (max. 1,84 mm), Farbproben zwischen Browserdruck, Direkt-PDF, DOCX und LibreOffice-Wiederöffnung max. 2 RGB-Kanalwerte. Alle acht Standard-/Langvarianten behalten drei bzw. vier Seiten; 14 Praxisstationen je Langvariante vollständig vorhanden; nach Speichern/Wiederöffnen Wortbestand unverändert.
- Unverändertes LibreOffice ohne Trebuchet MS: Cabin-DOCX 1/22 Textanker innerhalb 2 mm, max. 9,26 mm. Ersatzfont Noto Sans lässt in der schmalen Kontaktspalte einzelne Beschriftungen umbrechen. Seitenzahl und Text bleiben erhalten; echte Trebuchet-/Word-Desktop-Abnahme ist ausdrücklich offen. Gleichschriftkontrolle ersetzt diesen Test nicht. In Langversionen kann die Seitenwechselposition bei gleicher Seitenzahl variieren. Visueller Vergleich der Standard- und Langversionen; Editorial-CV, Warm-Brief und 14 Modultests bestanden. Vollständige Editorregression, weitere Layouts und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-freundlich-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `freundlich`, Standard/Lang, Kontakt/Kompakt, `CV_WARM_CABIN=1`), `check-freundlich-cv-exports.py`, separates Cabin-QA-Hilfsskript.

**93/117 nutzbare Teile (79,5 %), 31/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Edel Titelblatt.

### Edel (edel): Titelblatt

- Originale warmweisse Papierfläche, zwei feine Goldrahmen, runder Foto-/Initialenrahmen, unveränderte Blockgeometrie und aus Main übernommene typografische Rollen (goldene Kopfzeile, kräftiger Berufstitel, Namens- und Kontaktbereiche). Gespeicherte Sans- und Times-Schriften bleiben erhalten; Text und Foto sind in Word unabhängig bearbeitbar.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Sans/Times, Foto/Initialen: 64/64 Rahmen innerhalb 2 mm (max. 0,10 mm pro Achse), acht Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 50/50 Textanker innerhalb 2 mm (max. 1,12 mm). Alle vier Varianten drei Seiten im Browserdruck, Direkt-PDF, DOCX und nach LibreOffice-Speichern/Wiederöffnen, Textpositionen nach Wiederöffnung identisch. Direkter visueller Vergleich: dünne innere Rahmenlinie wird im nativen PDF etwas anders antialiasiert, Farbproben max. 18 RGB-Kanalwerte an dieser Linie, sonst max. 1. Warm- und Editorial-Titelblatt erneut exportiert, 14 Modultests bestanden. Word Desktop und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-edel-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `edel`, Foto/Initialen, `CV_EDEL_TIMES=1`), `check-edel-cover-exports.py`.

**94/117 nutzbare Teile (80,3 %), 31/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Edel Motivationsschreiben.

### Edel (edel): Motivationsschreiben

- Originale warmweisse Briefoberfläche mit zwei eingerückten feinen Rahmen, goldbraunem Kontaktkopf, weissem Kompaktkopf und zwei Goldlinien mit kleiner Raute, gleicher Fussabschluss. Die Raute bleibt rein dekorativ; Kontakt-, Absender- und Brieftext sind native Word-Absätze. Explizite Schriftwahl Sans/Times wird beibehalten; unformatierter Fliesstext bleibt linksbündig.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt/Kompakt und Sans/Times: 64/64 Textanker innerhalb 2 mm (max. 0,05 mm), zehn Farbproben je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker (max. 1,36 mm), drei Seiten im Browserdruck, Direkt-PDF, DOCX und nach LibreOffice-Speichern/Wiederöffnen, Textpositionen nach Wiederöffnung identisch. Export-Farbproben max. 4 RGB-Kanalwerte; Kopf/Fuss, Raute und Rahmen direkt visuell geprüft. Warm- und Editorial-Brief erneut exportiert, 14 Modultests bestanden. Word Desktop, Langbrief sowie vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-edel-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `edel`, Kontakt/Kompakt, `CV_EDEL_TIMES=1`), `check-edel-letter-exports.py`.

**95/117 nutzbare Teile (81,2 %), 31/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Edel Classic-Lebenslauf.

### Edel (edel): Lebenslauf (Classic)

- Originaler warmweisser Goldrahmen, doppelte Haarlinien und kleine Rauten in Kopf/Fuss, dezente Schreibfläche, 90%-Textlayout, Portrait und Kontakt-/Geburtsdatumraster, linksbündige Rubriken mit feinen Linien. Nativ editierbare Absätze und Datumsspalten. Kontakt- und Kompaktkopf behalten ihre Original-Papierfarbe; kurze Praxisstationen werden nativ zusammengehalten.
- Main-Web ↔ Standalone-Web: 56/56 Textanker innerhalb 2 mm (max. 1,34 mm), 390/1280 px, Kontakt/Kompakt und Sans/Times; 13 Farbpositionen pro Ansicht max. 2 RGB-Kanalwerte. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,40 mm); Farbproben zwischen Browserdruck, Direkt-PDF, DOCX und LibreOffice-Wiederöffnung max. 2 RGB-Kanalwerte. Alle acht Standard-/Langvarianten behalten drei bzw. vier Seiten und alle 14 Praxisstationen bleiben vollständig erhalten; Wortbestand nach Speichern/Wiederöffnen unverändert. Langseitenwechsel können zwischen Web und DOCX variieren. Standard- und Langansichten optisch geprüft; native Rubriklinien wirken etwas kräftiger. Warm-CV und Edel-Brief erneut exportiert, 14 Modultests bestanden. Word Desktop, vollständige Editorregression, weitere CV-Layouts und Shared Hosting bleiben offen. Kein Deployment.
- Prüfer: `test-edel-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `edel`, Standard/Lang, Kontakt/Kompakt, `CV_EDEL_TIMES=1`), `check-edel-cv-exports.py`.

**96/117 nutzbare Teile (82,1 %), 32/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Blockig Titelblatt.

### Blockig (blockig): Titelblatt

- Die bestehende Main-Geometrie und editierbaren Farbflächen übernommen: durchgehender linker dunkelgrauer Bereich, orangefarbenes Kopfband, quadratisches Foto bzw. Initialen, originale Typografie und Kontakt/Beilagen. Die native Textfarbe des Datums kann jetzt nach Prüfung der Textgrenzen gegen das orangefarbene Band gerechnet werden; dadurch entfällt der alte Rückfall auf das generische Word-Raster.
- Main-Web ↔ Standalone-Web bei 390/1280 px, mit und ohne Foto: 32/32 Rahmen innerhalb 2 mm (max. 0,10 mm pro Achse), acht Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 29/29 Textanker innerhalb 2 mm (max. 0,77 mm), Farbproben max. 1 RGB-Kanalwert. Beide Varianten je drei Seiten im Browserdruck, Direkt-PDF, DOCX und nach LibreOffice-Speichern/Wiederöffnen; native Textpositionen nach Wiederöffnung identisch. Direkter visueller Vergleich bestanden. Edel- und Petrol-Titelblätter erneut exportiert, 14 Modultests grün. Word Desktop und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-blockig-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `blockig`, Foto/Initialen), `check-blockig-cover-exports.py`.

**97/117 nutzbare Teile (82,9 %), 32/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Blockig Motivationsschreiben.

### Blockig (blockig): Motivationsschreiben

- Originale 19-mm-Seitenleiste, durchgehender dunkelgrauer Kopf, warmgraue Schreibfläche und orange Fussleiste. Kontakt- und Kompaktmodus bleiben erhalten; verwendet die Main-Geometrie und den nativ editierbaren Quelltextfluss inklusive Empfänger, Datum, Betreff, Brieftext, Signatur und Beilagen. Korrigiert den alten Kontakt-DOCX-Rand von 35 auf die Originalgeometrie 30 mm bei unverändertem Standard.
- Main-Web ↔ Standalone-Web: 32/32 Textanker innerhalb 2 mm (max. 0,05 mm), 390/1280 px, Kontakt/Kompakt; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,36 mm); exportierte Farben max. 1 RGB-Kanalwert. Drei Seiten je Variante im Browserdruck, Direkt-PDF, DOCX und nach LibreOffice-Speichern/Wiederöffnen, Textpositionen unverändert. Direkter visueller Vergleich bestanden. Edel- und Petrol-Brief erneut exportiert, 14 Modultests bestanden. Word Desktop, Langbrief und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-blockig-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `blockig`, Kontakt/Kompakt), `check-blockig-letter-exports.py`.

**98/117 nutzbare Teile (83,8 %), 32/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Blockig Classic-Lebenslauf.

### Blockig (blockig): Lebenslauf (Classic)

- Originale 19-mm-Seitenleiste in Dunkelgrau, weisser Schreibbereich, dunkelblauer Kopf und oranger Fuss, nahezu unskalierter 99,5%-Classic-Satz. Übernimmt die ursprünglichen Foto-/Geburtsdatumspalten, linken Rubriktitel in Versalien mit feinen Linien und den 32-mm-Datums-/Sprachenfluss. Native Word-Absätze und kurze Praxisstationen bleiben unabhängig editierbar; Kompaktkopf behält dieselbe Seitenzahl statt einer zusätzlichen CV-Seite.
- Main-Web ↔ Standalone-Web bei 390/1280 px, Kontakt/Kompakt: 28/28 Textanker innerhalb 2 mm (max. 1,08 mm), 13 Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,75 mm), Farbproben zwischen Browserdruck, Direkt-PDF, DOCX und LibreOffice-Wiederöffnung max. 1 RGB-Kanalwert. Alle vier Standard-/Langvarianten behalten drei bzw. vier Seiten, alle 14 Praxisstationen pro Langversion und identischen Wortbestand nach Speichern/Wiederöffnen. Standard- und Langversionen optisch geprüft; native Rubriklinien können etwas kräftiger sein. Edel-CV und Blockig-Brief erneut exportiert, 14 Modultests bestanden. Word Desktop, weitere CV-Layouts, vollständige Editorregression und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-blockig-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `blockig`, Standard/Lang, Kontakt/Kompakt), `check-blockig-cv-exports.py`.

**99/117 nutzbare Teile (84,6 %), 33/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Welle Titelblatt.

### Horizont (welle): Titelblatt

- Nicht mit der neueren Vorlage Horizon verwechseln. Originale warmweisse Fläche, dunkelblaues unteres Farbfeld mit kupferner Horizontlinie, rechteckiges Foto/Initialen; die Typografie, Farb- und Positionswerte stammen aus Main. Der zweizeilige Berufstitel übernimmt den im Browser ausbalancierten Zeilenumbruch im editierbaren DOCX, statt dass Word einen zusätzlichen Begriff in die erste Zeile schiebt.
- Main-Web ↔ Standalone-Web: 64/64 Text-/Fotorahmen innerhalb 2 mm (max. 0,10 mm), Sans/Times, Foto/Initialen und 390/1280 px; acht Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 54/54 Textanker innerhalb 2 mm (max. 0,95 mm), Farbproben Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 1 RGB-Kanalwert. Alle vier Dossiers behalten drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Blockig-/Edel-Titelblattexporte und 14 Modultests bestanden. Word Desktop und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-welle-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `welle`, Foto/Initialen, `CV_WELLE_TIMES=1`), `check-welle-cover-exports.py`.

**100/117 nutzbare Teile (85,5 %), 33/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Horizont (welle) Motivationsschreiben.

### Horizont (welle): Motivationsschreiben

- Originale warmweisse Schreibfläche, dunkelblauer Kontakt-/Kompaktkopf und kupferfarbener Fussabschluss. Native editierbare Briefabsätze, Übernahme der ursprünglichen Quelltextgeometrie und Schriftwahl Sans/Times. Im kompakten Times-Modus entfällt eine alte native Laufweitenzugabe, die eine zusätzliche Textzeile verursachte.
- Main-Web ↔ Standalone-Web: 64/64 Textanker innerhalb 2 mm (max. 0,05 mm), Kontakt/Kompakt, Sans/Times bei 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,36 mm), Farbproben der Exporte max. 2 RGB-Kanalwerte. In allen vier Varianten drei Seiten, auch nach LibreOffice-Speichern/Wiederöffnen mit identischen Textpositionen. Optischer Vergleich, Blockig-/Edel-Briefexporte und 14 Modultests bestanden. Word Desktop, Langbrief und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-welle-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `welle`, Kontakt/Kompakt, `CV_WELLE_TIMES=1`), `check-welle-letter-exports.py`.

**101/117 nutzbare Teile (86,3 %), 33/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Horizont (welle) Classic-Lebenslauf.

### Horizont (welle): Lebenslauf (Classic)

- Originale weisse Schreibfläche, dunkelblauer Kontakt-/Kompaktkopf und kupferfarbener Fussabschluss durch die aufgelöste Dossierpalette. Das 90%-Classic-Layout mit Portrait, Kontakt-/Geburtsdatumraster und linksbündigen Rubriken bleibt erhalten. Native editierbare Absätze und Datumsspalten mit feinen horizontalen Rubriklinien; keine zusätzliche Farbe oder Rahmen.
- Main-Web ↔ Standalone-Web: 56/56 Textanker innerhalb 2 mm (max. 1,34 mm), Sans/Times, Kontakt/Kompakt und 390/1280 px; 13 Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,40 mm), Farbproben Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 2 RGB-Kanalwerte. Alle acht Standard-/Langvarianten behalten drei bzw. vier Seiten, alle 14 Praxisstationen pro Langversion und den gleichen Wortbestand nach LibreOffice-Speichern/Wiederöffnen. Standard- und Langansichten optisch verglichen; konkrete Position des Langseitenwechsels kann abweichen. Blockig- und Edel-CV, Horizont-Brief und 14 Modultests bestanden. Word Desktop, weitere CV-Layouts, vollständige Editorregression und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-welle-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `welle`, Standard/Lang, Kontakt/Kompakt, `CV_WELLE_TIMES=1`), `check-welle-cv-exports.py`.

**102/117 nutzbare Teile (87,2 %), 34/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Pastell Titelblatt.

### Rahmen (pastell): Titelblatt

- Originaler geschlossener 0,65-mm-Rahmen (14 mm Abstand), warmweisse Fläche, rechteckiges Foto/Initialen, originale CSS-Textrollen und aufgelöste Farben. Die vier Rahmenrechtecke stammen aus demselben Main-Profil wie der native Export, keine neue Gestaltung.
- Main-Web ↔ Standalone-Web: 64/64 Text-/Fotorahmen innerhalb 2 mm (max. 0,09 mm), Sans/Times, Foto/Initialen, 390/1280 px. Vier Papierfarbpositionen je Ansicht identisch; Rahmengeometrie und CSS-Farbe separat geprüft, dünne Linien im Screenshot wegen Subpixel-Antialiasing mit Querprofil geprüft. Standalone-Web ↔ editierbares DOCX: 50/50 Textanker innerhalb 2 mm (max. 0,94 mm), Papierfarben Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 1 RGB-Kanalwert; alle vier Rahmenlinien vorhanden. Drei Seiten in allen vier Fällen, identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Horizont-/Edel-Titelblätter und 14 Modultests bestanden. Word Desktop und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-pastell-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `pastell`, Foto/Initialen, `CV_PASTELL_TIMES=1`), `check-pastell-cover-exports.py`.

**103/117 nutzbare Teile (88,0 %), 34/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Rahmen Motivationsschreiben.

### Rahmen (pastell): Motivationsschreiben

- Originale warmweisse Schreibfläche mit grauviolettem Kopf und hellem graubeigem Fuss, ohne sichtbare zusätzliche Rahmenlinie in den geprüften Main-Ansichten. Kontakt-/Kompaktkopf und Schriftwahl Sans/Times übernehmen ursprüngliche Quelltextgeometrie und Farben aus der aufgelösten Dossierpalette. Native Briefabsätze bleiben editierbar.
- Main-Web ↔ Standalone-Web: 64/64 Textanker innerhalb 2 mm (max. 0,05 mm), Kontakt/Kompakt, Sans/Times, 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,36 mm), Exportfarbproben max. 2 RGB-Kanalwerte. Alle vier Varianten behalten drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Direkte Sichtprüfung, Horizont-/Edel-Briefexporte und 14 Modultests bestanden. Word Desktop, individuelle Motivdeckkraft, weitere Briefvarianten und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-pastell-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `pastell`, Kontakt/Kompakt, `CV_PASTELL_TIMES=1`), `check-pastell-letter-exports.py`.

**104/117 nutzbare Teile (88,9 %), 34/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Rahmen Classic-Lebenslauf.

### Rahmen (pastell): Lebenslauf (Classic)

- Originale weisse Schreibfläche, grauvioletter Kontakt-/Kompaktkopf und heller graubeiger Fuss aus der aufgelösten Dossierpalette. Das 90%-Classic-Layout mit Portrait, Kontakt-/Geburtsdatumraster und linksbündigen Rubriken bleibt erhalten. Feine horizontale Rubriklinien wie in Main (statt des kräftigeren nativen Profilwerts); keine zusätzliche Rahmenlinie in den geprüften Originalansichten.
- Main-Web ↔ Standalone-Web: 56/56 Textanker innerhalb 2 mm (max. 1,34 mm), Sans/Times, Kontakt/Kompakt und 390/1280 px; 13 Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,41 mm), Farbproben Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 2 RGB-Kanalwerte. Alle acht Standard-/Langvarianten behalten drei bzw. vier Seiten, alle 14 Praxisstationen pro Langversion und gleichen Wortbestand nach LibreOffice-Speichern/Wiederöffnen. Standard- und Langansichten optisch verglichen; konkreter Seitenwechsel kann abweichen. Horizont-/Edel-CV, Rahmen-Brief und 14 Modultests bestanden. Word Desktop, weitere CV-Layouts, individuelle Motivdeckkraft, vollständige Editorregression und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-pastell-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `pastell`, Standard/Lang, Kontakt/Kompakt, `CV_PASTELL_TIMES=1`), `check-pastell-cv-exports.py`.

**105/117 nutzbare Teile (89,7 %), 35/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Sonne Titelblatt.

### Sonne (sonne): Titelblatt

- Originale 50/50-Flächen in Gelb und Dunkelgrau, dunkler Kreis hinter dem runden Foto bzw. den Initialen, ursprüngliche Textrollen, Farben und Ankerfluss. Das Titelblatt nutzt die gespeicherten Dekorationen und das vorhandene native Exportprofil statt eines neuen Designs.
- Main-Web ↔ Standalone-Web: 32/32 Text-/Fotorahmen innerhalb 2 mm (max. 0,10 mm), Foto/Initialen, Sans, 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 27/27 Textanker innerhalb 2 mm (max. 1,28 mm), Farbproben Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 1 RGB-Kanalwert. Beide Dossiers behalten drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Rahmen-/Horizont-Titelblattexporte und 14 Modultests bestanden. Word Desktop, weitere Schrift-/Gestaltungsvarianten und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-sonne-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `sonne`, Foto/Initialen), `check-sonne-cover-exports.py`.

**106/117 nutzbare Teile (90,6 %), 35/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Sonne Motivationsschreiben.

### Sonne (sonne): Motivationsschreiben

- Originale weisse Schreibfläche, gelber Kontakt-/Kompaktkopf mit dunkler Schrift und dunkler goldbrauner Fuss aus der aufgelösten Dossierpalette. Keine weiteren Kreise oder Farbfelder wie in der geprüften Main-Ansicht. Native Briefabsätze und ursprüngliche Quelltextgeometrie bleiben editierbar.
- Main-Web ↔ Standalone-Web: 32/32 Textanker innerhalb 2 mm (max. 0,05 mm), Sans, Kontakt/Kompakt, 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,36 mm), Exportfarbproben max. 1 RGB-Kanalwert. Beide Dossiers behalten drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Rahmen-/Horizont-Briefexporte und 14 Modultests bestanden. Word Desktop, weitere Briefvarianten und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-sonne-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `sonne`, Kontakt/Kompakt), `check-sonne-letter-exports.py`.

**107/117 nutzbare Teile (91,5 %), 35/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Sonne Classic-Lebenslauf.

### Sonne (sonne): Lebenslauf (Classic)

- Originale gelbe Kopfzone mit dunkler Schrift, goldbrauner Fuss, weisse Schreibfläche, Classic-Portrait und dunkelgraue horizontale Rubriklinien. Selbständige native Word-Absätze, kein Screenshot-DOCX.
- Main-Web ↔ Standalone-Web: 28/28 Textanker innerhalb 2 mm (max. 1,27 mm), Sans, Kontakt/Kompakt, 390/1280 px; 13 Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 0,95 mm), RGB-Abweichung Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 1 Kanalwert. Beide Standard- und Langvarianten behalten drei bzw. vier Seiten, alle 14 Praxisstationen und gleichen Wortbestand nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich der Standardansichten, Rahmen-/Horizont-CV, Sonne-Brief und 14 Modultests bestanden. Word Desktop, andere CV-Layouts, individuelle Gestaltungsvarianten, vollständige Editorregression und Shared Hosting offen. Kein Deployment.
- Prüfer: `test-sonne-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `sonne`, Standard/Lang, Kontakt/Kompakt), `check-sonne-cv-exports.py`.

**108/117 nutzbare Teile (92,3 %), 36/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Studio (legacy `studio`, nicht Studio 2/3) Titelblatt, danach EdelDark und Warm3.

### Studio (studio, ursprüngliche Variante): Titelblatt

- Originale dunkelblaue 72-mm-Seitenspalte, gelbes Berufsband und Fuss, transparente gelbe Kreisfläche, weisses Passepartout am Foto bzw. Initialenplatzhalter. Main-Textrollen, gespeicherte Farben und Rahmen bleiben erhalten. Die native Beilagenposition folgt wieder den aufgelösten Browserankern, nicht der gerundeten Word-Zeilenhöhe.
- Main-Web ↔ Standalone-Web: 32/32 Text-/Fotorahmen innerhalb 2 mm (max. 0,10 mm), Sans, Foto/Initialen, 390/1280 px; zehn Farbpositionen je Ansicht identisch. Standalone-Web ↔ editierbares DOCX: 27/27 Textanker innerhalb 2 mm (max. 0,76 mm), Exportfarbproben max. 1 RGB-Kanalwert. Beide Dossiers behalten drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Studio-2-/Sonne-Titelblattexporte und 14 Modultests bestanden. Word Desktop, weitere Gestaltungsvarianten und vollständige Editorregression offen. Kein Deployment.
- Prüfer: `test-studio-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `studio`, Foto/Initialen), `check-studio-cover-exports.py`.

**109/117 nutzbare Teile (93,2 %), 36/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Studio Motivationsschreiben.

### Studio (studio, ursprüngliche Variante): Motivationsschreiben

- Main-getreue 20-mm-Seitenspalte in Dunkelblau, gelb getönter Abschnitt unter dem Kopf, schmaler gelber Fuss. Die ursprünglichen Motivpositionen und Deckkraft werden aus dem registrierten Profil übernommen; Kopf-/Fussbänder bleiben darüber, nicht wie bei Studio 2/3 als Ersatzmasthead. Kontakt und Kompakt übernehmen die ursprüngliche Textfläche.
- Main-Web ↔ Standalone-Web: 32/32 Textanker innerhalb 2 mm (max. 0,05 mm), Sans, Kontakt/Kompakt, 390/1280 px; elf Farbpositionen je Ansicht max. 1 RGB-Kanalwert. Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,36 mm), Exportfarben max. 1 RGB-Kanalwert. Drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Visueller Vergleich, Studio-2-/Sonne-Briefregression und 14 Modultests bestanden. Word Desktop, individuelle Gestaltungsvarianten und vollständige Editorregression offen.
- Prüfer: `test-studio-letter-reference.mjs`, `test-brief-letter.mjs` (Kontakt/Kompakt), `check-studio-letter-exports.py`.

**110/117 nutzbare Teile (94,0 %), 36/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Studio Lebenslauf.

### Studio (studio, ursprüngliche Variante): Classic-Lebenslauf

- Originale 20-mm-Seitenspalte, vollbreiter Kopf und gelber Fuss, ruhige horizontale Rubriklinien. Die Akzentfläche wird wie im Original vom Namen bis zum letzten sichtbaren Personendatum gemessen (auf halbe mm gerundet), bei Folgeblättern entfällt sie. Die gemessene Web-Geometrie wird auch für das native DOCX verwendet. Benutzerfarben bleiben erhalten, einschliesslich kontrastbereinigter Rubrikfarbe; der alte JSON-Standard ohne Farben behält den originalen dunklen Fallback.
- Main-Web ↔ Standalone-Web: 28/28 Textanker innerhalb 2 mm (max. 1,27 mm), Sans, Kontakt/Kompakt, 390/1280 px; 13 Farbpositionen je Ansicht identisch. Web ↔ editierbares DOCX: 22/22 Textanker innerhalb 2 mm (max. 1,42 mm), Exportfarbproben max. 1 RGB-Kanalwert. Standard-/Langdossiers behalten 3/4 Seiten, alle 14 Praxisstationen und gleichen Wortbestand nach LibreOffice-Speichern/Wiederöffnen. Zusätzlich explizite Blau-/Goldpalette: 28 weitere Webanker, 22 native Anker und Beginn/Ende des sichtbaren Akzentbalkens in Web/PDF/DOCX innerhalb 2 mm; Rubrikfarbe identisch zur Main-DOM-Farbe. Vergleichsmontage kontrolliert. Sonne-/Studio-2-CV, Studio-Brief und 14 Modultests bestanden. Andere CV-Layouts, Word Desktop, Shared Hosting und Gesamtabnahme offen.
- Prüfer: `test-studio-cv-reference.mjs`, `test-brief-cv.mjs` (Standard/Lang, Kontakt/Kompakt, optional `CV_STUDIO_COLORS=1`), `check-studio-cv-exports.py`.

**111/117 nutzbare Teile (94,9 %), 37/39 Grunddossiers, 0/39 vollständig abgenommen.** Noch Edel Dark und Warm 3, danach Gesamtabnahme.

### Edel Dark (edelDark): Titelblatt

- Main-Geometrie mit vollflächigem Anthrazit, warmweissem Text, zwei goldenen Haarlinien bei 12/15 mm und rundem Foto bzw. Initialen. Originale Farbfelder und CSS-Rollen übernommen; native Word-Textstile aus derselben Rollenauflösung, nur auf der Exportkopie. Keine Änderung am gespeicherten Dossier.
- Main-Web ↔ Standalone-Web: 64/64 Rahmenanker innerhalb 2 mm (max. 0,10 mm), Sans und Times, Foto/Initialen, 390/1280 px; acht Farbpositionen je Ansicht identisch. Web ↔ natives DOCX: 50/50 Textanker innerhalb 2 mm (max. 1,12 mm), Hintergrundfarben über Web/PDF/DOCX max. 1 RGB-Kanalwert; beide Goldlinien auch nach LibreOffice-Speichern und Wiederöffnen vorhanden. Alle vier Dossiers behalten drei Seiten und identische Textpositionen nach Wiederöffnen. Vergleichsmontage, Edel-/Studio-Titelblattregression und 14 Modultests bestanden. Word Desktop, weitere Gestaltungsvarianten und Gesamtabnahme offen.
- Prüfer: `test-edel-dark-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `edelDark`, Foto/Initialen, `CV_EDEL_TIMES=1`), `check-edel-dark-cover-exports.py`.

**112/117 nutzbare Teile (95,7 %), 37/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Edel Dark Motivationsschreiben.

### Edel Dark (edelDark): Motivationsschreiben

- Originale anthrazitfarbene Schreibfläche mit warmweissem Text, goldener Kopf-/Fussfläche und den beiden feinen Rahmen bei 9/12 mm. Der äussere Rahmen bleibt fest gold, der innere übernimmt Akzentfarbe und Motivdeckkraft; beide liegen unter der Kopf-/Fussfläche. Die native DOCX-Komposition benutzt dieselben dekorativen Flächen und editierbare Absatz-/Kontaktstruktur. Sans und Times im Kontakt-/Kompaktmodus getestet.
- Main-Web ↔ Standalone-Web: 64/64 Textanker innerhalb 2 mm (max. 0,05 mm), 390/1280 px; zehn Farbpositionen je Ansicht identisch. Web ↔ natives DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,36 mm); Papier und Goldflächen über Web/PDF/DOCX max. 1 RGB-Kanalwert, beide Rahmenlinien innerhalb 0,5 mm. Drei Seiten und identische Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Vergleichsmontagen beider Schriften und Kopfvarianten geprüft, Edel-/Studio-Brief und Edel-Dark-Titelblatt sowie 14 Modultests bestanden. Word Desktop, weitere individuelle Einstellungen und Gesamtabnahme offen.
- Prüfer: `test-edel-dark-letter-reference.mjs`, `test-brief-letter.mjs` (Vorlage `edelDark`, Kontakt/Kompakt, `CV_EDEL_TIMES=1`), `check-edel-dark-letter-exports.py`.

**113/117 nutzbare Teile (96,6 %), 37/39 Grunddossiers, 0/39 vollständig abgenommen.** Als Nächstes: Edel Dark Classic-CV.

### Edel Dark (edelDark): Classic-Lebenslauf

- Main behält bei Edel Dark die unskalierte Classic-Typografie (anders als der 90%-Zoom von hellem Edel). Originale dunkle Schreibfläche, goldene Kopf-/Fussbänder, beide Rahmen, ruhige goldene Rubriklinien und farbige Aufzählungszeichen. Native Schriftgrössen und Kontaktspalten aus derselben Web-Geometrie, berechnete Absatzabstände bleiben flexibel; keine Rasterung des Texts. Explizite Palette aus dem Original getestet; zusätzlich importiertes altes JSON mit leerer CV-Palette: Main zeigt dann weisses Papier, dunkle Schrift und goldene Kopf-/Fussbänder, Standalone übernimmt dieselbe Auflösung und exportiert ebenfalls drei Seiten.
- Main-Web ↔ Standalone-Web: 56/56 Textanker innerhalb 2 mm (max. 1,15 mm), Sans/Times, Kontakt/Kompakt, 390/1280 px; 13 Farbpositionen je Ansicht max. 1 RGB-Kanalwert. Web ↔ natives DOCX: 44/44 Textanker innerhalb 2 mm (max. 1,68 mm), Exportfarbproben max. 1 RGB-Kanalwert; Standard-/Langdossiers in beiden Schriften und Modi behalten 3/4 Seiten, alle 14 Praxisstationen und denselben Wortbestand nach LibreOffice-Speichern/Wiederöffnen. Vergleichsmontagen aller vier Varianten, Edel-/Studio-CV, Edel-Dark-Brief und 14 Modultests bestanden. Andere CV-Layouts, individuelle Einstellungen, Word Desktop, Shared Hosting und Gesamtabnahme offen.
- Prüfer: `test-edel-dark-cv-reference.mjs`, `test-brief-cv.mjs` (Vorlage `edelDark`, Standard/Lang, Kontakt/Kompakt, `CV_EDEL_TIMES=1`, optional `CV_EDEL_DARK_EMPTY=1`), `check-edel-dark-cv-exports.py`.

**114/117 nutzbare Teile (97,4 %), 38/39 Grunddossiers, 0/39 vollständig abgenommen.** Edel Dark als Grunddossier fertig. Noch Warm 3 (gespeicherte Altvariante), danach Gesamtabnahme.

### Warm 3 (warm3, ausschliesslich gespeicherte Altvariante): Titelblatt

- Die öffentliche Auswahl ist bereits vollständig portiert: **38/38 auswählbare Grunddossiers (114/114 Teile)**. Der historische 39er-Test prüft zusätzlich Warm 3. Warm 3/4/5 bleiben ausgeblendet; der Altimport von Warm 3 soll weiterhin originalgetreu funktionieren. Keine Wiederaufnahme in die Auswahl.
- Main-getreue 72-mm-Teal-Kopffläche und abgerundetes Amber-Gegenfeld, ursprüngliche Verläufe, Foto-/Initialengeometrie und Textrollen. Bei der nativen Word-Ausgabe wird nur bei der bekannten Überlagerung des transparenten Datums über der Farbkante auf deckende Schrift gewechselt (wie Warm 2); kein generisches Ersatzlayout und keine Änderung am gespeicherten Dossier.
- Main-Web ↔ Standalone-Web: 32/32 Text-/Fotorahmen innerhalb 2 mm (max. 0,10 mm), Foto/Initialen, 390/1280 px, sieben Farbproben je Ansicht max. 1 RGB-Kanalwert. Webdruck ↔ editierbares DOCX: 21/21 Textanker innerhalb 2 mm (max. 1,17 mm); Webdruck/Direkt-PDF/DOCX/Wiederöffnung max. 8 RGB-Kanalwerte an den sieben Farbproben. Drei Seiten, unveränderte Textpositionen nach LibreOffice-Speichern/Wiederöffnen. Sichtprüfung durchgeführt. Warm 2 und 14 Unit-Tests bestanden. Die finale Paketversion erzeugt byte-identische DOCX-Dateien.
- Prüfer: `test-warm3-cover-reference.mjs`, `test-brief-cover.mjs` (Vorlage `warm3`, Foto/Initialen, explizite Prüfung der ausgeblendeten Auswahl), `check-warm3-cover-exports.py`.

**115/117 nutzbare Teile (98,3 % der historischen Prüfbasis), 38/39 Grunddossiers, 0/39 vollständig abgenommen; 38/38 sichtbare Grunddossiers umgesetzt.** Als Nächstes: Warm 3 Motivationsschreiben und Classic-CV nur für Altimporte; danach Gesamtabnahme.

## Gesamtabnahmemessung 23.12.2026: Standalone-Web gegen Main-Web

Alle **38 auswählbaren Vorlagen**, je ein vollständiges synthetisches Dossier, Desktop 1280×920. 51 semantische Textanker je Vorlage (13 Titelblatt, 24 CV, 14 Brief), jeweils erste Zeichenposition in A4-mm, euklidische Distanz <= 2 mm und identische Seite. Keine OCR/Buchstabenkantenwertung. Der historische Warm-3-Altimport ist nicht Teil der sichtbaren Auswahl. Main: `edd62e18933c26670f22901b2b19057d7240ae53`.

| Dokument | innerhalb 2 mm | Quote |
| --- | ---: | ---: |
| Titelblatt | 490/494 | 99,19 % |
| Lebenslauf | 807/912 | 88,49 % |
| Motivationsschreiben | 530/532 | 99,62 % |
| Gesamt | 1827/1938 | 94,27 % |

Alle 114 Dokumente haben dieselbe Seitenzahl; 17/38 Vorlagen bestehen alle 51 Anker. Das ist keine vollständige Abnahme: PDF/DOCX, mobile Varianten und individuelle Layouts sind separat zu messen. Priorität sind CV Seriös (6/24), Brief (9/24), Citrus (16/24), Forest Flow (17/24), Aurora (18/24) und Modern/Studio 2/3 (19/24); oft Kontaktkopf oder vertikale Rubrikabstände. Messwerte inkl. Einzelabweichungen: [JSON](qa/standalone-main-web-2mm-2026-12-23.json), reproduzierbarer Test `scripts/standalone/measure-all-main-parity.mjs <main-reference-url> <static-url> 1280`.

Vorher 1808/1938 (93,29 %). Der Gesamttest hat eine reale Regression aufgedeckt: `modernAuthoredCv` referenzierte durch versehentlich hineinkopierte, unbenutzte Petrol-/Forest-Flow-Dekorationslogik eine nicht definierte Variable. Der Editor fiel auf generischen Text zurück. Nur diese überflüssige Duplikation entfernt; die eigentliche Forest-Flow-/Petrol-Implementierung blieb erhalten. Modern erneut mit Original-Sidebar, 19/24 Anker (Kontaktkopf bleibt offen), Standard/Lang/Standard nach JSON-Import (1/2/1 Seiten), alle zwölf Praxisstationen erhalten. 14 Unit-Tests bestanden. Vollmessung nach Fix erneut komplett ausgeführt, Ergebnis exakt bestätigt.

## Interner Dreiervergleich (23.12.2026): neues Abnahmeziel 99,5 % je Kennzahl

Matthias verlangt **jeweils mindestens 99,5 % bei 2 mm** für Standalone Web ↔ PDF, Web ↔ DOCX und PDF ↔ DOCX, nicht einen Durchschnitt. Das Main-Design und die sichtbare Vorlagenauswahl bleiben unverändert. Keine Änderungen an Main, Render oder Dev.

Neue gemeinsame Messbasis: 38 auswählbare Vorlagen mit je 51 fest vorgegebenen Textankern (Titelblatt 13, Lebenslauf 24, Brief 14), 1'938 pro Version. Tatsächlich heruntergeladene PDF- und native DOCX-Dateien, Word gerendert mit LibreOffice. Keine OCR: PDF-Rasteranker werden anhand bekannter Web-Textausschnitte lokal registriert; native DOCX-Textpositionen werden aus dem Writer-PDF gelesen. Fehlende, nicht sicher zuordenbare oder ausserhalb 2 mm liegende Anker bleiben im Nenner. Seitenzahl wird gesondert geprüft. Das ist nicht die alte OCR-gestützte, nachgeprüfte 39-CV-Messung vom 16.12.; deren Nenner und Einstellungen waren anders. Microsoft Word Desktop und Trebuchet MS sind in der Cloud nicht verfügbar.

### Kompakter Standardfall (Foto, Classic-CV, Vorlagen-Originalschrift)

Fixture entsprechend dem Main-Standardgalerietest `tests/qa/export-visual.qa.ts`, über die echte Main-UI importiert, Editor-Screenshots und echte PDF-/DOCX-Downloads. Standalone verwendet exakt dasselbe importierte JSON. 38 statt 39 öffentliche Vorlagen (Warm 3 verborgen).

| Vergleich | Main | Standalone vor Fix | Standalone nach Mono-Luxe-Fix* |
| --- | ---: | ---: | ---: |
| Web ↔ PDF | 1929/1938 = 99,54 % | 1909/1938 = 98,50 % | 98,50 % |
| Web ↔ DOCX | 1154/1938 = 59,55 % | 1419/1938 = 73,22 % | 1463/1938 = 75,49 % |
| PDF ↔ DOCX | 1099/1938 = 56,71 % | 1410/1938 = 72,76 % | 1452/1938 = 74,92 % |
| Gleiche Seitenzahl | 36/38 | 36/38 | 37/38 |

* Nach Fix nur Mono Luxe erneut getestet; die Änderung ist auf dessen Cover-Schriftprofil begrenzt, übrige Ergebnisse sind der unmittelbar davor vollständig gemessene Ausgangsstand. Nächster Gesamtlauf muss die Fortschritte bestätigen.

Main-CV deutlich weniger positionsgetreu in dieser neuen Messbasis; reale Kontrollsichtung Edel Dark zeigt Serif-Web vs Sans-DOCX und tiefer versetzte Rubriken. Citrus und Rahmen/Pastell auf Main erzeugen je vier statt drei Seiten. Nicht mit den früheren 99,9 % aus der anderen CV-Messung verwechseln. Keine Main-Korrekturen vorgenommen.

### Kontaktkopf-Fall (identischer gespeicherter Standardfall aus der Web-Messung)

Standalone 1932/1938 = **99,69 % Web/PDF**, 1851/1938 = **95,51 % Web/DOCX**, 1844/1938 = **95,15 % PDF/DOCX**; 38/38 gleiche Seitenzahl. Main wurde hier über den Original-Renderer und die Original-Exportfunktionen im QA-Harness geprüft, nicht über die vollständige Main-UI; viele adaptive DOCX-Fallbacks mit Extraseiten, daher nur diagnostisch (nicht als Main-Abnahmewert interpretieren). Für die nächste direkte Kontaktkopf-Abnahme tatsächliche Main-UI verwenden.

### Erster Fix aus dem Kompakttest: Mono Luxe

Das Standarddossier mit Times-Cover erzeugte aufgrund eines fehlenden Times-Profils im nativen Cover-Messadapter ein generisches Dokument mit einer vom Renderer abgelehnten Mindest-Zeilenhöhe. Statt Diagnose-Gates zu öffnen, den schon vorhandenen korrekten Times-Cover-Pfad für Mono Luxe zugelassen. Tatsächlicher UI-Download funktioniert jetzt; drei Seiten, alle 51 nativen Textanker messbar, 44/51 innerhalb 2 mm, PDF/DOCX 42/51. Titelblatt und Brief je 100 %, Rest CV. 14 Unit-Tests bestanden. Moderne Classic-Variante (3 Web-/4 PDF-/4 DOCX-Seiten), Brief, Citrus, Warm 2, Seriös und weitere Kompakt-CVs als nächste Prioritäten.

[Einzelmessung und Ausreisser](qa/standalone-internal-triads-2mm-2026-12-23.json). QA-Skripte: `measure-internal-triads.mjs <main-reference-url> <standalone-url> <output-dir>` (CV_CANONICAL=1 für kompaktes Standarddossier, CV_ONLY/CV_VERSIONS für gezielten Nachtest), `measure-main-ui-triads.mjs <main-app-url> <fixture-dir> <output-dir>` (importiert die Standalone-Fixtures aus dem vorherigen Lauf), `score-internal-triads.py <output-dir> --expect 38` (benötigt PyMuPDF, Pillow, NumPy, OpenCV, LibreOffice; fehlende/unklare Anker zählen als Fehler). Keine QA-Dependencies im Hosting-Paket.

### Modern Classic: Original-Layout statt generischem Ersatz

Der importierte `portableState.layout="classic"` wird jetzt ausdrücklich vom Modern-Sidebar- und Executive-Layout unterschieden. Der Classic-Renderer verwendet Original-Geometrie, 90%-Portrait-/Typografiedichte, Flussrubriken und kompakte Balken. Der alte Modern-Sidebar-Standard bleibt unverändert. Für den kompakten Modern-Brief wird der bestehende native Source-Letter-Fluss verwendet; der Word-Lebenslauf erhält die passenden nativen Kontaktspalten, Wortgrössen und Flussabstände. Die farbigen Innenkanten der Kopf-/Fussbalken ersetzen den unbeabsichtigten umlaufenden Word-Rahmen. Text bleibt editierbar; gespeicherte Sondertypografie wird nicht durch die Stock-Rhythmuskorrektur ersetzt.

- Kompakter Modern-Standardfall: **51/51 Web/PDF, 51/51 Web/DOCX, 51/51 PDF/DOCX** (je 100 %, Distanz <=2 mm); vorher 27/51, 13/51, 13/51. Drei Seiten in allen Formaten statt 3/4/4, echte UI-Downloads. Main-Referenz, Web, gerendertes DOCX und PDF verglichen. Kein Word-Desktop-Test.
- Modern Sidebar und Modern Classic je Standard/Lang/Standard: 1/2/1 A4-CV-Seiten bei 390 px, alle zwölf Praxiseinträge erhalten. 15 Unit-Tests bestanden; Brief und Citrus wurden als Nachbarn erneut geprüft.
- Vollständiger frischer Kompakttest aller 38 sichtbaren Vorlagen: **1933/1938 = 99,74 % Web/PDF, 1501/1938 = 77,45 % Web/DOCX, 1490/1938 = 76,88 % PDF/DOCX; 38/38 gleiche Seitenzahl.** Gegen vorherige vollständige Ausgangsmessung +1,24/+4,23/+4,12 Prozentpunkte. Alle 38 PDF- und DOCX-Downloads funktionieren. 5 nicht zuordenbare CV-Rasteranker verbleiben. Die anschliessend hinzugefügten Guards für individuelle Modern-Typografie betreffen nur Modern Classic; dieser Fall wurde mit derselben Messbasis erneut zu 51/51 in allen drei Vergleichen bestätigt.

Nächster Schritt: Kompakt-Brief/Classic-CV bei Brief und Citrus. Ihre Cover bestehen weitgehend, der native Brief verwendet noch generische, zu grosse Ränder und Absatzabstände. Erst Source-Letter-Fluss und Chrome übernehmen, dann CV-Kontaktgrid/-Ränder/-Rhythmus in einem gezielten Nachtest. Danach Warm 2 und Seriös. Grundlage bleibt 99,5 % für **jede** Kennzahl, nicht der Durchschnitt.

### Brief und Citrus: native Kompaktbriefe und Classic-CVs

Der native Brief verwendet jetzt auch bei Brief und Citrus die gemeinsame editierbare Absatzfolge der kompakten Standalone-Ansicht. Citrus erhält den Verlauf im Kopf und die vorhandenen Farbflächen, statt des generischen Kontaktkopf-Layouts. Im Brief-CV werden die Originalränder, rechtsseitiges Portrait, Kontaktspalten und Rubrikabstände übernommen. Im Citrus-CV wird die Kontaktzeile wie im Standalone-Web in vier einzelne native Tabellenzeilen aufgeteilt, das Geburtsdatum bleibt editierbar in einer eigenen Zeile; Farbrollen, Schrift und Abstände der Rubriken bleiben erhalten. Individuelle Typografie und Kopfmodi sind durch Guards geschützt. Die Main-Fotorahmen im nativen Titelblatt bleiben erhalten.

- Kompakter Standardfall: Brief und Citrus jeweils **51/51 in allen drei Vergleichen (100 %)**, zuvor je 12/51 in Web/DOCX und PDF/DOCX. Modern-Kontrollfall ebenfalls 51/51. Echte Dossierdownloads, jeweils drei Seiten.
- Vollständige frische Messung 38 sichtbarer Vorlagen: **1933/1938 (99,74 %) Web/PDF, 1579/1938 (81,48 %) Web/DOCX, 1568/1938 (80,91 %) PDF/DOCX**, 38/38 gleiche Seitenzahl und Downloads. Native Brief-Anker 532/532 in beiden Vergleichen. CV-Anker noch 555/912 bzw. 544/912. Die abschliessende Wiederherstellung des Original-Fotorahmens betrifft nur Brief/Citrus; beide nachgemessen unverändert 51/51. [Einzelmessung](qa/standalone-canonical-after-brief-citrus-2026-12-23.json).
- Kontaktkopf: gezielter Nachtest Brief 51/51 und Citrus 50/51 Web/DOCX, 49/51 PDF/DOCX (je +1 gegenüber der letzten Vollmessung); Modern 33/51 unverändert. Inkrementell 1932/1938 (99,69 %) Web/PDF, 1853/1938 (95,61 %) Web/DOCX, 1846/1938 (95,25 %) PDF/DOCX. Gesamt-Kontaktkopf nochmals vollständig prüfen.
- Langdossiers mit 14 Praxisstationen auf 390 px: Brief und Citrus jeweils vier Seiten in Web/PDF/DOCX, alle 14 Stationen im DOCX enthalten, keine Browserfehler oder externen Anfragen. Native gerenderte CV-Seiten visuell ohne Überlagerung geprüft. 15 Unit-Tests bestanden.
- Direktvergleich mit Main-Renderer: Brief ähnelt dem Original, aber dessen Cover-Fotorand und CV-Abstände unterscheiden sich im Standalone-Web; bei Citrus bleiben grössere Unterschiede in den Main-Flächen des Briefs (runde Innenfläche) und CVs (Kopfbereich, Farben und Kontaktfluss). Keine 1:1-Abnahme, auch wenn die internen Kompaktanker bestehen. Bei einer Main-Designkorrektur die drei Exportformate gemeinsam aktualisieren und erneut messen. Word Desktop weiterhin ausstehend.

Nächste Kompakt-CVs: Warm 2, Seriös, Aurora, Freundlich, Human. Modern Kontaktkopf ist mit 33/51 der grösste verbleibende Kontaktkopf-Ausreisser. Das Ziel 99,5 % je Kennzahl bleibt offen.

### Sieben weitere kompakte Classic-Dossiers (23.12.2026)

Warm 2, Seriös, Human, Aurora, Warm (freundlich), Orbit und Sonne teilen die kompakte Standardidentität mit linkem Portrait. Word verwendete teilweise noch den hohen Kontaktkopf und einen veralteten First-Page-Lead (Warm/Freundlich 36 mm), zu grosse Kontaktspalten und alte Rubrikabstände. Der native Export übernimmt die aufgelösten A4-Ränder (inkl. Folgeseiten), die editierbare Kontakttabelle, passende Schriftrollen und relative Absatzabstände aus dem Standalone-Classic-Fluss. Das Geburtsdatum bleibt Teil der Kontaktangaben. Dekorative Header-/Footer-Flächen, Warm-2-Rahmen und Human-Motive bleiben erhalten; die regelmässige Farbe und Schriftstärke der Warm-2-Titelblatt-Vorzeile sind korrigiert. Kurze Datums-/Praxiszeilen bleiben auf einer Seite zusammen, längere Texte behalten den nativen Umbruch. Explizite Ränder und Feldtypografie werden nicht überschrieben.

- **Alle sieben kompakten Dossiers: 357/357 in jedem Vergleich (100 %), 7/7 gleiche Seitenzahl.** Vorher 190/357 in beiden nativen Vergleichen.
- Vollständiger erneuter Test nach den ersten fünf Korrekturen: 1933/1938 = 99,74 % Web/PDF; 1699/1938 = 87,67 % Web/DOCX; 1688/1938 = 87,10 % PDF/DOCX; 38/38 gleiche Seitenzahl, alle Downloads erfolgreich. Anschliessend finaler Nachtest aller sieben geänderten Vorlagen (je 51/51). Daraus **1933/1938 = 99,74 %, 1746/1938 = 90,09 %, 1735/1938 = 89,53 %**, inkrementell verifiziert. +8,62 Prozentpunkte in beiden nativen Vergleichen gegenüber Brief/Citrus. [Messdaten](qa/standalone-canonical-after-seven-classic-2026-12-23.json).
- Langdossier mit 14 Praxisstationen pro Vorlage bei 390 px: 7/7 je vier Seiten in Web/PDF/DOCX, alle 98 Praxisstationen vorhanden, keine externen Anfragen oder Browserfehler; native CV-Seiten visuell kontrolliert, kurze Datums-/Praxiszeilen bleiben zusammen. 15 Unit-Tests.
- Direkte Main-Referenz und Standalone-CV-Screenshots aller sieben verglichen. Layout und Farben sind weitgehend ähnlich; beim Main-Renderer bleiben Unterschiede in Rubrikabständen, Kontaktzeilen sowie Form/Farbverlauf bei Human, Aurora und Warm. Native DOCX/Web-CVs ebenfalls verglichen, keine Überlagerungen. 100 % interne Textanker sind nicht gleichbedeutend mit 1:1 Main-Optik oder Word-Desktop-Abnahme.
- Kontaktkopf vollständig erneut gemessen (alle 38): **1932/1938 = 99,69 % Web/PDF, 1854/1938 = 95,67 % Web/DOCX, 1847/1938 = 95,30 % PDF/DOCX**, 38/38 gleiche Seitenzahl. Warm-2-Vorzeile brachte je einen weiteren Treffer; übrige Kontaktköpfe unverändert. Die abschliessenden Guards für abweichende Fussleisten und Seitenränder betreffen nur die sieben Compact-CVs; alle sieben im finalen Paket erneut mit 357/357 je Vergleich bestätigt.

Nächste Prioritäten: Horizont/Welle (Times, 27/51), Prism (32/51), Editorial (35/51), Verlauf 2 und 3 (35/51), Edel Dark (38/51), Horizon/Diagonal mit Portrait-Umbruch. Danach Modern-Kontaktkopf und weitere Kontaktkopf-Ausreisser. Ziel >=99,5 % für jede Kennzahl auf beiden Messbasen bleibt offen.

### Neun weitere kompakte Classic-CVs (23.12.2026)

Welle/Horizont, Editorial, Prism, Verlauf 2/3, Horizon, Diagonal, Violet Pulse und Edel Dark: alte Kontakt-Tabellenbreiten, Geburtsdatum-Sonderabstände und Portrait-Umfluss durch die aufgelöste Classic-Identität ersetzt. Times-Profile behalten Times; Kontaktspaltenbreite aus tatsächlicher Schriftmessung und Profilabstand. Rubrik- und Datumszeilen bleiben editierbar, relative Absatzabstände und kurze zusammenhängende Einträge statt fixer Textpositionen. Individuelle Ränder, abweichende Kopf-/Fussleisten, Typografie, Bildplatzierung und lange Namen sind von der Standardkorrektur ausgenommen.

- Frisch alle 38 kompakten Dossiers, echte UI-Downloads: **1933/1938 = 99,74 % Web/PDF; 1874/1938 = 96,70 % Web/DOCX; 1862/1938 = 96,08 % PDF/DOCX**. Gegenüber dem letzten Check +6,61 bzw. +6,55 Prozentpunkte bei DOCX. Alle 38 Seitenzahlen identisch. 22/38 komplett innerhalb 2 mm in allen drei Vergleichen. Neun geänderte CVs: alle 216 Web/DOCX-Anker innerhalb 2 mm; zwei PDF-Registrierungen Telefonnummer bei Times ungeklärt, Editorial Name PDF/DOCX 2,032 mm. Sieben der neun je 51/51 in allen Vergleichen.
- Frisch alle 38 Kontaktkopf-Dossiers: **1932/1938 = 99,69 % Web/PDF; 1854/1938 = 95,67 % Web/DOCX; 1847/1938 = 95,30 % PDF/DOCX**; 38/38 gleiche Seitenzahl, 14/38 komplett passend. Keine Regression gegenüber letztem Kontaktkopftest.
- Neun Langdossiers mit 14 Praxisstationen je Vorlage bei 390 px vor den abschliessenden Schutzbedingungen geprüft: jeweils vier Seiten in Web/PDF/DOCX, alle 126 Praxisstationen im DOCX enthalten, keine externen Anfragen und Browserfehler, visuelle Kontrolle der nativen Folgeseiten ohne getrennte kurze Praxiseinträge. 15 Unit-Tests bestanden.
- Main-Original, Standalone-Web und nativen CV direkt verglichen: Welle und Editorial ähnlich, doch Main-Original hat andere Rubrikabstände; Prism fehlt im Standalone die dunkle Keilform oben rechts. Horizon-Original hat ausgeprägtere Schatten-/Wellenfläche. Diagonal/Violet Pulse/Prism/Horizon native Titel- und Rubriktypografie noch nicht 1:1 (Grossschreibung, Tracking, Schriftgewicht). Verlauf 2/3 ähnliche Rahmen und Farbstreifen, aber unterschiedliche Rubrik-/Kontaktabstände. Kein visuelles 1:1-Abnahmesiegel.
- [Kompakt-Messdaten](qa/standalone-canonical-after-nine-compact-2026-12-23.json), [Kontaktkopf-Messdaten](qa/standalone-contact-after-nine-compact-2026-12-23.json).

Nächste Ausreisser: Edel und Pastell (je 40/51 Kompakt), Mono Luxe (42/51), Sunrise (43/51), Cove/Glow/Ribbon (45/51), Modern Kontaktkopf (33/51). Ziel 99,5 % je Vergleich auf beiden Messbasen noch nicht erreicht; Main/Dev/Render unverändert.

### 99,5-%-Ziel bei 2 mm in allen drei Kennzahlen erreicht (23.12.2026)

Die verbleibenden Classic-Profile wurden an die tatsächlichen editierbaren Kontaktraster, Datums-/Sprachspalten und Absatzabstände der Web-Ausgabe angepasst. Ribbon übernimmt die ausgeglichene Zeilenaufteilung des Browser-Titels. Modern Kontaktkopf war zuvor der grösste Ausreisser (33/51); jetzt 51/51 in allen drei Vergleichen. CV und Brief verwenden dieselbe dunkle Kontaktfläche, gruppierte Kontaktdaten und den sichtbaren Footer-Balken (Main-Optik). Studio 2 und Studio 3 hatten in der Kontaktkopf-Variante weisse Schrift auf weissem bzw. zu hellem Hintergrund; die Standalone-CVs übernehmen nun bewusst den passenden Brief-Masthead, statt den Kontrastfehler des Originals zu kopieren. Kompaktvarianten bleiben ohne diesen zusätzlichen Kontaktbalken. Keine Änderungen an Main.

**Messbasis:** zweimal vollständig 38 sichtbare Vorlagen × 51 bekannte semantische Anker (13 Titelblatt, 14 Brief, 24 CV), tatsächliche Downloads, 2 mm, native DOCX mit LibreOffice. Fehlende/ungeklärte Treffer zählen als Fehler. Abschliessend Modern in beiden Modi erneut gemessen (je 51/51), nachdem Kontakte und sichtbares Band auf Main-Optik korrigiert wurden.

| Fall | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|
| Kompakt | 1933/1938 = **99,74 %** | 1938/1938 = **100,00 %** | 1933/1938 = **99,74 %** |
| Kontaktkopf | 1938/1938 = **100,00 %** | 1932/1938 = **99,69 %** | 1930/1938 = **99,59 %** |

Alle sechs Quoten über 99,5 %, 38/38 gleiche Seitenzahl in beiden Fällen; je 33 Dossiers haben sämtliche 51 Anker in allen drei Vergleichen innerhalb der Toleranz. Kompakt: einzig fünf Telefonnummern bei Times (Edel, Editorial, Mono Luxe, Pastell, Welle) lassen sich im Rasterabgleich nicht sicher zuordnen; direkter Ausschnitt zeigt die Telefonnummer in Web und PDF lesbar und augenscheinlich gleich positioniert. Diese Treffer bleiben konservativ ungewertet. Kontaktkopf: acht PDF/DOCX-Abweichungen zwischen 2,024 und 2,383 mm (Citrus, Forest Flow, Mono Luxe, Orbit, Prism). Keine OCR- oder Bewertungsänderung. [Kompakt](qa/standalone-canonical-99-5-threshold-2026-12-23.json), [Kontaktkopf](qa/standalone-contact-99-5-threshold-2026-12-23.json).

24 gezielte Langdossiers mit 14 Praxisstationen bei 390 px während der Korrekturen: jedes vier Seiten Web/PDF/DOCX, alle 336 Praxisstationen enthalten; keine Browserfehler, keine externen Anfragen. 15 Unit-Tests.

**Weitere visuelle Abnahme:** Main/Standalone/DOCX direkt verglichen. Modern Kontaktkopf und Brief passen jetzt wesentlich besser zusammen. Bei Edge und Gallery liegt der kompakte CV-Inhalt im Standalone gegenüber Main noch ungefähr 30 mm tiefer; Mono Luxe kompakt fehlen die dunkle obere Banderole und feine Zierlinie aus Main. Pastell fehlt die dezente Titel-Hinterlegung; Ribbon die zweite feine Kopf-Linie; Sunrise/Horizon zeigen unterschiedliche Schatten-/Flächenbehandlung. Native Titel-/Rubriktypografie teilweise uneinheitlich. Das interne 99,5-%-Ziel ist erreicht, aber nicht gleichbedeutend mit 1:1 Main-Optik, vollständiger funktionaler Abnahme oder Microsoft-Word-Desktop-Test. Weiterhin nur Standalone-Branch, kein Livegang.

### Main-Optik: Edge, Gallery und Mono Luxe (23.12.2026, Folgetest)

Die direkt gemessene Main-A4-Classic-Fläche beginnt im Kompaktmodus bei 20 mm. Edge und Gallery hatten im Standalone irrtümlich noch 52 mm reserviert. Die kompakte Fläche folgt jetzt dem Main-Rand (mit 0,7 mm Ausgleich des unterschiedlichen Textflusses), während der Kontaktkopf und individuelle Einstellungen erhalten bleiben. Edge übernimmt die beiden kurzen Original-Rails ohne doppelten Rahmen oder blauen Streifen. Mono Luxe übernimmt wieder die dunkle obere Banderole, feine Linie und das kleine Original-Quadrat. Gallery hat unten 18 mm Abstand, damit längere CVs nicht in die graue Fussfläche fliessen. Alle Flächen entstehen gemeinsam für Web/PDF/editierbares Word. Kurze Praxiseinträge dieser drei Vorlagen bleiben in Word zusammen.

- Main ↔ Standalone Web, kompakter CV: Edge und Gallery je **0/24 → 20/24** innerhalb 2 mm; Maximalabweichung 32,23 mm → 3,07 bzw. 3,06 mm. Name Main 28,93 mm, Standalone zuvor 60,24 mm, jetzt 28,94 mm. Mono Luxe optisch wieder mit Kopfband, Textpositionen unverändert.
- Erneuter interner Test der drei Vorlagen: kompakt 152/153 Web/PDF, 153/153 Web/DOCX, 152/153 PDF/DOCX; Kontaktkopf 153/153, 152/153, 152/153. Exakt dieselben Resttreffer wie vor der Korrektur (Mono Luxe). Damit bleibt das bereits zweimal vollständig gemessene 99,5-%-Ziel bei 2 mm erhalten; keine neue Gesamtmessung in diesem Schritt.
- Langdossiers mit 14 Praxisstationen auf 390 px: je 4 Seiten in Web/PDF/DOCX; sämtliche 14 Einträge in Word, kurze Praxisblöcke bleiben vollständig auf derselben Seite. Keine externen Anfragen oder Browserfehler in den gezielten Tests. PDF-Seiten visuell kontrolliert; 15 Standalone-Unit-Tests bestanden.
- [Messdaten und direkter Main-Vergleich](qa/standalone-main-visual-edge-gallery-mono-2026-12-23.json). Native DOCX-Typografie und die übrigen Main-Designunterschiede bleiben zu prüfen. Kein Livegang.

### Editor-Funktionsabnahme und korrigierte Main-Referenz (23.12.2026)

- Die drei fehlenden persönlichen CV-Angaben (Geburtsort, Heimatort, Nationalität) sind bearbeitbar; Reihenfolge und responsive Namens-/Kontaktfelder folgen dem Original. Alle Werte überstehen Speichern, Reload und JSON-Download; neue Angaben im nativen Word-Dokument kontrolliert.
- Alle drei Editoren haben Schriftwahl, passende Grössenregler und denselben Knopf **Gestaltung zurücksetzen**. Der Reset übernimmt die Original-Vorgaben (inkl. Cabin, 1,2 Titelblatt-Skalierung und dokumenteigener Typografie); freie Inhalte, Bilder, Texte, Vorlagenauswahl und andere Dossierteile bleiben erhalten. Synchronisierte gemeinsame Kopf-/Fussleisten bleiben wie im Main bei einem Einzelreset gekoppelt. Die Standard-Cabin-Deckblattmessung wird jetzt auch für Modern verwendet: nach dem Reset entstanden zuvor 4 native Seiten (Kontakt/Beilagen auf Seite 2), nun **3 Seiten in PDF und LibreOffice-DOCX**. Der ausgelieferte Browser enthält weiterhin kein React/PHP/Backend. Nicht alle frei kombinierbaren Benutzer-Schriften oder Rich-Text-Varianten sind schon in Microsoft Word geprüft.
- 7 Browser-Tests: Formular/Navigation/Transfer/38 Vorlagen, CV-Wechsel, Modern/Classic-Pagination (1→2→1 Seiten), neuer leerer Entwurf mit Foto und persönlichen Angaben, Home-Sheet-Stack, Download-Modal, Schrift und Reset. Tests in 390/1280 px soweit vorgesehen, keine Browserfehler, keine externen Datenanfragen. Die frühere Testannahme 3 statt 38 Vorlagen war veraltet, nicht ein UI-Fehler. 15 Unit-Tests. Main-Original vs Standalone: Stack-/Navigations-Bounding-Boxes und Modalbreite auf beiden Breiten identisch, Modalhöhe +4 px.
- Vollständiger erneuter Standardtest mit diesen UI-Korrekturen, vor der gezielten Cabin-Messkorrektur: **38/38** gleiche Seitenzahlen in beiden Modi, 76 reale PDF/DOCX-Paare ohne Exportfehler; Kompakt **99,74 / 100,00 / 99,74 %**, Kontaktkopf **100,00 / 99,69 / 99,59 %** (51 Textanker je Dossier, 2 mm, gleiche vorherige Resttreffer). Die Cabin-Korrektur ändert die Messprofilwahl ausschliesslich bei durchgehend Cabin/Times; die Standardfälle verwenden bereits dieselben Sans-/Times-Profile. Der geänderte Cabin-Reset-Fall wurde danach erneut exportiert und gerendert.
- Wichtige Korrektur des direkten Main-Vergleichs: Das Referenz-Bundle ohne Original-Produktionsflags zeigte Citrus irrtümlich mit grauem Kopf und runder Briefkarte. Die tatsächliche Main-Produktionskonfiguration hat den hellen Verlauf, den Standalone bereits übernimmt. Ein neuer Referenzlauf mit den booleschen `VITE_*_LAB`-Flags aus der versionierten Produktionskonfiguration ergab **1762/1938 = 90,92 %** Main ↔ Standalone Web (490/494 Titelblatt, 743/912 CV, 529/532 Brief; 114/114 gleiche Seitenzahl). Diese direkte Branch-Übereinstimmung ist eine andere Kennzahl als interne Formatparität; nicht mit dem alten Referenzlauf ohne Flags vergleichen. [Messdaten](qa/standalone-main-production-visual-baseline-2026-12-23.json). Keine Toleranzänderung. Grösste noch sichtbare CV-Abweichungen: Studio 2/3 (Kompakt: zu tief, falsche Motive), Citrus (Kontaktzeilen, zu starker Hintergrundakzent), danach Horizon/Brief/Seriös. Weiterhin keine Änderungen oder Bereitstellung auf Main/Render/Dev.

### Edge: ruhiger Lebenslaufkopf und neues 99,9-%-Ziel (23.12.2026)

Matthias möchte im kompakten Edge-Lebenslaufkopf keine zwei kurzen dekorativen Eckstriche. Beide sind entfernt; andere Oberflächen, Rubriken, Seitenränder und Dossierteile bleiben unverändert. Die gemeinsame Paint-Liste gilt für Web, PDF und natives DOCX, auch auf Folgeseiten. Direkter Vorher/Nachher-Vergleich: ausschliesslich Pixel im 30 × 109 px grossen Eckbereich unterscheiden sich im Kompakt-CV; Titelblatt/Brief sowie alle drei Kontaktkopf-Webseiten pixelidentisch. Alle 51 Textanker in beiden Modi exakt gleich im Web, **51/51** in jedem internen Vergleich vor und nach Änderung, jeweils 3/3 Seiten. [Messdaten](qa/standalone-edge-quiet-header-2026-12-23.json). Gewollte gestalterische Abweichung vom alten Main-Eckmotiv; Main selbst bleibt unverändert.

Neues Ziel: **mindestens 99,9 % je Vergleich bei unveränderten 2 mm**, über alle 38 sichtbaren Vorlagen, jeweils Kompakt und Kontaktkopf. Nicht mit der direkten Main-Optik-Kennzahl verwechseln. Aktuelle letzte Gesamtmessung 99,74/100/99,74 % Kompakt; 100/99,69/99,59 % Kontaktkopf. Es fehlen höchstens vier weitere Treffer in Kompakt bzw. sieben weitere PDF/DOCX-Treffer im Kontaktkopf, um die neue Schwelle zu überschreiten. Fehlende Rasterregistrierungen bleiben Fehler; keine Lockerung des Tests.

### Neues 99,9-%-Ziel erreicht und übertroffen (23.12.2026)

Nach dem neuen Auftrag wurden alle fünf bislang ungeklärten Times-Telefonnummern im kompakten CV untersucht. Der sichtbare Inhalt war vorhanden; die Rasterauflösung des Direkt-PDF war für kleine Times-Glyphen beim unveränderten Bildabgleich zu gering. Nur CV-Seiten mit Times New Roman werden nun mit 3× statt 2× CSS-Pixeldichte gerastert (288 statt 192 dpi); andere Seiten bleiben unverändert (Mobil-Speicher). Alle fünf zuvor ungeklärten Anker werden damit zuverlässig gefunden, je 0,2 mm Versatz. Kein Wechsel der Messmethode oder Toleranz.

Die letzten acht Kontaktkopf-PDF/DOCX-Ausreisser wurden mit kleinen relativen Standard-Rubrikabständen (0,36–0,5 mm) korrigiert: Citrus, Forest Flow, Mono Luxe, Orbit, Prism. Kontaktkopf, Text, benutzerdefinierte Ränder/Schrift/Rubriken und andere Vorlagen bleiben unverändert. Das Word-Dokument bleibt editierbar.

**Vollständige neue Messung aus dem finalen Paket**, 38 sichtbare Vorlagen × 51 semantische Anker je Modus, echte Downloads, LibreOffice-Render; 2 mm:

| Fall | Web ↔ PDF | Web ↔ DOCX | PDF ↔ DOCX |
|---|---:|---:|---:|
| Kompakt | 1938/1938 = **100 %** | 1938/1938 = **100 %** | 1938/1938 = **100 %** |
| Kontaktkopf | 1938/1938 = **100 %** | 1938/1938 = **100 %** | 1938/1938 = **100 %** |

76/76 gleiche Seitenzahlen, keine fehlenden oder ungeklärten Anker, keine Downloadfehler. [Kompakt](qa/standalone-compact-99-9-threshold-2026-12-23.json), [Kontaktkopf](qa/standalone-contact-99-9-threshold-2026-12-23.json). 11 gezielte Langdossiers bei 390 px (je 14 Praxisstationen), je vier Seiten in allen drei Formaten; sämtliche 154 Praxisstationen enthalten, keine Browserfehler oder externen Anfragen. [Langtests](qa/standalone-99-9-long-2026-12-23.json). 15 Unit-Tests bestanden. Das ist **100 % in dieser definierten 2-mm-Stichprobe**, keine Behauptung pixelgenauer Identität oder einer Word-Desktop-Abnahme. Keine weitere Toleranzverschärfung empfohlen.

Funktions-Smoke-Test: Citrus über den tatsächlichen Knopf «Drucken / als PDF speichern» (Chromium-Print) ergibt drei Seiten, ordentlich und durchsuchbar (Betreff, Schnupperlehre Informatik, Französisch). Der direkte PDF-Download ist noch ein Raster-PDF ohne durchsuchbaren Text; der Print-Pfad hat ausserdem aktuell die Reihenfolge Titelblatt/CV/Brief statt Titelblatt/Brief/CV. Diese funktionale Differenz bleibt bewusst offen für die finale Standalone-Abnahme; numerisches Ziel nicht wieder aufmachen. Kein Livegang, Main/Render/Dev unverändert.

### Durchsuchbarer Direkt-PDF und gleiche Druckreihenfolge (23.12.2026)

Der PDF-Direktdownload übernimmt Main's unsichtbare, exakt an gemessene Browser-Textrechtecke angepasste Textebene. Die sichtbaren Seiten werden unverändert gerastert, inklusive der höheren Times-CV-Auflösung. Alle Texte bleiben durchsuchbar/markierbar; der Browser-Druck sortiert nun Titelblatt, Motivationsschreiben und Lebenslauf identisch zu PDF/DOCX, ohne die Editor-Quellreihenfolge dauerhaft zu verändern. Für Cabin stammen die PDF-Schriftbytes aus den lokalen, bereits enthaltenen OFL-Fonts (beim Paketbau eingebunden); auf dem Hosting keine Fetch-Anfrage für die Textebene und keine CSP-Lockerung. Der Main-spezifische jsPDF-Plugin-Hook wird im Standalone-Build nicht installiert. Der Download-Dialog weist die aktuelle Funktion korrekt aus.

**Neue vollständige Prüfung**: 38 Vorlagen in beiden Standardmodi, 76 tatsächliche PDF/DOCX-Downloads. Alle 76 PDFs rendern **pixelidentisch** mit den PDFs vor der neuen unsichtbaren Textebene. In allen 76 Dateien Betreff, Schnupperlehre und Französisch auf der jeweils erwarteten Seite gefunden. Alle sechs 2-mm-Vergleiche weiterhin **100 % (1938/1938)**, gleiche Seitenzahlen 76/76, keinerlei fehlende Treffer. [Messdaten](qa/standalone-searchable-pdf-2026-12-23.json).

Zusätzlich echte Download- und Druckknöpfe geprüft: Citrus bei 390 px ab Startseite, Modern/Cabin bei 1280 px ab Editor, jeweils 4 Seiten, alle 14 Praktikumsstationen, Betreff und «Rückmeldung» mit Umlaut in beiden PDF-Pfaden auffindbar. Visuelle Kontrolle der markierten Fundstellen; ursprüngliche DOM-Reihenfolge nach dem Druck wiederhergestellt. Strikte CSP dabei aktiv, keine Konsolenfehler, keine externen Anfragen. Reproduzierbar: `test-searchable-pdf.mjs <URL> <Dateipräfix>` und `check-searchable-pdf.py <Dateipräfix>`. Download-Modal-Regression und 15 Standalone-Modultests bestanden. Keine Änderungen an Main/Render/Dev, kein Deployment.

### Studio 2 / Studio 3: Kompakt-CV wie Main (23.12.2026)

Die beiden kompakten Lebensläufe waren noch ca. 32–34 mm zu weit unten und zeigten alte blasse Flächen statt der aktuellen Main-Motive. Der gemeinsame Standalone-Web-/PDF-/DOCX-Aufbau verwendet nun die ursprünglichen Positionen: Studio 2 mit durchgehendem dezentem 58-mm-Seitenverlauf und feiner Markierung rechts oben; Studio 3 mit dunkler asymmetrischer Kopfform. Die dunkle Form erscheint nur auf der ersten Seite, damit längere CVs frei lesbar weiterlaufen. Kontaktkopf (inklusive seiner gut lesbaren dunklen Kontaktfläche), Titelblatt und Brief blieben beim direkten Pixelvergleich unverändert. Kurze native Datumseinträge bleiben auch beim Seitenumbruch zusammen; längere Einträge bleiben fliessend.

Direkter Web-Vergleich zu Main mit denselben Standarddaten und Produktionsflags: Studio 2 **0/24 → 24/24** (maximal 33,97 → 1,968 mm), Studio 3 **0/24 → 24/24** (32,036 → 1,347 mm). Gezielter vollständiger Exporttest beider Vorlagen, jeweils Kompakt und Kontakt: **102/102 Anker je Modus und Vergleich** (Web/PDF, Web/DOCX, PDF/DOCX), 4/4 gleiche Seitenzahlen. Lange Dossiers bei 390 px: je vier Seiten, alle 14 Praktikumsstationen, gleiche Teilung 10+4 in PDF und LibreOffice-DOCX. Keine ausgehenden Anfragen oder Browserfehler. [Messdaten](qa/standalone-main-visual-studio-2026-12-23.json). Die übrigen Vorlagen sind unverändert; die vorherige Gesamtmessung bleibt die Referenz. Reproduzierbarer Langtest: `test-studio-compact-long.mjs <URL> <Verzeichnis der Standardfixtures> <Ausgabe>`. Main/Render/Dev unverändert.

### Studio 3: ruhige Ecke (23.12.2026, Gestaltungswunsch)

Matthias bevorzugt statt der geschwungenen, schrägen Form ein klares Rechteck. Der kompakte Studio-3-CV verwendet jetzt oben rechts die 64 × 22 mm grosse rechteckige Fläche in Anlehnung an den rechten Kopfbereich des Briefs. Bestehende Farbe/Verlauf und Textpositionen bleiben erhalten; absichtliche Abweichung vom bisherigen Main-Motiv. Die Änderung gilt gemeinsam für Web, PDF und natives Word. Vorher/Nachher: sämtliche Web-Textpositionen unverändert, allein das Eckmotiv unterscheidet sich; Deckblatt, Brief und Kontaktkopf pixelidentisch. Je 51/51 Anker in allen drei Vergleichen bei 2 mm in beiden Modi, je 3 Seiten. 15 Unit-Tests bestanden. [Messdaten](qa/standalone-studio3-quiet-corner-2026-12-23.json). Main/Render/Dev unverändert.

### Rubriken ohne senkrechte Striche, Studio 3 mit runder Ecke (23.12.2026)

Neue gestalterische Freigabe: Quer über alle Standalone-Lebenslaufvorlagen keine dekorativen senkrechten Balken unmittelbar vor den Rubriktiteln. Die Studio-2/3-Webtitel beginnen ohne linken Balken und dessen 3,5 mm Einzug bündig mit ihrem Abschnitt. Native DOCX-Profile werden nach der Layoutprojektion zentral auf dieselbe Regel gebracht; horizontale Trennlinien, Listenpunkte, Schrift, Farben, Benutzerinhalte und die Seiten-/Hintergrundmotive bleiben unberührt. Für Studio 3 ersetzt eine einzelne abgerundete untere linke Ecke (70 × 35 mm, Radius 20 mm, ohne diagonale Unterkante) bewusst das vorherige kleine Rechteck. Keine Rücknahme dieser Benutzerentscheidung zugunsten des alten Main-Motivs.

Gezielte Tests Studio 2, Studio 3, Forest Flow und Ledger, je Kompakt und Kontaktkopf: 204/204 Textanker je Vergleich innerhalb 2 mm, 8/8 gleiche Seitenzahlen. Beide Studio-Templates mit 14 Praxisstationen auf 390 px getestet, 4 Seiten in Web/PDF/LibreOffice-DOCX, gleiche native PDF-Teilung 10+4, keine Ausgabefehler oder externen Anfragen. Main/Render/Dev unverändert.

Erneute **vollständige** Abnahme: 38 Vorlagen × zwei Modi, 76 reale PDF/DOCX-Downloads, 76/76 gleiche Seitenzahlen. Je Kompakt und Kontaktkopf **1938/1938 = 100 % in allen drei Kriterien** Web–PDF, Web–DOCX und PDF–DOCX bei unveränderten 2 mm; keine fehlenden Treffer. Web-Prüfung aller 38 Vorlagen erfasst keine linken Rubrikrahmen oder führenden senkrechten Textstriche. Alle 76 nativen Dateien ohne linken Absatzrahmen. [Messdaten](qa/standalone-quiet-rubrics-2026-12-23.json); `test-quiet-rubrics.mjs` und `check-quiet-rubrics.py` reproduzieren die Kontrollen. 15 Unit-Tests bestanden.

### GitHub Pages live und erste Ladezeitmessung (23.12.2026)

Nach Anpassung der GitHub-Umgebung durch den Eigentümer hat Run [51318946932](https://github.com/modebrecht/cv-cover-charm/actions/runs/51318946932) den Standalone-Build erfolgreich veröffentlicht. Die [Standalone-Startseite](https://modebrecht.github.io/cv-cover-charm/standalone/) und das Commit-Metadatum waren per HTTP 200 abrufbar. Neue Pushes auf `standalone-php` lösen den Pages-Workflow aus; Main/Dev/Render werden nicht verändert.

Drei reale kalte Chromium-Handy-Aufrufe je Variante, gleiche Cloud-Netzwerkstrecke, wechselnde Reihenfolge, bis die Startseite nutzbar ist: Standalone 7,30 s / 131 KB, Main 5,36 s / 612 KB, Dev 7,83 s / 603 KB (Median). Standalone überträgt ca. 79 % weniger Daten und führt ca. 87 % weniger JavaScript-Bytes zu; PDF/DOCX-Module werden erst bei Bedarf geladen. Die Latenz des Test-Proxys/Hostings schwankte stark. Kein belegter konstanter Zeitvorteil aus dieser kleinen Stichprobe. [Einzelmessungen](qa/standalone-live-startup-2026-12-23.json).

### Ein gemeinsamer grosser Brieftext und mobile Formularabstände (23.12.2026)

Wie in Main umfasst das eine formatierbare Feld Anrede, Brieftext, Gruss und Unterschrift. Neue leere Dossiers haben `bodyMode: unified-v1` ohne vorgegebene Anrede/Grussformel. Ältere getrennte und importierte Texte werden für den Editor kombiniert (Main-Helfer `completeLetterEditorValue`); das Öffnen alleine verändert weder die Quelldaten noch das alte Ausgabelayout. Bei einer tatsächlichen Textänderung wird auf `unified-v1` umgestellt, damit Anrede/Gruss/Unterschrift nicht doppelt erscheinen. Formatierungen Fett/Kursiv/Unterstrichen, vorhandene Textfarben, Absätze, Tabellen und erlaubte Listenmarkierungen gehen über Main's HTML-Whitelist. Der neue Texteditor ist mindestens 22rem hoch; mobile Formularränder 0,75rem horizontal und 0,5rem oben, Desktop unverändert.

Tests mit importiertem formatiertem und älterem getrenntem Brief bei 390/1280 px: editierbar, speicherbar, unveränderte andere Dossierteile, ein einziger Satz Rollen, JSON-Persistenz nach Reload, echte durchsuchbare PDF- und native DOCX-Downloads (3 Seiten, Text und Formatierungen erhalten). Tests demonstrieren ausserdem, dass ein absichtlich eingefügter aktiver HTML-Handler durch CSP blockiert wird, keine Fremdanfragen entstehen und kein aktives HTML gespeichert wird. Der Standalone-Build verwendet die semantische Farb-Angabe statt Inline-Style-Markup, ohne die Sicherheitsrichtlinie zu lockern. Neu-Dossier-Erstellung, Wechsel der Briefvorlage, Typografie-Reset und Exporttests erfolgreich. Keine Änderungen auf Main/Dev/Render.

Vollständiger Regressionstest der unverändert geöffneten Standarddossiers (38 Vorlagen, beide Kopfmodi), 76/76 gleiche Seitenzahlen, alle sechs Vergleiche **1938/1938 = 100 %** bei 2 mm. Die anschliessende reine Editor-Speicherlogik für unformatierten Text wurde im realen Neudossier und in beiden importierten Briefvarianten separat geprüft, sie verändert keinen uneditierten Export. [Messdaten](qa/standalone-unified-letter-2026-12-23.json).

### Menü-Abgleich und stabiler Vorlagenwechsel (23.12.2026)

Die Ursache des Springens war das Leeren und erneute Erstellen der Gestalten-Panels beim Vorlagenwechsel. Die Scrollposition und geöffnete Unterbereiche werden jetzt vor dem Ersetzen gesichert und nach vollständigem Aufbau wiederhergestellt; der aktive Vorlagenknopf behält den Fokus ohne Scrollen. Auch die kopierte Vorschau behält ihre Scrollkoordinaten. Alle drei Editoren, zwei Vorlagenwechsel an jeweils 390/768/1280 px: zuvor 257–332 px Sprung nach oben, jetzt **18/18 mit 0 px** Abweichung (Knopfposition und Scrolltop).

Aktionsmenü mit Originalbreite 374 px bei 390 px, 448 px auf Tablet/Desktop, weiss bzw. angepasst an Theme, Icons und 44 px hohe, getrennte Textzeilen statt blauer Blöcke. Gestaltung zurücksetzen jetzt auch direkt im Menü. Zwischenstand, Dokumentwechsel, neues Dossier und Druck-PDF bleiben benutzbar; doppelte Beta-Exportknöpfe sind aus dem Aktionsmenü entfernt. Die Detailprüfung aller Bereiche und noch fehlenden Main-Workflows ist in [UI-Abnahmematrix](standalone-ui-parity.md) festgehalten.

Tablet-Drucksmoke 820×1180: tatsächlicher Druckknopf über Aktionsmenü, Chromium-Print-to-PDF und Direktdownload beide vier Seiten, alle 14 Praktika (10+4). Das ist ausdrücklicher **Tablet-Browser-Simulationstest**, kein Test eines echten iPads oder Safari. Neues Dossier inkl. JSON/PDF/Word, 18 Scrolltests, drei Menütests und 15 Unit-Tests bestanden. Unveränderte Dokument-Renderermodule und kein Einfluss auf die bestehende 100-%-Formatparität. [Messdaten](qa/standalone-menu-scroll-2026-12-23.json).

### Seitenränder und Folgeseiten im Header-/Footer-Bereich (23.12.2026)

Die Standalone-Editoren Lebenslauf und Motivationsschreiben haben einen eigenen einklappbaren Bereich für Seitenränder in mm, Vorlage/Reset, visuelle Inhaltsfläche und separat einstellbaren Abstand ab Seite 2. Original-Minima bleiben erhalten, CV unten fix 1 mm. Die Einstellungen befinden sich im portablen JSON und in der dokumentbezogenen Historie. Der native Word-Export verwendet echte Abschnittswechsel an gemessenen semantischen Grenzen; auch explizit auf Seite 2 gesetzte Rubriken bleiben editierbar. Abnahme: 38/38 individuelle Randdossiers mit gleicher Seitenzahl (vorher 36/38), sechs echte Fünfseiten-Dossiers mit identischer Absatz-/Eintragszuordnung, drei zusätzliche explizite Seite-2-Fälle, 41 Unit- und 90 Scrollchecks. Standard unverändert: kompakt 100/100/100 %, Kontakt 100/97,68/97,63 %. Individuelle Ränder verbessern sich bei den Word-Vergleichen von 62,85/62,75 % auf 80,50/82,30 %; weitere sichtbare Unterschiede bleiben offen. [QA und Messwerte](qa/standalone-page-margins-2026-12-23.md).

### Integrierte Header-/Footer-Abnahme und 2-mm-Standardziel wieder erreicht (23.12.2026)

Die drei verbliebenen Kontakt-Standardprofile Modern Classic, Edel Dark und Mono Luxe sind im editierbaren Word-Fluss korrigiert. **38/38 kompakt: 100/100/100 %; 38/38 Kontakt: 100/99,95/99,95 %**, unveränderter 2-mm-Standardtest. Alle 76 gleiche Seitenzahlen. Die zusätzliche integrierte Abnahme (18/18 Fünfseiten-Dossiers) prüft gemeinsame und unabhängige Kopf-/Fuss-Einstellungen zusammen mit den Seitenrändern: 366/366 Textanker und 288/288 Linienproben, alle Absätze und Praxisstationen auf derselben Seite. Individuelle Stresskonfigurationen und echte Microsoft-Word-Desktop-Abnahme bleiben separat offen; keine Behauptung, alle Benutzervarianten seien bereits bei 99,9 %. [Nachweis](qa/standalone-chrome-final-2026-12-23.md).

### Fotoform, Rahmen und Zuschnitt (23.12.2026)

Gemeinsame originale Foto-Werkzeuge für Titelblatt und CV: vier Formen, Rahmen/Farbe, Ausschnitt/Zoom und Reset, lokales Bild bei fehlerhafter Datei erhalten. Explizite Rahmen erscheinen auch im direkt heruntergeladenen PDF (echte Ringe in der Exportkopie), native Word-Bilder bleiben bearbeitbar. 4/4 reale Drei-Seiten-Dossiers, 8/8 Fotoobjekte samt Rahmen, maximale Kantenabweichung 1,68 mm; Ausschnitt-Farbproben exakt gleich. JSON/Reload und zurücksetzen geprüft. 76 Standarddossiers unverändert ≥99,9 %. [QA](qa/standalone-photo-style-2026-12-23.md).

### Freie CV-Fotoposition (23.12.2026)

CV-Foto folgt der Vorlage oder lässt sich frei in mm, per Maus/Touch und Pfeiltasten verschieben und skalieren; Spiegeln und Positions-Reset wie Main. Originalbild, Ausschnitt, Rahmen und Dossierhistorie bleiben erhalten. Native Word-Anker statt Bild des ganzen Dokuments, nur auf erster CV-Seite. 6/6 lange Dossiers (390/768/1280) plus 2/2 Touch-Exporte, Kantenabweichung ≤0,70 mm; 38/38 gespiegelte Classic-Fotos ≤1,85 mm, alle Seitenzahlen gleich. Der bereits vorher abweichende individuelle gespiegelte CV-Textfluss bleibt in #287 offen; kanonisch 76 Standarddossiers exakt unverändert ≥99,9 %. [QA](qa/standalone-photo-position-2026-12-23.md).

### Bildwerkzeuge im Motivationsschreiben (23.12.2026)

Eigene Bildrubrik für mehrere lokale Bilder, Ersetzen/Entfernen, links/rechts mit Umfluss oder frei, mm-Felder, Maus/Touch und proportionale Skalierung. Native Word-Anker und echte PDF-Ausgaben, keine externen Uploads. 6/6 Standard-Dossiers (3 Seiten) und 2/2 lange 15pt-Dossiers (5 Seiten), 12/12 Bildobjekte innerhalb 2 mm. Legacy-Brief A/B alle fünf Web-/PDF-Raster und 33 DOCX-Einträge identisch; 76 Standardfälle unverändert ≥99,9 %. [QA](qa/standalone-letter-images-2026-12-23.md).

### Freie Elemente (Zwischenabnahme #285, #284)

Alle drei Gestalten-Ansichten unterstützen die acht Main-Elementtypen inklusive Touch/Maus und zweitem Zusatzbild. Getrennt editierbare Word-Texte/Bilder, direktes PDF, JSON-Roundtrip; bei nicht unterstützten Word-Optionen klare Warnungen. [Testprotokoll](qa/standalone-free-elements-2026-12-23.md). Noch kein vollständiger Main-Inspector.

### Main-kompatibler freier Elementinspektor (#285)

Originale Titelblattelemente und unabhängige freie Elemente lassen sich auswählen und bearbeiten; Import vom Titelblatt verwendet Main's Kopiermodell. CV-/Brief-Feldtoolbar speichert stabile semantische Feldidentitäten in der bisherigen Dossier-Sidecar und im lokalen Verlauf. Unterstützte Stile werden in native Word-Runs übernommen; bekannte nicht unterstützte Word-Grenzen werden explizit angezeigt. [Abnahmeprotokoll](qa/standalone-element-inspector-2026-12-23.md).

### Navigation und sicherer Export (#277/#286, 24.12.2026)

Konkrete fehlende Pflichtfelder, Teilstatus und gespeicherter Zwischenstand; überprüfter Download je Einzel-/Gesamtdossier. Der aufklappbare Exportcheck misst die wirkliche A4-Ausgabe, bereitet Word bei Auswahl vor und blockiert sichtbaren Überlauf vor dem Download. Ein einzelner nicht versandbereiter Brief erfordert ausdrückliche Entwurfsbestätigung. Desktop-Formularbreite unabhängig vom Dossier per Ziehen/Tastatur veränderbar; mobiler Editor unverändert. Native Word-Desktop-/iPad-Abnahme bleibt separat. [QA](qa/standalone-navigation-export-preflight-2026-12-24.md).

### Ein-/Zwei-Seiten-Fit im Lebenslauf (#280, 24.12.2026)

Die drei Main-Aktionen im CV-Menü sind messbare Layoutänderungen, keine gespeicherten Modi. Kandidaten werden mit dem tatsächlichen A4-Paginator ausprobiert; die lesbare, erfolgreiche Einstellung wird atomar übernommen, andernfalls bleibt das Dossier unverändert. Native Word-Rhythmik für kompaktere Modern-Sidebar-Typografie und konservative Seitenreserve geprüft. Freie Rubriken/Masonry bleiben separat. [QA](qa/standalone-cv-page-fit-2026-12-24.md).

### Rubriktitel: explizite horizontale Linie (24.12.2026)

Die Karte Rubriktitel bietet Vorlage, Keine und Ganze Breite; der Reset entfernt die individuelle Auswahl. Kein Standard-Pillendesign, kein führender Strich. 266/266 tatsächlich gerenderte Classic-Linien in 38 Vorlagen, 21/21 weitere Linien in drei individuell gestalteten Fällen inklusive Sidebar. PDF und editierbares DOCX haben dieselbe Seitenzahl, horizontale und relative Linienposition innerhalb 2 mm, kein überlappender Text. Die native Typografie bleibt beim Wechsel Voll/Keine unverändert; die Standardmessung (76 Dossiers) bleibt 100 / 99,97 / 99,97 % bei 2 mm. Individuelle absolute Abstandsabweichungen und Main-Rubriklayout bleiben getrennte offene Punkte. [Abnahme und Messdaten](qa/standalone-cv-rubric-rule-2026-12-24.md).

### Halbbreite CV-Rubriken (24.12.2026)

Im Classic-Aufbau kann jede Rubrik (ausser der persönlichen Kopfzeile) auf
«Halbe Breite» oder «Ganze Breite» gestellt werden. Aufeinanderfolgende halbe
Rubriken derselben Seite bilden einen Zweierblock mit 6 mm Abstand; eine einzelne
halbe Rubrik bleibt links. Seite 1/2 und die Auswahl der Breite bleiben unabhängig
gespeichert. Datums- und Sprachrails haben wie im Hauptprojekt in halben Rubriken
eine 20-mm-Spalte. Referenzkarten sind dann untereinander; nach Wechsel auf volle
Breite gilt wieder die gespeicherte Referenzdarstellung. Die Dokumentdaten,
Fotos und übrigen Dossierteile bleiben unverändert.

Die echten A4-Seiten und geteilten Zeilen werden vor dem Export gemessen. Word
erhält native, editierbare Tabellen mit 6-mm-Zwischenraum und den gleichen
semantischen Zeilen je Seite. Gründe für einen nicht sicher abbildbaren Export
werden vor dem Download angezeigt. Keine Konvertierung in ein Bild.
Masonry, freie Rubrikpositionierung und die Sidebar-Rubrikbreiten gehören
weiterhin zum offenen Layout-Auftrag #280. Prüfergebnisse und verbleibende
individuelle Abweichungen: [Halbbreite Rubriken](qa/standalone-cv-half-rows-2026-12-24.md).

### Kompakte unabhängige CV-Spalten (Masonry)

Classic-Halbrubriken haben zusätzlich «Kompakte Spalten». Die normale
Zweierzeile bleibt Standard. Aufeinanderfolgende kompakte Halbrubriken auf
derselben zugewiesenen Seite werden anhand ihrer tatsächlichen A4-Höhen mit
Main's Greedy-/Split-Regel auf zwei unabhängige Spalten verteilt. Beide Spalten
werden unabhängig über echte Folgeseiten weitergeführt. Kein manueller
Absolutpositionsmodus, keine Veränderung der gespeicherten Texte, Seitenwahl
oder inaktiven Packungseinstellung. Word-Dateien enthalten native editierbare
Zellen und die gemessene Rubrik-/Zeilenreihenfolge jeder Seite.

[Abnahme kompakter Spalten](qa/standalone-cv-masonry-2026-12-24.md).

### Ältere CV-Aufbauten: Modern-Pilot (24.12.2026)

Importe mit `minimal`, `timeline` oder `editorial` behalten in Modern bei normalem einspaltigem Rubrikfluss ihre vorhandene Layout-ID und die unterschiedlichen Geometrien. Der native Word-Export richtet sich nach den tatsächlich gerenderten Rubriken und Dekorationen; Text und Daten bleiben editierbar. 12 reale Dossiers, je Paar 612/612 Positionen innerhalb 2 mm, identische Seitenzahlen. Import/Änderung/Neuladen/JSON-Roundtrip bei drei Bildschirmbreiten geprüft. Siehe [Abnahme](qa/standalone-modern-legacy-layouts-2026-12-24.md). Andere Vorlagen und kombinierte alte Spezialplatzierungen bleiben in #280 offen.

### Ältere CV-Aufbauten: acht Vorlagen (24.12.2026)

Der Modern-Pilot ist auf Citrus, Edge, Studio 3, Forest Flow, Edel Dark,
Neon und Mono Luxe erweitert. Importierte `minimal`, `timeline` und
`editorial`-IDs bleiben unverändert, die tatsächlichen unterschiedlichen
Rubrikabstände, Kontaktanordnung und Seitenumbrüche werden exportiert.
Die anderen alten Vorlagen und gemischten Spezialplatzierungen bleiben
offen und werden nicht als regulärer Classic-Aufbau ausgegeben.
[Abnahme der Legacy-Matrix](qa/standalone-expanded-legacy-layouts-2026-12-24.md).

### Ältere CV-Aufbauten: 19 Vorlagen (24.12.2026)

Zusätzlich zu den acht ersten Vorlagen unterstützen Edel, Gallery, Orbit,
Pastell, Seriös, Studio 2, Sunrise, Verlauf 2 und 3, Warm 2 und Welle die
drei gespeicherten Legacy-Aufbauten im vollbreiten Fluss. 228 geprüfte
Dossiers, 11'628 bekannte Positionen je Exportpaar innerhalb 2 mm, alle
Standarddossiers unverändert. [Abnahme der 19 Vorlagen](qa/standalone-legacy-19-layouts-2026-12-24.md).
Weitere Varianten und kombinierte Spezialpositionierungen bleiben offen.

### Ältere CV-Aufbauten: 22 Vorlagen (24.12.2026)

Diagonal, Horizon und Violet Pulse ergänzen die 19 vorherigen Vorlagen.
Importierte Layout-IDs bleiben unverändert; die Original-Zeilendichte,
Datums-/Sprachspalten und Magazin-Seitenumbrüche werden berücksichtigt.
[Abnahme der drei neuen Vorlagen](qa/standalone-legacy-22-layouts-2026-12-24.md).

### Ältere CV-Aufbauten: alle 38 sichtbaren Vorlagen (24.12.2026)

Alle sichtbaren Vorlagen erhalten die explizit importierten Layouts
`minimal`, `timeline` und `editorial` im vollbreiten Rubrikfluss.
192 weitere Dossiers erreichen je Vergleich 9'792/9'792 Positionen innerhalb
2 mm, ohne veränderte Standardmesswerte.
[Abnahme der vollständigen Legacy-Abdeckung](qa/standalone-legacy-38-layouts-2026-12-24.md).
Die gemischten Spezialplatzierungen und weiteren Layoutfamilien bleiben in #280 offen.

### Modern Sidebar: Halbbreiten im Rubrikfluss (24.12.2026)

Die normale Reihen-Anordnung halbbreiter Rubriken wirkt in Haupt- und
Seitenspalte, inklusive gespiegelter Breiten und tatsächlicher Seitenübergänge.
[Abnahme](qa/standalone-sidebar-half-rows-2026-12-24.md): 23 Dossiers,
je 1'173/1'173 Textpositionen bei 2 mm. Nicht unterstütztes Sidebar-Masonry bleibt
gespeichert und wird nicht stillschweigend als Reihen-Layout exportiert.
Freie und kompakte Sidebar-Spezialplatzierungen bleiben in #280 offen.

### Brief: importierter Modern-/Executive-Sidebar (24.12.2026)

Brief übernimmt explizit gespeicherte Modern-/Executive-Aufbauten
einschliesslich Sidebar-Breite, Spiegelung und Halbbreiten, ohne den
Standard-Classic-Aufbau zu verändern oder die Layout-ID umzuschreiben.
[Abnahme](qa/standalone-brief-sidebar-import-2026-12-24.md): zwölf
Dossiers und 612/612 Positionen in jedem der drei 2-mm-Vergleiche,
inklusive elf Praktika über zwei CV-Seiten. Weitere importierte Sidebar-
Vorlagen und kombinierte Spezialpositionierungen sind in #280 offen.

### Aurora: importierter Modern-/Executive-Sidebar (24.12.2026)

Aurora übernimmt dieselben expliziten Layouts in der Original-Farbgebung,
mit nativen, gemessenen Datumszeilen und sicherer Fussreserve für den
Seitenumbruch. [Abnahme](qa/standalone-aurora-sidebar-import-2026-12-24.md):
12 Dossiers, je 612/612 bekannte Positionen innerhalb 2 mm und gleiche
Seitenzahlen. Standardmatrix unverändert.

### Human, Seriös, Edge, Glow und Violet Pulse (24.12.2026)

Fünf weitere Vorlagen übernehmen explizite Modern-/Executive-Sidebar-
Aufbauten mit ihrem Original-Theme, den Halbbreiten und dem gemessenen
A4-Seitenumbruch. [Abnahme](qa/standalone-five-sidebar-imports-2026-12-24.md):
60 Dossiers, 3'060/3'060 Positionen je Exportpaar, 60/60 gleiche Seitenzahl
und die 76 Standarddossiers unverändert.

### Importierte Sidebar: DOCX-Foto (24.12.2026)

Das automatische Foto in den explizit importierten Modern-/Executive-
Aufbauten von Edge, Glow und Violet Pulse verwendet jetzt den
gemessenen physischen A4-Fotorahmen statt des Haupttext-Ankers.
[Abnahme](qa/standalone-imported-sidebar-photo-2026-12-24.md): 15 Dossiers,
765/765 Positionen je Exportpaar, Fotoabweichung maximal 0,472 mm.
Die 76 Standarddossiers sind pro Vorlage unverändert.

### Citrus: importierter Modern-/Executive-Sidebar (24.12.2026)

Citrus übernimmt die expliziten Sidebar-Layout-IDs mit eigenem
Farbverlauf, gerundeter Papierfläche, unabhängiger Fotoverankerung und
editierbaren Datumszeilen. [Abnahme](qa/standalone-citrus-sidebar-import-2026-12-24.md):
12 Dossiers, je 612/612 Positionen innerhalb 2 mm, 10 echte Foto-Prüfungen
(maximal 0,334 mm), 76 Standarddossiers unverändert.

### Acht weitere importierte Modern-/Executive-Sidebars (24.12.2026)

Sonne, Freundlich, Edel Dark, Edel, Welle, Pastell, Klassisch und Mono Luxe
respektieren gespeicherte Sidebar-Aufbauten mit Originaltypografie,
Fotogeometrie, nativen Datumszeilen und halben Rubriken.
[Abnahme](qa/standalone-eight-sidebar-imports-2026-12-24.md):
96/96 Dossiers, 4'896/4'896 Textpositionen je Paar bei 2 mm,
96/96 gleiche Seitenzahlen, 80 echte Foto-Prüfungen und
76/76 Standarddossiers pro Vorlage unverändert.

### Modern Sidebar: kompakte Rubrikspalten (24.12.2026)

In der Modern-Vorlage sind unabhängig gemessene Masonry-Rubriken für die
gespeicherten Modern- und Executive-Layouts verfügbar, mit nativen
editierbaren Spalten sowie ausdrücklichen und natürlichen Seitenumbrüchen.
[Abnahme](qa/standalone-modern-sidebar-masonry-2026-12-24.md):
26/26 Dossiers, 1'326/1'326 Textpositionen bei 2 mm je Paar, 24 Foto-Prüfungen,
18 echte Regressionsexporte der erweiterten Sidebar-Typen und 76/76
Standarddossiers per Vorlage exakt unverändert.

### Modern Sidebar: frei positionierbare normale Rubriken (24.12.2026)

In Modern (gespeicherte Modern-/Executive-Layouts) können alle normalen
CV-Rubriken frei platziert, verschoben, in der Grösse verändert und
zurück in den automatischen Fluss gebracht werden. Die Ausgabe bleibt
in Word nativ editierbar, bei Bedarf in verankerten Textspalten; tatsächliche
Überlappungen werden sicher erkannt. [Abnahme](qa/standalone-modern-sidebar-free-rubrics-2026-12-24.md):
16/16 Dossiers, 816/816 Positionen pro Formatpaar bei 2 mm, 94 freie
Textfelder editierbar auf der vorgesehenen Seite, 16 Foto-Prüfungen,
76/76 Standarddossiers unverändert. Freier Personenblock und andere
Sidebar-Vorlagen separat offen.

### Abnahme 24.12.2026 – statischer Upload und URL-Wechsel

Die tatsächlich gebaute Standalone-App wurde in zwei Unterordner eines gewöhnlichen lokalen HTTP-Servers kopiert. 2 Dossiers mit unterschiedlichen Fotos auf `/bo-test/`, JSON- und ZIP-Export, Import in `/bo/` im selben Browserprofil, 3 wiederhergestellte Dossiers mit beiden Fotos, Reload und unabhängiger Quellbestand. 8/8 JavaScript-MIME-Prüfungen korrekt, keine externen Requests, keine Browser-Fehler. Echtes Gesamtdossier 3 A4-Seiten in PDF und LibreOffice-DOCX; der Word-Text bleibt editierbar. [Abnahme und Reproduktion](qa/standalone-static-host-migration-2026-12-24.md). Reale Word-Desktop-, iPadOS- und Schulhost-Abnahme bleibt separat; kein Schulserver-Deployment.

### Abnahme 24.12.2026 – importierte Sidebar-Masonry-Layouts

Alle 38 sichtbaren Vorlagen unterstützen gemessene kompakte Spalten bei importiertem Modern/Executive. Gemessene, editierbare native Tabellen; lange Listen, echte Seitenübergänge, Spiegelung, Seitenzuordnung, gemischte Reihen und Masonry bleiben erhalten. Finaler Kandidat: 228/228 echte Modern-/Executive-Masonry-Dossiers in Haupt-/Seitenspalte/beiden Spalten und 11’628/11’628 Positionen je Paar (100 %). 42 Stressdossiers, 6 responsive UI-Tests, 58 Units. 76 Standarddossiers per Vorlage exakt unverändert (100/99,97/99,97 %). Siehe [QA und Build-Stufen](qa/standalone-portable-sidebar-masonry-2026-12-24.md). Kompletter finaler Matrix-Retest abgeschlossen; freie Rubriken/Personen und individuelle Breiten separat. Kein Main/Dev/Render-Eingriff.

### 24. Dezember: freie Rubriken und Personenblock im importierten Modern/Executive

Alle 38 sichtbaren Vorlagen unterstützen frei platzierbare Rubriken und persönliche Angaben in den importierten Modern-/Executive-Sidebar-Layouts. Editierbare Word-Absätze, Text und Portrait, mehrere freie Elemente, Tastatur/Drag und Wiederherstellung. 228/228 freie Rubrikdossiers und 76/76 freie Personen-Dossiers über alle Vorlagen; je 100 % innerhalb 2 mm in allen drei Paaren. 18 zusätzliche Dossiers auf dem exakt finalen Paket, je 100 %. 12 responsive UI-Prüfungen, 60 Units. Siehe [Abnahme und Reproduktion](qa/standalone-portable-sidebar-free-2026-12-24.md). Freie Classic-Personenposition, individuelle Sidebar-Breiten und reale Geräteabnahmen bleiben offen; Main/Dev/Render unverändert.

### 24. Dezember: individuelle Sidebarbreiten

Alle 38 importierten Modern-/Executive-Vorlagen respektieren ausdrücklich eingestellte Breiten in Web, PDF und DOCX und zeigen den tatsächlichen Vorlagenstandard an. 114 vollständige Dossiers (22/50/36 % gespiegelt), je 5’814/5’814 bei 2 mm; 18 kombinierte freie/Masonry-Fälle je 918/918. Sechs responsive UI-Prüfungen, zwei echte PDF-/DOCX-UI-Downloads, 60 Units. [QA](qa/standalone-portable-sidebar-width-2026-12-24.md). Native Word-Desktop-Abnahme und freie Classic-Personenposition bleiben separat offen.

### 24. Dezember: frei platzierbare persönliche Angaben in Classic

Alle 38 Classic-Vorlagen können den persönlichen Block unabhängig auf
Seite 1 oder 2 platzieren. Native editierbare Word-Absatzrahmen basieren
auf dem tatsächlichen gemessenen Block, inklusive getrennt positioniertem
Portrait und Kombinationen mit freien/halben Rubriken. Korrigierte
physische Begrenzungen entsprechen Main; 84 direkte Personenfelder in
zwölf Vorlagen maximal 1,251 mm auseinander. 24/24 finale v10-Spezialfälle
mit gleicher Seitenzahl und 1'224/1'224 Web↔DOCX, 1'223/1'224 in beiden
PDF-Paaren (ein nicht registrierter, nachweislich vorhandener Telefonanker).
12/12 finale Standardregressionen je 612/612. [Abnahme](qa/standalone-classic-person-free-2026-12-24.md).
Automatische Personenlayouts und kombinierte ältere Layoutvarianten
sind weiterhin in Arbeit, reale Word-/iPad-Abnahme separat.

### 24. Dezember: vollständige CV-Rubrik-Layoutfunktionen

Automatische/freie Personenposition, halbe/volle Breite und Seite 1/2
auch bei gespeicherten Classic-, Modern/Executive- und Legacy-Layouts,
kombinierte Legacy-Rubriken mit Masonry/Freiplatzierung, sichere physische
Tabellen-/Regelgrenzen. Neue tatsächliche PDF-/DOCX- und UI-/JSON-Tests
inklusive no-photo, schmale Rails und bewusst lesbarer Portrait-Anordnung.
Alle 76 kanonischen Standarddossiers unverändert: 100 % / 99,97 % / 99,97 %
bei 2 mm. [Funktionsabnahme](qa/standalone-person-flow-and-legacy-combinations-2026-12-24.md).
Echte Word/iPad/Schulhost-Endabnahme bleibt separat, siehe
[Geräte-Checkliste](qa/standalone-real-device-acceptance-2026-12-24.md).
