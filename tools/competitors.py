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

COST = {"search": 100}  # các lệnh khác dùng ở đây tốn 1 đơn vị mỗi lần gọi


class Quota:
    """Đếm đơn vị hạn mức đã dùng."""

    def __init__(self) -> None:
        self.used = 0


def api_get(endpoint: str, params: dict, key: str, quota: Quota, fetch=None) -> dict:
    """Gọi một endpoint. `fetch` cho phép test thay bằng dữ liệu giả."""
    quota.used += COST.get(endpoint, 1)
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


ACTIVE_MAX_DAYS = 30   # đăng video gần nhất trong 30 ngày
INACTIVE_DAYS = 90     # quá 90 ngày không đăng


def channel_activity(videos: list[dict]) -> dict:
    """Mức hoạt động gần đây: ngày đăng gần nhất, số video và trung vị lượt xem trong 90 ngày.

    Trạng thái: active (đăng trong 30 ngày và ít nhất 2 video/90 ngày), slow (còn đăng nhưng thưa), inactive (quá 90 ngày).
    """
    if not videos:
        return {"last_upload_days": None, "uploads_90d": 0, "median_views_90d": None, "status": "inactive"}
    last = min(v["age_days"] for v in videos)
    recent = [v for v in videos if v["age_days"] <= 90]
    recent_long = [v["views"] for v in recent if v["kind"] == "long"] or [v["views"] for v in recent]
    med = int(statistics.median(recent_long)) if recent_long else None
    if last > INACTIVE_DAYS:
        status = "inactive"
    elif last <= ACTIVE_MAX_DAYS and len(recent) >= 2:
        status = "active"
    else:
        status = "slow"
    return {"last_upload_days": last, "uploads_90d": len(recent), "median_views_90d": med, "status": status}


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
                  keywords: list[str], quota_used: int, skipped: list[str],
                  channels: list[dict] | None = None, max_age: int | None = 365) -> tuple[Path, Path]:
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

    eligible = [r for r in rows if r["multiple"] is not None and r["age_days"] >= MIN_AGE_DAYS
                and (max_age is None or r["age_days"] <= max_age)]
    longs = [r for r in eligible if r["kind"] == "long"]
    top_long = sorted([r for r in longs if r["multiple"] >= min_multiple], key=lambda r: -r["multiple"])

    L = [f"# Video vượt trội của kênh tham khảo ({stamp})", "",
         f"Độ vượt trội = lượt xem / trung vị lượt xem cùng loại của chính kênh đó (bỏ video dưới {MIN_AGE_DAYS} ngày tuổi).",
         f"Ngưỡng: từ {min_multiple}x. Chỉ xếp hạng video {'trong ' + str(max_age) + ' ngày qua' if max_age else 'mọi tuổi'}"
         f" (trung vị kênh vẫn tính trên mọi video). Đã dùng khoảng {quota_used} đơn vị hạn mức API.", ""]
    if skipped:
        L += ["Không tìm thấy kênh: " + ", ".join(skipped), ""]

    if channels:
        L += ["## Mức hoạt động của kênh", "",
              "active: đăng trong 30 ngày, ít nhất 2 video/90 ngày · slow: còn đăng nhưng thưa · inactive: quá 90 ngày không đăng.", "",
              "| Trạng thái | Kênh | Đăng ký | Đăng gần nhất | Video/90 ngày | Trung vị lượt xem 90 ngày |", "|---|---|---|---|---|---|"]
        for ch in sorted(channels, key=lambda x: (["active", "slow", "inactive"].index(x["status"]), -(x["median_views_90d"] or 0))):
            L.append(f"| {ch['status']} | {ch['channel']} | {fmt_num(ch['subs'])} | {ch['last_upload_days']} ngày | "
                     f"{ch['uploads_90d']} | {fmt_num(ch['median_views_90d'] or 0)} |")
        L.append("")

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
    """Quét các kênh. Trả về (rows, skipped, quota_used, channels) với channels là thông tin hoạt động từng kênh."""
    quota = Quota()
    rows: list[dict] = []
    skipped: list[str] = []
    channels: list[dict] = []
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
        channels.append({"handle": h, "channel": ch["title"], "subs": ch["subs"], **channel_activity(vids)})
        print(f"  {ch['title']}: {len(vids)} video", file=sys.stderr)
    return rows, skipped, quota.used, channels


# ---------- tìm kênh đang lên ----------

def estimate_discover(n_queries: int, top: int) -> int:
    """search.list tốn 100 đơn vị mỗi lần; phần còn lại 1 đơn vị mỗi lần gọi."""
    return n_queries * 100 + 4 + top * 2


def discover(queries: list[str], days: int, key: str, today: dt.date, fetch=None,
             per_query: int = 50, top: int = 25, min_views: int = 50_000, exclude: set[str] | None = None,
             long_only: bool = True, min_median: int = 10_000, max_subs: int = 1_000_000):
    """Tìm kênh có video nổi trong `days` ngày gần đây cho các từ khóa, rồi đo mức hoạt động của chúng.

    Điểm "bứt phá" = lượt xem video tốt nhất / số người đăng ký: kênh nhỏ mà có video lớn.
    Điểm "đều đặn" = trung vị lượt xem 90 ngày / số người đăng ký: kênh nhỏ mà video nào cũng được xem.
    long_only: bỏ Shorts (≤ 3 phút) khi gom kênh, để không bị các Short lan truyền một lần làm nhiễu.
    min_median: chỉ giữ kênh có trung vị lượt xem 90 ngày từ mức này trở lên.
    max_subs: bỏ kênh đã lớn (mặc định từ 1 triệu người đăng ký), vì mục đích là tìm kênh đang lên.
    Kết quả xếp theo: active trước, rồi điểm đều đặn. Trả về (danh sách kênh, quota_used).
    """
    quota = Quota()
    exclude = {e.lower() for e in (exclude or set())}
    after = (dt.datetime.combine(today, dt.time()) - dt.timedelta(days=days)).strftime("%Y-%m-%dT00:00:00Z")
    found: dict[str, dict] = {}  # videoId -> channelId, query
    for q in queries:
        data = api_get("search", {"part": "snippet", "type": "video", "q": q, "order": "viewCount",
                                  "publishedAfter": after, "maxResults": per_query, "relevanceLanguage": "en"},
                       key, quota, fetch)
        for it in data.get("items", []):
            vid = it.get("id", {}).get("videoId")
            if vid:
                found.setdefault(vid, {"channel_id": it["snippet"]["channelId"], "queries": set()})["queries"].add(q)
    if not found:
        return [], quota.used

    vids = video_details(list(found), key, quota, fetch)
    if long_only:
        vids = [v for v in vids if v["seconds"] > SHORT_MAX_SECONDS]
    by_ch: dict[str, dict] = {}
    for v in vids:
        cid = found[v["id"]]["channel_id"]
        e = by_ch.setdefault(cid, {"channel_id": cid, "hits": 0, "best_views": 0, "best_title": "", "best_id": "",
                                   "queries": set()})
        e["hits"] += 1
        e["queries"] |= found[v["id"]]["queries"]
        if v["views"] > e["best_views"]:
            e.update(best_views=v["views"], best_title=v["title"], best_id=v["id"])

    ids = list(by_ch)
    for i in range(0, len(ids), 50):
        data = api_get("channels", {"part": "snippet,statistics,contentDetails", "id": ",".join(ids[i:i + 50])},
                       key, quota, fetch)
        for it in data.get("items", []):
            e = by_ch[it["id"]]
            e["channel"] = it["snippet"]["title"]
            e["handle"] = (it["snippet"].get("customUrl") or "").lstrip("@")
            e["subs"] = int(it.get("statistics", {}).get("subscriberCount", 0) or 0)
            e["uploads"] = it["contentDetails"]["relatedPlaylists"]["uploads"]

    cands = [e for e in by_ch.values() if e.get("uploads") and e["best_views"] >= min_views
             and e.get("handle", "").lower() not in exclude and e.get("subs", 0) <= max_subs]
    for e in cands:
        e["breakout"] = round(e["best_views"] / max(e["subs"], 1000), 2)
    cands.sort(key=lambda e: -e["breakout"])
    cands = cands[:top]

    for e in cands:
        vids = score_channel(video_details(list_video_ids(e["uploads"], 50, key, quota, fetch), key, quota, fetch), today)
        if long_only:
            vids = [v for v in vids if v["kind"] == "long"] or vids
        e.update(channel_activity(vids))
        e["consistency"] = round((e["median_views_90d"] or 0) / max(e["subs"], 1000), 2)
        e["queries"] = sorted(e["queries"])
        e.pop("uploads", None)
    cands = [e for e in cands if (e["median_views_90d"] or 0) >= min_median]
    cands.sort(key=lambda e: (e["status"] != "active", -e["consistency"], -e["breakout"]))
    return cands, quota.used


def write_discover(cands: list[dict], outdir: Path, today: dt.date, days: int, queries: list[str], used: int) -> Path:
    outdir.mkdir(parents=True, exist_ok=True)
    p = outdir / f"discover-{today.isoformat()}.md"
    L = [f"# Kênh đang lên ({today.isoformat()})", "",
         f"Từ khóa: {', '.join(queries)} · video đăng trong {days} ngày · đã dùng khoảng {used} đơn vị.",
         "Đều đặn = trung vị lượt xem 90 ngày / số người đăng ký. Bứt phá = lượt xem video tốt nhất / số người đăng ký.",
         "Chỉ tính video dài (> 3 phút).", "",
         "| Trạng thái | Kênh | Đăng ký | Video tốt nhất | Đều đặn | Bứt phá | Video/90 ngày | Trung vị 90 ngày | Đăng gần nhất |",
         "|---|---|---|---|---|---|---|---|---|"]
    for e in cands:
        L.append(f"| {e['status']} | {e['channel']} (@{e['handle']}) | {fmt_num(e['subs'])} | "
                 f"[{e['best_title'].replace('|', '/')}](https://www.youtube.com/watch?v={e['best_id']}) {fmt_num(e['best_views'])} | "
                 f"{e['consistency']}x | {e['breakout']}x | {e['uploads_90d']} | {fmt_num(e['median_views_90d'] or 0)} | {e['last_upload_days']} ngày |")
    p.write_text("\n".join(L) + "\n", encoding="utf-8")
    return p


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Tìm video vượt trội của kênh đối thủ (YouTube Data API v3).")
    ap.add_argument("--channels", help="Danh sách handle, cách nhau bằng dấu phẩy (bỏ qua channels.json)")
    ap.add_argument("--group", help="Chỉ quét nhóm này trong channels.json")
    ap.add_argument("--videos", type=int, default=50, help="Số video gần nhất mỗi kênh (mặc định 50)")
    ap.add_argument("--min", type=float, default=1.8, help="Ngưỡng độ vượt trội cho bảng tóm tắt (mặc định 1.8)")
    ap.add_argument("--keyword", action="append", default=[], help="Lọc tiêu đề theo từ khóa (lặp lại được)")
    ap.add_argument("--max-age", type=int, default=365,
                    help="Chỉ xếp hạng video trong bao nhiêu ngày qua (mặc định 365; 0 = mọi tuổi)")
    ap.add_argument("--out", default=str(ROOT / "research"), help="Thư mục kết quả")
    ap.add_argument("--estimate", action="store_true", help="Chỉ in ước tính hạn mức rồi thoát")
    ap.add_argument("--discover", help="Tìm kênh đang lên theo từ khóa, cách nhau bằng dấu phẩy (100 đơn vị mỗi từ khóa)")
    ap.add_argument("--days", type=int, default=90, help="Với --discover: video đăng trong bao nhiêu ngày (mặc định 90)")
    a = ap.parse_args(argv)

    if a.discover:
        queries = [q.strip() for q in a.discover.split(",") if q.strip()][:10]
        print(f"{len(queries)} từ khóa: khoảng {estimate_discover(len(queries), 25)} đơn vị hạn mức.", file=sys.stderr)
        if a.estimate:
            return 0
        key = os.environ.get("YOUTUBE_API_KEY") or load_env(ROOT / ".env").get("YOUTUBE_API_KEY")
        if not key:
            print("Chưa có YOUTUBE_API_KEY trong .env (xem tools/README.md).", file=sys.stderr)
            return 2
        known = {c["handle"] for c in json.loads((ROOT / "tools" / "channels.json").read_text(encoding="utf-8"))["channels"]}
        cands, used = discover(queries, a.days, key, dt.date.today(), exclude=known)
        p = write_discover(cands, Path(a.out), dt.date.today(), a.days, queries, used)
        print(f"Xong. {len(cands)} kênh, khoảng {used} đơn vị.\n  {p}", file=sys.stderr)
        return 0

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
    rows, skipped, used, channels = run(handles, a.videos, key, today)
    csv_path, md_path = write_outputs(rows, Path(a.out), today, a.min, a.keyword, used, skipped, channels,
                                      a.max_age or None)
    print(f"Xong. Đã dùng khoảng {used} đơn vị.\n  {md_path}\n  {csv_path}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
