"""Test cho tts.py bằng dữ liệu giả (không gọi ElevenLabs thật).

Chạy: python3 -m unittest tools/test_tts.py
"""
import base64
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tts  # noqa: E402

SCRIPT = """# Title
## Cold open (0:00–0:20)

{ON SCREEN: black.}

One prize. [3] [8]

## Part 1 · The man (0:20–2:30)

His name was Lê Đức Thọ. In English, roughly "Lay Dook Taw". [1]

The head was Xuân Thủy, "Swun Twee". [5]

> Ghi chú: không đọc dòng này.

A flagged line. [46] [CHƯA KIỂM CHỨNG: thiếu nguồn]

Bối cảnh chung. [N]

## Việc cần làm trước khi thu âm
Không đọc phần này.
"""

NAMES = {"Lê Đức Thọ": "Le Duc Tho", "Xuân Thủy": "Swun Twee", "Thọ": "Tho"}
CFG = {"voice_id": "V1", "voice_name": "Test", "model_id": "m1", "output_format": "mp3_44100_128",
       "voice_settings": {"stability": 0.5}}


class TestTTS(unittest.TestCase):
    def test_segments_skip_notes_flags_and_todo(self):
        segs, dropped = tts.spoken_segments(SCRIPT)
        texts = [s["text"] for s in segs]
        self.assertEqual(texts[0], "One prize.")
        self.assertNotIn("Ghi chú", " ".join(texts))
        self.assertNotIn("Không đọc phần này", " ".join(texts))
        self.assertEqual(dropped, ["A flagged line."])
        self.assertEqual(segs[1]["section"], "Part 1 · The man")
        self.assertTrue(all("[" not in t for t in texts))  # bỏ hết [n], [N]

    def test_include_flagged(self):
        segs, dropped = tts.spoken_segments(SCRIPT, include_flagged=True)
        self.assertIn("A flagged line.", [s["text"] for s in segs])
        self.assertEqual(dropped, [])

    def test_speech_text(self):
        self.assertEqual(tts.to_speech('His name was Lê Đức Thọ. In English, roughly "Lay Dook Taw".', NAMES),
                         "His name was Lay Dook Taw.")
        self.assertEqual(tts.to_speech('The head was Xuân Thủy, "Swun Twee".', NAMES), "The head was Swun Twee.")
        self.assertEqual(tts.to_speech("Thọ's title", NAMES), "Tho's title")
        self.assertEqual(tts.to_speech('on Côn Đảo, "Kon Dow", the prison island', {}), "on Kon Dow, the prison island")
        self.assertEqual(tts.to_speech('Nguyễn Văn Thiệu, "Nwen Van Tyew", had to go first', {}), "Nwen Van Tyew had to go first")
        self.assertEqual(tts.to_speech('the president, Nguyễn Văn Thiệu, "Nwen Van Tyew", had to go', {}), "the president, Nwen Van Tyew, had to go")
        self.assertEqual(tts.to_speech('from Hanoi to Sơn La, "Sun La", in the mountains', {}), "from Hanoi to Sun La in the mountains")
        self.assertEqual(tts.to_speech("Unknown Đặng Văn Ngữ", NAMES), "Unknown Dang Van Ngu")  # bỏ dấu khi chưa có trong từ điển
        # Tên tiếng Anh có ngoặc kép phía sau thì không bị đụng tới
        self.assertEqual(tts.to_speech('Kissinger, "we have been".', NAMES), 'Kissinger, "we have been".')

    def test_parse_range(self):
        self.assertEqual(tts.parse_range("1-3,5", 10), {1, 2, 3, 5})
        self.assertEqual(tts.parse_range(None, 3), {1, 2, 3})
        self.assertEqual(tts.parse_range("8-20", 10), {8, 9, 10})

    def test_run_caches_and_writes_manifest(self):
        calls = []

        def fake(body):
            calls.append(body)
            n = len(body["text"])
            return {"audio_base64": base64.b64encode(b"MP3").decode(),
                    "alignment": {"characters": list(body["text"]),
                                  "character_start_times_seconds": [i * 0.05 for i in range(n)],
                                  "character_end_times_seconds": [(i + 1) * 0.05 for i in range(n)]}}

        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            ep = root / "episodes" / "99-test"
            ep.mkdir(parents=True)
            (ep / "script.md").write_text(SCRIPT, encoding="utf-8")
            with mock.patch.object(tts, "ROOT", root):
                segs, dropped, used, outdir = tts.run(ep, CFG, NAMES, "k", {1, 2, 3, 4}, fetch=fake)
                self.assertEqual(len(calls), 4)
                self.assertEqual(calls[1]["previous_text"], "One prize.")    # nối mạch giữa các đoạn
                self.assertNotIn("previous_text", calls[0])
                man = json.loads((outdir / "manifest.json").read_text(encoding="utf-8"))
                self.assertEqual(len(man["segments"]), 4)
                self.assertAlmostEqual(man["segments"][0]["duration"], 0.5)  # 10 ký tự × 0.05 giây
                self.assertEqual(used, sum(len(s["speech"]) for s in segs))
                # Chạy lại: mọi đoạn đã có file, không gọi API nữa
                calls.clear()
                tts.run(ep, CFG, NAMES, "k", {1, 2, 3, 4}, fetch=fake)
                self.assertEqual(calls, [])
                # Sửa một đoạn: chỉ đoạn đó được đọc lại
                (ep / "script.md").write_text(SCRIPT.replace("One prize.", "One prize, two men."), encoding="utf-8")
                tts.run(ep, CFG, NAMES, "k", {1, 2, 3, 4}, fetch=fake)
                self.assertEqual([c["text"] for c in calls], ["One prize, two men."])



class QuoteAfterNameTest(unittest.TestCase):
    def test_quote_after_name_keeps_name(self):
        names = {"Lê Đức Thọ": "Lay Dook Taw"}
        src = 'It went jointly to Henry Kissinger and Lê Đức Thọ, "for jointly having negotiated a cease fire in Vietnam in 1973."'
        out = tts.to_speech(src, names)
        self.assertIn("Lay Dook Taw", out)
        self.assertIn("for jointly having negotiated", out)


class PronAfterPhraseTest(unittest.TestCase):
    def test_pron_after_phrase_not_repeated(self):
        names = {"Điện Biên Phủ": "Dee-en Bee-en Foo"}
        src = 'remembered as "Điện Biên Phủ in the air", "Dee-en Bee-en Foo", after the 1954 battle'
        out = tts.to_speech(src, names)
        self.assertEqual(out, 'remembered as "Dee-en Bee-en Foo in the air", after the 1954 battle')

if __name__ == "__main__":
    unittest.main()
