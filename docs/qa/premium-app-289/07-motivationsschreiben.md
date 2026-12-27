# 07 – Motivationsschreiben

Basis: 5f1b891b2077a8551b1dff24f32b7f29bc1f5ba3. Nur die Editor-Oberfläche verändert, keine Dokumentvorlagen, keine Datenmigration und keine Rendereränderung.

## Vorher / Nachher

| Beobachtung | Entscheidung | Beleg |
|---|---|---|
| Auf dem Handy drängten viele kleine, gleich wichtige Textwerkzeuge den Brieftext nach unten. | Häufige Textformatierung (Fett, Kursiv, Unterstrichen, Farbe, Formatierung zurücksetzen) und Rückgängig/Wiederholen direkt erreichbar. Seltener genutzte Ausrichtung, Spalten, Liste, Tabelle, Trennlinie über «Mehr Werkzeuge». Zwei Reihen statt drei; grössere Bedienflächen. Textbearbeitung beginnt bei 390 px rund 60 px früher. | [320 px](07-textwerkzeuge-320.jpg), [390 px](07-textwerkzeuge-390.jpg), [1280 px](07-textwerkzeuge-1280.jpg) |
| «Text» als Icon-Beschriftung war für Formatierung löschen unklar. «Verlauf» im Werkzeugbereich wurde mit Dossierverlauf verwechselt. | Erkennbare Formatierungs-Löschgrafik, Undo/Redo getrennt; zugängliche Beschriftungen. | Bildvergleich |
| «Brieftext (inkl. Anrede und Gruss)» suggerierte Pflicht. | Einfach «Brieftext». Ein freies Textfeld, keine separaten Eingaben oder neuen Pflichtfelder. Vorhandene importierte Anrede/Gruss bleiben erhalten. | Bildvergleich |
| Aufklappbare Werkzeuge könnten die markierte Textstelle verlieren. | Aufklappen mit gespeicherter Auswahl, Escape und Fokus zurück; kein Ersetzen des Texteditors, aktiver Zustand eindeutig. | [Offene Werkzeuge](07-letter-tools-390.jpg), [Dunkelmodus](07-letter-dark-390.jpg) |

## Inventar

Vier tatsächliche Viewports (320/390/768/1280): 74 sichtbare Bedienelemente in Ausfüllen bei geöffneten Karten und zusätzlichen Werkzeugen, 140 in Gestalten; alle benannt, keine horizontale Überbreite.

- Briefinhalt: Betreff, Brieftext, Datum/Ort; 12 persönliche, Empfänger- und Brief-Eingabefelder in echtem Browser einzeln geändert, gespeichert und nach Reload geprüft. Körpertext und andere Dossierteile bleiben erhalten. Legacy- und Unified-Daten bleiben beim Öffnen unverändert.
- Textbearbeitung: Formatierung, Farbe, Formatierung löschen, Undo/Redo, Ausrichtung, 1/2/3 Spalten, Listenzeichen, 8×8 Tabellenwahl per Tastatur, Zellen, Trennlinie, sichere Zwischenablage. Absatzwerkzeuge arbeiten weiterhin auf gespeicherter Auswahl bzw. vorhandener dokumentweiter Ausrichtungslogik.
- Übernahme: persönliche Angaben/Betrieb/Bewerbung/Gestaltung mit verfügbarer Quelle, selektiv/alle, Abbruch, Verlauf. Die Auswahl bleibt bewusst verständlich statt automatischer Überschreibung.
- Kontaktdaten/Empfänger und kontextuelle Schriftregler; Beilagen mit Reihenfolge, Darstellungszeichen und Sichtbarkeit. Bildverwaltung: hinzufügen, ersetzen, entfernen, freie/links/rechts platzierte Bilder, Grösse, Abstände, ungültiges Bild abgefangen.
- Gestalten: Vorlagen, Farbpalette, Motiv, Seitenaufbau, Schriftgrössen/Farben der Dokumentbereiche, Kopf-/Fusszeile, Ränder, freie Elemente. Bestehende Funktionen bewusst unverändert; Auswahlaktionen aus Abschnitt 06 bleiben verfügbar.

## Prüfung

- 86/86 Unit. Neue Premium-Inventur 4/4 Viewports. 12 Einzel-Eingaben, Reload, kein Verlust benachbarter Dokumente.
- Rich Text: 390/1280, tatsächliche Aktionen einschliesslich Tabellenwahl, Ausgabe PDF/DOCX. Legacy und importierter kombinierter Rich Text, absichtlich schädliche Clipboard-Testdaten geblockt, kein externer Request.
- Vorlage/Design/Transfer, Beilagen: echte Exporte, Persistenz; Transfer 3 Bildschirmgrössen, unveränderter Brieftext, JSON- und Layoutlogik.
- Bildwerkzeuge: 3 Viewports, Einfügen/Ersetzen/Entfernen/Geometrie/Reload. Freie Elemente (Text, Foto, Formen, Schrift/Absatz, Verlauf, Wechsel, JSON/ZIP).
- Layout-Rollen, Farben (inkl. Hex, Rücksetzen), Motiv 0/75/25 Prozent und Dokumentexport.
- Achtseitiges Motivationsschreiben mit 140 nummerierten Absätzen ohne gesonderte Anrede/Grussformel: PDF, Browser-Druck und LibreOffice-gerendertes DOCX je 8 Seiten und exakt 140/140 Absätze ohne fehlende oder doppelte Nummer. Keine künstliche Blockade. Microsoft Word Desktop nicht getestet.
- Die 1-mm-Standardmatrix des Titelblattabschnitts bleibt Referenz. Keine Änderungen am eigentlichen Dokument-Rendering, keine neue vollständige Matrix behauptet.
