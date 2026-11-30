"""Phân tích cách đối thủ đặt tiêu đề và chữ trên thumbnail (packaging).

Đọc báo cáo outliers mới nhất (research/outliers-<ngày>.json, do competitors.py tạo), chỉ lấy video dài,
chia hai nhóm:
  - "nổi": hệ số outlier >= 2 (gấp đôi trung vị view của chính kênh đó)
  - "thường": còn lại
rồi so sánh các đặc điểm tiêu đề giữa hai nhóm, tìm từ/cụm từ xuất hiện nhiều hơn hẳn ở nhóm nổi,
và (tuỳ chọn) đọc chữ trên thumbnail bằng bộ nhận dạng chữ của macOS (tools/thumb_ocr.swift).

    python3 tools/title_patterns.py                 # phân tích tiêu đề, ghi research/packaging-<ngày>.json/.md
    python3 tools/title_patterns.py --thumbs 40     # thêm: tải thumbnail 40 video nổi + 40 video thường, đọc chữ
    python3 tools/title_patterns.py --check "Tiêu đề" --thumb "CHỮ THUMB"   # soát một cặp theo mẫu của đối thủ

Thumbnail tải về research/thumbs/ (đã gitignore). Không tốn quota YouTube API (ảnh ở i.ytimg.com).
"""

from __future__ import annotations

import argparse
import json
import math
import re
import statistics
import subprocess
import sys
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESEARCH = ROOT / "research"
THUMBS = RESEARCH / "thumbs"
OCR_SWIFT = Path(__file__).resolve().parent / "thumb_ocr.swift"
HOT = 2.0  # ngưỡng "nổi"

STOP = set(
    "the a an of for to in on and or is are was were be with your you my i me this that it its how what why who "
    "when where vs from by at as about into after before than over under not no do does did can could would will "
    "his her their our we they he she them us just all one".split()
)

# Đặc điểm tiêu đề: tên → (mô tả tiếng Việt, hàm kiểm tra)
FEATURES = {
    "year": ("có năm (vd. 1973)", lambda t: bool(re.search(r"\b(1[5-9]\d\d|20[0-4]\d)\b", t))),
    "number": ("có con số khác năm", lambda t: bool(re.search(r"\b\d[\d,.]*\b", re.sub(r"\b(1[5-9]\d\d|20[0-4]\d)\b", "", t)))),
    "question": ("là câu hỏi (?)", lambda t: t.strip().endswith("?")),
    "starts_why_how": ("mở đầu Why/How/What", lambda t: bool(re.match(r"^(why|how|what)\b", t.strip(), re.I))),
    "starts_the": ("mở đầu The ...", lambda t: bool(re.match(r"^the\b", t.strip(), re.I))),
    "caps_word": ("có từ VIẾT HOA để nhấn", lambda t: any(len(w) > 2 and w.isupper() and w.isalpha() for w in re.findall(r"[A-Za-z]+", t))),
    "colon_or_dash": ("có dấu : hoặc –/- chia hai vế", lambda t: bool(re.search(r":|\s[-–—]\s", t))),
    "parenthesis": ("có ngoặc ( ) [ ]", lambda t: bool(re.search(r"[\(\[]", t))),
    "first_person": ("ngôi thứ nhất (I, We, My)", lambda t: bool(re.search(r"\b(I|We|My|Our)\b", t))),
    "explained": ("có Explained / Explanation", lambda t: bool(re.search(r"\bexplain", t, re.I))),
    "entire_history": ("dạng 'Entire/Complete History'", lambda t: bool(re.search(r"\b(entire|complete|whole)\b.*\bhistory\b", t, re.I))),
    "truth_secret": ("hứa tiết lộ (Truth, Secret, Real, Hidden)", lambda t: bool(re.search(r"\b(truth|secret|real|hidden|untold|never)\b", t, re.I))),
    "superlative": ("so sánh nhất (Biggest, Worst, Only, First...)", lambda t: bool(re.search(r"\b(\w+est|only|first|last)\b", t, re.I))),
    "conflict": ("từ xung đột (War, Battle, Invasion...)", lambda t: bool(re.search(r"\b(war|battle|invasion|invade|attack|conflict|siege|empire)\b", t, re.I))),
    "country_name": ("có tên nước/khu vực", lambda t: bool(re.search(r"\b(america|us|usa|china|russia|vietnam|france|britain|germany|japan|iran|israel|india|ukraine|korea|europe|asia|africa|soviet)\b", t, re.I))),
}


def latest_outliers() -> Path:
    files = sorted(p for p in RESEARCH.glob("outliers-*.json") if "demo" not in p.name)
    if not files:
        raise SystemExit("Chưa có research/outliers-*.json. Chạy tools/competitors.py trước.")
    return files[-1]


def words(t: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9']+", t.lower()) if w not in STOP and len(w) > 1]


def split_rows(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    long = [r for r in rows if r.get("kind") == "long" and r.get("multiple") is not None]
    hot = [r for r in long if r["multiple"] >= HOT]
    rest = [r for r in long if r["multiple"] < HOT]
    return hot, rest


def feature_table(hot: list[dict], rest: list[dict]) -> list[dict]:
    """Mỗi đặc điểm: tỉ lệ ở nhóm nổi, ở nhóm thường, và trung vị hệ số khi có/không có đặc điểm."""
    allv = hot + rest
    out = []
    for key, (label, fn) in FEATURES.items():
        h = sum(fn(r["title"]) for r in hot) / max(1, len(hot))
        b = sum(fn(r["title"]) for r in rest) / max(1, len(rest))
        with_ = [r["multiple"] for r in allv if fn(r["title"])]
        without = [r["multiple"] for r in allv if not fn(r["title"])]
        out.append({
            "key": key,
            "label": label,
            "hot_share": round(h, 3),
            "rest_share": round(b, 3),
            # làm trơn để đặc điểm chỉ có ở một nhóm vẫn có hệ số (thay vì chia cho 0)
            "lift": round((h + 0.5 / max(1, len(hot))) / (b + 0.5 / max(1, len(rest))), 2),
            "median_with": round(statistics.median(with_), 2) if with_ else None,
            "median_without": round(statistics.median(without), 2) if without else None,
            "n_with": len(with_),
        })
    return sorted(out, key=lambda x: -(x["lift"] or 0))


def length_stats(rows: list[dict]) -> dict:
    if not rows:
        return {}
    c = [len(r["title"]) for r in rows]
    w = [len(r["title"].split()) for r in rows]
    return {"chars_median": statistics.median(c), "words_median": statistics.median(w),
            "over_60": round(sum(x > 60 for x in c) / len(c), 3)}


def distinctive_terms(hot: list[dict], rest: list[dict], top: int = 25, min_hot: int = 3) -> list[dict]:
    """Từ và cụm 2 từ xuất hiện nhiều hơn hẳn ở nhóm nổi (log-odds có làm trơn)."""
    def grams(t):
        ws = words(t)
        return set(ws) | {f"{a} {b}" for a, b in zip(ws, ws[1:])}
    ch, cr = Counter(), Counter()
    for r in hot:
        ch.update(grams(r["title"]))
    for r in rest:
        cr.update(grams(r["title"]))
    nh, nr = max(1, len(hot)), max(1, len(rest))
    out = []
    for g, k in ch.items():
        if k < min_hot:
            continue
        ph = (k + 0.5) / (nh + 1)
        pr = (cr.get(g, 0) + 0.5) / (nr + 1)
        out.append({"term": g, "hot": k, "rest": cr.get(g, 0), "score": round(math.log(ph / pr), 2),
                    "examples": [r["title"] for r in hot if g in grams(r["title"])][:2]})
    return sorted(out, key=lambda x: -x["score"])[:top]


def by_group(rows: list[dict], channels: dict[str, str]) -> dict:
    """Trung vị hệ số outlier của từng đặc điểm, theo nhóm kênh (history, geopolitics, rising...)."""
    groups: dict[str, list[dict]] = {}
    for r in rows:
        groups.setdefault(channels.get(r["channel"], "other"), []).append(r)
    res = {}
    for g, rs in groups.items():
        hot, rest = split_rows(rs)
        res[g] = {"n": len(hot) + len(rest), "hot": len(hot),
                  "top": [f for f in feature_table(hot, rest) if f["lift"] and f["lift"] > 1.2 and f["n_with"] >= 5][:4]}
    return res


# ---------- thumbnail ----------

def fetch_thumbs(rows: list[dict], fetch=None) -> dict[str, Path]:
    THUMBS.mkdir(parents=True, exist_ok=True)
    got = {}
    for r in rows:
        p = THUMBS / f"{r['id']}.jpg"
        if not p.exists():
            url = f"https://i.ytimg.com/vi/{r['id']}/hqdefault.jpg"
            try:
                data = fetch(url) if fetch else urllib.request.urlopen(
                    urllib.request.Request(url, headers={"User-Agent": "yt-history-research/1.0"}), timeout=30).read()
            except Exception:
                continue
            p.write_bytes(data)
        got[r["id"]] = p
    return got


def ocr(paths: list[Path]) -> dict[str, str]:
    """Đọc chữ trên ảnh bằng Vision (macOS). Trả {đường dẫn: chữ}. Không có swift thì trả rỗng."""
    if not paths:
        return {}
    try:
        out = subprocess.run(["swift", str(OCR_SWIFT), *map(str, paths)], capture_output=True, text=True, timeout=600)
        return json.loads(out.stdout or "{}")
    except Exception:
        return {}


def thumb_text_stats(texts: list[str]) -> dict:
    n = max(1, len(texts))
    wc = [len(re.findall(r"[A-Za-z0-9']+", t)) for t in texts]
    return {
        "has_text": round(sum(1 for w in wc if w > 0) / n, 3),
        "words_median": statistics.median(wc) if wc else 0,
        "max_3_words": round(sum(1 for w in wc if 0 < w <= 3) / n, 3),
        "has_number": round(sum(bool(re.search(r"\d", t)) for t in texts) / n, 3),
        "all_caps": round(sum(1 for t in texts if t.strip() and t.upper() == t) / n, 3),
    }


# ---------- soát một cặp tiêu đề/thumbnail theo mẫu ----------

def check_pair(title: str, thumb: str, analysis: dict) -> list[str]:
    notes = []
    feats = {f["key"]: f for f in analysis["features"]}
    for key, (label, fn) in FEATURES.items():
        f = feats.get(key)
        if not f or f["n_with"] < 5 or not f["lift"]:
            continue
        has = fn(title)
        if f["lift"] >= 1.3 and not has:
            notes.append(f"Thiếu: {label}. Ở video nổi {f['hot_share']:.0%}, video thường {f['rest_share']:.0%}.")
        if f["lift"] >= 1.3 and has:
            notes.append(f"Có: {label} (nhóm nổi dùng nhiều hơn {f['lift']}x).")
        if f["lift"] <= 0.75 and has:
            notes.append(f"Lưu ý: {label} ít gặp hơn ở video nổi ({f['hot_share']:.0%} so với {f['rest_share']:.0%}).")
    ls = analysis["length"]["hot"]
    if ls and abs(len(title) - ls["chars_median"]) > 20:
        notes.append(f"Độ dài {len(title)} ký tự; trung vị nhóm nổi {ls['chars_median']}.")
    tw = len(re.findall(r"[A-Za-z0-9']+", thumb or ""))
    th = analysis.get("thumbs", {}).get("hot")
    if thumb and th:
        notes.append(f"Thumbnail {tw} từ; nhóm nổi: trung vị {th['words_median']} từ, {th['has_text']:.0%} có chữ.")
    shared = set(words(title)) & set(words(thumb or ""))
    if shared:
        notes.append(f"Thumbnail lặp từ của tiêu đề: {', '.join(sorted(shared))}.")
    return notes


def analyse(rows: list[dict], channels: dict[str, str], thumbs: int = 0, fetch=None) -> dict:
    hot, rest = split_rows(rows)
    res = {
        "hot_threshold": HOT,
        "n_hot": len(hot),
        "n_rest": len(rest),
        "features": feature_table(hot, rest),
        "length": {"hot": length_stats(hot), "rest": length_stats(rest)},
        "terms": distinctive_terms(hot, rest),
        "groups": by_group(hot + rest, channels),
        "top_hot": [{k: r[k] for k in ("id", "channel", "title", "multiple", "views")}
                    for r in sorted(hot, key=lambda r: -r["multiple"])[:40]],
    }
    res["thumbs_n"] = thumbs
    if thumbs:
        sel_hot = sorted(hot, key=lambda r: -r["multiple"])[:thumbs]
        sel_rest = sorted(rest, key=lambda r: abs(r["multiple"] - 1))[:thumbs]  # video "bình thường" quanh 1x
        paths = fetch_thumbs(sel_hot + sel_rest, fetch)
        text = ocr(list(paths.values()))
        t_of = {i: text.get(str(p), "") for i, p in paths.items()}
        res["thumb_text"] = {i: t for i, t in t_of.items() if t}
        res["thumbs"] = {"hot": thumb_text_stats([t_of.get(r["id"], "") for r in sel_hot if r["id"] in t_of]),
                         "rest": thumb_text_stats([t_of.get(r["id"], "") for r in sel_rest if r["id"] in t_of])}
        for r in res["top_hot"]:
            r["thumb_text"] = t_of.get(r["id"], "")
    return res


def write_md(res: dict, src: str) -> str:
    L = [f"# Packaging đối thủ ({src})", "",
         f"Video dài: {res['n_hot']} video nổi (≥{res['hot_threshold']}x trung vị kênh), {res['n_rest']} video thường.", "",
         "## Đặc điểm tiêu đề (xếp theo mức nhóm nổi dùng nhiều hơn)", "",
         "| Đặc điểm | Nhóm nổi | Nhóm thường | Gấp | Trung vị hệ số khi có / không |", "|---|---|---|---|---|"]
    for f in res["features"]:
        L.append(f"| {f['label']} | {f['hot_share']:.0%} | {f['rest_share']:.0%} | {f['lift']} | {f['median_with']} / {f['median_without']} |")
    lh, lr = res["length"]["hot"], res["length"]["rest"]
    L += ["", f"Độ dài: nhóm nổi trung vị {lh.get('chars_median')} ký tự / {lh.get('words_median')} từ; "
          f"nhóm thường {lr.get('chars_median')} / {lr.get('words_median')}.", "", "## Từ, cụm từ đặc trưng của video nổi", ""]
    for t in res["terms"]:
        L.append(f"- **{t['term']}** ({t['hot']} nổi / {t['rest']} thường): {t['examples'][0]}")
    if "thumbs" in res:
        h, r = res["thumbs"]["hot"], res["thumbs"]["rest"]
        L += ["", "## Chữ trên thumbnail", "",
              f"- Có chữ: nổi {h['has_text']:.0%}, thường {r['has_text']:.0%}",
              f"- Số từ (trung vị): nổi {h['words_median']}, thường {r['words_median']}",
              f"- Tối đa 3 từ: nổi {h['max_3_words']:.0%}, thường {r['max_3_words']:.0%}",
              f"- Có chữ số: nổi {h['has_number']:.0%}, thường {r['has_number']:.0%}", ""]
    L += ["", "## Video nổi nhất", ""]
    for v in res["top_hot"][:25]:
        tt = f" · thumbnail: “{v['thumb_text']}”" if v.get("thumb_text") else ""
        L.append(f"- {v['multiple']}x · {v['channel']} · {v['title']}{tt}")
    return "\n".join(L) + "\n"


def channel_groups() -> dict[str, str]:
    """Tên kênh → nhóm, từ báo cáo outliers (summary) và channels.json."""
    cfg = json.loads((ROOT / "tools" / "channels.json").read_text(encoding="utf-8"))
    by_handle = {c["handle"].lower(): c.get("group", "other") for c in cfg.get("channels", [])}
    rep = json.loads(latest_outliers().read_text(encoding="utf-8"))
    out = {}
    for s in rep.get("summary", {}).get("channels", []) if isinstance(rep.get("summary"), dict) else []:
        h = str(s.get("handle", "")).lower().lstrip("@")
        if h in by_handle:
            out[s.get("title") or s.get("channel")] = by_handle[h]
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description="Phân tích tiêu đề và thumbnail của đối thủ.")
    ap.add_argument("--thumbs", type=int, default=None, help="Số thumbnail mỗi nhóm để đọc chữ (0 = bỏ qua; bỏ trống = như lần trước)")
    ap.add_argument("--check", help="Tiêu đề cần soát")
    ap.add_argument("--thumb", default="", help="Chữ trên thumbnail cần soát")
    a = ap.parse_args(argv)
    src = latest_outliers()
    rows = json.loads(src.read_text(encoding="utf-8"))["rows"]
    out_json = RESEARCH / src.name.replace("outliers-", "packaging-")
    prev = json.loads(out_json.read_text(encoding="utf-8")) if out_json.exists() else {}
    if a.check and prev:
        res = prev
    else:
        n = a.thumbs if a.thumbs is not None else prev.get("thumbs_n", 0)  # không lỡ tay xoá phần thumbnail
        res = analyse(rows, channel_groups(), thumbs=n)
        out_json.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
        out_json.with_suffix(".md").write_text(write_md(res, src.name), encoding="utf-8")
        print(f"{res['n_hot']} nổi / {res['n_rest']} thường → {out_json.relative_to(ROOT)} (.md)")
    if a.check:
        print(f'\n"{a.check}" + thumbnail "{a.thumb}"')
        for n in check_pair(a.check, a.thumb, res):
            print("  -", n)


if __name__ == "__main__":
    sys.exit(main())
