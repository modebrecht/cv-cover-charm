# Reale Endabnahme auf Word Desktop, iPad und Schulhost

Dieser Leitfaden ergänzt die automatisierte Abnahme und ersetzt sie nicht.
Chrome/Chromium, PDF und LibreOffice Writer wurden automatisiert geprüft;
eine erfolgreiche Writer-Ausgabe ist **kein** Nachweis für die echte
Microsoft-Word-/iPadOS-Safari-Ausgabe.

## 1. Microsoft Word Desktop unter Windows

1. Die Standalone-App öffnen und ein synthetisches QA-Dossier laden.
2. Gesamtdossier einmal als PDF und einmal als DOCX herunterladen; beide
   Dateien öffnen. Die tatsächlich installierte Trebuchet MS belassen.
3. Titelblatt, Lebenslauf und Motivationsschreiben prüfen: gleiche
   Seitenzahl, keine abgeschnittenen/überlappenden Texte, korrektes Foto,
   Rubriken und Kontaktangaben an erwarteter Stelle. Insbesondere
   Geburtstag, Datums-/Sprachspalte, freie Rubrik bzw. halber Personenblock.
4. In Word einen Lebenslauf-Eintrag und einen Absatz im Schreiben ändern,
   speichern, erneut öffnen. Die Texte müssen echte Word-Absätze/Felder
   bleiben; der übrige Inhalt darf nicht auf eine zusätzliche Seite
   springen. Dokument soll keine Reparaturmeldung oder fehlende Schrift
   anzeigen.
5. Bei Abweichung: verwendete Vorlage, Einstellung, exportiertes PDF/DOCX
   und Screenshot melden. Mit den Vergleichsdateien kann die tatsächliche
   Word-Abweichung gezielt reproduziert werden.

## 2. Safari auf echtem iPad

1. Standalone-URL in Safari öffnen, neues Dossier erstellen oder
   synthetisches Dossier öffnen, Formular auf-/zuklappen und scrollen.
2. Vorlage und personenbezogene Rubrikbreite ändern. Seite 1/2 prüfen.
   Die Vorschau zeigt die richtigen Seiten, ohne Scrollsprünge.
3. Den Download-Pfeil für das Gesamtdossier/PDF verwenden. Falls Safari
   das PDF in einem neuen Tab öffnet: Teilen → In Dateien sichern. Der
   Button «Drucken» ist der alternative Weg, nicht der Standard.
4. JSON/ZIP sichern, Seite neu laden, Dossier erneut öffnen. Mehrere
   importierte Dossiers bleiben unabhängig mit ihren jeweiligen Fotos.

## 3. Normaler statischer Schulhost

Das Standalone-Uploadpaket benötigt weder PHP noch Node.js, React oder
eine Datenbank auf dem Host. Die Dateien aus dem Paket gemeinsam in
einen stabilen Unterordner kopieren; den kanonischen URL mit abschliessendem
Schrägstrich verwenden. `.mjs` muss als JavaScript ausgeliefert werden.
Dossierdaten werden im Browser gespeichert; Host- oder Pfadwechsel
erfordern ein JSON/ZIP-Backup und Import am neuen Standort.

Zuerst ein neues synthetisches Dossier anlegen, danach vorhandenes
QA-Dossier importieren; PDF/DOCX, JSON/ZIP und Reload prüfen. Keine
Schülerdaten in ein öffentliches QA-Repository kopieren. Erst nach
erfolgreicher Prüfung den produktiven Schul-URL verwenden.
