# Standalone: Entwurfsexporte und verständliche Fehlermeldungen

Basis: 76f4277 (vorherige Schlussabnahme). Standalone-only, Main/Dev/Render
unverändert. Versandbereitschaft ist kein Download-Kriterium mehr.

- Ein fehlendes Datum, ein fehlender Betreff oder ein noch nicht
  ausgefülltes Dokument sperrt keinen technisch darstellbaren Export.
  PDF/Word und Drucken funktionieren als Entwurf; ein Hinweis nennt
  fehlende Angaben. Keine zusätzliche Bestätigungs-Checkbox. Die
  Dossier-Datei zum Weiterbearbeiten ist klar vom PDF/Word getrennt.
- Nicht vorhandene Dokumentdateien (Teildossier-Import) werden nicht
  erfunden. Ein vorhandenes Dokument bleibt einzeln herunterladbar.
- Reale A4-Überläufe, nicht mehr vorhandene Seiten und ungesicherte
  Word-Ebenen werden weiterhin abgefangen. Keine stillen Datenverluste.
  Der Druckknopf verwendet denselben PDF-Preflight.
- Technische Fehlermeldungen werden in handlungsorientierter Sprache
  dargestellt. Unverarbeitete Browser-/Programmierdiagnostik wird
  nicht angezeigt. PDF/Word-Fallbacks werden nicht angeboten, wenn die
  Prüfung des anderen Formats bereits fehlgeschlagen ist.
- Getestet: vollständig leeres Dossier und fehlendes Briefdatum,
  Web-Download auf 390 und 1280 px jeweils PDF/DOCX-Dossier und
  Einzelbrief, Druck-PDF; LibreOffice öffnet leeres und unvollständiges
  Dossier (je 3 Seiten) und Einzelbrief (1 Seite), Text erhalten.
- Foto auf entfallener Folgeseite: PDF/Word/Drucken blockiert mit
  verständlichem Positionsreset, Bild bleibt gespeichert. Nach Reset
  beide Formate wieder verfügbar.
- Simulierter PDF-Modulladefehler: klare Meldung, Word und Dossier-Datei
  bleiben verfügbar; bei gleichzeitigem Word-Ebenenfehler kein
  irreführender PDF-Fallback. Word-Spezialfälle (Hintergrundtext,
  mehrzeilige Textpille) blockieren nur Word; PDF real heruntergeladen.
  Fehlende Seitenzuordnung für freie Elemente in CV und Brief geprüft.
- Readiness-/Panel-Regression an 390/768/1280 px sowie Download-Modal
  an 390/1280 px bestanden. 66/66 Unit-Tests.
- Die kompilierten PDF- und DOCX-Renderer sind byte-identisch zum
  vorherigen Live-Release. Die Änderung greift nur in Download-Dialog,
  Vorprüfung, Hinweisen und Fehlermeldungen ein.
- Word Desktop bleibt wie zuvor nicht als reale Installation geprüft;
  die DOM-/Datei-Prüfung verwendet Chromium und LibreOffice Writer.

## Standardregression

76 vollständige Dossiers, 38 sichtbare Vorlagen × 2 Standardfälle.
Alle 76 Seitenzahlen gleich; Web/PDF 3876/3876, Web/DOCX 3876/3876,
PDF/DOCX 3876/3876 innerhalb 1 mm, alle 38 Vorlagen einzeln bestanden,
maximale Abweichung 0,999 mm. Die letzte Korrektur nach diesem
Regressionsbuild betrifft ausschliesslich die Meldung bei zwei
gleichzeitig fehlgeschlagenen Formatprüfungen. Diese Fehlerpfade und
die Entwurfsexporte wurden auf dem finalen Paket erneut geprüft.
