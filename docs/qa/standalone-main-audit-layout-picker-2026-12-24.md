# Main-Nachabnahme: sichtbare CV-Aufbau-Auswahl

Basis b2b8698. Nur Standalone.

Die sechs Main-Optionen direkt unter den Vorlagen in Gestalten: Standard, Sidebar links/rechts, Luftig, Timeline, Magazin. Miniaturen und Beschreibung entsprechend dem Main-Picker; gleiche gespeicherte Layout-IDs und Spiegelung. Importierte Executive-Werte werden als Sidebar angezeigt, nicht automatisch umgeschrieben. Wechsel behält Daten, Farben, Text, Foto, Titelblatt und Brief; für unvereinbare Spezialkombinationen bleibt der bestehende Zustand mit ausdrücklicher Meldung erhalten. Bestehende Spiegelungsbedienung bleibt erhalten und aktualisiert die Auswahl.

- 6/6 echte UI-Wechsel je 390 und 1280 px; physisch rechte/linke Sidebar bzw. richtige Classic-/Legacy-Variante, genau eine aktive Auswahl, Fokus und Scrollposition am gleichen Ort, keine Überbreite, keine Browserfehler. Reload und tatsächlicher JSON-Export/Reimport der Magazin-Variante mit vollständigem CV-Deep-Compare.
- 6 direkte PDF / 6 native DOCX Downloads am Desktop. Nach Writer-Konvertierung gleich viele Seiten: Classic 3, Sidebar links 3, Sidebar rechts 3, Luftig 4, Timeline 3, Magazin 4. Alle enthalten Schul- und Praxiseinträge. Die bereits abgenommenen Renderer wurden nicht geändert.
- Bestehende 18/18 Vorlagen-Scroll/Fokustests (390/768/1280, alle drei Dokumente).
- Reproduktion: scripts/standalone/test-main-audit-layout-picker.mjs, test-template-scroll.mjs.
