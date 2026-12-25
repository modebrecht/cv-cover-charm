# Standalone Word compatibility and visual acceptance — 2026-12-25

Export must not be blocked solely because a styling feature differs in Word. Native Word is attempted first, then a targeted compatibility retry, then editable flow Word if necessary. The original project, normal DOCX extension/name and document text remain unchanged; notices are in the UI only. Actual shared page clipping or missing pages remain actionable errors, not styling restrictions.

## Evidence

- Four actual browser exports: translucent picture, multiline text pill, background text without overlap and deliberate overlapping text. PDF and DOCX files downloaded with normal names and source data unchanged.
- Native first three cases: all three pages, expected text and independent pictures retained on LibreOffice conversion. Image alpha .55 stored as 140/255. The overlap case produced four flow Word pages versus three PDF pages, preserving checked text and two pictures; UI warns that layout may differ.
- Actual missing portrait page blocks both until reset; PDF module failure recovery; PDF blocked while Word compatibility still downloads.
- 66/66 standalone unit tests.
- Standard matrix: 38 visible templates × compact/contact fixture = 76 dossiers. Web/PDF, Web/DOCX, PDF/DOCX each 3,876/3,876 text positions within 1 mm; 76/76 equal page counts; maximum observed displacement 0.999 mm.
- Main (live bo2026.vercel.app) and Standalone actual Chromium screenshot pairs for all 38 visible templates, 114 document views, identical imported fixture JSON per pair. Screenshots are visual comparison, not cross-version geometry metrics. Main/Standalone differences remain visible, especially CV decoration and text flow. Microsoft Word Desktop and physical iPad were not exercised.

No changes to main, dev or render.
