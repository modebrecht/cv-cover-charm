"""Regression tests for the measured CV text anchors."""
import importlib.util
from pathlib import Path
import unittest

import fitz

path = Path(__file__).with_name("cv-docx-visual-parity.py")
spec = importlib.util.spec_from_file_location("cv_visual_parity", path)
parity = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parity)


class AnchorIndexTest(unittest.TestCase):
    def test_merged_year_does_not_move_title_anchor(self):
        with fitz.open() as document:
            page = document.new_page()
            page.insert_text((20, 20), "2026Einblick: Möbelatelier")
            self.assertEqual(len(page.get_text("words")), 2)
            index = parity.anchor_index(page)
            date_x, date_y = parity.locate(index, "2026")
            title_x, title_y = parity.locate(index, "Einblick: Möbelatelier")
            self.assertAlmostEqual(title_x - date_x, fitz.get_text_length("2026"), places=4)
            self.assertAlmostEqual(title_y, date_y)
            self.assertIsNone(parity.locate(index, "Praxistag"))

    def test_nbsp_compatibility_chars_and_combining_marks_keep_their_anchor(self):
        class Page:
            def get_text(self, *_args, **_kwargs):
                glyphs = [
                    {"c": c, "bbox": (7 + i, 20, 8 + i, 30)}
                    for i, c in enumerate("2026\xa0A\u0308u\u00adsseres Quali\ufb01kationsblatt")
                ]
                return {"blocks": [{"lines": [{"spans": [{"chars": glyphs}]}]}]}

        index = parity.anchor_index(Page())
        self.assertEqual(parity.locate(index, "Äusseres Qualifikationsblatt"), (12, 20))


if __name__ == "__main__":
    unittest.main()
