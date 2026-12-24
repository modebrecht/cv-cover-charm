# Importierte Sidebar: physisch korrekt verankertes DOCX-Foto

Bei explizit importierten Modern-/Executive-Sidebars in Edge, Glow und
Violet Pulse lag das native automatische CV-Foto etwa 8 mm zu hoch,
obwohl die Textpositionen und Seitenzahlen stimmten. Die Ursache war
die Verankerung am Beginn des Haupttexts statt am gemessenen Beginn
der Nebenrubrik. Der Fix übernimmt die tatsächlich gemessene A4-
Bildposition samt Rahmenbreite in das bestehende native, editierbare
Fotoobjekt; die unabhängige Textreserve sowie Bildzuschnitt und
ursprüngliche Daten bleiben unverändert. Keine Änderung am Standard-
Classic-Aufbau oder an anderen Vorlagen.

## Abnahme

15 vollständige Dossiers mit Foto (je Vorlage kompakt, Kontaktkopf,
gespiegelt, Halbbreiten, lang): je 765/765 Textpositionen innerhalb
2 mm und identische Seitenzahlen. Der reale farbige Testbildbereich
liegt in Web, PDF und Writer bei maximal 0,472 mm Positionsabweichung;
PDF und Writer an derselben gemessenen Position. Kein Abschneiden
oder Umwandeln in ein Dossier-Bild. Die vorhandenen nativen Texte
bleiben editierbar. Geprüft gegen tatsächliche Seitenbilder statt
nur Textanker. Standard-Regression: 76 Dossiers pro Vorlage
unverändert bei 2 mm.

Reproduktion: unveränderte Fixture-Matrix der fünf Sidebar-Themes;
`check-sidebar-photo-anchors.py` überprüft die echte Position des
synthetischen Bildes in PDF und gerendertem DOCX sowie alle Textanker.
Microsoft Word Desktop ist weiterhin separat zu prüfen. Main/Dev/Render
unverändert.
