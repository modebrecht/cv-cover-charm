# Standalone: letzte Funktionsabnahme gegenüber Main

Stand 25.12.2026. Referenz Main `edd62e18933c26670f22901b2b19057d7240ae53`,
live BO2026, Standalone vor Änderung `7d65a5b15f7c5a5b03e8869a12b9535c18b503c6`.
Keine Änderungen an Main, Dev oder Render. Synthetische Dossiers;
keine Schul- oder Personendaten.

## Vergleich der sichtbaren Funktionen

18/18 Kombinationen: Main und Standalone, 390/768/1440 px, je drei
Editoren. Startseite, Kopfzeile, Ausfüllen, Gestalten, aufgeklappte
Sektionen, Aktionsmenü und Download geöffnet (228 lokale
Screenshots/DOM-Inventare). Die bedingten Element-, Rubrik- und
Exportsteuerungen zusätzlich über gezielte Browser-Tests geprüft.
Unterschiedliche Formulierungen oder eine anders gruppierte Steuerung
sind keine fehlende Funktion.

| Bereich | Geprüfter Funktionsumfang |
|---|---|
| Titelblatt | Beruf, Firmen-/Kontaktangaben, Lehrbeginn, Foto, Beilagen, Transfer; Vorlagen, Palette, eigene Papier-/Textfarben, globale und einzelne Schrift, PDF-Metadaten; freie Vorlagen- und eigene Elemente, Ein-/Ausblenden; gezielter Kontakt-/Beilagenreset und Undo |
| Lebenslauf | Persönliche Angaben, Geburt, Schule/Praktika, Sprache, Interessen/Stärken, Referenzen, Familie, digitale/eigene Rubriken, automatische und manuelle Reihenfolge, Sichtbarkeit, Referenzen nebeneinander, Transfer; Classic/Sidebar/Magazin/Minimal/Timeline, Spaltenbreite und -zuordnung, halbbreite Rubriken/Masonry, frei positionierte Rubriken, Seitenzuordnung, 1/2/automatisch-Seitenfit; Titel-/Namens-/Rubrik-/Texttypografie, Farben, Foto |
| Motivationsschreiben | Ein grosses Textfeld inklusive Anrede/Gruss, Textformatierung, Farben, Absätze/Listen, Tabellen, Linien, 1–3 Spalten, Rückgängig/Wiederholen, Einfügen von Bildern; Sender/Empfänger, Datum, Betreff, Beilagen/Reihenfolge, selektiver und vollständiger Transfer; Rollenformatierung, Trennlinien, Position, Ränder, freie Elemente auf Folgeseiten |
| Alle drei | Acht freie Elementarten (Text, Text-Pille, Bild, Trennlinie, Kreis, Rechteck, Linie, Freihand), acht Schriftoptionen, vier Ausrichtungen/Listentypen, B/I/U, Grösse, Laufweite, Farbe/Verlauf, Position, Ebene, Transparenz, Fotozuschnitt/Seitenverhältnis, Undo; separate PDF-/DOCX-Downloads; Elementkopie; Speicherung/Wiederherstellung |
| CV & Brief | Gemeinsame und getrennte Header-/Footer-Einstellungen, Höhe, Abstände, Farben, Schrift, Rahmen, erste/Folgeseiten, Ränder und automatischer/individueller Seitenumbruch |
| Gemeinsame Bedienung | Autozoom, Formular öffnen/schliessen, Desktop-Formularbreite, Scrollstabilität, Theme, Menü, Beispieldaten, Inhalt leeren ohne Gestaltung/Geschwister zu verlieren, Download und Druck, Dossierwechsel |

38 sichtbare Vorlagen sind in allen drei Bereichen unterstützt.
Die ausgeblendete Altvorlage Warm 3 zählt nicht zur modernen
Standardmatrix. Die seit dem letzten Abgleich erfolgten Änderungen an
Main sind keine Voraussetzung für die Standalone-Hostarchitektur.

## Standalone-Erweiterungen

Mehrere unabhängige Dossiers im lokalen Browser, automatische Namen aus
Beruf/Firma, Fotowiederverwendung, Übersicht, Mehrfachimport JSON/ZIP,
Mehrfach-Backup, 30 lokale Verlaufsstände je Dossierteil, klare
Import-/Exportfehler und integrierte Einzel-/Gesamtexportauswahl. Die tatsächliche
Standalone → Main → Standalone Datenrundreise und Migration zwischen zwei
rein statischen Unterordnern bestanden. Inhalte und Fotos bleiben lokal.
Keine Backend- oder Framework-Pflicht.

## Direktes Bewerbungsfoto im CV (neue gewünschte Änderung)

Keine Umschaltung zwischen automatischer und freier Fotoposition im
Foto-Formular mehr; Standard/Gespiegelt bleibt als **Seitenaufbau** im
allgemeinen Layout-Menü erhalten. Auf dem ersten CV-Blatt ist das Bild
sofort anklickbar, mit Maus/Touch frei verschiebbar und am Eckgriff
skalierbar. Auswahl allein ändert keine gespeicherte Geometrie. Der erste
echte Zug übernimmt die gemessene Startposition, nicht ein künstliches
Koordinaten-Default. Numerische Koordinaten und ein Positionsreset bleiben
möglich. Die normale Vorlagengestaltung bleibt bis zum ersten Zug
unverändert. Native/PDF-Module unverändert. Die gleiche direkte
Bedienung existiert beim Titelblatt und bei zusätzlichen Bildern.

Bei einem Sonderfall, in dem die gesamte Personenrubrik auf einer
CV-Folgeseite liegt, bleibt das Bewerbungsfoto bewusst bei dieser Rubrik:
der gemeinsame native Free-Photo-Datensatz ist erstseitig. Eigene freie
Bilder sind auf Folgeseiten möglich. Kein unbeabsichtigtes Zurückspringen
auf Seite 1 oder Verschieben der Personenrubrik. Tests mit verschachteltem
Personenblock auf Seite 1 und 2 bestanden.

## Grenzen und offene Punkte

- Keine noch fehlende **wesentliche Standard-Editorfunktion** gegenüber
  Main in den inventarisierten und praktisch geprüften Bereichen gefunden.
  Das ist keine Aussage über sämtliche denkbaren Kombinationen.
- Der erweiterte Export verweigert überlaufenden Inhalt ausdrücklich,
  statt stillschweigend Text abzuschneiden (extrem langer Brief,
  überlanger Kopftext, nicht darstellbare Word-Ebenen). Der Brief-Hinweis
  bei mehr als fünf Seiten nennt «Drucken»; im aktuellen Code verlangt
  Drucken dieselbe PDF-Layoutprüfung. Dieser seltene Hinweis sollte
  gegenüber der tatsächlichen Druckmöglichkeit geklärt werden.
- Die dokumentierten individuellen Abweichungen (z. B. gespiegelte Fotos
  bei 1 mm, abweichende Schriften/Extremlisten) bleiben separate Fälle
  aus der 1-mm-Abnahme. Reale Microsoft Word Desktop-, iPad/Safari- und
  Schulhost-Abnahme stehen aus. Standalone-Issues #286 und #287 sind
  deswegen nicht geschlossen. Ältere Main-Word-Issues nicht mit
  Standalone-Funktionalität gleichsetzen.

## Testzählung und Belege

58 unterschiedliche Browser-Prüfabläufe (Wiederholungen nicht doppelt
gezählt), davon 57 vollständig bestanden; Header-/Footer-Detailtest
teilweise: auf 390 px komplett bestanden, auf 768 px bis inkl.
kombinierter Ränder, danach Zeitlimit des Testlaufs erreicht, keine
vollständige neue 1280-px-Abnahme dieses speziellen Tests. Der ältere
Test erwartete den Export eines überlangen abgeschnittenen Kopftextes;
das aktuelle Layout-Preflight blockiert beide Formate ausdrücklich.
Die neue Gegenprobe bestätigte die Schutzfunktion. Andere
Header-/Footer-/Margintests bestanden. Die früheren ausführlichen
Header-/Footer-Nachweise bleiben verlinkt in `docs/qa`.

Die gezielten Wiederholungen für Transfer im Brief, Verlaufrücknahme
beim Titelblatt-Kontaktreset und Tablet-Druck mit synthetischem Dossier
bestanden; ursprüngliche Testfehler waren veraltete Startbedingungen,
zu frühe Abfrage des asynchronen Verlaufs/Drucks oder falsche
Testfixture-Parameter, nicht bestätigte fehlende Editorfunktionen.
Das absichtlich zu lange Schreiben blieb vollständig gespeichert
und der PDF-Download blockiert. 62/62 Unit-Tests bestanden.
Standard-CV-Foto: 390 / 768 / 1280 px, jeweils Auswahl ohne Änderung,
Anfangsdrag, direkte Änderung der Grösse als erste Aktion, weiteres
Ziehen und Skalieren, Tastatur, Rücksetzen, JSON-Rundreise, tatsächlicher
PDF-/DOCX-Export; drei Vorlagen Modern, Citrus, Human bestanden.

## Abschliessende Exportregression der neuen Fotobedienung

Exakt finales Paket auf allen 76 Standarddossiers erneut exportiert und
in Chromium/LibreOffice Writer gemessen; 76/76 gleiche Seitenzahlen.
Web/PDF 3876/3876, Web/DOCX 3876/3876, PDF/DOCX 3876/3876
bei 1 mm (alle 38/38 Vorlagen einzeln bestanden), somit weiterhin 100 %.
Das native DOCX- und Browser-PDF-Modul sind byte-identisch zum zuvor
abgenommenen Stand.
