# Premium-App-Abnahme 289 – Beilagen

Basis vor Durchgang: 257f03d4a24e002532a407d1477856ff6fe149fc.

## Gestaltungsentscheidungen
- Nummer links, feste 48-Pixel-Ticketspalte, vertikale Trennung und gut sichtbarer Ziehgriff. Die Zahl ist eine Schaltfläche mit verständlichem Namen; direktes Eingeben auch mehrstelliger Positionen. Ungültige Werte werden nicht übernommen; Escape bricht ab, Enter übernimmt. Pfeile bleiben für schrittweises Sortieren.
- Die sechs Aktionen stehen beieinander; auf sehr schmalen Geräten in zwei Dreierzeilen. Vorschau, Einzel-Download, Umbenennen, Pfeile, Entfernen und ZIP-Sicherung behalten.
- Dateiname mit Seitenzahl und Grösse direkt dahinter, in Klammern mit Komma. Lange Namen dürfen umbrechen. Keine zusätzliche Beschriftung pro Ticket.
- Beim Umbenennen nur der Dateiname ohne Suffix im Feld; festes .pdf daneben. Wird .pdf mitkopiert, wird diese Endung aus dem Eingabefeld entfernt. Die PDF-Bytes bleiben unverändert.
- Bestehendes Bestätigen beim Löschen, Hinweise zum lokalen Speicher und zur Sicherung bleiben bewusst erhalten: Sie sind nützlich und schützen vor Datenverlust.

## Bilder (identische synthetische Dateien, echte Browseraufnahmen)
- [Vorher/Nachher 390 px hell](beilagen-390-light.jpg)
- [Vorher/Nachher 320 px dunkel](beilagen-320-dark.jpg)
- [Vorher/Nachher 1280 px hell](beilagen-1280-light.jpg)
- [Zielposition eingeben](position-eingeben-390.jpg)
- [Ziehen auf Touch](beilage-ziehen-390.jpg)
- [Dateiname mit feststehendem PDF-Suffix](dateiname-390.jpg)

## Lokale Abnahme
- 84/84 Unit-Tests; 8 Kombinationen 320/390/768/1280 × hell/dunkel mit 12 Dateien und langen Namen. Nummern ein- und zweistellig, stabiler Rand, kein Überlauf, Metadaten im Titel und bedienbare Aktionen.
- Direkte Position: ungültige Werte, Abbrechen, 1 → 10 → 1, Maus-/Touch-Ziehen, Autoscroll über den sichtbaren Bereich hinaus und erneutes Öffnen der gespeicherten Reihenfolge auf vier Breiten.
- 16/16 Pfeilbewegungen: keine Änderung der Dialogposition, -höhe oder Scrollposition während des Speicherns.
- 4/4 Premium-Library-Fälle; 5/5 Umbenennen-Fälle einschliesslich temporärer Speicherung, ursprünglicher PDF-Hash bei persistenter Speicherung identisch, kopierte .pdf-Endung nicht doppelt.
- ZIP-Sicherung/Originaldownload und Wiederherstellung, doppelte Namen, fehlerhaftes Archiv, mehrere Tabs, sieben Seiten im fertigen PDF weiterhin korrekt.
- Im vorangegangenen Ticket-Layout-Test 3/3 PDF-Vorschau und je 3/6 Seiten ohne/mit Beilagen bei 390/1280 px mit intakten Originalseiten und Auswahllogik; keine Rendereränderung in diesem Durchgang.

Nächster Prüfabschnitt: Startseite und 3D-Dossier, anschliessend die restlichen Bereiche aus #289.

### Nachabnahme: vertikal zentrierte Zahl
Auf Wunsch Zahl vertikal exakt mittig und vier kleine Ziehpunkte etwas darunter. Eingabe und Grip sind getrennte Bedienflächen. Alle 96 Ticket-Zeilen (12 je Breite/Theme) auf Mittelpunktabweichung ≤1 px, vier Punkte und fehlenden Überlauf geprüft; tatsächlich 0 px bei allen. Erneut direkte Eingabe, Ziehen mit Maus/Touch inkl. Autoscroll auf vier Breiten sowie 16 Pfeilbewegungen ohne Dialog-/Scrollsprung bestanden. Die Vergleichsbilder zeigen die finale Variante.

### Nachabnahme: eigener Sortierstreifen rechts
Auf Wunsch zwei Sortierpfeile nicht mehr unter dem Dateinamen, sondern als schmale rechte Ticketspalte. 36 px gegenüber 48 px links; Pfeile teilen die Höhe exakt 50/50. Dezent getrennt mit Linien, disabled-Zustand an erster/letzter Position bleibt klar. Die anderen vier Aktionen sind gebündelt und unverändert (auf sehr kleinem Handy zwei mal zwei). Zahl, vier Ziehpunkte, direkte Eingabe, ursprüngliche PDFs und Dateiendung bleiben erhalten.
- [Vorher/Nachher 390 px hell](beilagen-sort-390-light.jpg) · [320 px dunkel](beilagen-sort-320-dark.jpg)
- 96 Ticket-Zeilen geprüft, Pfeilhöhen gleich (0 px Differenz), kein Überlauf, mittige Zahl. Vier echte Maus-/Touch-/Autoscroll-Fälle, 16 Pfeilbewegungen ohne Sprung, 4 Library-Premium-Fälle, erneuter Umbenennen- und PDF-Exporttest.
