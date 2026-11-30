"""Test cho tools/title_patterns.py (không gọi mạng, không cần swift)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import title_patterns as tp  # noqa: E402


def row(title, multiple, i=0):
    return {"id": f"v{i}", "channel": "C", "title": title, "kind": "long", "multiple": multiple, "views": 1000}


ROWS = [row("The ENTIRE History of Korea in 1950", 5, 1), row("The Fall of Berlin 1945 Explained", 3, 2),
        row("The ENTIRE History of Rome", 2.5, 3), row("Why did Rome fall?", 0.8, 4),
        row("Why is Korea divided?", 1.0, 5), row("How Berlin was split", 0.9, 6),
        row("A short video about trade", 1.1, 7)]


class TitlePatternsTest(unittest.TestCase):
    def test_split_and_features(self):
        hot, rest = tp.split_rows(ROWS)
        self.assertEqual(len(hot), 3)
        feats = {f["key"]: f for f in tp.feature_table(hot, rest)}
        self.assertEqual(feats["starts_the"]["hot_share"], 1.0)
        self.assertEqual(feats["starts_why_how"]["hot_share"], 0.0)
        self.assertGreater(feats["year"]["lift"], 1)

    def test_distinctive_terms(self):
        hot, rest = tp.split_rows(ROWS)
        terms = [t["term"] for t in tp.distinctive_terms(hot, rest, min_hot=2)]
        self.assertIn("entire history", terms)

    def test_check_pair_flags_repeat_and_missing(self):
        res = tp.analyse(ROWS * 3, {})
        notes = " ".join(tp.check_pair("Why Rome Fell", "ROME", res))
        self.assertIn("lặp từ", notes)

    def test_thumb_stats(self):
        s = tp.thumb_text_stats(["HE SAID NO", "", "WW2 IN 13 MINUTES"])
        self.assertAlmostEqual(s["has_text"], 2 / 3, places=3)
        self.assertEqual(s["has_number"], round(1 / 3, 3))


if __name__ == "__main__":
    unittest.main()
