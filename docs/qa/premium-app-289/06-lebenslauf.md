# 06 – Lebenslauf-Editor und direktes Entfernen freier Elemente

Basis: 360108977202ae7d63e003e346ffb4e38d132dc2. Nur Standalone Dev; keine neue Dokumentvorlage, keine Änderung an PDF/DOCX-Renderern oder am Dossierformat.

## Vorher / Nachher

| Beobachtung | Entscheidung und Nutzen | Nachweis |
|---|---|---|
| Beim Öffnen einer Rubrik standen Layoutoptionen vor den Eingabefeldern. Auf dem Handy musste man über eine ganze Bildschirmhöhe scrollen. | Ein aufklappbarer Bereich «Rubrik einstellen». Einträge sofort nutzbar; Titel, Sichtbarkeit, Seite, Spalte, Breite, freie Position, Sortierung, Löschung und Darstellung weiterhin erreichbar. Neue eigene Rubrik öffnet die Einstellungen direkt zum Benennen. | [390 px](06-family-390.jpg), [1280 px](06-family-1280.jpg) |
| Unterschiedlich breite, dunkle Aktionsknöpfe und unnötige Sortierknöpfe bei nur einem Eintrag. | Einträge: klare Feldgrenzen, einheitliche 44 px hohe Aktionen, Löschen optisch getrennt, nur bei mehreren manuell sortierbaren Einträgen Pfeile und Ziehgriff. Hinzufügen volle Breite. | Familienvergleich |
| In «Rubriken anordnen» waren Texte abgeschnitten und Schaltflächen klein. | Vollständige Namen dürfen umbrechen, Seitenwahl/Pfeile/Griff 44 px Höhe, 44 px breite Pfeile und Griffe, kurze Anleitung. | [390 px](06-overview-390.jpg), [1280 px](06-overview-1280.jpg) |
| Nutzerfeedback 27.12., 14:44: Nach Antippen eines Elements war nur die Skalierung direkt ersichtlich. Die Löschfunktion war im Inspektor versteckt. | Direkt neben dem ausgewählten Objekt erscheint «Bearbeiten», roter Papierkorb «Löschen» bzw. «Ausblenden» bei Vorlagenelementen, und Abwählen. Die Leiste bleibt im sichtbaren Dokumentbereich. Entf/Backspace auf dem ausgewählten Element; keine Abfangung beim Schreiben. Bestehende Löschlogik mit Verlauf. | [Handy](06-direkt-loeschen-390.jpg), [Desktop](06-direkt-loeschen-1280.jpg), [Vorlagenelement](06-vorlagenelement-ausblenden.jpg) |
| Zustand beim Rubriken-Neuaufbau konnte verloren gehen. | Rubrik und Einstellungszustand anhand stabiler Rubrik-ID, nicht des umbenennbaren Titels, erhalten. Familien-Einstellung bleibt beim Neubau geöffnet. | Rubriktests |
| Fachwort «Masonry», technische Erklärung bei importiertem Layout. | «Kompakte Spalten» und kurze handlungsorientierte Erklärung; zugrundeliegende Werte unverändert. | Rubrikdialog |

## Inventar und bewusst unveränderte Bereiche

Reale Chromium-Browserinventur mit synthetischem Modern-Beispiel: 236 sichtbare und bedingt sichtbare Controls im Ausfüllen-Tab, 206 im Gestalten-Tab nach Öffnen der Gruppen, je 320/390/768/1280 px. Alle haben einen Namen; keine horizontale Überbreite. Heller und dunkler Modus visuell geprüft. Neuer Test test-cv-premium.mjs deckt Disclosure, Singleton, Rubrikübersicht, Eingaben und dauerhaften Speicher ab.

- Persönliche Angaben (11 Felder, Titel, Kontaktüberschrift, Ausrichtung, Spalte, Übernahme vom Titelblatt): Eingabe, Laden, Speicher und Formatierung geprüft; unverändert. Foto: direkte Maus/Touch-Bewegung und Resize ohne Modusauswahl bleiben identisch; auch Folgeseiten.
- Familie, Schule, Praktika/Schnuppertage, Sprachen, Hobbys/Interessen, Stärken, Referenzen: Einträge editierbar; Familie/Referenzen mit besonderen Layoutoptionen, manuell/automatisch nach Datum sortierbare Praktika. Eigene Rubriken und digitale Kenntnisse: Anlegen, Umbenennen, Ausblenden, Ziehen, Löschen, Abbrechen, Wiederherstellen.
- Gestalten: Vorlagenauswahl, Layout, Farben, Schriften, Name, Titel, Rubriken, Einzüge und Abstände, Hintergrundmotiv, Kopf-/Fusszeile, Ränder, Folgeseite, freie Elemente und Rubrikübersicht. Keine Dokumentvorlagen umgestaltet.
- Freie Elemente: gemeinsamer Inspektor aus Abschnitt 05 bleibt erhalten. Zusätzlich direkte Auswahlaktionen in allen drei Editoren. Benutzerdefiniertes Element tatsächlich entfernt, Stock-Element nur ausgeblendet; Wiederherstellung mit Verlauf. Die Leiste ist ausschliesslich Editor-Overlay und gehört weder zur Druckvorschau noch zum PDF/DOCX. Daten anderer Dokumentteile bleiben unverändert.

## Prüfergebnisse und Scope

- 86/86 Unit-Tests.
- Vier Viewports Premium-Inventar, sämtliche persönlichen Felder, Standardrubriken, Speicher und keine Überbreite.
- Rubrikinteraktion 390/768/1280: Familie, eigene Rubrik, Sortieren (Maus und Touch), Sichtbarkeit, Referenzlayout, JSON-Roundtrip, PDF/DOCX, Verlauf.
- Direkte Auswahlaktion: 390 Touch und 1280 Maus/Tastatur, jeweils alle drei Dokumentbereiche: 6/6; zusätzlich 2/2 Vorlagenelement-Ausblenden und Wiederherstellen. Keine Löschung anderer Dokumentteile.
- Warm-Kreis realer Touch/Maus-Rückweg, Resize, Zahleneingabe und PDF/DOCX erneut geprüft.
- Foto: Modern, Citrus, Human; drei Bildschirmgrössen, direkte Position/Grösse; vier Folgeseiten-Kombinationen; Speicherung und echte PDF/Word-Dateien.
- Rubrikseitenzuordnung: Classic/Sidebar/Citrus; jeweils zwei Seiten und Rückkehr zum regulären Fluss; PDF/DOCX.
- Automatische/manuelle Datumssortierung; Kontaktformat; Spaltenwechsel und Synchronisation mit Gestaltung; Rubrikübersicht mit sechs Layouts; Classic und Modern Sidebar Halbspalten, freie Rubrik, Masonry; detaillierte Typografie, Motiv, Dokumentfarben, Seitenfit; 90 Kontrollscroll-Tests. Modern Sidebar Masonry ist inzwischen unterstützt; der alte Test prüft nun korrekt die sichtbare Anordnung und explizite Rückkehr zur Zeilenanordnung.
- CI: neue Premium- und Direktlöschtests sowie Rubriktest in Feature-Workflow aufgenommen.
- Dokumentstandard unverändert: 1-mm-Matrix aus Abschnitt 05 (3601089: 76/76 Dossiers, jeweils 3’876/3’876 Anker innerhalb 1 mm) weiterhin Baseline; keine vollständige neue Matrix vorgetäuscht. Änderungen am Editor-Klon/Bedienelementen, nicht an Rendering oder Dokumentmodell. Gezielte echte Exporte und bestehende Tests verhindern Regressionen.
- Microsoft Word Desktop nicht getestet; LibreOffice war Grundlage der letzten vollständigen Matrix.
