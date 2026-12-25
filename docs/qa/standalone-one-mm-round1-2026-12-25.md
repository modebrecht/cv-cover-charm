# 1-mm-Ziel: Runde 1 (Modern)

Die 2-mm-Abnahme bleibt unverändert bei 100 %. Neues Ziel:
100 % bei 1 mm je Vorlage und Vergleich auf derselben Standardmatrix
(38 sichtbare Vorlagen × 2 Varianten, 51 Textanker/Dossier).
Keine Änderung der Messmethode oder der Testdaten.

## Frischer Ausgangswert 3e221c2

| Paar | Innerhalb 1 mm | Offen | Quote |
|---|---:|---:|---:|
| Web/PDF | 3876/3876 | 0 | 100 % |
| Web/DOCX | 3201/3876 | 675 | 82,59 % |
| PDF/DOCX | 3097/3876 | 779 | 79,90 % |

Alle 76 Dossiers exportiert, gleiche Seitenzahlen, keine fehlenden
Anker. Keine Vorlage bestand vor der Runde alle drei 1-mm-Prüfungen.
Grösster Bereich: Lebenslauf (1292/1824 Web/Writer, 1277/1824 PDF/Writer).

## Modern: 58/102 bzw. 57/102 → 102/102 bzw. 102/102

- Native Classic-Kontaktraster und Rubriken: geringerer Abstand am
  Rubrikbeginn, kompakter Name/Kontaktabstand, Referenzenabstand des
  kleinen Kopfes wieder separat; drei stock Kontaktkopfzeilen mit
  passenderem Zeilenrhythmus. Alle 48 CV-Anker bei 1 mm, beide Varianten.
- Native Kontaktbrief-Öffnung: kleinere Ascent-Reserve bei vollständig
  erkannten einseitigen Standardrollen. Kompakter Brief: korrigierter
  Beilagenabstand. Alle 28 Briefanker bei 1 mm.
- Titelblatt: Berufstitel geringfügig höher; Lehrbeginn-Rolle nutzt
  dieselbe Gewichtung wie Web. Badge-Breite aus der tatsächlichen
  CSS-Schrift gemessen (vorher etwa 54,0 mm, jetzt 57,5 mm, Web 57,1 mm).
  Sichtprüfung bestätigt angemessenen Innenabstand, keine abgeschnittenen
  Buchstaben. Alle 26 Cover-Anker bei 1 mm.

Vollständige Regression der vorletzten Kandidatenfassung (letzte
Änderung allein Modern-Badge-Breitenmessung): echte 76 Dossiers.
Alle 37 anderen Vorlagen haben **exakt dieselben Score-JSON-Zeilen**
wie die frische Ausgangsmatrix. Letzte Kandidatenfassung: beide Modern
Standarddossiers separat nochmals vollständig exportiert, 102/102
bei 1 mm je Vergleich; Web/PDF und UI-Builds byteidentisch zur
vorherigen Kandidatenfassung. 62/62 Unit-Tests. 76/76 gleiche
Seitenzahlen, 3876/3876 Anker bei 2 mm je Vergleich.

Zusätzliche Modern-Sonderfälle (nicht in Standardquote):
gespiegeltes Rahmenfoto 51/51 bei 1 mm je Vergleich (vorher
22/51 Web/Writer und PDF/Writer), +4-mm-Ränder 39/51 je Writer-Paar
(vorher 24/51 und 23/51), verlängertes CV mit fünf zusätzlichen
Praktika 4/4/4 Seiten und 45/51, 46/51 bei 1 mm (vorher je 28/51),
unverändert 51/51 bei 2 mm. Explizites Modern-Sidebar-Layout auf finaler
Fassung 46/51, 45/51 (vorher 42/51, 41/51), alle 51/51 bei 2 mm,
gleiche Seitenzahl. Gespiegeltes/Rand/Lang-Tests vor letzter
nur-Cover-Korrektur. DOCX bearbeitbar, getestet in LibreOffice Writer,
nicht Microsoft Word Desktop.

## Neuer Zwischenstand

| Paar | Innerhalb 1 mm | Offen | Quote |
|---|---:|---:|---:|
| Web/PDF | 3876/3876 | 0 | 100 % |
| Web/DOCX | 3245/3876 | 631 | 83,72 % |
| PDF/DOCX | 3142/3876 | 734 | 81,06 % |

1/38 Vorlagen vollständig bestanden, 37 offen. Der neue
`--tolerance 1 --target 100` Modus des vorhandenen Einzelcheckers
wertet die unveränderten Scorer-Distanzen aus. Die 2-mm-Standardeinstellung
bleibt identisch.

Nächster gemeinsamer Hebel: Beilagen im Standardbrief (75 von 76
Fällen betreffen die erste Beilagenzeile, überwiegend +1,3 mm).
Der Browser setzt diese direkt nach der Überschrift; native
Source-Komposition hat 1,5 mm zusätzlichen Nachabstand. Dies
quellengerecht korrigieren und auf alle Vorlagen testen. Danach
gemeinsame Kontaktkopf-/Cover-Metriken und verbleibende CV-Rhythmen.

## Einzelwerte pro Vorlage

| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |
|---|---:|---:|---:|---:|
| aurora | 102/102 (100.00%) | 74/102 (72.55%) | 73/102 (71.57%) | 1.836 |
| blockig | 102/102 (100.00%) | 87/102 (85.29%) | 81/102 (79.41%) | 1.907 |
| brief | 102/102 (100.00%) | 84/102 (82.35%) | 81/102 (79.41%) | 1.907 |
| citrus | 102/102 (100.00%) | 86/102 (84.31%) | 83/102 (81.37%) | 1.752 |
| colorful | 102/102 (100.00%) | 89/102 (87.25%) | 89/102 (87.25%) | 1.942 |
| cove | 102/102 (100.00%) | 89/102 (87.25%) | 84/102 (82.35%) | 1.773 |
| diagonal | 102/102 (100.00%) | 86/102 (84.31%) | 87/102 (85.29%) | 1.841 |
| edel | 102/102 (100.00%) | 91/102 (89.22%) | 89/102 (87.25%) | 1.713 |
| edelDark | 102/102 (100.00%) | 81/102 (79.41%) | 81/102 (79.41%) | 1.881 |
| edge | 102/102 (100.00%) | 87/102 (85.29%) | 82/102 (80.39%) | 1.836 |
| forestFlow | 102/102 (100.00%) | 76/102 (74.51%) | 73/102 (71.57%) | 1.956 |
| freundlich | 102/102 (100.00%) | 87/102 (85.29%) | 82/102 (80.39%) | 1.853 |
| gallery | 102/102 (100.00%) | 87/102 (85.29%) | 87/102 (85.29%) | 1.805 |
| glow | 102/102 (100.00%) | 81/102 (79.41%) | 79/102 (77.45%) | 1.989 |
| horizon | 102/102 (100.00%) | 81/102 (79.41%) | 77/102 (75.49%) | 1.986 |
| human | 102/102 (100.00%) | 78/102 (76.47%) | 77/102 (75.49%) | 1.850 |
| klassisch | 102/102 (100.00%) | 82/102 (80.39%) | 81/102 (79.41%) | 1.908 |
| ledger | 102/102 (100.00%) | 77/102 (75.49%) | 74/102 (72.55%) | 1.775 |
| modern | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| monoLuxe | 102/102 (100.00%) | 81/102 (79.41%) | 79/102 (77.45%) | 1.929 |
| neon | 102/102 (100.00%) | 85/102 (83.33%) | 83/102 (81.37%) | 1.752 |
| orbit | 102/102 (100.00%) | 79/102 (77.45%) | 75/102 (73.53%) | 1.812 |
| pastell | 102/102 (100.00%) | 91/102 (89.22%) | 83/102 (81.37%) | 1.713 |
| prism | 102/102 (100.00%) | 85/102 (83.33%) | 81/102 (79.41%) | 1.920 |
| ribbon | 102/102 (100.00%) | 87/102 (85.29%) | 85/102 (83.33%) | 1.773 |
| serioes | 102/102 (100.00%) | 90/102 (88.24%) | 91/102 (89.22%) | 1.853 |
| sonne | 102/102 (100.00%) | 91/102 (89.22%) | 88/102 (86.27%) | 1.830 |
| studio | 102/102 (100.00%) | 84/102 (82.35%) | 85/102 (83.33%) | 1.961 |
| studio2 | 102/102 (100.00%) | 84/102 (82.35%) | 80/102 (78.43%) | 1.920 |
| studio3 | 102/102 (100.00%) | 84/102 (82.35%) | 81/102 (79.41%) | 1.920 |
| sunrise | 102/102 (100.00%) | 87/102 (85.29%) | 84/102 (82.35%) | 1.761 |
| terracotta | 102/102 (100.00%) | 83/102 (81.37%) | 78/102 (76.47%) | 1.859 |
| verlauf | 102/102 (100.00%) | 86/102 (84.31%) | 83/102 (81.37%) | 1.752 |
| verlauf2 | 102/102 (100.00%) | 90/102 (88.24%) | 86/102 (84.31%) | 1.931 |
| verlauf3 | 102/102 (100.00%) | 90/102 (88.24%) | 86/102 (84.31%) | 1.931 |
| violetPulse | 102/102 (100.00%) | 89/102 (87.25%) | 86/102 (84.31%) | 1.752 |
| warm2 | 102/102 (100.00%) | 82/102 (80.39%) | 80/102 (78.43%) | 1.954 |
| welle | 102/102 (100.00%) | 92/102 (90.20%) | 86/102 (84.31%) | 1.762 |
