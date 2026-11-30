#!/usr/bin/env python3
"""Giao diện web cục bộ cho competitors.py.

Chạy:  python3 tools/competitors_web.py        rồi mở http://127.0.0.1:8765
Chỉ lắng nghe trên máy này (127.0.0.1). API key đọc từ .env, không bao giờ gửi ra trình duyệt.
Chỉ dùng thư viện chuẩn của Python.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import competitors as c
import title_patterns as pk  # noqa: E402
import video_analysis as va  # noqa: E402

ROOT = c.ROOT
WEB = Path(__file__).resolve().parent / "web"
CHANNELS = ROOT / "tools" / "channels.json"
RESEARCH = ROOT / "research"
HOST, PORT = "127.0.0.1", int(os.environ.get("PORT", "8765"))
HANDLE_RE = re.compile(r"^@?[A-Za-z0-9._-]{1,100}$")
REPORT_RE = re.compile(r"^(outliers|discover)-\d{4}-\d{2}-\d{2}(-demo)?\.json$")
DAILY_QUOTA = 10_000


def title_score(title: str, thumb: str) -> dict | None:
    """Điểm của skill yt-package (title.py), nếu có trong repo."""
    import importlib.util
    tp = ROOT / ".claude" / "skills" / "yt-package" / "title.py"
    if not tp.exists():
        return None
    spec = importlib.util.spec_from_file_location("yt_title", tp)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    r = mod.check(title, thumb or None)
    return {"score": r["score"], "issues": [f"{k}: {v}" for k, v in r["issues"]], "good": r["good"]}


def latest_packaging() -> Path | None:
    files = sorted(p for p in RESEARCH.glob("packaging-*.json"))
    return files[-1] if files else None


def quota_file(day: dt.date) -> Path:
    return RESEARCH / f"quota-{day.isoformat()}.json"


def quota_today() -> int:
    """Hạn mức đã dùng hôm nay (theo giờ máy). Ước tính cục bộ; Google tính theo giờ Thái Bình Dương."""
    p = quota_file(dt.date.today())
    try:
        return int(json.loads(p.read_text(encoding="utf-8")).get("used", 0))
    except Exception:
        return 0


def add_quota(units: int) -> None:
    RESEARCH.mkdir(exist_ok=True)
    quota_file(dt.date.today()).write_text(json.dumps({"used": quota_today() + units}), encoding="utf-8")


def api_key() -> str | None:
    return os.environ.get("YOUTUBE_API_KEY") or c.load_env(ROOT / ".env").get("YOUTUBE_API_KEY")


def read_channels() -> dict:
    return json.loads(CHANNELS.read_text(encoding="utf-8"))


def demo_fetch():
    """Dữ liệu mẫu để thử giao diện khi chưa có key (lấy từ test)."""
    import test_competitors as t
    return t.fake_fetch, t.TODAY


def summarize(rows: list[dict], min_multiple: float, keywords: list[str], activity: list[dict] | None = None) -> dict:
    eligible = [r for r in rows if r.get("multiple") is not None and r["age_days"] >= c.MIN_AGE_DAYS]
    longs = [r for r in eligible if r["kind"] == "long"]
    top = [r for r in longs if r["multiple"] >= min_multiple]
    traits = [{"name": n, "top": round(t, 3), "all": round(a, 3)} for n, t, a in c.title_traits(longs, top)] if top else []
    channels = {}
    for r in rows:
        ch = channels.setdefault(r["channel"], {"channel": r["channel"], "videos": 0, "median_long": None, "median_short": None})
        ch["videos"] += 1
        if r.get("median"):
            ch["median_long" if r["kind"] == "long" else "median_short"] = r["median"]
    for a in activity or []:
        if a["channel"] in channels:
            channels[a["channel"]].update({k: a[k] for k in ("handle", "subs", "last_upload_days", "uploads_90d",
                                                              "median_views_90d", "status")})
    return {"traits": traits, "channels": sorted(channels.values(), key=lambda x: x["channel"]),
            "keywords": keywords, "min": min_multiple}


def to_public(r: dict) -> dict:
    keep = ["id", "channel", "title", "kind", "multiple", "views", "median", "views_per_day", "age_days",
            "seconds", "likes", "comments", "published"]
    return {k: r.get(k) for k in keep}


class Handler(BaseHTTPRequestHandler):
    server_version = "competitors-web"

    def log_message(self, fmt, *args):  # gọn log
        sys.stderr.write("  " + fmt % args + "\n")

    def _send(self, code: int, body: bytes, ctype: str):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code: int, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length", "0") or 0)
        if n > 100_000:
            raise ValueError("body too large")
        return json.loads(self.rfile.read(n) or b"{}")

    # ----- GET -----
    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html"):
            return self._send(200, (WEB / "index.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/api/status":
            data = read_channels()
            return self._json(200, {"has_key": bool(api_key()), "channels": data["channels"],
                                    "groups": sorted({ch.get("group", "") for ch in data["channels"]}),
                                    "quota_today": quota_today(), "quota_daily": DAILY_QUOTA})
        if path == "/api/reports":
            RESEARCH.mkdir(exist_ok=True)
            files = sorted([p.name for p in RESEARCH.iterdir() if REPORT_RE.match(p.name)],
                           key=lambda n: (n.split("-", 1)[1], n), reverse=True)
            return self._json(200, {"reports": files})
        if path.startswith("/api/report/"):
            name = path.rsplit("/", 1)[-1]
            if not REPORT_RE.match(name):
                return self._json(400, {"error": "tên báo cáo không hợp lệ"})
            p = RESEARCH / name
            if not p.exists():
                return self._json(404, {"error": "không tìm thấy"})
            return self._send(200, p.read_bytes(), "application/json; charset=utf-8")
        if path == "/api/packaging":
            p = latest_packaging()
            if not p:
                return self._json(404, {"error": "Chưa có phân tích. Bấm Phân tích."})
            return self._send(200, p.read_bytes(), "application/json; charset=utf-8")
        return self._json(404, {"error": "not found"})

    # ----- POST -----
    def do_POST(self):
        path = self.path.split("?", 1)[0]
        try:
            body = self._body()
        except Exception:
            return self._json(400, {"error": "dữ liệu gửi lên không hợp lệ"})

        if path == "/api/estimate":
            handles = self._handles(body)
            if handles is None:
                return self._json(400, {"error": "handle không hợp lệ"})
            videos = self._videos(body)
            return self._json(200, {"channels": len(handles), "units": c.estimate(len(handles), videos)})

        if path == "/api/run":
            return self._run(body)

        if path == "/api/packaging/run":
            try:
                n = max(0, min(60, int(body.get("thumbs", 30))))
            except (TypeError, ValueError):
                return self._json(400, {"error": "số thumbnail không hợp lệ"})
            try:
                src = pk.latest_outliers()
            except SystemExit as e:
                return self._json(400, {"error": str(e)})
            rows = json.loads(src.read_text(encoding="utf-8"))["rows"]
            res = pk.analyse(rows, pk.channel_groups(), thumbs=n)
            out = RESEARCH / src.name.replace("outliers-", "packaging-")
            out.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
            out.with_suffix(".md").write_text(pk.write_md(res, src.name), encoding="utf-8")
            return self._json(200, res)

        if path == "/api/packaging/check":
            title = str(body.get("title", "")).strip()[:200]
            thumb = str(body.get("thumb", "")).strip()[:80]
            if not title:
                return self._json(400, {"error": "Cần nhập tiêu đề"})
            p = latest_packaging()
            if not p:
                return self._json(400, {"error": "Chưa có phân tích. Bấm Phân tích trước."})
            res = json.loads(p.read_text(encoding="utf-8"))
            return self._json(200, {"notes": pk.check_pair(title, thumb, res), "score": title_score(title, thumb)})

        if path == "/api/video/estimate":
            ids, bad, dropped = va.parse_inputs(self._urls(body))
            # Chưa biết video thuộc mấy kênh: tính trường hợp xấu nhất (mỗi video một kênh).
            return self._json(200, {"videos": len(ids), "invalid": bad, "dropped": len(dropped),
                                    "units": va.estimate_units(len(ids), len(ids))})

        if path == "/api/video/analyze":
            return self._video(body)

        if path == "/api/discover/estimate":
            qs = self._queries(body)
            return self._json(200, {"units": c.estimate_discover(len(qs), 25), "queries": len(qs)})

        if path == "/api/discover":
            return self._discover(body)

        if path == "/api/channels":
            chans = body.get("channels")
            if not isinstance(chans, list) or len(chans) > 200:
                return self._json(400, {"error": "danh sách kênh không hợp lệ"})
            clean = []
            for ch in chans:
                h = str(ch.get("handle", "")).strip().lstrip("@")
                g = re.sub(r"[^a-z0-9_-]", "", str(ch.get("group", "")).lower())[:30]
                if not HANDLE_RE.match(h):
                    return self._json(400, {"error": f"handle không hợp lệ: {h}"})
                clean.append({"handle": h, "group": g or "other"})
            data = read_channels()
            data["channels"] = clean
            CHANNELS.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            return self._json(200, {"ok": True, "channels": clean})

        return self._json(404, {"error": "not found"})

    # ----- helpers -----
    def _handles(self, body: dict) -> list[str] | None:
        raw = body.get("handles")
        if raw:
            hs = [h.strip().lstrip("@") for h in str(raw).replace("\n", ",").split(",") if h.strip()]
        else:
            group = body.get("group") or None
            hs = [ch["handle"] for ch in read_channels()["channels"] if not group or ch.get("group") == group]
        if not hs or len(hs) > 100 or not all(HANDLE_RE.match(h) for h in hs):
            return None
        return hs

    @staticmethod
    def _urls(body: dict) -> list[str]:
        raw = body.get("urls", [])
        if isinstance(raw, str):
            raw = raw.splitlines()
        if not isinstance(raw, list):
            return []
        return [str(u).strip()[:300] for u in raw if str(u).strip()][:50]

    def _video(self, body: dict):
        ids, bad, dropped = va.parse_inputs(self._urls(body))
        if not ids:
            return self._json(400, {"error": "Không có link video hợp lệ." + (f" Không hiểu: {', '.join(bad[:3])}" if bad else "")})
        if dropped:
            return self._json(400, {"error": f"Tối đa {va.MAX_VIDEOS} video mỗi lần (đang có {len(ids) + len(dropped)})."})
        key = api_key()
        if not key:
            return self._json(400, {"error": "Chưa có YOUTUBE_API_KEY trong file .env (xem tools/README.md)."})
        quota = c.Quota()
        try:
            res = va.analyse(ids, key, dt.date.today(), quota=quota,
                             want_transcript=body.get("transcript", True) is not False,
                             want_pacing=body.get("pacing", True) is not False,
                             want_ocr=body.get("ocr", True) is not False)
        except SystemExit as e:  # lỗi API từ competitors.api_get
            add_quota(quota.used)
            return self._json(502, {"error": f"YouTube API báo lỗi: {e}. Đã dùng {quota.used} đơn vị hạn mức.",
                                    "quota_used": quota.used})
        except Exception as e:
            add_quota(quota.used)
            return self._json(500, {"error": f"Phân tích hỏng giữa chừng ({type(e).__name__}). Đã dùng {quota.used} đơn vị hạn mức.",
                                    "quota_used": quota.used})
        add_quota(quota.used)
        res["invalid"] = bad
        res["quota_today"] = quota_today()
        return self._json(200, res)

    @staticmethod
    def _queries(body: dict) -> list[str]:
        return [q.strip()[:80] for q in str(body.get("queries", "")).replace("\n", ",").split(",") if q.strip()][:10]

    def _discover(self, body: dict):
        demo = bool(body.get("demo"))
        queries = self._queries(body)
        if not queries:
            return self._json(400, {"error": "Nhập ít nhất một từ khóa"})
        try:
            days = max(7, min(int(body.get("days", 90)), 365))
            min_views = max(0, int(body.get("min_views", 50000)))
            min_median = max(0, int(body.get("min_median", 10000)))
            max_subs = max(1000, int(body.get("max_subs", 1000000)))
        except (TypeError, ValueError):
            return self._json(400, {"error": "Số ngày hoặc lượt xem tối thiểu không hợp lệ"})
        known = {ch["handle"] for ch in read_channels()["channels"]}
        if demo:
            fetch, today = demo_fetch()
            key = "demo"
        else:
            key = api_key()
            if not key:
                return self._json(400, {"error": "Chưa có YOUTUBE_API_KEY trong file .env (xem tools/README.md)."})
            fetch, today = None, dt.date.today()
        try:
            cands, used = c.discover(queries, days, key, today, fetch=fetch, min_views=min_views, exclude=known,
                                     long_only=body.get("long_only", True) is not False, min_median=min_median,
                                     max_subs=max_subs)
        except SystemExit as e:
            return self._json(502, {"error": str(e)})
        if not demo:
            c.write_discover(cands, RESEARCH, today, days, queries, used)
            add_quota(used)
        report = {"type": "discover", "date": today.isoformat(), "demo": demo, "quota_used": used, "days": days,
                  "queries": queries, "channels": cands}
        RESEARCH.mkdir(exist_ok=True)
        name = f"discover-{today.isoformat()}{'-demo' if demo else ''}.json"
        (RESEARCH / name).write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
        report["saved_as"] = name
        return self._json(200, report)

    @staticmethod
    def _videos(body: dict) -> int:
        try:
            return max(5, min(int(body.get("videos", 50)), 500))
        except (TypeError, ValueError):
            return 50

    def _run(self, body: dict):
        demo = bool(body.get("demo"))
        handles = ["demo"] if demo else self._handles(body)
        if handles is None:
            return self._json(400, {"error": "handle không hợp lệ"})
        videos = self._videos(body)
        try:
            min_multiple = float(body.get("min", 1.8))
        except (TypeError, ValueError):
            min_multiple = 1.8
        keywords = [k.strip() for k in str(body.get("keywords", "")).split(",") if k.strip()][:10]

        if demo:
            fetch, today = demo_fetch()
            key = "demo"
        else:
            key = api_key()
            if not key:
                return self._json(400, {"error": "Chưa có YOUTUBE_API_KEY trong file .env (xem tools/README.md)."})
            fetch, today = None, dt.date.today()
        try:
            rows, skipped, used, activity = c.run(handles, videos, key, today, fetch=fetch)
        except SystemExit as e:  # lỗi API được competitors.py báo bằng SystemExit
            return self._json(502, {"error": str(e)})

        csv_path, md_path = c.write_outputs(rows, RESEARCH, today, min_multiple, keywords, used, skipped, activity) \
            if not demo else (None, None)
        if not demo:
            add_quota(used)
        report = {"type": "scan", "date": today.isoformat(), "demo": demo, "quota_used": used, "skipped": skipped,
                  "summary": summarize(rows, min_multiple, keywords, activity),
                  "rows": [to_public(r) for r in rows],
                  "files": [str(p.relative_to(ROOT)) for p in (md_path, csv_path) if p]}
        RESEARCH.mkdir(exist_ok=True)
        name = f"outliers-{today.isoformat()}{'-demo' if demo else ''}.json"
        (RESEARCH / name).write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
        report["saved_as"] = name
        return self._json(200, report)


def main():
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Mở http://{HOST}:{PORT}  (Ctrl+C để dừng)", file=sys.stderr)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
