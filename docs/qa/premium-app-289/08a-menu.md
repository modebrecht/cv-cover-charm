# 08a – Vereinfachtes Editor-Menü und kompakte Elementaktionen

Zwischenstand zum Bereich Dialoge, Menüs, Verlauf (#289, Abschnitt 8). Dialoge und Verlauf werden danach noch separat geprüft; Checkliste noch nicht abhaken.

- Drei gleich breite Dokument-Tabs nebeneinander mit sichtbarem aktivem Zustand, Icons und ungekürzten Namen. Keine zusätzlichen Vollbreiten-Zeilen. [Handy](08-menu-390.jpg), [Tablet](08-menu-768.jpg), [Desktop](08-menu-1280.jpg).
- Zoom und Darstellung am Handy zusammengefasst. Alle 13 Zoomoptionen, Autozoom, Hell/Grau/Dunkel bleiben unverändert; direkte Toolbar bei genügend Platz. CV-Seitenfit und Dokumentaktionen bleiben.
- Die fünf doppelten Dateifunktionen aus dem Hamburger-Menü entfernt: Datei öffnen, Neues Dossier und Meine Dossiers auf Home; Dossier-Datei speichern und Drucken im Download-Dialog. Innere Aktionsknoten für die bestehende Logik weiterhin vorhanden, nicht sichtbar. Neue Testhelfer benutzen bewusst den tatsächlichen sichtbaren Bedienweg, nicht programmgesteuerte Auslösung versteckter Knöpfe. Auch unsicherer Speicherstand kann weiterhin über Download gesichert werden.
- Nutzerfeedback 15:03: Bearbeiten/Löschen-Leiste kleiner, Höhe 44 → 36 px, geringere Abstände und Icons. Beschriftungen und roter Papierkorb bleiben, die Leiste verdeckt weniger Dokumentfläche. [Vorher/Nachher](08-elementaktionen-kompakt.jpg).
- Geprüft: drei Aktionsmenüs bei 390/768/1280 mit aktiver Tab-Farbe und gleichen Breiten; fünf Navigation-Viewports inkl. 320 und Querformat, Fokus, 13 Zoomoptionen, Theme, Verlauf, Home-New und Print; 90 Scrolltests. Sechs direkte Elemententfernungen und zwei Stock-Ausblendungen inkl. Maus/Touch/Tastatur, History, Reload.
- Regressionsprüfung: Rubriken/JSON-Roundtrip/PDF/DOCX, Bewerbungstatus und ZIP, freie Formen und Export/JSON, Speicherfehler und nicht gespeicherte Daten via Download, Cover Text/Bild. 86/86 Unit. Keine Änderung am Dokument-Rendering.

Nächster Schritt: alle Dialoge, X-Schliessen/Abbrechen, Fokus, Verlaufseinträge auf verständliche Aktionen prüfen. Danach Export/Import/Speichern separat.

Die zunächst automatische Veröffentlichung wurde von der exakten Titelprüfung angehalten: der weiche Trennstrich im Menütitel änderte den DOM-Text. In 08b durch ein reines Umbruch-Element ersetzt; der vollständige Titel bleibt in DOM und aria-label unverändert.
