"""Test cho tools/video_analysis.py (không gọi mạng: dùng fetch giả)."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import video_analysis as va  # noqa: E402

VID = "jS-g2JjQSJ4"


class ParseVideoIdTest(unittest.TestCase):
    def test_forms(self):
        for s in [VID, f"https://www.youtube.com/watch?v={VID}", f"https://www.youtube.com/watch?v={VID}&t=42s",
                  f"youtube.com/watch?feature=share&v={VID}", f"https://m.youtube.com/watch?v={VID}",
                  f"https://youtu.be/{VID}", f"https://youtu.be/{VID}?si=abc", f"https://www.youtube.com/shorts/{VID}",
                  f"https://www.youtube.com/embed/{VID}?start=3", f"https://www.youtube.com/live/{VID}", f"  {VID}  ",
                  f"https://music.youtube.com/watch?v={VID}", f"https://www.youtube-nocookie.com/embed/{VID}"]:
            self.assertEqual(va.parse_video_id(s), VID, s)

    def test_junk(self):
        for s in ["", "hello", "https://example.com/watch?v=" + VID, "https://www.youtube.com/@RealTimeHistory",
                  "https://www.youtube.com/watch?v=short", "https://youtu.be/", "https://www.youtube.com/playlist?list=PL123",
                  "jS-g2JjQSJ4x", "http://[::1",
                  f"https://youtube.com.evil.example/watch?v={VID}", f"https://notyoutube.com/watch?v={VID}",
                  f"https://notyoutu.be/{VID}"]:
            self.assertIsNone(va.parse_video_id(s), s)

    def test_parse_inputs_dedup_and_limit(self):
        ids = [f"{i:011d}" for i in range(12)]
        got, bad, dropped = va.parse_inputs([ids[0], f"https://youtu.be/{ids[0]}", "rác", ""] + ids[1:])
        self.assertEqual(got, ids[:10])
        self.assertEqual(bad, ["rác"])
        self.assertEqual(dropped, ids[10:])


SPEC = ("https://i.ytimg.com/sb/X/storyboard3_L$L/$N.jpg?sqp=abc"
        "|48#27#100#10#10#0#default#rs$AAA"
        "|80#45#184#10#10#10000#M$M#rs$BBB"
        "|160#90#184#5#5#10000#M$M#rs$CCC"
        "|320#180#184#3#3#10000#M$M#rs$DDD")


class StoryboardTest(unittest.TestCase):
    def test_picks_level_near_width(self):
        sb = va.storyboard_urls(SPEC, 1840)
        self.assertEqual((sb["level"], sb["w"], sb["h"], sb["cols"], sb["rows"]), (2, 160, 90, 5, 5))
        self.assertEqual(sb["interval"], 10.0)
        self.assertEqual(len(sb["urls"]), 8)  # 184 khung / 25 mỗi tấm
        self.assertEqual(sb["urls"][0], "https://i.ytimg.com/sb/X/storyboard3_L2/M0.jpg?sqp=abc&sigh=rs$CCC")
        self.assertTrue(sb["urls"][7].startswith("https://i.ytimg.com/sb/X/storyboard3_L2/M7.jpg"))

    def test_other_width_and_empty(self):
        self.assertEqual(va.storyboard_urls(SPEC, 1840, prefer_width=80)["level"], 1)
        self.assertIsNone(va.storyboard_urls("", 100))
        self.assertIsNone(va.storyboard_urls("https://x/$L/$N.jpg|48#27#100#10#10#0#default#rs$A", 100))

    def test_interval_fallback(self):
        sb = va.storyboard_urls("https://x/L$L/$N.jpg|80#45#50#10#10#0#M$M#rs$A", 500)
        self.assertEqual(sb["interval"], 10.0)

    def test_unknown_interval_is_not_guessed(self):
        sb = va.storyboard_urls("https://x/L$L/$N.jpg|80#45#50#10#10#0#M$M#rs$A", 0)  # livestream: thời lượng 0
        self.assertEqual(sb["interval"], 0)
        res, why = va.pacing(sb, lambda u: self.fail("không được tải ảnh"))
        self.assertIsNone(res)
        self.assertIn("khoảng cách", why)

    def test_pacing_on_fake_sprites(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("cần Pillow")
        import io
        sb = va.storyboard_urls("https://x/L$L/$N.jpg?a=1|20#10#8#2#2#10000#M$M#rs$A", 80)

        def sheet(colors):
            im = Image.new("L", (40, 20))
            for k, col in enumerate(colors):
                im.paste(col, ((k % 2) * 20, (k // 2) * 10, (k % 2 + 1) * 20, (k // 2 + 1) * 10))
            buf = io.BytesIO()
            im.save(buf, "PNG")
            return buf.getvalue()

        pages = {"M0": sheet([0, 0, 200, 200]), "M1": sheet([0, 0, 0, 200])}
        res, why = va.pacing(sb, lambda u: pages[u.split("/")[-1].split(".")[0]])
        self.assertEqual(why, "")
        self.assertEqual(res["frames"], 8)
        self.assertEqual(res["changed_share"], round(3 / 7, 3))  # đổi ở 2→3, 4→5, 7→8

        def broken(u):
            raise OSError("chặn")
        res, why = va.pacing(sb, broken)
        self.assertIsNone(res)
        self.assertIn("storyboard", why)


def pr_with_tracks(*tracks):
    return {"captions": {"playerCaptionsTracklistRenderer": {"captionTracks": list(tracks)}}}


JSON3 = {"events": [
    {"tStartMs": 0, "segs": [{"utf8": "Why did the"}, {"utf8": " war end?"}]},
    {"tStartMs": 1500},
    {"tStartMs": 12000, "segs": [{"utf8": "\n"}]},
    {"tStartMs": 29000, "segs": [{"utf8": "Nobody\nagreed."}]},
    {"tStartMs": 45000, "segs": [{"utf8": "Then came Paris."}]},
    {"tStartMs": 90000, "segs": [{"utf8": "The end?"}]},
]}


class TranscriptTest(unittest.TestCase):
    def test_prefers_english_manual(self):
        asked = []

        def fetch(url):
            asked.append(url)
            return json.dumps(JSON3).encode()
        pr = pr_with_tracks({"baseUrl": "https://x/de", "languageCode": "de"},
                            {"baseUrl": "https://x/en-asr", "languageCode": "en", "kind": "asr"},
                            {"baseUrl": "https://x/en", "languageCode": "en-GB"})
        tx, why = va.transcript(pr, fetch)
        self.assertEqual(why, "")
        self.assertEqual(asked, ["https://x/en&fmt=json3"])
        self.assertFalse(tx["auto"])
        self.assertEqual([l["t"] for l in tx["lines"]], [0.0, 29.0, 45.0, 90.0])
        self.assertEqual(tx["lines"][1]["text"], "Nobody agreed.")
        st = va.transcript_stats(tx, 120)
        self.assertEqual(st["hook_30s"], "Why did the war end? Nobody agreed.")
        self.assertEqual(st["words"], 12)
        self.assertEqual(st["wpm"], 6)
        self.assertEqual(st["questions_first_min"], 1)

    def test_none_with_reason(self):
        tx, why = va.transcript({}, lambda u: b"")
        self.assertIsNone(tx)
        self.assertTrue(why)
        tx, why = va.transcript({"captions": {}}, lambda u: b"")
        self.assertIsNone(tx)
        self.assertIn("phụ đề", why)
        pr = pr_with_tracks({"baseUrl": "https://x/en", "languageCode": "en", "kind": "asr"})
        tx, why = va.transcript(pr, lambda u: b"")
        self.assertIsNone(tx)
        self.assertIn("rỗng", why)
        tx, why = va.transcript(pr, lambda u: b"<html>")
        self.assertIsNone(tx)

        def boom(u):
            raise OSError("403")
        tx, why = va.transcript(pr, boom)
        self.assertIsNone(tx)
        self.assertIn("OSError", why)

    def test_player_response(self):
        html = '<script>var ytInitialPlayerResponse = {"a": {"b": "};"}, "c": 1};var meta = 2;</script>'
        self.assertEqual(va.player_response(html), {"a": {"b": "};"}, "c": 1})
        self.assertEqual(va.player_response("<html></html>"), {})


class ChaptersTest(unittest.TestCase):
    def test_chapters(self):
        desc = "Intro text\n00:00 Intro\n00:29 - Saddam Hussein\n(3:49) Invasion of Kuwait\n1:02:03 The end\nSources: 1:30 in book"
        ch = va.chapters_from(desc)
        self.assertEqual([c["t"] for c in ch], ["00:00", "00:29", "3:49", "1:02:03"])
        self.assertEqual([c["s"] for c in ch], [0, 29, 229, 3723])
        self.assertEqual(ch[1]["title"], "Saddam Hussein")

    def test_stray_timestamps_and_minimum(self):
        desc = "0:00 Intro\n4:10 War\n9:00 End\n\nPremiere notes:\n2:00 Bonus clip\n12:30 PM live chat"
        self.assertEqual([c["t"] for c in va.chapters_from(desc)], ["0:00", "4:10", "9:00"])
        self.assertEqual(va.chapters_from("0:00 Intro\n5:00 End"), [])  # YouTube cần ít nhất 3 chương

    def test_needs_zero_start(self):
        self.assertEqual(va.chapters_from("1:00 Not a chapter list\n2:00 Second"), [])
        self.assertEqual(va.chapters_from(""), [])


class EstimateTest(unittest.TestCase):
    def test_units(self):
        self.assertEqual(va.estimate_units(0, 0), 0)
        self.assertEqual(va.estimate_units(1, 1), 4)
        self.assertEqual(va.estimate_units(2, 2), 7)
        self.assertEqual(va.estimate_units(10, 3), 10)


class AnalyseTest(unittest.TestCase):
    """Cả quy trình với API và trang giả: lời thoại bị chặn không làm hỏng phần còn lại."""

    def test_end_to_end_offline(self):
        def api(endpoint, params):
            if endpoint == "videos" and params["id"] == VID:
                return {"items": [{"id": VID, "snippet": {"title": "The ENTIRE War in 17 Minutes", "channelTitle": "C",
                                                          "channelId": "UC1", "publishedAt": "2026-01-01T00:00:00Z",
                                                          "description": "0:00 Start\n1:00 Next\n2:00 End", "tags": ["war"]},
                                   "statistics": {"viewCount": "4000"}, "contentDetails": {"duration": "PT17M2S"}}]}
            if endpoint == "channels":
                return {"items": [{"contentDetails": {"relatedPlaylists": {"uploads": "UU1"}},
                                   "statistics": {"subscriberCount": "900"}}]}
            if endpoint == "playlistItems":
                return {"items": [{"contentDetails": {"videoId": f"v{i}"}} for i in range(5)]}
            if endpoint == "videos":
                return {"items": [{"id": f"v{i}", "snippet": {"title": "t", "publishedAt": "2025-01-01T00:00:00Z"},
                                   "statistics": {"viewCount": str(1000 * (i + 1))},
                                   "contentDetails": {"duration": "PT10M"}} for i in range(5)]}
            raise AssertionError(endpoint)

        page = ('var ytInitialPlayerResponse = {"playabilityStatus": {"status": "OK"}, "captions": '
                '{"playerCaptionsTracklistRenderer": {"captionTracks": [{"baseUrl": "https://x/en", "languageCode": "en"}]}}};'
                'var x = 1;').encode()

        def pages(url):
            return page if "watch" in url else b""

        import datetime as dt
        q = va.c.Quota()
        res = va.analyse([VID, "rác"], "k", dt.date(2026, 11, 30), fetch=api, page_fetch=pages,
                         want_ocr=False, quota=q, save=False, pkg=None)
        self.assertEqual(res["quota_used"], 4)
        self.assertEqual(res["invalid"], ["rác"])
        v = res["videos"][0]
        self.assertEqual(v["channel_median"], 3000)
        self.assertEqual(v["multiple"], 1.33)
        self.assertEqual(len(v["chapters"]), 3)
        self.assertNotIn("vs_hot_patterns", v)  # không đọc file research/ của máy đang chạy
        self.assertIsNone(v["transcript"])
        self.assertIn("rỗng", v["transcript_note"])
        self.assertIsNone(v["pacing"])
        self.assertIn("storyboard", v["pacing_note"])

        # Lỗi API ở một kênh chỉ làm video đó mất hệ số, không làm hỏng cả lô.
        def api_channel_broken(endpoint, params):
            if endpoint == "playlistItems":
                raise SystemExit("Lỗi API 404 ở playlistItems: playlistNotFound")
            return api(endpoint, params)
        res = va.analyse([VID], "k", dt.date(2026, 11, 30), fetch=api_channel_broken, page_fetch=pages,
                         want_ocr=False, want_pacing=False, want_transcript=False, save=False, pkg=None)
        v = res["videos"][0]
        self.assertIsNone(v["multiple"])
        self.assertIn("playlistNotFound", v["baseline_note"])


if __name__ == "__main__":
    unittest.main()
