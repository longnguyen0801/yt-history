"""Test cho competitors.py bằng dữ liệu giả (không gọi API thật).

Chạy: python3 -m unittest tools/test_competitors.py
"""
import datetime as dt
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import competitors as c  # noqa: E402

TODAY = dt.date(2026, 11, 30)


def day(n_ago: int) -> str:
    return (dt.datetime(2026, 11, 30) - dt.timedelta(days=n_ago)).strftime("%Y-%m-%dT00:00:00Z")


# Kênh giả: 8 video dài (một video nổi gấp 5), 4 Shorts, 1 video mới đăng 2 ngày.
FAKE_VIDEOS = [
    ("v1", "Why Did Rome Fall?", "PT15M", 100_000, 30),
    ("v2", "The Treaty Nobody Read", "PT12M30S", 120_000, 40),
    ("v3", "Battle of X", "PT20M", 80_000, 50),
    ("v4", "How Vietnam Out-Negotiated America", "PT14M", 500_000, 60),
    ("v5", "Siege of Y", "PT18M", 90_000, 70),
    ("v6", "Empire Z Explained", "PT16M", 110_000, 80),
    ("v7", "The Long War", "PT1H2M", 100_000, 90),
    ("v8", "Old Kingdoms", "PT11M", 95_000, 100),
    ("s1", "Fact 1", "PT45S", 20_000, 30),
    ("s2", "Fact 2", "PT58S", 25_000, 31),
    ("s3", "Fact 3", "PT2M10S", 22_000, 32),
    ("s4", "Fact 4", "PT30S", 200_000, 33),
    ("new", "Brand New Video", "PT13M", 5_000, 2),
]


def fake_fetch(endpoint, params):
    if endpoint == "search":
        # Hai kênh: một kênh nhỏ có video lớn (bứt phá), một kênh lớn video vừa; một kênh đã có trong danh sách
        return {"items": [{"id": {"videoId": "v4"}, "snippet": {"channelId": "UCsmall"}},
                          {"id": {"videoId": "v2"}, "snippet": {"channelId": "UCbig"}},
                          {"id": {"videoId": "v1"}, "snippet": {"channelId": "UCknown"}}]}
    if endpoint == "channels" and "id" in params:
        meta = {"UCsmall": ("Small Rising", "@smallrising", "20000"), "UCbig": ("Big Old", "@bigold", "5000000"),
                "UCknown": ("Known", "@KnownChannel", "100000")}
        return {"items": [{"id": cid, "snippet": {"title": meta[cid][0], "customUrl": meta[cid][1]},
                           "statistics": {"subscriberCount": meta[cid][2]},
                           "contentDetails": {"relatedPlaylists": {"uploads": "UU1"}}}
                          for cid in params["id"].split(",")]}
    if endpoint == "channels":
        if params["forHandle"] == "@missing":
            return {"items": []}
        return {"items": [{"id": "UC1", "snippet": {"title": "Fake History"},
                           "contentDetails": {"relatedPlaylists": {"uploads": "UU1"}},
                           "statistics": {"subscriberCount": "1000"}}]}
    if endpoint == "playlistItems":
        return {"items": [{"contentDetails": {"videoId": v[0]}} for v in FAKE_VIDEOS]}
    if endpoint == "videos":
        wanted = params["id"].split(",")
        return {"items": [
            {"id": vid, "snippet": {"title": t, "publishedAt": day(age)},
             "contentDetails": {"duration": dur},
             "statistics": {"viewCount": str(views), "likeCount": "10", "commentCount": "2"}}
            for vid, t, dur, views, age in FAKE_VIDEOS if vid in wanted]}
    raise AssertionError(endpoint)


class TestCompetitors(unittest.TestCase):
    def test_parse_duration(self):
        self.assertEqual(c.parse_duration("PT1H2M3S"), 3723)
        self.assertEqual(c.parse_duration("PT45S"), 45)
        self.assertEqual(c.parse_duration("P1DT1S"), 86401)
        self.assertEqual(c.parse_duration(""), 0)

    def test_run_scores_long_and_short_separately(self):
        rows, skipped, used, chans = c.run(["fake", "missing"], 50, "k", TODAY, fetch=fake_fetch)
        self.assertEqual(skipped, ["missing"])
        by = {r["id"]: r for r in rows}
        # Trung vị video dài (8 video >= 7 ngày): 100_000 -> v4 gấp 5
        self.assertEqual(by["v4"]["median"], 100_000)
        self.assertEqual(by["v4"]["multiple"], 5.0)
        # Shorts tính riêng: trung vị 23_500 -> s4 gấp ~8.5
        self.assertEqual(by["s4"]["kind"], "short")
        self.assertEqual(by["s3"]["kind"], "short")  # 2:10 vẫn là Short (<= 3 phút)
        self.assertAlmostEqual(by["s4"]["multiple"], round(200_000 / 23_500, 2))
        # Video mới không làm lệch trung vị nhưng vẫn có điểm
        self.assertEqual(by["new"]["age_days"], 2)
        # Hạn mức: kênh 1 (channels+playlist+videos) + kênh 2 (channels) = 4
        self.assertEqual(used, 4)
        # Hoạt động: video mới nhất 2 ngày, 13 video trong 90 ngày -> active
        self.assertEqual(chans[0]["status"], "active")
        self.assertEqual(chans[0]["last_upload_days"], 2)

    def test_outputs(self):
        rows, skipped, used, chans = c.run(["fake"], 50, "k", TODAY, fetch=fake_fetch)
        with tempfile.TemporaryDirectory() as d:
            csv_path, md_path = c.write_outputs(rows, Path(d), TODAY, 1.8, ["vietnam"], used, skipped, chans)
            md = md_path.read_text(encoding="utf-8")
            self.assertIn("How Vietnam Out-Negotiated America", md)
            self.assertIn("5.0x", md)
            self.assertIn("Mức hoạt động của kênh", md)
            # Lọc tuổi 50 ngày: v4 (60 ngày tuổi) không còn trong bảng top
            _, md2 = c.write_outputs(rows, Path(d), TODAY, 1.8, [], used, skipped, chans, max_age=50)
            self.assertNotIn("How Vietnam Out-Negotiated America](", md2.read_text(encoding="utf-8"))
            self.assertNotIn("Brand New Video](", md.split("## Đặc điểm")[0])  # dưới 7 ngày không vào bảng top
            lines = csv_path.read_text(encoding="utf-8").splitlines()
            self.assertEqual(len(lines), 1 + len(FAKE_VIDEOS))
            self.assertIn("Fact 4", lines[1])  # xếp hạng: Short gấp ~8.5 đứng đầu

    def test_activity_status(self):
        mk = lambda ages: [{"age_days": a, "kind": "long", "views": 1000} for a in ages]
        self.assertEqual(c.channel_activity(mk([5, 20, 40]))["status"], "active")
        self.assertEqual(c.channel_activity(mk([45, 80]))["status"], "slow")       # còn đăng nhưng > 30 ngày
        self.assertEqual(c.channel_activity(mk([10]))["status"], "slow")           # chỉ 1 video/90 ngày
        self.assertEqual(c.channel_activity(mk([120, 400]))["status"], "inactive")
        self.assertEqual(c.channel_activity([])["status"], "inactive")

    def test_discover(self):
        cands, used = c.discover(["vietnam history"], 90, "k", TODAY, fetch=fake_fetch,
                                 min_views=50_000, exclude={"KnownChannel"}, min_median=0)
        names = [e["channel"] for e in cands]
        self.assertNotIn("Known", names)                      # kênh đã theo dõi bị loại
        self.assertEqual(names[0], "Small Rising")            # kênh nhỏ có video 500K đứng đầu
        self.assertEqual(cands[0]["breakout"], 25.0)          # 500K / 20K
        self.assertEqual(cands[0]["handle"], "smallrising")
        self.assertEqual(cands[0]["status"], "active")
        self.assertEqual(cands[0]["consistency"], 5.0)        # trung vị video dài 100K / 20K
        # Lọc trung vị: ngưỡng cao hơn mọi kênh -> không còn kênh nào
        none, _ = c.discover(["vietnam history"], 90, "k", TODAY, fetch=fake_fetch, min_median=10**9)
        self.assertEqual(none, [])
        # Ngưỡng đăng ký tối đa 50K: kênh 5 triệu bị loại
        small, _ = c.discover(["vietnam history"], 90, "k", TODAY, fetch=fake_fetch, min_median=0, max_subs=50_000)
        self.assertNotIn("Big Old", [e["channel"] for e in small])
        self.assertEqual(used, 100 + 1 + 1 + 2 * len(cands))  # search + videos + channels + 2 mỗi kênh
        with tempfile.TemporaryDirectory() as d:
            p = c.write_discover(cands, Path(d), TODAY, 90, ["vietnam history"], used)
            self.assertIn("Small Rising (@smallrising)", p.read_text(encoding="utf-8"))

    def test_estimate(self):
        self.assertEqual(c.estimate(16, 50), 16 * 3)
        self.assertEqual(c.estimate(2, 120), 2 * (1 + 3 + 3))


if __name__ == "__main__":
    unittest.main()
