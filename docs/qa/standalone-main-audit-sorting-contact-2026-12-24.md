# Main-Nachabnahme: Praktika und Kontaktgestaltung

Basis 3a8b27b. Nur Standalone.

- Main-Datumslogik übernommen: höchste Jahres-/Monatsangabe, heute/aktuell/gegenwart zuerst; unklare Daten stabil am Ende. Automatisch standardmässig, manuell nach Deaktivierung; lokale Einstellung je Hostpfad. Erst bei Öffnen der tatsächlichen Praktika-Rubrik, nicht bei Import/Home. Sortierung beim Verlassen des Datumsfelds, stabile Eintrags-IDs, History und Fokus-/Scrollschutz. 390/1280 px getestet: importierte Reihenfolge unverändert auf Home, automatisches Sortieren, Datum ändern, manuelle Umordnung, Reload, wieder aktivieren.
- Eigene Kontaktüberschrift und Doppelpunkte ein/aus über Persönliche Angaben → Gestaltung (exakte Main-Speicherfelder). 390/1280 px getestet inklusive Reload, echter JSON-Export/Import, gleiche CV-Daten. Desktop direkter PDF und Writer-PDF 3/3 Seiten, alle vier Einträge in erwarteter Reihenfolge, Kontaktüberschrift und persönliche Angaben ohne Doppelpunkte.
- Gemeinsamer Abstand in unterstütztem Classic-Aufbau verfügbar und in der echten Vorschau im Modern-Classic-Fall beidseitig getestet. Nicht als vollständig abgenommen: normale Sidebar mit mehreren persönlichen Angaben und klassische Citrus-Stapel brauchen noch konsistente native/visuelle Ausrichtung. Schalter dort vorerst nicht als unwirksame Attrappe anbieten. #279 bleibt offen.
- 90/90 bestehende Kontroll-/Scrollprüfungen (390/768/1280; bei manuellem Umordnen Auto-Sort explizit deaktiviert). Keine Änderung an PDF-/DOCX-Renderern oder den Stock-Layoutprofilen.
- Tests: scripts/standalone/test-main-audit-sorting-contact.mjs; echte Exportdateien mit pdftotext/pdfinfo und LibreOffice geprüft.
