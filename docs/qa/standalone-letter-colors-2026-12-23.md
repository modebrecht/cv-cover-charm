# Standalone #282: independent letter colours and motif
The first checkpoint of #282 exposes existing Main document settings, not a separate data format.

- Paper and normal body ink are independently editable from template palettes, with automatic resets (including hex input for ink and a contrast warning). Changing a palette or switching templates does not reset these independent overrides.
- Background motif opacity ranges 0–100%; reset to the shared 25% default. Fixed template colour surfaces remain in place.
- Browser acceptance at 390/768/1280 px (Modern/Citrus/Human): real saved controls, template and palette switch, preserved sibling documents and input data, reload and reset. Actual single-letter PDF and native editable DOCX rendered as 1 page each; custom paper #f7efd8 and body #134b64 present in both, native DOCX XML contains the requested ink.
- Citrus and Human actual motif slider 0→75% with corresponding PDF and native DOCX (LibreOffice) downloads, both retained one page, no text edits. Raster measurements showed meaningful changed decoration in all four comparisons while fixed text flow remained.
- Test scripts: `test-letter-document-colors.mjs`, `test-letter-motif.mjs`, `check-letter-document-colors.py` under scripts/standalone.
- Canonical synthetic fixtures with independent paper/ink and 75% motif for all 38 compact + 38 contact dossiers: 76/76 same Web/PDF/DOCX page counts; no new failed 2-mm anchor. Both compact and contact letter parts 532/532 within 2 mm in all three pairs. Overall compact 1938/1938 for each pair; contact 1938/1938, 1921/1938, 1920/1938 (previous CV-only deviations unchanged).
- 38/38 units and 78/78 scroll-control regression checks. No change to the native renderer or stored data schema in this checkpoint.
- Physical color proof: all 76 cases contain both requested paper and body ink in PDF and LibreOffice rendering, with the exact native text ink present in each editable document.
