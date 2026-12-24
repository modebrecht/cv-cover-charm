# Classic custom geometry: retest of #287 (24 December)
 
Canonical reference remains the 76 standard files on 5f96d21: 100/99.97/99.97% at 2 mm. This stress set is deliberately separate. Same canonical contact fixtures, then (a) mirrored Classic frame with synthetic four-colour portrait, or (b) independent +4mm left/right/top margins for CV and letter, 12mm letter bottom. Source fixture generation: generate-classic-mirror-fixtures.py and generate-page-margin-fixtures.mjs.

## Fresh 3f92150 measurements, without product changes
Both matrices contain 38 actual Web/PDF/native Word dossiers with all 38 page counts matching; no failed exports or page errors.
- Mirrored: Web/PDF 1938/1938 (100%), Web/Writer 1351/1938 (69.71%), PDF/Writer 1350/1938 (69.66%). Exactly the previous aggregate from 23 December, no regression.
- Margins: Web/PDF 1934/1938 (99.79%), Web/Writer 1561/1938 (80.55%), PDF/Writer 1595/1938 (82.30%). Not a canonical acceptance score. Actual visible CV body mismatches remain on some templates; all text and pages exist. Modern mirrored CV showed visibly cramped name / displaced body in native Word, despite photo coordinates matching.

## Bounded Modern Classic fix
Use the existing reviewed editable Classic body calibration for a single measured mirrored right portrait (including an explicit border) and a single measured ordinary custom margin layout at a body width of at least 130mm. Preserve the actual contact rail side, original size and line rhythm, actual picture and all fields. Do not enable for arbitrary free geometry or unverified multi-page edited settings. No change to browser or PDF renderer. Native Word stays editable. Other templates unchanged.

Same exact Modern mirror fixture: before Web/Writer 35/51, after 51/51 in all three format pairs. Same exact Modern custom margins fixture: before Web/Writer 33/51, after 51/51 all pairs (2mm). Both Web/PDF/Writer 3/3/3 actual pages. Visual before/after inspection confirms much better body alignment, normal name size and unchanged photo. Tested the Brief mirrored alternative but it did not improve the score, so that change was not retained. 61/61 unit tests. The canonical Modern and Brief compact/contact regression is tested separately.
Final native build: actual Modern and Brief stock compact/contact re-exported (4/4 same page counts, 204/204 anchors in each format pair, 100%). Scoped new branch only changes Modern with explicit measured margins or mirrored portrait; no mutation of persisted settings.

## Citrus Classic mirrored portrait
Existing single-page, complete semantic field witness used for scaled/extended Citrus is also valid for a mirrored stock contact CV. Enable its calibrated editable field flow with actual portrait on the right only for the measured single-page case; retain original photo coordinates and all validation. Mirror fixture 33/51 → 51/51 Web/Writer (all three pairs 51/51), same 3/3/3 pages. Both Citrus canonical compact and contact cases 51/51 in each pair and same pages, 61 unit tests. No change for standard non-mirrored data. Custom margins remain separate.

## Citrus Classic custom margins
Measured one-page single-line Citrus field flow now also handles explicit CV margins, preserving the measured identity top when applying the physical page margin witness and subtracting the actual wrap rail from the native detail indentation. Visible contact masthead, gradient artwork, footer and native body match the browser; all fields editable. Same exact custom-margin dossier 32/51 → 50/51 Web/Writer, 51/51 Web/PDF and PDF/Writer, 3/3/3 pages. Remaining Web/Writer miss is the letter subject (2.174 mm, unchanged; CV anchors all pass). Visual side-by-side confirms artwork and body layout corrected. Candidate normal Citrus compact/contact and mirrored photo each 51/51 all three pairs. No changes to templates other than Citrus with measured explicit CV margins.

## All 38 mirrored-portrait dossiers
The existing measured one-page editable Classic body/portrait calibration now follows either contact rail; selected template-specific grids and opening rhythms preserve native text, the real photo border, and the measured page geometry. Brief's mirrored left portrait retains its native contact rail. No changes to Web/PDF layout, user settings or the scorer.

Fresh final build: all 38/38 mirrored-portrait dossiers exported successfully with identical page counts; Web/PDF 1938/1938 (100%), Web/Writer and PDF/Writer each 1934/1938 (99.79%). Only MonoLuxe internship label (2.124mm) and Terracotta contact rail (three anchors, 3.05–3.40mm) remain above 2mm. The separate standard regression, all 76 actual compact/contact exports on the same build, matches 76/76 page counts, Web/PDF 3876/3876 (100%), Web/Writer and PDF/Writer 3875/3876 each (99.97%). No unresolved anchors or export errors. Tested in LibreOffice Writer, not Microsoft Word. Explicit custom margins remain a separate stress matrix, not included in these metrics.
