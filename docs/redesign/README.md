# Redesign-Entwürfe

Nicht funktionale HTML-Mockups für ein neues Erscheinungsbild der App. Jede Datei ist eigenständig (Schriften eingebettet) und lässt sich direkt im Browser öffnen. Oben in jeder Datei wechselt eine Leiste zwischen Startseite und Editor sowie zwischen Hell und Dunkel.

| Datei | Richtung |
| --- | --- |
| `entwurf-1.html` | Ruhig: Sichtmappe mit Registern, Königsblau und Leuchtstift-Gelb. |
| `entwurf-2.html` | Kräftig: eigene Farbe pro Dokument (Titelblatt Violett, Motivationsschreiben Koralle, Lebenslauf Gelb), Bento-Kacheln, grosse Schrift (Bricolage Grotesque), Glas-Leisten im Editor. |
| `entwurf-3.html` | Basis Entwurf 2. Startseite mit dunkler Bühne: Titelblatt, Motivationsschreiben und Lebenslauf als einzelne 3D-Blätter. |

## Entwurf 3: Verhalten der 3D-Blätter

- Desktop: drei Blätter nebeneinander. Ziehen kippt die Ansicht, Antippen wählt ein Blatt, nochmals Antippen öffnet den Editor.
- Tablet: Blätter gefächert, das gewählte liegt oben.
- Handy: Stapel. Wischen blättert, Antippen öffnet.
- Reines CSS 3D (`perspective`, `preserve-3d`), keine Bibliothek. `prefers-reduced-motion` schaltet die Animationen ab.

## Für die Umsetzung

- Die Blätter sollen später die echten gespeicherten Dokumente zeigen (z. B. skaliert über die bestehenden Canvas-Komponenten).
- Farb-Tokens und Schriften in `src/styles.css` übernehmen; Schriften über `@fontsource-variable/bricolage-grotesque` und `@fontsource-variable/newsreader`.
- PDF-Logik und Vorlagen bleiben unverändert.
