# Motivationsschreiben: freie Elemente und Speicherung – 24.12.2026

Baselines: Main edd62e18933c26670f22901b2b19057d7240ae53, Standalone ce8574c356713e5d406b350326abdc22584789b1. Main uses LetterElementTools with the cover AddElementMenu/ElementBar, including page assignment and images on text fields. Standalone already had the eight element types and the shared inspector, but disabled several of the cover/CV detail controls for the letter.

## Corrections, Standalone only

- Same eight free add types (text, text pill, image, rule, circle, rectangle, line, freehand), same eight fonts and four alignments/lists as title page and CV. B/I/U, uppercase, colors, gradient, position, size, aspect ratio, foreground/background, opacity, Undo/reset and copy from the title page retained.
- Enable A−/A+, size up to 72 pt, tracking up to 0.6 em, stroke/frame up to 6 mm, text field width down to 5 mm, four photo shapes (rectangle, square, portrait and circle), frame toggle and crop reset.
- Enable a real local picture behind a free text field (including image-only after deleting text), aspect/height and crop. PDF paints the complete element; DOCX keeps the image and editable paragraph independently. If a foreground image obscures other text, DOCX explicitly reports that the layer ordering is not representable and PDF stays available. Existing explicit warnings for unsupported opacity, multi-line text badges and background text stay active; no silent omission.
- New elements inherit the selected letter element's existing page, just like Main, limited to actual pages. Drawing onto any visible page records the page. Saved elements whose page no longer exists remain stored; both export formats block with a clear message until assigned to an existing page.
- Validate the nested letter free-element records and style primitives on explicit JSON/ZIP import (duplicates, invalid ID/kind/page/image URL and corrupt numeric/font settings). Missing legacy extension remains accepted and all 67 frozen Main historical fixtures remain byte-losslessly readable. Local storage's tolerant reader remains unchanged. Scope-specific history/JSON/ZIP preserve free element data and embedded pictures; other documents unchanged.

## Actual browser tests and native exports

- test-free-element-editor.mjs (letter, 390 px): eight additions plus independent second picture; real touch move/resize and freehand; font, paragraph, gradients, Undo, PDF, DOCX and JSON roundtrip. Passed.
- test-letter-free-persistence.mjs (390/1280 px): detail controls, photo presets, background picture plus editable text, image-only export, clear and replace the background without changing the element identity, intentionally overlapping text warning/PDF fallback, history restore, reload, dossier switching and actual JSON/ZIP restore, equality of complete document data with picture bytes. Passed. Real single-page PDF and DOCX opened in LibreOffice Writer; visual witness and native editable text plus a separate picture checked. Image-only output visibly retains the picture.
- test-free-element-pages.mjs (letter): real multi-page dossier, text plus new rectangle inherits page 2, freehand gesture on page 2, PDF/DOCX. Both full dossier exports have five pages; text witness appears on dossier page three (letter page two) in both direct PDF and LibreOffice Writer.
- test-free-element-invalid-page.mjs (letter and CV): nonexistent page blocks both format options without download or loss, repair assigns existing page and both real exports succeed.
- test-free-element-export-warnings.mjs (cover/letter): unsupported Word layers/multiline free text pills block only DOCX, PDF remains available.
- test-element-copy-field-typography.mjs (1280): successful selective copy from title page into CV/letter, stock visibility, Undo, field formatting, PDF/DOCX, full JSON.
- Unit suite 62/62. Standard 76-dossier benchmark remains the existing 2 mm threshold; no scoring changes.

Free-element settings are stored locally per dossier, not synchronized to a server. Technical limitations of real Microsoft Word Desktop and the target school host remain separate acceptance items.

Final regression: 76/76 matching page counts, zero failed exports and zero unresolved anchors. At 2 mm, Web/PDF 3876/3876 (100%), Web/Writer and PDF/Writer each 3875/3876 (99.97%). Letter separately 1064/1064 (100%) across all three comparisons. Unchanged from before this audit.
