#!/usr/bin/env python3
"""Tìm video vượt trội ("outlier") của các kênh đối thủ bằng YouTube Data API v3.

Độ vượt trội = lượt xem của video / trung vị lượt xem các video cùng loại của CHÍNH kênh đó.
Video dài và Shorts tính trung vị riêng, vì hai loại có mức xem rất khác nhau.

Cách dùng (cần YOUTUBE_API_KEY trong file .env ở gốc repo):
    python3 tools/competitors.py                     # quét mọi kênh trong tools/channels.json
    python3 tools/competitors.py --group history     # chỉ nhóm "history"
    python3 tools/competitors.py --channels OverSimplified,HistoryMatters --videos 100
    python3 tools/competitors.py --keyword vietnam --keyword treaty
    python3 tools/competitors.py --estimate          # chỉ in ước tính hạn mức, không gọi API

Kết quả: research/outliers-<ngày>.csv (mọi video) và research/outliers-<ngày>.md (bản tóm tắt để đọc).
Chỉ dùng thư viện chuẩn của Python. Chỉ đọc dữ liệu công khai; không đăng nhập, không ghi gì lên YouTube.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
import statistics
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://www.googleapis.com/youtube/v3/"
SHORT_MAX_SECONDS = 180  # Shorts hiện dài tối đa 3 phút
MIN_AGE_DAYS = 7  # video mới đăng chưa đủ lượt xem, không đưa vào trung vị
MIN_VIDEOS_FOR_MEDIAN = 4


# ---------- tiện ích ----------

def load_env(path: Path) -> dict[str, str]:
    """Đọc file .env đơn giản (KEY=VALUE). Không in giá trị ra màn hình."""
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def parse_duration(iso: str) -> int:
    """ISO 8601 (PT1H2M3S) -> giây."""
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    d, h, mi, s = (int(x) if x else 0 for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def fmt_num(n: float) -> str:
    if n >= 1e6:
        return f"{n / 1e6:.1f}M"
    if n >= 1e3:
        return f"{n / 1e3:.0f}K"
    return str(int(n))


def fmt_dur(sec: int) -> str:
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


# ---------- gọi API ----------

class Quota:
    """Đếm đơn vị hạn mức đã dùng (mọi lệnh dùng ở đây tốn 1 đơn vị mỗi lần gọi)."""

    def __init__(self) -> None:
        self.used = 0


def api_get(endpoint: str, params: dict, key: str, quota: Quota, fetch=None) -> dict:
    """Gọi một endpoint. `fetch` cho phép test thay bằng dữ liệu giả."""
    quota.used += 1
    if fetch is not None:
        return fetch(endpoint, params)
    q = urllib.parse.urlencode({**params, "key": key})
    req = urllib.request.Request(API + endpoint + "?" + q, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace")
        try:
            reason = json.loads(body)["error"]["errors"][0]["reason"]
        except Exception:
            reason = body[:200]
        raise SystemExit(f"Lỗi API {e.code} ở {endpoint}: {reason}")


def resolve_channel(handle: str, key: str, quota: Quota, fetch=None) -> dict | None:
    data = api_get("channels", {"part": "snippet,contentDetails,statistics", "forHandle": "@" + handle.lstrip("@")},
                   key, quota, fetch)
    items = data.get("items") or []
    if not items:
        return None
    it = items[0]
    return {
        "id": it["id"],
        "title": it["snippet"]["title"],
        "uploads": it["contentDetails"]["relatedPlaylists"]["uploads"],
        "subs": int(it.get("statistics", {}).get("subscriberCount", 0) or 0),
    }


def list_video_ids(uploads: str, limit: int, key: str, quota: Quota, fetch=None) -> list[str]:
    ids: list[str] = []
    token = None
    while len(ids) < limit:
        params = {"part": "contentDetails", "playlistId": uploads, "maxResults": 50}
        if token:
            params["pageToken"] = token
        data = api_get("playlistItems", params, key, quota, fetch)
        ids += [i["contentDetails"]["videoId"] for i in data.get("items", [])]
        token = data.get("nextPageToken")
        if not token:
            break
    return ids[:limit]


def video_details(ids: list[str], key: str, quota: Quota, fetch=None) -> list[dict]:
    out = []
    for i in range(0, len(ids), 50):
        data = api_get("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(ids[i:i + 50])},
                       key, quota, fetch)
        for v in data.get("items", []):
            st = v.get("statistics", {})
            out.append({
                "id": v["id"],
                "title": v["snippet"]["title"],
                "published": v["snippet"]["publishedAt"],
                "seconds": parse_duration(v["contentDetails"].get("duration", "")),
                "views": int(st.get("viewCount", 0) or 0),
                "likes": int(st.get("likeCount", 0) or 0),
                "comments": int(st.get("commentCount", 0) or 0),
            })
    return out


# ---------- phân tích ----------

def score_channel(videos: list[dict], today: dt.date) -> list[dict]:
    """Gắn loại (long/short), tuổi, và độ vượt trội so với trung vị cùng loại của kênh."""
    for v in videos:
        pub = dt.datetime.fromisoformat(v["published"].replace("Z", "+00:00")).date()
        v["age_days"] = (today - pub).days
        v["kind"] = "short" if 0 < v["seconds"] <= SHORT_MAX_SECONDS else "long"
        v["views_per_day"] = round(v["views"] / max(v["age_days"], 1))
    for kind in ("long", "short"):
        base = [v["views"] for v in videos if v["kind"] == kind and v["age_days"] >= MIN_AGE_DAYS]
        med = statistics.median(base) if len(base) >= MIN_VIDEOS_FOR_MEDIAN else None
        for v in videos:
            if v["kind"] != kind:
                continue
            v["median"] = int(med) if med else None
            v["multiple"] = round(v["views"] / med, 2) if med else None
    return videos


TITLE_TRAITS = {
    "question (?)": lambda t: t.strip().endswith("?"),
    "starts Why/How/What": lambda t: bool(re.match(r"\s*(why|how|what)\b", t, re.I)),
    "has a number/year": lambda t: bool(re.search(r"\d", t)),
    "\"explained\"": lambda t: "explained" in t.lower(),
    "ALL-CAPS word": lambda t: any(len(w) > 2 and w.isupper() for w in t.split()),
}


def title_traits(rows: list[dict], top: list[dict]) -> list[tuple[str, float, float]]:
    """Tỉ lệ mỗi đặc điểm tiêu đề trong nhóm vượt trội so với toàn bộ. Chỉ là mô tả, không phải nguyên nhân."""
    res = []
    for name, fn in TITLE_TRAITS.items():
        all_r = sum(fn(r["title"]) for r in rows) / max(len(rows), 1)
        top_r = sum(fn(r["title"]) for r in top) / max(len(top), 1)
        res.append((name, top_r, all_r))
    return res


def write_outputs(rows: list[dict], outdir: Path, today: dt.date, min_multiple: float,
                  keywords: list[str], quota_used: int, skipped: list[str]) -> tuple[Path, Path]:
    outdir.mkdir(parents=True, exist_ok=True)
    stamp = today.isoformat()
    csv_path = outdir / f"outliers-{stamp}.csv"
    md_path = outdir / f"outliers-{stamp}.md"

    fields = ["channel", "title", "kind", "multiple", "views", "median", "views_per_day", "age_days",
              "duration", "likes", "comments", "published", "url"]
    ranked = sorted(rows, key=lambda r: (r["multiple"] is None, -(r["multiple"] or 0)))
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in ranked:
            w.writerow({**{k: r.get(k) for k in fields}, "duration": fmt_dur(r["seconds"]),
                        "url": f"https://www.youtube.com/watch?v={r['id']}"})

    eligible = [r for r in rows if r["multiple"] is not None and r["age_days"] >= MIN_AGE_DAYS]
    longs = [r for r in eligible if r["kind"] == "long"]
    top_long = sorted([r for r in longs if r["multiple"] >= min_multiple], key=lambda r: -r["multiple"])

    L = [f"# Video vượt trội của kênh tham khảo ({stamp})", "",
         f"Độ vượt trội = lượt xem / trung vị lượt xem cùng loại của chính kênh đó (bỏ video dưới {MIN_AGE_DAYS} ngày tuổi).",
         f"Ngưỡng: từ {min_multiple}x. Đã dùng khoảng {quota_used} đơn vị hạn mức API.", ""]
    if skipped:
        L += ["Không tìm thấy kênh: " + ", ".join(skipped), ""]

    L += ["## Video dài vượt trội nhất (mọi kênh)", "",
          "| Gấp | Lượt xem | Kênh | Tiêu đề | Dài | Tuổi (ngày) |", "|---|---|---|---|---|---|"]
    for r in top_long[:30]:
        L.append(f"| {r['multiple']}x | {fmt_num(r['views'])} | {r['channel']} | "
                 f"[{r['title'].replace('|', '/')}](https://www.youtube.com/watch?v={r['id']}) | "
                 f"{fmt_dur(r['seconds'])} | {r['age_days']} |")

    if top_long:
        L += ["", "## Đặc điểm tiêu đề: nhóm vượt trội so với toàn bộ video dài", "",
              "Chỉ mô tả chữ trên tiêu đề, không phải lý do video nổi.", "",
              "| Đặc điểm | Nhóm vượt trội | Toàn bộ |", "|---|---|---|"]
        for name, top_r, all_r in title_traits(longs, top_long):
            L.append(f"| {name} | {top_r:.0%} | {all_r:.0%} |")
        lens = [r["seconds"] for r in top_long]
        L += ["", f"Độ dài trung vị nhóm vượt trội: {fmt_dur(int(statistics.median(lens)))}; "
                  f"toàn bộ video dài: {fmt_dur(int(statistics.median([r['seconds'] for r in longs])))}."]

    if keywords:
        pat = re.compile("|".join(re.escape(k) for k in keywords), re.I)
        hits = sorted([r for r in eligible if pat.search(r["title"])], key=lambda r: -r["multiple"])
        L += ["", f"## Tiêu đề chứa: {', '.join(keywords)}", "",
              "| Gấp | Lượt xem | Kênh | Tiêu đề | Loại |", "|---|---|---|---|---|"]
        for r in hits[:40]:
            L.append(f"| {r['multiple']}x | {fmt_num(r['views'])} | {r['channel']} | {r['title'].replace('|', '/')} | {r['kind']} |")
        if not hits:
            L.append("| — | — | — | (không có) | — |")

    L += ["", "## Theo từng kênh (top 3 video dài)", ""]
    for ch in sorted({r["channel"] for r in rows}):
        mine = sorted([r for r in longs if r["channel"] == ch], key=lambda r: -r["multiple"])[:3]
        med = next((r["median"] for r in rows if r["channel"] == ch and r["kind"] == "long" and r["median"]), None)
        L.append(f"**{ch}** (trung vị video dài {fmt_num(med) if med else 'chưa đủ dữ liệu'})")
        for r in mine:
            L.append(f"- {r['multiple']}x · {fmt_num(r['views'])} · {r['title']}")
        L.append("")

    L += ["---", "Học mẫu hình (chủ đề, cách đặt câu hỏi, độ dài), không chép kịch bản hay cấu trúc từng video "
               "(CLAUDE.md: mỗi tập một cấu trúc riêng)."]
    md_path.write_text("\n".join(L) + "\n", encoding="utf-8")
    return csv_path, md_path


# ---------- chương trình chính ----------

def load_channels(path: Path, group: str | None, only: list[str] | None) -> list[str]:
    if only:
        return [c.strip().lstrip("@") for c in only if c.strip()]
    data = json.loads(path.read_text(encoding="utf-8"))
    return [c["handle"] for c in data["channels"] if not group or c.get("group") == group]


def estimate(n_channels: int, videos: int) -> int:
    pages = -(-videos // 50)
    return n_channels * (1 + pages + pages)  # channels + playlistItems + videos


def run(handles: list[str], videos_per_channel: int, key: str, today: dt.date, fetch=None):
    quota = Quota()
    rows: list[dict] = []
    skipped: list[str] = []
    for h in handles:
        ch = resolve_channel(h, key, quota, fetch)
        if not ch:
            skipped.append(h)
            continue
        ids = list_video_ids(ch["uploads"], videos_per_channel, key, quota, fetch)
        vids = score_channel(video_details(ids, key, quota, fetch), today)
        for v in vids:
            v["channel"] = ch["title"]
        rows += vids
        print(f"  {ch['title']}: {len(vids)} video", file=sys.stderr)
    return rows, skipped, quota.used


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Tìm video vượt trội của kênh đối thủ (YouTube Data API v3).")
    ap.add_argument("--channels", help="Danh sách handle, cách nhau bằng dấu phẩy (bỏ qua channels.json)")
    ap.add_argument("--group", help="Chỉ quét nhóm này trong channels.json")
    ap.add_argument("--videos", type=int, default=50, help="Số video gần nhất mỗi kênh (mặc định 50)")
    ap.add_argument("--min", type=float, default=1.8, help="Ngưỡng độ vượt trội cho bảng tóm tắt (mặc định 1.8)")
    ap.add_argument("--keyword", action="append", default=[], help="Lọc tiêu đề theo từ khóa (lặp lại được)")
    ap.add_argument("--out", default=str(ROOT / "research"), help="Thư mục kết quả")
    ap.add_argument("--estimate", action="store_true", help="Chỉ in ước tính hạn mức rồi thoát")
    a = ap.parse_args(argv)

    handles = load_channels(ROOT / "tools" / "channels.json", a.group,
                            a.channels.split(",") if a.channels else None)
    need = estimate(len(handles), a.videos)
    print(f"{len(handles)} kênh × {a.videos} video: khoảng {need} đơn vị hạn mức (mặc định 10.000/ngày).", file=sys.stderr)
    if a.estimate:
        return 0

    key = os.environ.get("YOUTUBE_API_KEY") or load_env(ROOT / ".env").get("YOUTUBE_API_KEY")
    if not key:
        print("Chưa có YOUTUBE_API_KEY. Thêm dòng YOUTUBE_API_KEY=... vào file .env ở gốc repo "
              "(xem tools/README.md).", file=sys.stderr)
        return 2

    today = dt.date.today()
    rows, skipped, used = run(handles, a.videos, key, today)
    csv_path, md_path = write_outputs(rows, Path(a.out), today, a.min, a.keyword, used, skipped)
    print(f"Xong. Đã dùng khoảng {used} đơn vị.\n  {md_path}\n  {csv_path}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
