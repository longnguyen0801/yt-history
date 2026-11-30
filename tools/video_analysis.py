"""Phân tích một vài video YouTube tham khảo: số liệu, tiêu đề, thumbnail, nhịp hình, lời thoại.

Dùng để HỌC cấu trúc, cách mở đầu, nhịp và cách đóng gói của video khác. KHÔNG dùng làm nguồn dữ kiện
(CLAUDE.md: mọi dữ kiện phải có nguồn thật) và không chép kịch bản.

    python3 tools/video_analysis.py https://youtu.be/XXXXXXXXXXX https://www.youtube.com/watch?v=YYYYYYYYYYY

Hạn mức API: 1 đơn vị cho mỗi lô video, cộng 3 đơn vị cho mỗi kênh (để tính trung vị view của kênh).
Thumbnail, ảnh xem trước (storyboard) và lời thoại lấy từ trang YouTube công khai, không tốn hạn mức.
Kết quả ghi research/video-<id>.json (đã gitignore).
"""

from __future__ import annotations

import datetime as dt
import io
import json
import math
import re
import statistics
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import competitors as c  # noqa: E402
import title_patterns as tp  # noqa: E402

ROOT = c.ROOT
RESEARCH = ROOT / "research"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
MAX_VIDEOS = 10
CHANGE_THRESHOLD = 28  # độ lệch trung bình (0–255) giữa hai khung liên tiếp để tính là "hình mới"


# ---------- link → id ----------

def parse_video_id(s: str) -> str | None:
    s = s.strip()
    if ID_RE.match(s):
        return s
    try:
        u = urllib.parse.urlparse(s if "://" in s else "https://" + s)
    except ValueError:
        return None
    host = (u.hostname or "").lower()
    if host == "youtu.be":
        cand = u.path.strip("/").split("/")[0]
    elif host in ("youtube.com", "youtube-nocookie.com") or host.endswith((".youtube.com", ".youtube-nocookie.com")):
        q = urllib.parse.parse_qs(u.query)
        if "v" in q:
            cand = q["v"][0]
        else:
            parts = [p for p in u.path.split("/") if p]
            cand = parts[1] if len(parts) >= 2 and parts[0] in ("shorts", "embed", "live", "v") else ""
    else:
        return None
    return cand if ID_RE.match(cand) else None


# ---------- API ----------

def fetch_videos(ids: list[str], key: str, quota: c.Quota, fetch=None) -> list[dict]:
    data = c.api_get("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(ids)}, key, quota, fetch)
    out = []
    for v in data.get("items", []):
        sn, st = v["snippet"], v.get("statistics", {})
        out.append({
            "id": v["id"],
            "title": sn["title"],
            "channel": sn.get("channelTitle", ""),
            "channel_id": sn.get("channelId", ""),
            "published": sn["publishedAt"],
            "description": sn.get("description", ""),
            "tags": sn.get("tags", []),
            "seconds": c.parse_duration(v["contentDetails"].get("duration", "")),
            "views": int(st.get("viewCount", 0) or 0),
            "likes": int(st.get("likeCount", 0) or 0),
            "comments": int(st.get("commentCount", 0) or 0),
        })
    return out


def channel_baseline(channel_id: str, key: str, quota: c.Quota, today: dt.date, fetch=None) -> dict:
    """Trung vị view video dài / Shorts của kênh (50 video gần nhất) và số người đăng ký."""
    data = c.api_get("channels", {"part": "contentDetails,statistics", "id": channel_id}, key, quota, fetch)
    items = data.get("items") or []
    if not items:
        return {}
    it = items[0]
    uploads = it["contentDetails"]["relatedPlaylists"]["uploads"]
    vids = c.video_details(c.list_video_ids(uploads, 50, key, quota, fetch), key, quota, fetch)
    c.score_channel(vids, today)
    med = {k: next((v["median"] for v in vids if v["kind"] == k and v.get("median")), None) for k in ("long", "short")}
    return {"subs": int(it.get("statistics", {}).get("subscriberCount", 0) or 0), "median_long": med["long"],
            "median_short": med["short"], "sample": len(vids)}


# ---------- trang xem video: storyboard + lời thoại ----------

def default_page_fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-US,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def player_response(html: str) -> dict:
    m = re.search(r"ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var|</script>)", html, re.S)
    if not m:
        return {}
    try:
        return json.loads(m.group(1))
    except json.JSONDecodeError:
        return {}


def storyboard_urls(spec: str, seconds: int, prefer_width: int = 160) -> dict | None:
    """Spec storyboard → danh sách URL ảnh sprite ở mức gần `prefer_width`, kèm khoảng cách giữa các khung."""
    if not spec:
        return None
    parts = spec.split("|")
    base, levels = parts[0], parts[1:]
    best = None
    for i, lv in enumerate(levels):
        f = lv.split("#")
        if len(f) < 8:
            continue
        w, h, count, cols, rows, interval, name, sigh = int(f[0]), int(f[1]), int(f[2]), int(f[3]), int(f[4]), int(f[5]), f[6], f[7]
        if name == "default" or cols * rows <= 1:
            continue
        if best is None or abs(w - prefer_width) < abs(best["w"] - prefer_width):
            best = {"level": i, "w": w, "h": h, "count": count, "cols": cols, "rows": rows,
                    "interval": interval / 1000 if interval else (seconds / count if count and seconds > 0 else 0), "name": name, "sigh": sigh}
    if not best:
        return None
    per = best["cols"] * best["rows"]
    sheets = math.ceil(best["count"] / per)
    urls = []
    for n in range(sheets):
        u = base.replace("$L", str(best["level"])).replace("$N", best["name"].replace("$M", str(n)))
        urls.append(u + ("&" if "?" in u else "?") + "sigh=" + urllib.parse.quote(best["sigh"], safe="$"))
    return {**best, "urls": urls}


def pacing(sb: dict, page_fetch=default_page_fetch, max_sheets: int = 30) -> tuple[dict | None, str]:
    """Tỉ lệ khoảng (mỗi `interval` giây) có hình mới so với khung trước, đo trên ảnh xem trước.

    Trả (kết quả, lý do). Kết quả None khi không đo được; lý do nói vì sao.
    """
    try:
        from PIL import Image, ImageOps
    except ImportError:
        return None, "Thiếu thư viện Pillow (pip install pillow)."
    if not sb.get("interval"):
        return None, "Không biết khoảng cách giữa các khung storyboard (thường gặp ở livestream, premiere)."
    from concurrent.futures import ThreadPoolExecutor

    def get(url):
        try:
            return page_fetch(url)
        except Exception as e:  # trả lỗi về để xử lý theo thứ tự
            return e

    urls = sb["urls"][:max_sheets]
    with ThreadPoolExecutor(max_workers=6) as pool:
        blobs = list(pool.map(get, urls))
    frames = []
    for blob in blobs:
        try:
            if isinstance(blob, Exception):
                raise blob
            sheet = Image.open(io.BytesIO(blob)).convert("L")
        except Exception as e:
            if not frames:
                return None, f"Không tải được ảnh storyboard ({type(e).__name__})."
            break
        for r in range(sb["rows"]):
            for col in range(sb["cols"]):
                if len(frames) >= sb["count"]:
                    break
                box = (col * sb["w"], r * sb["h"], (col + 1) * sb["w"], (r + 1) * sb["h"])
                frames.append(ImageOps.fit(sheet.crop(box), (32, 18)).tobytes())
    if len(frames) < 3:
        return None, "Storyboard quá ít khung để đo."
    diffs = [sum(abs(a - b) for a, b in zip(f1, f2)) / len(f1) for f1, f2 in zip(frames, frames[1:])]
    flags = [d > CHANGE_THRESHOLD for d in diffs]
    step = sb["interval"]
    per_min: list[int] = []
    for i, f in enumerate(flags):  # khoảng i nằm giữa khung i và i+1
        m = int((i + 1) * step // 60)
        per_min += [0] * (m + 1 - len(per_min))
        per_min[m] += f
    first = flags[:max(1, int(60 // step))]
    return {"interval_s": round(step, 1), "frames": len(frames), "covered_s": round(len(frames) * step),
            "changed_share": round(sum(flags) / len(flags), 3),
            "changed_first_min": round(sum(first) / len(first), 3),
            "changes_per_min": per_min,
            "sheets": sb["urls"][:max_sheets], "sheets_total": len(sb["urls"]),
            "cols": sb["cols"], "rows": sb["rows"], "w": sb["w"], "h": sb["h"]}, ""


def transcript(pr: dict, page_fetch=default_page_fetch) -> tuple[dict | None, str]:
    """Lời thoại từ phụ đề công khai (ưu tiên tiếng Anh do người làm, rồi tự động).

    Trả (kết quả, lý do). YouTube thường trả rỗng cho yêu cầu không đến từ trình phát thật (cần token chống bot),
    khi đó kết quả là None và lý do ghi rõ.
    """
    if not pr:
        return None, "Không đọc được trang xem video."
    tracks = ((pr.get("captions") or {}).get("playerCaptionsTracklistRenderer") or {}).get("captionTracks", [])
    if not tracks:
        return None, "Video không có phụ đề công khai."
    def rank(t):
        lang = t.get("languageCode", "")
        return (not lang.startswith("en"), t.get("kind") == "asr")
    tr = sorted(tracks, key=rank)[0]
    try:
        raw = page_fetch(tr["baseUrl"] + "&fmt=json3")
    except Exception as e:
        return None, f"Không tải được phụ đề ({type(e).__name__})."
    if not raw or not raw.strip():
        return None, ("YouTube trả phụ đề rỗng cho yêu cầu từ máy chủ (cần token của trình phát). "
                      "Xem lời thoại bằng nút “Show transcript” trên trang YouTube.")
    try:
        data = json.loads(raw)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, "Phụ đề trả về không đúng định dạng json3."
    lines = []
    for ev in data.get("events", []):
        txt = "".join(s.get("utf8", "") for s in ev.get("segs", []) or []).replace("\n", " ").strip()
        if txt:
            lines.append({"t": round(ev.get("tStartMs", 0) / 1000, 1), "text": txt})
    if not lines:
        return None, "Phụ đề không có chữ."
    return {"lang": tr.get("languageCode"), "auto": tr.get("kind") == "asr", "lines": lines}, ""


def transcript_stats(tx: dict, seconds: int) -> dict:
    text = " ".join(l["text"] for l in tx["lines"])
    words = len(text.split())
    hook = " ".join(l["text"] for l in tx["lines"] if l["t"] < 30)
    first_min = " ".join(l["text"] for l in tx["lines"] if l["t"] < 60)
    return {"words": words, "wpm": round(words / (seconds / 60)) if seconds else None,
            "hook_30s": hook, "questions_first_min": first_min.count("?")}


CHAPTER_RE = re.compile(r"^\s*[\(\[]?((?:\d{1,2}:)?\d{1,2}:\d{2})[\)\]]?\s*[-–—:|]?\s*(.+?)\s*$", re.M)


def chapters_from(desc: str) -> list[dict]:
    """Mốc chương trong mô tả: [{"t": "1:05", "s": 65, "title": "..."}].

    Theo luật của YouTube: mốc đầu là 0:00, các mốc tăng dần, ít nhất 3 chương. Lấy dãy tăng dần đầu tiên bắt đầu từ 0:00;
    mốc giờ lạc phía sau (vd. "12:30 PM ...") không tính.
    """
    out: list[dict] = []
    for m in CHAPTER_RE.finditer(desc or ""):
        secs = 0
        for part in m.group(1).split(":"):
            secs = secs * 60 + int(part)
        if not out:
            if secs == 0:
                out.append({"t": m.group(1), "s": secs, "title": m.group(2)})
            continue
        if secs <= out[-1]["s"]:
            break
        out.append({"t": m.group(1), "s": secs, "title": m.group(2)})
    return out if len(out) >= 3 else []


# ---------- tổng hợp ----------

def estimate_units(n_videos: int, n_channels: int) -> int:
    """1 đơn vị cho lô video (≤ 50), cộng 3 cho mỗi kênh: channels + playlistItems + videos."""
    return (1 if n_videos else 0) + 3 * n_channels


def fresh_thumbs(vids: list[dict], page_fetch=default_page_fetch) -> dict[str, Path]:
    """Tải lại thumbnail (kênh hay đổi hoặc thử A/B thumbnail). Lỗi thì dùng bản đã lưu, nếu có."""
    tp.THUMBS.mkdir(parents=True, exist_ok=True)
    got = {}
    for v in vids:
        p = tp.THUMBS / f"{v['id']}.jpg"
        try:
            data = page_fetch(f"https://i.ytimg.com/vi/{v['id']}/hqdefault.jpg")
            if data:
                p.write_bytes(data)
        except Exception:
            pass
        if p.exists():
            got[v["id"]] = p
    return got


def parse_inputs(urls: list[str]) -> tuple[list[str], list[str], list[str]]:
    """Trả (id hợp lệ, không trùng, tối đa MAX_VIDEOS), (dòng không hiểu), (id bị bỏ vì quá số lượng)."""
    ids, bad = [], []
    for u in urls:
        u = (u or "").strip()
        if not u:
            continue
        i = parse_video_id(u)
        if not i:
            bad.append(u[:200])
        elif i not in ids:
            ids.append(i)
    return ids[:MAX_VIDEOS], bad, ids[MAX_VIDEOS:]


def watch_page(vid: str, page_fetch=default_page_fetch) -> tuple[dict, str]:
    try:
        html = page_fetch(f"https://www.youtube.com/watch?v={vid}").decode("utf-8", "replace")
    except Exception as e:
        return {}, f"Không tải được trang xem video ({type(e).__name__})."
    pr = player_response(html)
    if not pr:
        return {}, "Trang xem video không có ytInitialPlayerResponse (YouTube có thể đã đổi trang hoặc chặn)."
    status = (pr.get("playabilityStatus") or {}).get("status")
    if status and status != "OK":
        return pr, f"YouTube báo trạng thái {status} (giới hạn tuổi, vùng hoặc cần đăng nhập)."
    return pr, ""


def analyse(urls: list[str], key: str, today: dt.date, fetch=None, page_fetch=default_page_fetch,
            want_transcript: bool = True, want_pacing: bool = True, want_ocr: bool = True,
            quota: c.Quota | None = None, save: bool = True, pkg: dict | None | str = "latest") -> dict:
    """Phân tích tối đa MAX_VIDEOS video. `quota` truyền vào để bên gọi biết số đơn vị đã dùng cả khi lỗi giữa chừng."""
    ids, bad, dropped = parse_inputs(urls)
    quota = quota if quota is not None else c.Quota()
    vids = fetch_videos(ids, key, quota, fetch) if ids else []
    found = {v["id"] for v in vids}
    missing = [i for i in ids if i not in found]
    pkg_ref = None
    if pkg == "latest":  # mặc định: phân tích mới nhất của tab Tiêu đề & thumbnail; test truyền dict hoặc None
        pkg_file = sorted(RESEARCH.glob("packaging-*.json"))
        try:
            pkg = json.loads(pkg_file[-1].read_text(encoding="utf-8")) if pkg_file else None
            pkg_ref = pkg_file[-1].name if pkg else None
        except (OSError, json.JSONDecodeError):
            pkg = None

    baselines: dict[str, dict] = {}
    for v in vids:
        if v["channel_id"] and v["channel_id"] not in baselines:
            try:
                baselines[v["channel_id"]] = channel_baseline(v["channel_id"], key, quota, today, fetch)
            except SystemExit as e:  # lỗi API của một kênh: video này mất hệ số, các video khác vẫn chạy
                baselines[v["channel_id"]] = {"error": f"Không lấy được số liệu kênh: {e}"}
        b = baselines.get(v["channel_id"], {})
        if b.get("error"):
            v["baseline_note"] = b["error"]
        elif b.get("median_short" if 0 < v["seconds"] <= c.SHORT_MAX_SECONDS else "median_long") is None:
            v["baseline_note"] = "Kênh có quá ít video cùng loại để tính trung vị."
        kind = "short" if 0 < v["seconds"] <= c.SHORT_MAX_SECONDS else "long"
        med = b.get("median_short" if kind == "short" else "median_long")
        pub = dt.datetime.fromisoformat(v["published"].replace("Z", "+00:00")).date()
        age = max((today - pub).days, 0)
        v.update({"kind": kind, "subs": b.get("subs"), "channel_median": med, "channel_sample": b.get("sample"),
                  "multiple": round(v["views"] / med, 2) if med else None, "age_days": age,
                  "views_per_day": round(v["views"] / max(age, 1)),
                  "chapters": chapters_from(v["description"]),
                  "title_traits": [lbl for k, (lbl, fn) in tp.FEATURES.items() if fn(v["title"])]})

    # Chữ thumbnail: đọc một lần cho cả lô (mỗi lần gọi swift mất vài giây để khởi động).
    if want_ocr and vids:
        paths = fresh_thumbs(vids, page_fetch)
        texts = tp.ocr(list(paths.values())) if paths else {}
        for v in vids:
            p = paths.get(v["id"])
            v["thumb_text"] = texts.get(str(p), "") if p else ""
            if not p:
                v["thumb_note"] = "Không tải được thumbnail."
            elif not texts:
                v["thumb_note"] = "Không đọc được chữ (cần macOS và lệnh swift)."
    for v in vids:
        if pkg:
            try:
                v["vs_hot_patterns"] = tp.check_pair(v["title"], v.get("thumb_text", ""), pkg)
            except (KeyError, TypeError):  # file phân tích cũ, khác cấu trúc
                pass
        if not (want_pacing or want_transcript):
            continue
        pr, page_err = watch_page(v["id"], page_fetch)
        if want_pacing:
            spec = ((pr.get("storyboards") or {}).get("playerStoryboardSpecRenderer") or {}).get("spec", "")
            sb = storyboard_urls(spec, v["seconds"])
            if sb:
                v["pacing"], v["pacing_note"] = pacing(sb, page_fetch)
            else:
                v["pacing"], v["pacing_note"] = None, page_err or "Trang không có storyboard cho video này."
        if want_transcript:
            tx, why = transcript(pr, page_fetch)
            v["transcript"] = {**tx, **transcript_stats(tx, v["seconds"])} if tx else None
            v["transcript_note"] = "" if tx else (page_err or why)

    res = {"date": today.isoformat(), "quota_used": quota.used, "invalid": bad, "dropped": dropped,
           "missing": missing, "videos": vids, "packaging_ref": pkg_ref,
           "note": "Dùng để học cấu trúc và cách đóng gói, không làm nguồn dữ kiện, không chép kịch bản."}
    if save:
        RESEARCH.mkdir(exist_ok=True)
        for v in vids:
            (RESEARCH / f"video-{v['id']}.json").write_text(json.dumps(v, ensure_ascii=False, indent=1), encoding="utf-8")
    return res


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    key = c.load_env(ROOT / ".env").get("YOUTUBE_API_KEY")
    if not key:
        raise SystemExit("Thiếu YOUTUBE_API_KEY trong .env")
    import competitors_web as web  # sổ hạn mức chung với trang web
    quota = c.Quota()
    try:
        res = analyse(argv, key, dt.date.today(), quota=quota)
    finally:
        web.add_quota(quota.used)
    for v in res["videos"]:
        p = v.get("pacing") or {}
        t = v.get("transcript") or {}
        mult = f"gấp {v['multiple']}x trung vị kênh" if v["multiple"] is not None else (v.get("baseline_note") or "chưa có trung vị kênh")
        print(f"\n{v['title']} · {v['channel']}\n  {v['views']:,} view · {c.fmt_dur(v['seconds'])} · {mult}"
              f"\n  thumbnail: “{v.get('thumb_text', '')}”"
              f"\n  nhịp hình: {p.get('changed_share')} khoảng {p.get('interval_s')}s có hình mới {v.get('pacing_note', '')}"
              f"\n  lời thoại: {t.get('wpm')} từ/phút · mở đầu: {(t.get('hook_30s') or '')[:160]} {v.get('transcript_note', '')}")
    print(f"\nHạn mức đã dùng: {res['quota_used']} đơn vị")


if __name__ == "__main__":
    main()
