"""Test cho tools/episode.py: cổng duyệt, chặn khi chưa duyệt, dừng trước khi tốn credit.

    python3 -m unittest tools/test_episode.py
"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import episode  # noqa: E402

REAL = Path(__file__).resolve().parent.parent
SCRIPT = """# Test Episode

## Cold open

First line of narration. [1]

A blocked line. [CHƯA KIỂM CHỨNG: thiếu nguồn]

## Việc cần làm
"""
SOURCES = "| # | Mức | Dữ kiện |\n|---|---|---|\n| 1 | V | x |\n"


class Result:
    def __init__(self, code=0):
        self.returncode = code


class EpisodeTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        (self.root / "tools").mkdir()
        for f in ("tts_config.json", "pronunciations.json"):
            shutil.copy(REAL / "tools" / f, self.root / "tools" / f)
        self.ep = "09-test"
        d = self.root / "episodes" / self.ep
        d.mkdir(parents=True)
        (d / "sources.md").write_text(SOURCES, encoding="utf-8")
        (d / "script.md").write_text(SCRIPT, encoding="utf-8")
        self.calls = []

    def tearDown(self):
        shutil.rmtree(self.root)

    def runner(self, cmd, cwd=None):
        self.calls.append(cmd)
        return Result(0)

    def test_review_comes_before_script_gate(self):
        nxt = episode.next_step(episode.steps(self.ep, self.root, with_audio=False))
        self.assertTrue(nxt["name"].startswith("5 "))
        script = episode.paths(self.ep, self.root)["script"]
        script.write_text(SCRIPT + "\n## Nhật ký sửa\n- fact-checker: ...\n", encoding="utf-8")
        nxt = episode.next_step(episode.steps(self.ep, self.root, with_audio=False))
        self.assertEqual(nxt.get("gate"), "script")

    def test_counts_spoken_flags_only(self):
        self.assertEqual(episode.spoken_flags(episode.paths(self.ep, self.root)["script"]), 1)

    def test_build_blocked_without_script_gate(self):
        code = episode.cmd_build(self.ep, root=self.root, runner=self.runner)
        self.assertEqual(code, 3)
        self.assertEqual(self.calls, [])

    def test_build_stops_before_spending_credit(self):
        episode.cmd_approve(self.ep, "script", root=self.root, today="2026-12-01")
        code = episode.cmd_build(self.ep, root=self.root, runner=self.runner)
        self.assertEqual(code, 4)
        self.assertEqual(self.calls, [], "không được gọi tts.py khi thiếu --yes-tts")

    def test_build_with_yes_runs_tts_then_narration(self):
        episode.cmd_approve(self.ep, "script", root=self.root, today="2026-12-01")
        episode.cmd_build(self.ep, yes_tts=True, root=self.root, runner=self.runner)
        names = [Path(c[1]).name if len(c) > 1 else c[0] for c in self.calls]
        self.assertEqual(names[:3], ["tts.py", "narration.py", "subtitles.py"])
        self.assertIn("--yes", self.calls[0])

    def test_later_gate_implies_earlier(self):
        episode.cmd_approve(self.ep, "draft", root=self.root, today="2026-12-01")
        st = {s.get("gate"): s for s in episode.steps(self.ep, self.root, with_audio=False) if s.get("gate")}
        self.assertTrue(st["script"]["done"])
        self.assertTrue(st["angle"]["done"])

    def test_approve_rejects_unknown_gate(self):
        self.assertEqual(episode.cmd_approve(self.ep, "publish", root=self.root), 2)

    def test_approve_writes_state(self):
        episode.cmd_approve(self.ep, "script", note="ok", root=self.root, today="2026-12-01")
        state = json.loads((self.root / "episodes" / self.ep / "state.json").read_text(encoding="utf-8"))
        self.assertEqual(state["gates"]["script"], {"date": "2026-12-01", "note": "ok"})


if __name__ == "__main__":
    unittest.main()
