# Zweite UI-Nachabnahme nach Abschluss der internen Issues

Basis Standalone 92de89e, GitHub Pages 51623598561. Erneuter vollständiger Standardtest: 76/76 gleiche Seitenzahl, Web↔PDF 3876/3876 (100 %), Web↔DOCX und PDF↔DOCX 3875/3876 (99,97 %). Unveränderte Ausnahme Mono Luxe Kontakt-CV, Schnupperlehre Informatik, 2,124 mm.

Live-Vergleich mit BO2026 (https://bo2026.vercel.app/) nach Import desselben synthetischen Dossiers. Der über das Schulportal erreichbare Host bo-dossier.vercel.app zeigte hingegen eine ältere Startseite mit „Dossier laden“ und ohne 3D-Stack; nicht als alleinigen Massstab für Main verwenden. Referenz für Quellcode bleibt edd62e1.

18/18 Kombinationen aus App × Bildschirmbreite (390/768/1440) × Dokument geöffnet; Startseite, Toolbar, beide Tabs, sichtbare Akkordeons aufgeklappt, Aktionsmenü und Download geöffnet. 228 Screenshots/DOM-Inventare lokal in der Abnahme; nicht gleichbedeutend mit vollständigem Funktionstest aller bedingten Steuerelemente. Reproduktion: scripts/standalone/audit-main-controls.mjs. Unterschiedliche Control-Zahlen sind auch die absichtlichen neuen Standalone-Funktionen; sie dürfen nicht als fehlende Funktion gezählt werden.

## Erste konkrete optische Abweichungen
- Vorschau ohne Foto: Initialen waren im Editor-Cropwrapper links oben abgeschnitten, obwohl der eigentliche Dokumentrenderer sie korrekt zentriert. **Korrigiert**: Editor-Cropwrapper übernimmt Grid-Zentrierung; 390/768/1440 echte Tests, alle Initialen LM vollständig sichtbar, Abweichung der Mitte <1 px. Exportquelle unverändert.
- Mobile Formularränder standalone 27 px statt Main 22 px; bei 768/1440 Formular seitlich minimal schmaler. Abstände, Statuschips (Main abgerundete, teilweise farbige Badges; Standalone ungerahmte Angaben), kompakte Transferkarte (390 und 768 manchmal unnötig zweizeilig), Label-/Input-Typografie abgleichen.
- Download: Main Dropdown mit fünf Aktionen, Standalone eigener Dialog für Einzel-/Gesamt-PDF und DOCX, Zwischenstand. Absichtliche Nutzerentscheidung (Modal-X, einfacher Einzeldownload). Nicht zurückbauen; prüfen ob Beschriftung, Buttons und visuelle Hierarchie konsistent sind.
- Toolbar: Verlauf separat, mobile Darstellung im Menü, simple Titelblatt-Beschriftung, kompakte Icons sind Nutzerentscheidungen. Main zeigt Speicherdot, Standalone noch nicht gleichwertig sichtbar: bestehende Autospeicher-Statusanzeige bzw. Zustand abgleichen, ohne fälschlich Erfolg zu behaupten.
- Briefwerkzeugleiste ist anders gruppiert und hat zusätzliche Formatierungen; Vergleich der einzelnen Schaltflächen, Zustände, Tastaturbedienung und konsistenten Beschriftung steht noch an. Keine vorhandenen Funktionen entfernen.
- Weiter: vollständiger semantischer Abgleich der Inventare und aller bedingten Unterpunkte, echte Interaktionstests statt lediglich Control-Zahlen. Alle absichtlichen Standalone-Erweiterungen, Dokumentrenderer, scrollstabile Bedienelemente und Datenkompatibilität erhalten. Kein Main/Dev/Render-Eingriff.
