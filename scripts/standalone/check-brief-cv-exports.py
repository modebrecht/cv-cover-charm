"""Check Classic Brief content, page counts and paper paint in browser and Writer."""
import sys
import fitz

prefix, writer_path, expected = sys.argv[1:]
expected = int(expected)
scale = 25.4 / 72
with fitz.open(prefix + "-print.pdf") as web, fitz.open(prefix + ".pdf") as pdf, fitz.open(writer_path) as docx:
    assert len(web) == len(pdf) == len(docx) == expected
    # Browser print: cover, CV, letter. Downloads: cover, letter, CV.
    web_cv = list(web)[1:-1]
    pdf_cv = list(pdf)[2:]
    docx_cv = list(docx)[2:]
    for pages in (web_cv, docx_cv):
        text = "".join("".join(page.get_text().split()) for page in pages).casefold()
        for term in ("brief lebenslauf test", "14.03.2010", "schulbildung", "referenzen", "klassenlehrer"):
            assert term.replace(" ", "") in text, term
        if expected == 4:
            for i in range(1, 15):
                assert sum(len(page.search_for(f"Praxisstation {i:02}")) for page in pages) == 1, i
    for ref, raster, writer in zip(web_cv, pdf_cv, docx_cv):
        renders = [page.get_pixmap() for page in (ref, raster, writer)]
        for x, y in ((10, 4), (190, 4), (180, 49), (180, 280), (10, 295)):
            a, b, c = [img.pixel(round(x/scale), round(y/scale)) for img in renders]
            assert max(abs(left-right) for actual in (b,c) for left,right in zip(a,actual)) <= 8, (x,y,a,b,c)
    print(f"{expected} pages in all three, with retained editable CV content and matching paper colours.")
