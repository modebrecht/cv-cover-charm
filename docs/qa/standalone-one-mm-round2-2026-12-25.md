# 1-mm-Ziel: Runde 2 (gemeinsamer Beilagenabstand)

Basis 385a27e9144bcba558758e240d60f3b28b61a152, vorher 100/83,72/81,06 %.
In gewöhnlichen nativen Source-Flow-Briefen setzte der historische
Word-Absatz 1,5 mm Nachabstand nach der Beilagenüberschrift zusätzlich
zum Zeilenraster; die Web-Ansicht setzt die Liste unmittelbar darunter.
Den gewöhnlichen Nachabstand auf 0,4 mm kalibriert. Kein Eingriff in
benutzerdefinierte Typografie, freie Elemente, Bilder, geänderte
Seitenränder, Fusszeilenbeilagen oder Formatierung mit individueller
Textgeometrie. Modern bereits in Runde 1 separat abgeglichen.

Pilot: Brief, Forest Flow, Freundlich, Mono Luxe, Studio 3, je kompakt
und Kontaktkopf. Alle zehn Beilagenanker nun innerhalb 1 mm.

Vollständige unveränderte 76-Dossier-Matrix auf exakt diesem Build:
76/76 gleiche Seitenzahlen, alle Exporte erfolgreich, keine fehlenden
Textanker. Zwischenstand bei 1 mm:

| Paar | Innerhalb | Offen | Quote |
|---|---:|---:|---:|
| Web/PDF | 3876/3876 | 0 | 100 % |
| Web/DOCX | 3318/3876 | 558 | 85,60 % |
| PDF/DOCX | 3215/3876 | 661 | 82,95 % |

In jedem Word-Vergleich 73 zusätzliche bestandene Positionen,
+1,88 Prozentpunkte gegenüber Runde 1. Erste Beilagenzeile in allen
76/76 Fällen bei 1 mm. Gegenüber Runde 1 änderten sich ausschliesslich
74 Beilagenanker; alle anderen Score-Zeilen identisch. 2-mm-Regression
unverändert 3876/3876 in allen drei Paaren, Einzelcheck 38/38.
Modern weiterhin einzige komplett bestandene 1-mm-Vorlage.
62/62 Unit-Tests. Separate A/B-Tests mit vier Beilagen in Brief
(kompakt) und Forest Flow (Kontaktkopf): alle vier Beilagen in
durchsuchbarem PDF und nativem Word-Dokument vorhanden; 3/3/3 Seiten.
Erster Beilagenanker 1,32/1,35 mm auf 0,23/0,26 mm verbessert.
DOCX in LibreOffice Writer geprüft, nicht Microsoft Word Desktop.

## Einzelwerte bei 1 mm

| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |
|---|---:|---:|---:|---:|
| aurora | 102/102 (100.00%) | 76/102 (74.51%) | 75/102 (73.53%) | 1.836 |
| blockig | 102/102 (100.00%) | 89/102 (87.25%) | 83/102 (81.37%) | 1.907 |
| brief | 102/102 (100.00%) | 86/102 (84.31%) | 83/102 (81.37%) | 1.907 |
| citrus | 102/102 (100.00%) | 88/102 (86.27%) | 85/102 (83.33%) | 1.752 |
| colorful | 102/102 (100.00%) | 91/102 (89.22%) | 91/102 (89.22%) | 1.942 |
| cove | 102/102 (100.00%) | 91/102 (89.22%) | 86/102 (84.31%) | 1.773 |
| diagonal | 102/102 (100.00%) | 88/102 (86.27%) | 89/102 (87.25%) | 1.841 |
| edel | 102/102 (100.00%) | 93/102 (91.18%) | 91/102 (89.22%) | 1.713 |
| edelDark | 102/102 (100.00%) | 83/102 (81.37%) | 83/102 (81.37%) | 1.881 |
| edge | 102/102 (100.00%) | 89/102 (87.25%) | 84/102 (82.35%) | 1.836 |
| forestFlow | 102/102 (100.00%) | 78/102 (76.47%) | 75/102 (73.53%) | 1.956 |
| freundlich | 102/102 (100.00%) | 88/102 (86.27%) | 83/102 (81.37%) | 1.830 |
| gallery | 102/102 (100.00%) | 89/102 (87.25%) | 89/102 (87.25%) | 1.805 |
| glow | 102/102 (100.00%) | 83/102 (81.37%) | 81/102 (79.41%) | 1.989 |
| horizon | 102/102 (100.00%) | 83/102 (81.37%) | 79/102 (77.45%) | 1.986 |
| human | 102/102 (100.00%) | 80/102 (78.43%) | 79/102 (77.45%) | 1.850 |
| klassisch | 102/102 (100.00%) | 84/102 (82.35%) | 83/102 (81.37%) | 1.908 |
| ledger | 102/102 (100.00%) | 79/102 (77.45%) | 76/102 (74.51%) | 1.775 |
| modern | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| monoLuxe | 102/102 (100.00%) | 83/102 (81.37%) | 81/102 (79.41%) | 1.929 |
| neon | 102/102 (100.00%) | 87/102 (85.29%) | 85/102 (83.33%) | 1.752 |
| orbit | 102/102 (100.00%) | 81/102 (79.41%) | 77/102 (75.49%) | 1.812 |
| pastell | 102/102 (100.00%) | 93/102 (91.18%) | 85/102 (83.33%) | 1.713 |
| prism | 102/102 (100.00%) | 87/102 (85.29%) | 83/102 (81.37%) | 1.920 |
| ribbon | 102/102 (100.00%) | 89/102 (87.25%) | 87/102 (85.29%) | 1.773 |
| serioes | 102/102 (100.00%) | 92/102 (90.20%) | 93/102 (91.18%) | 1.853 |
| sonne | 102/102 (100.00%) | 93/102 (91.18%) | 90/102 (88.24%) | 1.830 |
| studio | 102/102 (100.00%) | 86/102 (84.31%) | 87/102 (85.29%) | 1.961 |
| studio2 | 102/102 (100.00%) | 86/102 (84.31%) | 82/102 (80.39%) | 1.752 |
| studio3 | 102/102 (100.00%) | 86/102 (84.31%) | 83/102 (81.37%) | 1.752 |
| sunrise | 102/102 (100.00%) | 89/102 (87.25%) | 86/102 (84.31%) | 1.761 |
| terracotta | 102/102 (100.00%) | 85/102 (83.33%) | 80/102 (78.43%) | 1.859 |
| verlauf | 102/102 (100.00%) | 88/102 (86.27%) | 85/102 (83.33%) | 1.752 |
| verlauf2 | 102/102 (100.00%) | 92/102 (90.20%) | 88/102 (86.27%) | 1.931 |
| verlauf3 | 102/102 (100.00%) | 92/102 (90.20%) | 88/102 (86.27%) | 1.931 |
| violetPulse | 102/102 (100.00%) | 91/102 (89.22%) | 88/102 (86.27%) | 1.752 |
| warm2 | 102/102 (100.00%) | 84/102 (82.35%) | 82/102 (80.39%) | 1.954 |
| welle | 102/102 (100.00%) | 94/102 (92.16%) | 88/102 (86.27%) | 1.762 |
