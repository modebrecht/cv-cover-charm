# #274 – Editierbare Praxisrubrik im Standalone

Ausgang f349a01: 27/76 Standarddossiers mit allen drei Wortanfängen innerhalb 1 mm, 49 Abweichungen. Der erste gemessene Ansatz korrigierte 68/76. Die acht übrigen Fälle (Aurora, Diagonal, Klassisch, Welle, MonoLuxe, je nach Kontakt-/Kompaktkopf) wurden einzeln mit realen Web-UI-PDF- und DOCX-Downloads geprüft; alle acht innerhalb 1 mm. Native Schrift, Grösse, Text und Absatz bleiben erhalten; wo nötig werden Grossschreibung, Laufweite und Start der Rubriklinie anhand der tatsächlichen Web-Geometrie abgeglichen. Bei zwei metrisch unterschiedlichen Schriftgesichtern wird nur ein gemeinsamer passender und sicherer Kandidat akzeptiert; Skalierung nie unter 90 %.

- Exakte alte Auditfälle: Petrol −3,11 → −0,37 mm; Warm 2 −7,69 → −0,11; Sunrise −7,68 → −0,10; Horizon −2,28 → −0,10; Citrus +2,74 → −0,10; Studio +0,32 unverändert.
- Sechs geänderte Rubriktexte: alle gemessenen Wortanfänge max. 0,37 mm.
- Trebuchet MS mit Noto Sans in Writer: max. 0,828 mm; Georgia mit Noto Serif: beide MonoLuxe-Fälle max. 0,80 mm, unveränderte native Schrift. Georgia-Laufweiten aus dem metrisch kompatiblen [Gelasio](https://github.com/SorkinType/Gelasio); keine neue Schriftdatei im Paket.
- In den nachgemessenen Sonderfällen gleiche drei Seiten, keine vereinfachte DOCX-Ersatzversion. Keine Prüfung in Microsoft Word Desktop behauptet.

Die JSON-Belege enthalten die Einzelmessungen der echten PDF-/Writer-Ausgaben. Die abschliessende gemeinsame 76-Dossier-Matrix wird separat dokumentiert.
