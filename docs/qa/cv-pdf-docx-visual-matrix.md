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

## Isolating the installed font

Use the same finished downloads and the same Writer build. Point Fontconfig at
a separately supplied, licensed font directory. Do not add font files to the
repository or make them part of the product. Verify the rendered PostScript
family with `pdffonts`; a Word font declaration alone cannot establish that
the requested face was used.

```sh
python scripts/cv-docx-writer-rerender.py test-results/cv-visual /tmp/cv-trebuchet \
  --engine "$CV_QA_LO_KIT" --fontconfig /path/to/isolated/fonts.conf \
  --require-font TrebuchetMS
python scripts/cv-docx-visual-parity.py /tmp/cv-trebuchet /tmp/cv-trebuchet.json
```

Internal diagnostic for `790747ce`: Writer was unchanged; all 60 native DOCX
files and all application PDFs were byte-identical between the two arms. The
second arm used the original Trebuchet MS 1.0 faces from Microsoft's historical
Core Fonts for the Web package. This is not a current Word Desktop run.

| Writer font | Mean page overlap | Cases at or below 2 mm | Same page count | Both visual gates met |
| --- | ---: | ---: | ---: | ---: |
| Noto Sans replacement | 86.82% | 2/60 | 60/60 | 0/60 |
| Trebuchet MS 1.0 | 88.68% | 18/60 | 60/60 | 0/60 |

Trebuchet improved area by more than 0.05 percentage points in 47 cases and
reduced it in 12. Neither arm lost any tracked text anchors or had unexpected
month/year splits. The result is a rendering diagnostic, not a reason to
change the font or either quality gate.

Glow #20 exposed one reproducible cause of a local position regression: the
same editable practice description wraps onto two lines in the application
PDF and Noto Writer but onto one line in Trebuchet Writer. A **temporary
diagnostic** native `atLeast` row height based on the two authored lines
reduced the Trebuchet maximum anchor offset from 7.55 to 2.42 mm and left the
fallback render unchanged (1.69 mm; one page in both arms). No new fixed line
breaks or raster text were involved. This experiment was not shipped in the
exporter.
