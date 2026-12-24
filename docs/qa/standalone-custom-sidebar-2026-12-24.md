# Modern Sidebar: measured customized placements (24 December 2026)

Baseline `f08e2af23b67e1cfef87165c1686342613f9e45e` (free Classic rubrics). This is a targeted correction to the remaining #280 layout work, not a new layout picker.

## Cause and correction
When the description was justified while the date remained left-aligned, the previous native short-date guard skipped the two editable date/body cells. Every practice period consumed an extra native line. Moving a language or reference rubric also retained spacing calibrated for a different default column. At 50% rail width the family block wrapped differently; its row-height difference shifted all following entries. A second-page native heading retained the generic 5 mm lead instead of its actual A4 opening lead.

The native export now keeps separate date/body cells for the explicit justified layout. For nondefault Modern Sidebar geometry only, measured 1:1 semantic fields set the rail, main language and eligible family line heights and gaps; verified whitespace line breaks retain all editable text. It only changes matched single-run paragraphs and same-page native stories, does not infer or reorder content, and leaves stock placement and explicit rule styling alone. For a real explicit continuation, the first heading lead is measured relative to the unchanged page margin. No font reduction or tolerance changes.

## Real exports
- 36% mirrored rail, moved languages and references, justified longer practice: CV anchors **10/24 → 24/24**; full dossier **37/51 → 51/51** in Web↔DOCX and PDF↔DOCX. Three sheets remain three.
- 50% mirrored rail: full **39/51 → 51/51**, three sheets. The opening family line breaks are preserved.
- 22% left, 30% mirrored, default 30%: **51/51 in all three pairs**, unchanged.
- Explicit two-page customized CV (languages and references on page 2): **37/51 → 51/51**, four dossier sheets in all formats.
- Long 11-practice customized CV: Web/PDF/Writer **4/4/5 → 4/4/4**; all 11 practice titles present in both real exports. Canonical anchor counts still 49/51 Web/PDF, 40/51 Web/DOCX and PDF/DOCX: the two standard practice names are deliberately replaced in this fixture and remain counted as unresolved, and custom continuation geometry is not fully solved.
- Actual 390/768/1280 sidebar size/mirror/placement/alignment, draft reload and reset tested. 51 standalone unit tests. Real Microsoft Word Desktop/iPadOS still pending.

Use `node scripts/standalone/generate-cv-sidebar-matrix.mjs <fixture-root>`, then each case directory as `CV_FIXTURE_DIR`, `CV_ONLY=modern CV_VERSIONS=standalone` with the unchanged internal triad scorer and actual file exports.

The 76 canonical standards were rerun on v6; the v7 delta is solely the explicit nondefault sidebar continuation's first measured heading lead. Page-two v7 was rerendered. Main/Dev/Render untouched. Remaining #280: half/masonry/free in the Sidebar, free personal block, imported legacy layout geometry, and broader long/custom continuation parity.

[Machine-readable results](standalone-custom-sidebar-2026-12-24.json)
