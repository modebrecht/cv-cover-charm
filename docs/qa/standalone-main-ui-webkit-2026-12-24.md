# Main UI comparison and browser compatibility follow-up (24 December 2026)

Reference: Main edd62e18933c26670f22901b2b19057d7240ae53, deployed 3D editor at https://bo2026.vercel.app/. Standalone only; Main, Dev and Render unchanged. See the initial control inventory in standalone-main-ui-recheck-2026-12-24.md.

## Changes
- Consistent Main-style completion chips, contact form controls, rich-letter toolbar icons and groups, and mobile form margins. The visible mobile margin adapts to reserved versus overlay scrollbars. ResizeObserver writes are deferred and unchanged values are not repeatedly assigned.
- The editor's save indicator reflects actual persistence states, including an explicit failure state; no false green on quota errors.
- Cover and CV percentage sliders retain exact saved values outside the slider step, and have the Main-style 100% reset.
- Classic CV directly offers Masonry placement in its position selector while retaining Sidebar-specific advanced packing. Changing placement clears obsolete free coordinates.
- Browser storage compatibility: if IndexedDB cannot persist a Blob, save its bytes and MIME type instead. Read both representations, retain content-addressed deduplication, current data, photo slots and portable JSON/ZIP format. No residual probe records.

## Verification
- Chromium: 12/12 editor/width combinations (320, 390, 768, 1440), including actual IndexedDB save, pending, quota-error and recovery states and mobile 22px margin; 30/30 Autozoom states; mixed legacy Blob and binary photo records, dedupe, reload and cleanup passed on the final package.
- Additional prior candidate tests: 90/90 scroll checks, rich letter toolbar operations, direct and advanced Masonry in three Classic and three Sidebar templates, exact imported percentages and sibling data preservation. 76 canonical compact/contact dossier exports on the preceding UI/storage candidate: same page counts; Web/PDF 3876/3876 (100%), Web/DOCX and PDF/DOCX 3875/3876 (99.97%) at 2mm. These are Chromium/LibreOffice results, not Microsoft Word or iPad acceptance.
- Genuine Linux WebKit WPE previously reproduced an IndexedDB Blob storage failure. On the binary fallback candidate a cross-origin migration with two photos, JSON/ZIP import/export, reload and actual PDF/Word downloads passed. Further WebKit UI and browser font-profile work remains; WPE is not physical iPad or Safari.
- Deliberate improvements remain: multiple dossiers, separate history, red modal close, accessible swatches, simple titles and download options. No changes to stock document geometry in this commit.

Outstanding: verify WebKit font-profile support with actual editable DOCX exports, Microsoft Word Desktop acceptance and deployment on the intended school host (#286, #287).

## WebKit follow-up
The 12 editor/width combinations and 30 Autozoom states also pass in genuine Linux WebKit WPE 26.5, with the 22px mobile margin and no ResizeObserver page errors. The Pages build caught a regression in saved Masonry preferences when changing width; the independent preference is preserved, and all 61 unit tests now pass.

WebKit's local-font privacy restrictions blocked the native DOCX profile checks for some cover designs. Added conditional, locally packaged, renamed OFL Liberation Sans/Serif Latin-subset faces. Native Word still names Arial or Times New Roman. The existing exact canvas metric witness remains required, including the same tolerance and supported text checks. Chromium with working local fonts downloads zero new font files; WebKit WPE loads the eight fallback faces. All 12 representative dossiers (Forest Flow, Edge, Mono Luxe, Modern, Citrus and Klassisch × compact/contact) now successfully download searchable PDF and editable DOCX without page errors. On WPE's PDF text layer, several visible spaces were dropped when copying/searching. Preserve actual source whitespace in the invisible text where the measured range confirms a same-line gap. Forest Flow, Edge and Mono Luxe repeat exports confirm search for “Freundliche Grüsse”, “im Team” and “einer Schnupperlehre näher kennenlernen” succeeds. No visible raster or original Chromium text layer change. These tests are not equivalent to actual iPad/Safari or Word Desktop acceptance.
