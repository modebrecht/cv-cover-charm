# 05 – Titelblatt: Formulare, Gestaltung und Randpositionierung (#292)

Basis 6b60d1bc5a7750c6dc5c756d22e28966abc027be. Testdaten synthetisch; das Vorher/Nachher verwendet dieselben Daten, Viewports und Aktionen. Kein Redesign einer Vorlage.

## Fehler #292: überstehende Gestaltungselemente

**Reproduziert:** Warm, grosse Kreisfläche: Original x=90 mm, y=−40 mm, Breite/Höhe 160 mm. Nach Bewegung nach innen begrenzten sowohl Pointer-Code als auch Modell die Geometrie aufs vollständige A4-Rechteck: Rückkehr landete bei x=50, y=0. Auf Handy und Desktop gleich.

**Korrektur:** Dieselbe Grenzfunktion für Formen im Modell, Pointer und Zahlenfeld. Negative Positionen und bewusster Überhang möglich; bei Kreisen bleibt ein Viertel jeder Achse (kleine Kreise mindestens sinnvoller Anteil) sichtbar, bei anderen Formen ein kleiner sichtbarer Bereich. Der Grössengriff liegt beim überstehenden Element an der sichtbaren Ecke statt ausserhalb des Papiers. Beim Resize bleibt der Überhang erhalten; Position wird nur bei fehlender sichtbarer Fläche korrigiert. Der Papierrand schneidet die überstehenden Teile ab. Word verwendet seine bereits vorhandene einzelne geclippte Dekorationsfläche statt einer in die sichtbare Fläche zusammengestauchten Form. Die A4-Vorschau wächst nicht wegen des unteren Überhangs. Keine Änderung an semantischen Text-/Foto-Bounds, da dort absichtliches Abschneiden Daten verdecken würde; unter 428 Vorlagenelementen aller sichtbaren Titelblatt-Vorlagen gab es keinen absichtlich überstehenden Text oder Foto. Keine freie Rotation im Elementmodell vorhanden; Verlaufsrichtungen und Linien sind weiter verfügbar.

- 38/38 aktive Vorlagen, 428 Vorlagenelemente vor/nach gemessen: **Geometrie identisch**.
- Acht tatsächlich überstehende Kreisflächen in Human (2), Neon (2), Verlauf (2), Warm (2) jeweils innen verschoben, exakt wiederhergestellt und auf Standard zurückgesetzt.
- Warm mit echten Touch-Taps/-Drag und Maus bei 390/1280, Resize am sichtbaren Griff, negative Zahlenwerte, Rückkehr x=90/y=−40 und w/h=160, Neuladen, übrige Dokumente unverändert. Vorher: (50,0), danach Touch (89,9,−40), Maus (90,−40); exakte Eingabe (90,−40) auf beiden.
- Neue freie Formen auch in Lebenslauf/Motivationsschreiben: Kreis links oben, Rechteck rechts unten, Linie am linken Seitenrand; Tastatur, Verlauf/Undo, JSON-Export und Import in neuem Browser, sichtbare Ausschnitte in echtem PDF und Word, je 3 Seiten. LibreOffice-Render zeigt die geclippten Formen gleicher Position; individuell frei gestaltete Überlagerungen sind keine 1-mm-Standardmatrix.
- Bilder, Textfelder, acht Add-Elementtypen, Stock-Foto, Formen/Pfade/Linien, Proportionen, freie Gestaltung, Farbverläufe, Deckkraft, Ebenen, Lösch-Undo und Exporte in allen drei Bereichen nochmals geprüft; Foto-/Textbegrenzung verhindert das unbeabsichtigte Verbergen von Inhalt. Die Formänderung beschränkt keine bereits gültigen Exporte.

## Titelblatt-UI: Entscheidungen pro Bereich

| Element / Unterpunkte | Entscheidung |
| --- | --- |
| Ausfüllen/Gestalten | Zwei aktive Tabs, klare Orientierung und weiterhin unabhängige Scrollpositionen. |
| Bewerbung (Titelzeile, Lehrberuf mit Vorschlägen, Kopfzeile, Lehrbeginn) | Beschriftete Textfelder, Platzhalter, Fortschrittszähler und vorhandene Datenübernahme sinnvoll; alle vier manuell verändert und gespeichert. |
| Firma/Lehrbetrieb (Anzeige, Firma, Ansprechperson, Adresse) | Anzeigeschalter sowie 3 Felder, Status sichtbar; bestehende Datenübernahme erhält andere Dokumente. |
| Persönliche Angaben (Vorname, Name, Adresse, PLZ/Ort, Telefon, E-Mail, Geburtsdatum) | Alle sieben beschrifteten Eingaben, tatsächliches Speichern und Reload geprüft. |
| Foto (Upload, Entfernen, Fotoform, Rahmen, Stärke/Farbe, Ausschnitt) | Bestehende lokale Fotoauswahl, freie Position und Grössensteuerung, Ausschnitt und Rahmen behalten; Originalfoto und CV unverändert. |
| Beilagen (Anzeige, Einträge, hinzufügen/entfernen/verschieben, Kontakt & Beilagen ausrichten) | Anzeige und Transfer bleiben getrennt von PDF-Beilagen; bestehende Liste, Zähler, und Vorlagenposition-Reset bleiben verfügbar. |
| Vorlage | Farbvorschau, aktive Auswahl, 38 tatsächlich gewechselte sichtbare Vorlagen; keine unbeabsichtigten Layoutänderungen. |
| Farbsets/Einzelfarben/Dokumentfarben | Vorschau, eigene Picker, Hex-Feld, Reset und Kontrastwarnung bleiben; alle 114 Palette-Definitionen, unabhängige Farben, Reset und Reload getestet. |
| Schrift/Absatz | Gesamtgrösse, Font, Abstände, Einzel-Bold/Kursiv, Ausrichtung, Liste, Zeichenabstand/Zeilenhöhe, Hintergrund und Grössenbuttons weiter vorhanden. Effektive Schriftgrössen und originale Beschriftungen getestet. |
| Eigene/Vorlagenelemente | Statt beliebig langer einspaltiger Knöpfe gleich grosse zweispaltige Auswahlkarten, eindeutige Symbole für Form/Foto/Text, aktive Auswahl. 44px hohe Trefferflächen. 15 Stock-Elemente in Warm; zusätzliche 8 Arten vollständig geprüft. |
| Element-Inspector | Geöffnete/geschlossene Untergruppen bleiben bei Änderungen erhalten. Farbwahl und Farbfeld nebeneinander statt winzigem nativen Select und neuer Zeile; 44px hohe wichtige Eingaben, klare Position des Inspector-X. Direktes «Element bearbeiten» führt zur tatsächlichen Überschrift, nicht zum Anfang der langen Liste. |
| Position, Grösse, Form, Ebene | Gezielter Bugfix siehe oben, vorherige Auswahl/Proportionen/Button-Reset erhalten. |
| PDF-Angaben | Titel/Autor/Betreff/Stichworte und automatische Platzhalter bleiben; PDF-Metadaten getestet. |
| Ausblenden/Einblenden/Element zurücksetzen/Entfernen | Bewusste Einzelaktionen bleiben, Wiederherstellung ohne Datenverlust getestet. |

[Inventar tatsächlicher sichtbarer Bedienelemente](05-controls-inventory.json): pro Viewport 48 sichtbare Ausfüllen-Bedienelemente bei geöffneten Karten, 92 beim Gestalten; keine unbeschrifteten Controls in aufgenommenen Zuständen. Alle 14 standardmässigen Textfelder im ausgefüllten Titelblatt einzeln geändert, gespeichert, neu geladen; CV/Brief unverändert. Vier Viewports (320/390/768/1280), hell/dunkel, kein horizontaler Überlauf. Vorlagenelemente/Inspector vorher unnötig unruhig und platzverbrauchend, Formularfelder bewusst nicht grundlos neu gestaltet.

## Vorher/Nachher
- [Warm Handy](warm-rand-390.jpg), [Warm Desktop](warm-rand-1280.jpg)
- [Vorlagenelemente Handy](cover-stock-390.jpg), [dunkel 320px](cover-stock-dark-320.jpg), [Desktop](cover-stock-1280.jpg)
- [Inspector und Farbwahl](cover-inspector-390.jpg), [Ausfüllen unverändert](cover-fill-768.jpg)
- [Warm PDF/Word nach Rückkehr](warm-exportvergleich.jpg), [Randformen in drei Dokumenten PDF/Word](formen-exportvergleich.jpg)

## Abnahme und Standardmatrix

**Alle 38 Vorlagen × 2 Standarddossiers (kompakter Kopf/Kontaktkopf) erneut mit echtem Browser exportiert; 76/76 identische Seitenzahlen, 3876/3876 Textanker je Vergleich innerhalb 1 mm.**

| Vergleich | Treffer ≤1 mm | Maximaler Abstand |
| --- | ---: | ---: |
| Web/PDF | 3876/3876 (100%) | 0,447 mm |
| Web/DOCX | 3876/3876 (100%) | 0,992 mm |
| PDF/DOCX | 3876/3876 (100%) | 0,999 mm |

[Einzelwerte inkl. 8 Randformen und 428 Vorlagenelementen](05-standardmatrix-1mm.json). DOCX in LibreOffice Writer, nicht in Microsoft Word Desktop. 86/86 Unit-Tests, vollständiges statisches Paket, alle 8 Elementtypen × 3 Editoren @390 inkl. tatsächlichem PDF/Word und JSON-Roundtrip, 4/4 Titelblatt-Inspector/4/4 Formularhinweise, 3/3 Dokumentfarben, Rahmenform, Schriftgrösse/Tracking, Beschriftungen, Ausblenden, PDF-Metadaten, Farbsets 4/4, Stock-Rückkehr 8/8. Separate echte Word-/PDF-Ausgaben der verschobenen Formen ebenfalls je 3 Seiten.

Weitere Einzelprüfungen: Kontakt/Beilagen-Neuausrichtung 3/3 inkl. genauer Standardgeometrie, Reload und Verlaufswiederherstellung. Textfeld mit Bild als Hintergrund: sichtbarer Text, Bild-only, JSON-Roundtrip und regulärer PDF-/Word-Export inkl. Überlagerung erfolgreich. Der alte Test erwartete dort noch eine Word-Sperre; auf die bereits gewünschte normale Downloadmöglichkeit mit Web-Hinweis aktualisiert. Freie Elementhistorie 3/3, tatsächlich unterschiedliche Aktionsnamen, einzelner Snapshot pro Touch-Geste, Rückkehr nach Reload.
