# Experiment: PDF-Beilagen und Bewerbungsstatus

Branch `standalone-pdf-beilagen`, based on the released Standalone commit `968d2fe99e1ec4946ffdc9788b020e3374190ee2`. No deployment of this branch to existing GitHub Pages, no changes to main/dev/render/standalone-php.

## PDF attachments

In the existing Gesamtdossier PDF download, expand “PDF-Dateien anhängen (optional)”, choose multiple PDF files (local file picker or desktop drop), and reorder with arrow buttons or dragging. The app previews names and page counts and rejects corrupt/password-protected files with actionable messages. Original dossier pages remain first, followed by attachment pages in the chosen order. Only the full-dossier PDF download includes attachments. Printing explicitly says “Drucken ohne Beilagen”; single-document PDF and DOCX downloads remain unchanged. PDFs are stored once in a separate IndexedDB attachment collection for this app path/browser, shared by all dossiers. Metadata is separate from binary blobs, so opening the collection does not load all files. All saved files start checked at each new export. Unchecking omits the file from this download without deleting it. Removal from the collection is explicit and confirmed; the original PDF on disk is not affected. Order persists. No files are uploaded or included unexpectedly in dossier JSON/ZIP backups. If persistent browser storage is unavailable, the app explicitly notes its temporary tab-only fallback. Dynamic XFA forms should first be printed as ordinary PDF; digital signatures are not preserved as valid signatures in the merged PDF (retain originals).

The build bundles pinned `pdf-lib@1.17.1` into the independent, lazy-loaded browser module `pdf-merge.mjs`. No server or external runtime CDN. Build as static files; the experimental GitHub Actions workflow uploads a ZIP-like build artifact only, not a Pages deployment.

## Application status

“Meine Dossiers” shows a compact, read-only status badge and the active/last-edited date and time. The accessible pencil button opens the per-row edit controls (rename, copy, delete and status); the other cards stay compact. The coloured dropdown offers: Entwurf, Versendet, Warte auf Antwort, Einladung, Zusage, Absage or a custom label. Status is an optional root dossier property, persisted transactionally and retained on editing, reload, JSON/ZIP backup and import. Copies start as Entwurf. Status changes do not add document-history entries or change document rendering.

## Reproduce

Install build tooling in a separate local Node directory (esbuild 0.28.2, jspdf 4.2.1, html2canvas-pro 2.6.9 and pdf-lib 1.17.1); set NODE_PATH and ESBUILD_BIN, then run:

```sh
node --test tests/standalone/*.test.mjs
node scripts/standalone/package-static.mjs /tmp/cvcc-attachments
python -m http.server 8000 --directory /tmp/cvcc-attachments
# With Playwright/Chromium installed:
node scripts/standalone/test-pdf-attachments.mjs http://127.0.0.1:8000/ /tmp/attachments-proof
node scripts/standalone/test-application-status.mjs http://127.0.0.1:8000/ /tmp/status-proof
```

Tests include mobile/desktop actual browser downloads: three dossier pages plus three attachment pages, original page dimensions and text retained, attachment page sizes and rotations preserved, correct ordering, rejected corrupt file, remove and re-add, scope and format isolation, no external requests. Reload and a second dossier automatically reuse the same collection; unchecked files are excluded, all are selected by default on new downloads. A filled PDF form remains readable without dangling annotation references. Actual before/after PDFs were compared with PyMuPDF: first three pages have identical extracted text and pixel samples. Status test covers closed/read-only cards, pencil expand/collapse, individual dossiers, custom status, reload, active editor save, JSON and ZIP import into fresh browser, copying and history. Physical iPad untested; this branch is experimental.

## Premium UI pass

The attachment collection now retains its title while displaying the selection and page count separately. File selection is visible, action icons have larger hit areas, and destructive removal is distinct. The export actions remain visible at the bottom of the dialog while the attachment list scrolls. The dossier overview has a compact active indicator, consistent status pills, aligned editing controls and equal-width footer buttons. The redundant "Kein Upload" wording is removed; browser-only storage is unchanged.

A new browser regression test covers 320×640, 390×844, 768×1024 and 1280×850 in light and dark themes, including long file names, long dossier titles, a custom status, compact edit controls, checked files after reopening and the visible download button. All eight size/theme combinations passed locally. The original browser PDF attachment and application-status tests were repeated; the 70 standalone unit tests passed. The packaged PDF and DOCX render engines and all three authored document modules are byte-identical to the previous branch build.
