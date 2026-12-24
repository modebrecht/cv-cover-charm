# Standalone: Einzelabnahme aller Vorlagen bei 2 mm

Ziel vom 25.12.2026: mindestens 99,99 % je Vorlage und je Vergleich.
Basis: b84ab4949cbab936ff945b525e15777714ea88bf. Unveränderte
Messung mit measure-internal-triads.mjs und score-internal-triads.py.
38 sichtbare Vorlagen, je eine kompakte und eine Kontaktkopf-Variante
mit demselben vollständigen Dossier. Warm3 bleibt ein ausgeblendeter
Legacy-Fall, nicht Teil der 38 auswählbaren Vorlagen.

## Ursache und Korrektur

Vorher 37/38 Vorlagen bestanden den Einzeltest. Mono Luxe, Kontaktkopf,
Lebenslauf: erster Praktika-Eintrag 2,124 mm zu tief in Writer; die
gedruckte Web/PDF-Position war identisch. Native Stock-Serif-Rubrik
Praktika beginnt nun mit 0,45 mm weniger Vorabstand. Keine Änderung
an Schriftgrösse, Text, Web, PDF, anderen Vorlagen oder Messgrenze.
Der betroffene Anker liegt nun 1,683 mm entfernt. Sichtprüfung des
nativen Word-Exports: Abfolge, Lesbarkeit und Abstände intakt.

## Vollständige erneute Abnahme

76 tatsächliche Dossiers exportiert, 76/76 gleiche Seitenzahlen,
0 Exportfehler, 0 fehlende Textanker. 3'876/3'876 Textpositionen pro
Formatvergleich (988 Titelblatt, 1'064 Motivationsschreiben,
1'824 Lebenslauf). Alle drei Vergleiche 100 %. 62/62 Unit-Tests.
Neue additiv ausgewertete Prüfstufe check-per-template-triads.py
verlangt beide Original-Matrizen, alle 38 IDs, vollständige Anker,
gleiche Seitenzahlen und mindestens 99,99 % pro Vorlage und Vergleich.
Sie verändert den bestehenden Scorer nicht; Vorher-Matrix schlägt
wegen Mono Luxe fehl.

Separate Regression Mono Luxe: gespiegeltes Foto mit Rahmen sowie
+4 mm individuelle Seitenränder, beide jeweils 50/51 -> 51/51 in
Web/Writer und PDF/Writer, Web/PDF weiterhin 51/51, gleiche 3 Seiten.
Die Ergebnisse sind Chromium und LibreOffice Writer, nicht eine
Abnahme mit Microsoft Word Desktop oder jeder beliebigen individuellen
Kombination.

## Einzelwerte beider Standardvarianten zusammen

| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |
|---|---:|---:|---:|---:|
| aurora | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.836 |
| blockig | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.907 |
| brief | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.907 |
| citrus | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.752 |
| colorful | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.942 |
| cove | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.773 |
| diagonal | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.841 |
| edel | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.713 |
| edelDark | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.881 |
| edge | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.836 |
| forestFlow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.956 |
| freundlich | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.853 |
| gallery | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.805 |
| glow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.989 |
| horizon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.986 |
| human | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.850 |
| klassisch | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.908 |
| ledger | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.775 |
| modern | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.897 |
| monoLuxe | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.929 |
| neon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.752 |
| orbit | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.812 |
| pastell | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.713 |
| prism | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.920 |
| ribbon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.773 |
| serioes | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.853 |
| sonne | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.830 |
| studio | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.961 |
| studio2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.920 |
| studio3 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.920 |
| sunrise | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.761 |
| terracotta | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.859 |
| verlauf | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.752 |
| verlauf2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.931 |
| verlauf3 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.931 |
| violetPulse | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.752 |
| warm2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.954 |
| welle | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 1.762 |

PASS: 38/38 templates, both canonical fixtures, all three comparisons.
