"""Compare the Brief cover in the standalone browser print and Writer's DOCX rendering."""
import argparse
import math
import fitz

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("browser_print")
parser.add_argument("writer_pdf")
parser.add_argument("direct_pdf")
args=parser.parse_args()
anchors=("Brief Titelblatt Test","Lea Müller","Lehrbeginn August 2028","Dorfstrasse 12","Zeugnis")
with fitz.open(args.browser_print) as browser, fitz.open(args.writer_pdf) as writer, fitz.open(args.direct_pdf) as direct:
    assert len(browser)==len(writer)==len(direct)==3
    positions=[]
    for label in anchors:
        a,b=(page[0].search_for(label) for page in (browser,writer))
        assert len(a)==len(b)==1, label
        positions.append(math.hypot(a[0].x0-b[0].x0,a[0].y0-b[0].y0)*25.4/72)
        print(f"{label}: {positions[-1]:.2f} mm")
    assert all(delta <= 2 for delta in positions[1:]), positions
    print(f"{sum(delta <= 2 for delta in positions)}/{len(positions)} at 2 mm.")
