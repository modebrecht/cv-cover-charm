# 1-mm-Abnahme: Runde 6 (Brief, Glow, Horizon, Klassisch, Mono Luxe, Studio)

Basis a7b51fbda2262c83f988079c018af6ea2106e4a9: 100 / 92,62 / 92,36 %.
Unveränderte Standardmatrix: 38 sichtbare Vorlagen, je kompakter
und Kontaktkopf, 51 Textanker pro Dossier.

## Änderungen

- Brief: optische Position der Berufsbezeichnung, Textvorschub des
  Lehrbeginn-Feldes und Kontaktblock korrigiert; eigenständigen
  rechtsseitigen Portrait-CV in die stock-spezifische native
  Rubrikabstimmung aufgenommen.
- Glow, Horizon, Klassisch, Mono Luxe und Studio: getrennte native
  Name-/Kontakt-/Geburtsdatum-Abstände, datierte Einträge,
  Rubrikabstände und insbesondere die Gruppenkopfzeilen abgestimmt.
- Klassisch: zusätzlichen Zeilenabstand bei tatsächlich über die
  verfügbare Breite umbrechenden nativen Aufzählungen berücksichtigt.
  Lange Einträge bleiben normal editierbar und wachsen im Dokument.
- Nur Standardtypografie und Standardlayout der betroffenen Vorlagen;
  keine Änderung von Web/PDF, Messwertdefinitionen oder Testdaten.
  Sichtprüfung Brief-Cover und Mono-Luxe-CV: lesbar, keine Überlappung.

## Ergebnisse

| Vergleich | Innerhalb 1 mm | Offen | Quote |
|---|---:|---:|---:|
| Web/PDF | 3876/3876 | 0 | 100 % |
| Web/DOCX | 3680/3876 | 196 | 94,94 % |
| PDF/DOCX | 3674/3876 | 202 | 94,79 % |

90 bzw. 94 weitere Anker bestanden (+2,32/+2,43 Prozentpunkte).
**16/38** Vorlagen in allen drei Vergleichen vollständig bei 1 mm.
Neu: Brief, Glow, Horizon, Klassisch, Mono Luxe und Studio.
Vollständige 76-Dossier-Matrix mit der exakt finalen Fassung
neu exportiert und gemessen. Die 32 übrigen Vorlagen ausserhalb
des Änderungsumfangs haben
identische Ankerzahlen zur Basis. Alle 76 Dossiers haben identische
Seitenzahlen; 2 mm weiterhin 3876/3876 in jedem Vergleich.
62/62 Standalone-Unit-Tests.

| Dokumenttyp | Web/PDF | Web/DOCX | PDF/DOCX |
|---|---:|---:|---:|
| Titelblatt | 988/988 | 982/988 | 974/988 |
| Motivationsschreiben | 1064/1064 | 1064/1064 | 1064/1064 |
| Lebenslauf | 1824/1824 | 1634/1824 | 1636/1824 |

## Zusätzliche Stressprüfungen (separat)

Vollständige 38-Dossier-Fotomatrix, danach einzig geänderte
Mono-Luxe- und Klassisch-Kontaktfälle mit finaler Fassung erneut
exportiert. 38/38 gleiche Seitenzahlen, bei 2 mm 1938/1938 in
allen drei Vergleichen. Bei 1 mm separat 1938/1738/1737.

Sechs Dossiers mit längeren mehrzeiligen Hobby-/Stärkenlisten
(je vier Einträge); Basis und Endfassung jeweils gleiche Seitenzahlen.
Brief, Horizon, Klassisch, Mono Luxe und Studio 3/3/3 Seiten und
51/51 bei 2 mm. Glow 4/4/4, 49/51 in beiden Word-Vergleichen,
bereits in Basis dieselben zwei Überschreitungen; nicht als komplett
bestanden ausgegeben. Keine neue 2-mm-Grenzwertüberschreitung in
dieser Stressmatrix. Klassisch während der Entwicklung auf
zusätzliche Zeilen geprüft und die zwischenzeitliche Abweichung der
Referenzrubrik behoben.

Zwei zusätzliche Dossiers mit individuell gewechselter Schrift
(Brief Times, Klassisch Sans): Basis und Endfassung 3/3/3 Seiten,
102/102 Anker in allen drei Vergleichen bei 2 mm;
alle Einzelmesswerte identisch zur Basis.

Nur Standalone-Branch, Main/Dev/Render unverändert. DOCX in
LibreOffice Writer geprüft, nicht in Microsoft Word Desktop.

## Einzelwerte der Standardmatrix

| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |
|---|---:|---:|---:|---:|
| aurora | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.947 |
| blockig | 102/102 (100.00%) | 91/102 (89.22%) | 89/102 (87.25%) | 1.889 |
| brief | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.939 |
| citrus | 102/102 (100.00%) | 90/102 (88.24%) | 91/102 (89.22%) | 1.716 |
| colorful | 102/102 (100.00%) | 93/102 (91.18%) | 95/102 (93.14%) | 1.942 |
| cove | 102/102 (100.00%) | 93/102 (91.18%) | 92/102 (90.20%) | 1.773 |
| diagonal | 102/102 (100.00%) | 94/102 (92.16%) | 94/102 (92.16%) | 1.698 |
| edel | 102/102 (100.00%) | 96/102 (94.12%) | 96/102 (94.12%) | 1.701 |
| edelDark | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.999 |
| edge | 102/102 (100.00%) | 91/102 (89.22%) | 92/102 (90.20%) | 1.777 |
| forestFlow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| freundlich | 102/102 (100.00%) | 93/102 (91.18%) | 90/102 (88.24%) | 1.830 |
| gallery | 102/102 (100.00%) | 93/102 (91.18%) | 96/102 (94.12%) | 1.805 |
| glow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.967 |
| horizon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.959 |
| human | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.933 |
| klassisch | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.975 |
| ledger | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.920 |
| modern | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| monoLuxe | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.984 |
| neon | 102/102 (100.00%) | 91/102 (89.22%) | 93/102 (91.18%) | 1.658 |
| orbit | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.978 |
| pastell | 102/102 (100.00%) | 96/102 (94.12%) | 94/102 (92.16%) | 1.701 |
| prism | 102/102 (100.00%) | 91/102 (89.22%) | 89/102 (87.25%) | 1.920 |
| ribbon | 102/102 (100.00%) | 91/102 (89.22%) | 89/102 (87.25%) | 1.773 |
| serioes | 102/102 (100.00%) | 94/102 (92.16%) | 95/102 (93.14%) | 1.853 |
| sonne | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.944 |
| studio | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.972 |
| studio2 | 102/102 (100.00%) | 91/102 (89.22%) | 91/102 (89.22%) | 1.741 |
| studio3 | 102/102 (100.00%) | 92/102 (90.20%) | 91/102 (89.22%) | 1.745 |
| sunrise | 102/102 (100.00%) | 93/102 (91.18%) | 93/102 (91.18%) | 1.761 |
| terracotta | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.929 |
| verlauf | 102/102 (100.00%) | 91/102 (89.22%) | 91/102 (89.22%) | 1.325 |
| verlauf2 | 102/102 (100.00%) | 96/102 (94.12%) | 96/102 (94.12%) | 1.747 |
| verlauf3 | 102/102 (100.00%) | 96/102 (94.12%) | 96/102 (94.12%) | 1.747 |
| violetPulse | 102/102 (100.00%) | 96/102 (94.12%) | 95/102 (93.14%) | 1.419 |
| warm2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.929 |
| welle | 102/102 (100.00%) | 96/102 (94.12%) | 94/102 (92.16%) | 1.762 |
