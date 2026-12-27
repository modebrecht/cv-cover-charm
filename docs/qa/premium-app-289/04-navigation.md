# 04 – Globale Navigation und Bedienelemente

Basis e4ff0013cbd266d32488c6a7e95daed54089cbf0. Gleiche synthetische Bewerbung, echte Browserinteraktionen, identische Viewports, Zoomstufen und Farbschemata. Keine Änderung an Dokumentgestaltung, Renderer, Foto, Dossierformat oder Exportlogik.

| Element | Entscheidung |
| --- | --- |
| Startseite: Dossier öffnen, Beilagen, Download, Darstellung, Meine Dossiers, Neues Dossier | Bewusst beibehalten. Vorhergehende Abnahmen und Toolbar-Test bestätigen gleiche 44px grosse Icon-Flächen, gültige Zugänge und keine Überläufe; Beilagenknopf nur auf Home. |
| Dokumentnavigation | Titelblatt, Lebenslauf, Motivationsschreiben mit Häkchen beim aktiven Dokument. 320 und 390 px schnitten vorher den längsten Titel ab; unter 480 px ist ein kompakter separater Titelstreifen vorhanden, ohne einen der fünf Knöpfe zu entfernen. Ab 480 px weiterhin einzeilig. |
| Übersicht/Home | Icon vorher 14px und 40px breite Fläche mobil; nun genau 20px und 44×44px wie die vier restlichen Icon-Knöpfe. Auf breitem Desktop bleibt der sinnvolle beschriftete Home-Knopf. Tooltip «Zur Dossierübersicht». |
| Formular | Deutlicher aktiver Zustand, dynamisches «Formular anzeigen/ausblenden», 44×44px; Sichtbarkeit, Zoom und Scroll bleiben gekoppelt wie bisher. |
| Titel/Speicherzustand | Redundantes «Für deine Lehrstellenbewerbung» entfernt; sichtbares «Gespeichert» statt abgeschnittenem Wort, volle Info im Tooltip, eindeutige Zustände bei Speichern/Fehler. Keine falsche Erfolgsmeldung bei Speicherfehler. |
| Verlauf | Eigener 44×44px-Knopf, kein zusätzliches Menü. Verlauf passt unter die tatsächliche Kopfzeile statt zu überlappen, auch quer. Escape/ausserhalb schliessen, Fokus zurück. Wiederherstellen/Undo, Foto-, Dossier- und Dokumentisolation geprüft. Detailtexte des Verlaufs separat in Durchgang 8. |
| Download | Primärknopf bleibt farblich hervorgehoben, gleicher Hitbereich; Dialog öffnet und schliesst, Fokus zurück. PDF inklusive Beilagen und echte Druckfunktion bleiben. |
| Hamburger | 44×44px, aktiver Zustand und Tooltip, Liste öffnet unter Header und passt auch in 667×375. Per Enter Fokus auf ersten Eintrag, Escape zurück, Klick/Fokus ausserhalb schliesst. Nach Dokumentwechsel Titel fokussiert (ohne Scrollsprung); nach Import, Neu-Abbruch, Druck und Reset Fokus im Kopf. |
| Zoom | Alle 13 Stufen unverändert (Auto, 25–400%). Auf schmalen Geräten im Menü mit 44px hohem Auswahlfeld, an breiteren Geräten direkt in der Leiste. Neuberechnung nach Fenster- und Formulargrössenänderungen, Fokus bei Schwellenwechsel auf sichtbare Leiste. |
| Hell/Grau/Dunkel | Bei wenig Platz direkt neben Zoom im Menü statt ganz unten. Icon, aktueller Zustand und Tooltip zeigen tatsächlich das gewählte Schema; bleibt beim Wechsel zwischen Home und Editor erhalten. Desktop behält direkten Knopf. |
| Meine Dossiers, Dossier öffnen, Zwischenstand speichern | Einmal in der Aktionsliste, keine internen Export-Buttons sichtbar. Vorherige Bibliotheks- und Speichertests bleiben. |
| Beispieldaten, Inhalt leeren | Kurzer «Inhalt leeren» statt mitten im Wort umbrochenem «Motivationsschreiben leeren»; Dokumentname in Tooltip und Bestätigung; nur aktuelles Dokument, vorhandene Medien/Gestaltung und andere Teile bleiben erhalten. |
| CV 1/2 Seiten/Auto | Drei sichtbare Aktionen ausschliesslich beim Lebenslauf; vorher 36px, jetzt 44px hoch. Setzen der Seitenzahl und Inhalts-/Persistenzschutz geprüft. |
| Gestaltung zurücksetzen | Verständlicher Hinweis «Eingaben bleiben», keine doppelte Aktion. Gleicher Reset, der weder andere Dokumente noch Eingaben verändert. |
| Neues Dossier | Bestehender Dialog; Abbrechen führt zurück zum Menü statt zum Body. |
| Drucken | Weiterhin vorhanden, kein Ersatz für Download. Nach geprüfter asynchroner Exportfreigabe löst er tatsächlich Drucken aus. |

## Screenshots: vorher/nachher
- [Titel 320](nav-letter-preview-320.jpg), [390](nav-letter-preview-390.jpg), [1280](nav-letter-preview-1280.jpg)
- [Menü 320 hell](nav-menu-light-320.jpg), [390 dunkel](nav-menu-dark-390.jpg), [667 Querformat](nav-menu-light-667.jpg)
- [Verlauf 768 dunkel](nav-history-dark-768.jpg)

## Lokale Abnahme
- 84/84 Unit-Tests, vollständiges Static-Package.
- Navigation 5 Viewports (320×640, 390×844, 667×375, 768×1024, 1280×850), echte Touch-Taps bei schmalen Geräten und Maus/Tastatur, 15 Dokumentwechsel, Titel vollständig, Speichern sichtbar; 20px Icons, 44px Trefferflächen, Menüs/Verlauf innerhalb Viewport, Zoom 125%, Hell/Grau/Dunkel, Fokus, Druck und Neu-Abbruch, keine Scrolländerung beim Menü-/Verlaufswechsel.
- Autozoom 30 Kombinationen, 3 Dokumente × 5 Viewports × 2 Formularzustände. Titeltest 4 Viewports.
- Toolbar/Home/Beilagen 4/4, 90/90 Kontroll-Scrolltests, 4/4 Verlaufs- und 4/4 Formular-Speicherzustandstests inkl. künstlichem Quota-Fehler.
- Aktionsmenü 3/3 komplett, 44px Bedienelemente, Reset ohne Datenverlust, tatsächlicher Druck und Dialog. Inhalt leeren/Beispieldaten/Abbrechen/Wiederherstellung 4/4. Seitenfit 3/3 (wo physisch nicht möglich, Eingaben erhalten).
- Tablet-Simulation: echter Print-to-PDF und Direkt-PDF je 4 Seiten. Kein physisches iPad. Keine Änderung am Dokumentrendering.
