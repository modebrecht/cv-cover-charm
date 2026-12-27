# 11 – Finale Premium-App-Abnahme

Testgegenstand: `b0387c143f549dc403a208977009caf0a4eae005`. Alle 38 sichtbaren Vorlagen, zwei Standardfälle je Vorlage (kompakter Kopf / Kontaktkopf), reale Chromium-Web-Vorschau, Browser-PDF und nativer DOCX-Download. DOCX mit LibreOffice Writer zu PDF gerendert. Die Standard-Fixtures sind identisch zu früheren Regressionen. Die Messung wurde vollständig am finalen Kandidaten wiederholt: 76 tatsächliche Dossiers, 51 verifizierte Textanker je Dossier und Vergleich.

| Vergleich | ≤ 1 mm | Max. Abweichung |
| --- | ---: | ---: |
| Web / PDF | 3876 / 3876 (100 %) | 0,447 mm |
| Web / DOCX | 3876 / 3876 (100 %) | 0,992 mm |
| PDF / DOCX | 3876 / 3876 (100 %) | 0,999 mm |

38/38 Vorlagen jeweils 100 %; 76/76 gleiche Seitenzahlen (je 3); keine ungelösten Anker, keine fehlgeschlagenen Exporte. [Einzelwerte](11-final-matrix.json). Zusätzlich 38/38 Beispiel-Titelblätter ohne überflüssige Kopfzeile und Ort/Datum, 87/87 Unit, alle Abschnitte 01–10 separat in realen Browserinteraktionen geprüft. Sonder-/Freielemente-Tests dokumentieren zusätzlich Daten-, Geometrie-, Export- und Speichererhalt, ohne diese als Teil der 1-mm-Standardmatrix auszugeben.

## Visuelle Abnahme

41-seitiges A4-Querformat-PDF mit klickbarem Inhaltsverzeichnis, 38 Einzelwerten und echten Vorher/Nachher- sowie Interaktionsbildern. Erzeugung: `python scripts/standalone/premium-ui-acceptance-report.py docs/qa/premium-app-289 docs/qa/premium-app-289/11-final-matrix.json CVCC-Premium-App-Abnahme.pdf`. Vollständige Einzelnachweise und weitere Screenshots liegen in den Berichten 01–10.

Bewusst nicht verändert: Stable-App, Main, React-Dev, Render, bestehende Dossiertitel/Inhalte, eigene Gestaltung, lokale Speicherung, Print-Fallback, Beilagen-Dateiinhalt und die etablierte 1-mm-Exportgenauigkeit. Keine neuen Funktionen aus den separaten Issues #290/#291 vorgezogen. Kein physisches iPad, Microsoft Word Desktop oder Schülertest vorgetäuscht.

Die abschliessende Live-Verifikation und das Schliessen von #289 erfolgen erst nach erfolgreicher Dev-Pages-Veröffentlichung des getesteten Kandidaten.
