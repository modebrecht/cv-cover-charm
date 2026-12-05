# CV PDF/DOCX visual matrix

The 60 fixtures are distinct from the 20- and 40-case pagination matrices:
39 current templates, then seven each for the one-page, two-page and automatic
controls. Fixtures include application photos, a mirrored sidebar, custom
rubrics, Masonry, and longer practice descriptions.

Run the real downloads through Playwright and render each native DOCX with the
Writer adapter. Use `CV_QA_LO_KIT` with the LibreOfficeKit executable described
in `tests/qa/docx-writer.ts`:

```sh
CV_QA_LO_KIT=/path/to/lo-kit bunx playwright test -c tests/qa/playwright.cv-visual-parity.config.ts
python scripts/cv-docx-visual-parity.py test-results/cv-visual /tmp/cv-visual.json
```

The browser run verifies a real PDF download and native editable DOCX, not
visual acceptance. The second command checks all 60 include corresponding
pages, matching text anchors within 2 mm, and at least 99% matching pixel area
on every page after light antialias smoothing. It exits nonzero when any case
misses the visual gate. The report also lists unintended month/year splits when
the full date was on one line in the browser PDF. Keep the same fonts and Writer build when comparing two
runs. The DOCX requests Trebuchet MS; rendered substitutes on a host without
that font do not establish Microsoft Word Desktop fidelity.
