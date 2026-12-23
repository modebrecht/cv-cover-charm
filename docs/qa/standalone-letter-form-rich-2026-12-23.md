# Standalone: Motivation form and rich text (#281)
Scope: standalone-php only, no Main/Dev/Render deployment. Main's data format, existing unified letter text, A4 export and local storage stay intact.

## Browser acceptance
- 390 px Modern, 768 px Citrus, 1280 px Studio 3: the five grouped form cards have the requested order, status and collapse state. The text editor retains at least 350 px initial height. No separate greeting, closing or signature controls.
- A selective personal-only transfer, explicit cancellation, all-fields transfer, Swiss postal-address split, and fallback from a blank Standalone cover to the CV were tested. Imported unified/split body and rich text, attachments, other dossier parts and shared chrome remain unchanged.
- Attachments: visibility, stable identities, numbered/dash markers, literal numbering, edit, add, delete, reorder and reload. Default list remains Lebenslauf/Zeugnis. Actual individual PDF and native DOCX downloads succeeded for Modern, Citrus and Studio 3; each converted to a single A4 page in LibreOffice. An unrelated invalid cover did not block Studio 3's individual letter.
- Rich editor: actual selections, bold, underline, color, remove formatting, undo/redo, left/justified alignment, 1/2/3 columns, all five list variants, 8×8 table selection, keyboard navigation and 2×2 cell editing, horizontal divider. Browser tests verify persisted value and reload. Legacy imported split/combined examples preserve markup when typing and pasting; hostile pasted image/handler is excluded and zero outside network requests observed. No data was removed on opening.
- Actual PDF and editable DOCX: 2-column mobile and 3-column desktop documents rendered in one page each. The DOCX contains separate native editable column tracks (3 or 5 table cells including gaps), a native 2×2 table, inline color #224466 and native paragraph border. Column boundaries derive from the A4 Web layout; arbitrary unsafe boundaries produce a clear error instead of silently flattening text. Real searchable list markers are included in PDF.
- Modern rich letters use the calibrated contact/recipient flow rather than the old generic native 80-mm opening; side-by-side rendered PDF and LibreOffice verify comparable placement. Custom rich typography and real Word Desktop acceptance remain separate from the canonical 2-mm benchmark.
- Oversized 140-paragraph letter: explicit A4/5-page warning in form and PDF export, all text preserved, no truncated PDF downloaded. Missing date triggers Main readiness warning; editing/saving remains possible.
- Unit tests: 38/38. Scroll control regression: 78/78 (390/768/1280 px).
- Visual check: mobile toolbar and rich editor; actual PDF and LibreOffice render of three-column letter with table and divider.

## Repeatable tests
Run with the packaged Standalone URL and the same Playwright/Chromium configuration as other standalone tests:
- `node --test tests/standalone/*.test.mjs`
- `node scripts/standalone/test-letter-form-transfer.mjs URL OUTPUT`
- `node scripts/standalone/test-letter-transfer-cv-fallback.mjs URL`
- `node scripts/standalone/test-letter-rich-tools.mjs URL OUTPUT`
- `node scripts/standalone/test-rich-letter-editor.mjs URL OUTPUT`
- `node scripts/standalone/test-letter-preflight.mjs URL`
- `node scripts/standalone/test-control-scroll.mjs URL`

Word-compatible files were inspected with LibreOffice; Microsoft Word Desktop was not used in this run. No quality claim for all possible rich custom letter combinations is made.

## Text-anchor checks
Two rich Modern letter witnesses (390 px/2 columns, 1280 px/3 columns): 10 selected anchors each (recipient, date, subject, opening line, four editable table cells, closing line, attachment title) between direct PDF and LibreOffice-rendered DOCX within 2 mm; worst 1.997 mm. This is a targeted check, not the standard-dossier score.

The canonical 38 compact + 38 contact dossiers were exported and scored at 2 mm after the rich rendering changes. All 76 retained equal Web/PDF/DOCX page counts. Compact: 1,938/1,938 per pair (100%). Contact: Web/PDF 1,938/1,938, Web/DOCX 1,921/1,938 (99.12%), PDF/DOCX 1,920/1,938 (99.07%). No newly failing anchor versus #278 baseline; the outstanding contact CV deviations remain recorded separately. The final transfer-only change was tested with all three form cases and the explicit CV fallback.
