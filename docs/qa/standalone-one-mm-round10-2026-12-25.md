# Abschluss der 1-mm-Standardabnahme (Runde 10)

Basis c9f65d050dc7c75244104ebcff9ecf480f9724c1:
32/38 Vorlagen vollständig bei 1 mm, 100 / 98,89 / 98,89 %.

## Änderungen

- Diagonal und Serioes: Abstände des Kontaktblocks und der Rubriken,
  damit die Überschriften und die nativen, editierbaren Einträge
  denselben Rhythmus haben wie Web/PDF.
- Sunrise: Name, datierte Einträge und späte Rubriken.
- Verlauf 2/3: Rubrik- und Listenabstände; zusätzlich einen bereits
  bestehenden Exportfehler bei abweichender Schrift (Times) behoben.
  Die für Arial konzipierte native Rubrikfläche wird bei anderen
  Schriften nicht mehr ungültig erzeugt; die editierbare reguläre
  Rubrik bleibt erhalten.
- Violet Pulse: Name, Geburtsdatum, Familie und datierte Einträge.
- Sichtprüfung Diagonal, Serioes, Sunrise sowie Verlauf 2 mit Times:
  lesbar, keine Überlappungen.
- Nur Standalone-Branch. Main/Dev/Render unverändert.
  Web/PDF-Layout, Testdaten und Messmethode unverändert.

## Standardmatrix: Ziel erreicht

**38/38 sichtbare Vorlagen, 76/76 Standarddossiers (kompakter Kopf und
Kontaktkopf), jeweils 51 semantische Textanker, identische Seitenzahlen.**

| Vergleich | Innerhalb 1 mm | Offen | Quote |
|---|---:|---:|---:|
| Web/PDF | 3876/3876 | 0 | 100 % |
| Web/DOCX | 3876/3876 | 0 | 100 % |
| PDF/DOCX | 3876/3876 | 0 | 100 % |

Die exakt finale Fassung ist neu exportiert und gemessen; +43 Anker
je DOCX-Vergleich, 62/62 Unit-Tests. Die übrigen 32 Vorlagen haben
identische Einzelquoten und Maximalabstände zur Basis. Alle drei
Vergleiche bei 2 mm ebenfalls 100 %. DOCX in LibreOffice Writer
gemessen, nicht in Microsoft Word Desktop.

| Dokumenttyp | Web/PDF | Web/DOCX | PDF/DOCX |
|---|---:|---:|---:|
| Titelblatt | 988/988 | 988/988 | 988/988 |
| Motivationsschreiben | 1064/1064 | 1064/1064 | 1064/1064 |
| Lebenslauf | 1824/1824 | 1824/1824 | 1824/1824 |

## Separate Belastungsprüfung

38 weitere tatsächliche Dossiers mit gespiegelten CV-Fotos:
38/38 identische Seitenzahlen, 1938/1938 Anker je Vergleich bei
2 mm. Bei 1 mm Web/PDF 1938/1938 (100 %),
Web/DOCX 1741/1938 (89.83 %),
PDF/DOCX 1744/1938 (89.99 %).
Das ist nicht die Standardmatrix und wird nicht als 100 % bei 1 mm
ausgegeben.

| Variante (je 6 zusätzliche Dossiers) | Basis 2 mm (Web/PDF, Web/DOCX, PDF/DOCX) | Final 2 mm | Final 1 mm |
|---|---:|---:|---:|
| Lange Hobby-/Stärkenlisten | 306/306/306 | 306/306/306 | 306/300/300 |
| Andere CV-Schrift | 306/204/204 | 306/270/270 | 306/250/250 |

12/12 gleiche Seitenzahlen (Basis 10/12). Verlauf 2/3 mit Times
exportierten in der Basis gar kein DOCX; jetzt 2/2 erfolgreich,
je 33/51 Anker innerhalb von 2 mm; 18/51 weitere je Vorlage
noch ausserhalb 2 mm. Keine neue 2-mm-Grenzwertüberschreitung in
den vier übrigen Schriftvarianten oder sechs langen Listen.
Die separate 1-mm-Abnahme beliebiger individueller Einstellungen
ist damit nicht abgeschlossen. Bekannte ältere Sonderfälle
(Blockig lange Liste, Neon/Verlauf/Gallery Referenzen, Edel Dark/Orbit
langer Name) bleiben separat dokumentiert in den vorigen Runden.

## Einzelwerte der Standardmatrix

| Template | Web/PDF | Web/DOCX | PDF/DOCX | Max mm |
|---|---:|---:|---:|---:|
| aurora | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.947 |
| blockig | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.900 |
| brief | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.939 |
| citrus | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.901 |
| colorful | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.938 |
| cove | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.992 |
| diagonal | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.938 |
| edel | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.999 |
| edelDark | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.999 |
| edge | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.972 |
| forestFlow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| freundlich | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.965 |
| gallery | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.943 |
| glow | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.967 |
| horizon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.959 |
| human | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.933 |
| klassisch | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.975 |
| ledger | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.920 |
| modern | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.977 |
| monoLuxe | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.984 |
| neon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.928 |
| orbit | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.978 |
| pastell | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.984 |
| prism | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.860 |
| ribbon | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.992 |
| serioes | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.880 |
| sonne | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.944 |
| studio | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.972 |
| studio2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.880 |
| studio3 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.965 |
| sunrise | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.913 |
| terracotta | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.929 |
| verlauf | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.957 |
| verlauf2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.959 |
| verlauf3 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.897 |
| violetPulse | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.895 |
| warm2 | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.929 |
| welle | 102/102 (100.00%) | 102/102 (100.00%) | 102/102 (100.00%) | 0.978 |
