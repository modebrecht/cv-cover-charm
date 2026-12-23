"""Verify text search and document ordering without changing the raster score."""
import sys
from pathlib import Path
import fitz

prefix = Path(sys.argv[1])
for case in ("citrus", "cabin"):
    for mode in ("direct", "print"):
        with fitz.open(f"{prefix}-{case}-{mode}.pdf") as doc:
            assert 3 <= len(doc) <= 5, (case, mode, len(doc))
            if mode == "direct": count = len(doc)
            else: assert len(doc) == count, (case, "page-count mismatch")
            assert doc[1].search_for("Bewerbung als Informatikerin EFZ"), (case, mode, "letter")
            assert doc[1].search_for("Rückmeldung"), (case, mode, "umlaut")
            assert any(p.search_for("Französisch") for p in doc[2:]), (case, mode, "CV language")
            for i in range(1,15):
                term = f"Praxisstation {i:02}"
                assert sum(len(p.search_for(term)) for p in doc[2:]) == 1, (case, mode, term)
            assert doc[0].search_for("Informatikerin EFZ"), (case, mode, "cover")
            print(case, mode, len(doc), "pages, all 14 entries and umlauts searchable")
