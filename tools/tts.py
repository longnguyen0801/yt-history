#!/usr/bin/env python3
"""Đọc kịch bản một tập thành giọng nói bằng ElevenLabs, theo từng đoạn, kèm mốc thời gian từng ký tự.

    python3 tools/tts.py episodes/01-le-duc-tho-nobel            # chỉ xem trước: chia đoạn, ước tính credit (không tốn gì)
    python3 tools/tts.py episodes/01-le-duc-tho-nobel --show     # in văn bản thật sẽ gửi đi đọc, từng đoạn
    python3 tools/tts.py episodes/01-le-duc-tho-nobel --only 1-5 --yes   # đọc thật đoạn 1–5
    python3 tools/tts.py episodes/01-le-duc-tho-nobel --yes      # đọc thật cả bài

Cách hoạt động:
- Lấy phần lời đọc trong script.md (từ "## Cold open" tới "## Việc cần làm"), bỏ dòng ghi chú (">"), gợi ý hình ("{ON SCREEN"),
  tiêu đề ("##"), và mặc định **bỏ câu còn gắn [CẦN NGUỒN] / [CHƯA KIỂM CHỨNG]** (CLAUDE.md: không thu âm các câu đó).
- Bỏ số nguồn [n]. Thay tên tiếng Việt theo tools/pronunciations.json; tên kèm cách đọc trong ngoặc kép
  (vd. Xuân Thủy, "Swun Twee") thì chỉ đọc cách đọc.
- Mỗi đoạn có một mã băm (văn bản + giọng + model + thông số). Đoạn đã có file thì không đọc lại: sửa một câu chỉ tốn credit
  cho đúng đoạn đó.
- Kết quả: assets/audio/<tập>/NNN-<băm>.mp3 + .json (mốc thời gian từng ký tự) và manifest.json theo thứ tự đọc.
  Thư mục assets/audio/ không đưa lên GitHub.

Cần ELEVENLABS_API_KEY trong .env ở gốc repo. Không bao giờ in key ra màn hình. Chỉ dùng thư viện chuẩn của Python.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from competitors import load_env  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format={fmt}"
FLAG_RE = re.compile(r"\[(CẦN NGUỒN|CHƯA KIỂM CHỨNG)[^\]]*\]")
# [3], [N] và mã có chữ của các tập 3D: [N12], [T1, T4], [W7; N3]
REF_RE = re.compile(r"\s*\[(?:[A-Z]{0,2}\d+[a-z]?|N)(?:\s*[,;]\s*(?:[A-Z]{0,2}\d+[a-z]?|N))*\]")
START, END = "## Cold open", "## Việc cần làm"


# ---------- tách đoạn ----------

def spoken_segments(script: str, include_flagged: bool = False) -> tuple[list[dict], list[str]]:
    """Trả về (các đoạn lời đọc, các câu bị bỏ vì còn nhãn). Mỗi đoạn: {section, text} (text vẫn giữ chữ có dấu)."""
    if START not in script:
        raise SystemExit(f"Không thấy '{START}' trong script.md")
    body = script[script.index(START):]
    if END in body:
        body = body[:body.index(END)]
    segments, dropped = [], []
    section, buf = "", []

    def flush():
        if buf:
            segments.append({"section": section, "text": " ".join(buf)})
            buf.clear()

    for raw in body.splitlines():
        line = raw.strip()
        if line.startswith("## "):
            flush()
            section = line[3:].split("(")[0].strip()
            continue
        if not line or line.startswith(">") or line.startswith("{") or line == "---":
            flush()
            continue
        if FLAG_RE.search(line) and not include_flagged:
            dropped.append(REF_RE.sub("", FLAG_RE.sub("", line)).strip())
            flush()
            continue
        line = REF_RE.sub("", FLAG_RE.sub("", line)).strip()
        if line:
            buf.append(line)
    flush()
    return segments, dropped


# ---------- cách đọc ----------

def strip_accents(s: str) -> str:
    s = s.replace("Đ", "D").replace("đ", "d").replace("æ", "ae").replace("Æ", "Ae")
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def has_accent(s: str) -> bool:
    return strip_accents(s) != s


NAME_TOKEN = r"[A-ZÀ-ỸĐ][^\s,.\"“”]*"
# Cách đọc ghi kèm: chỉ gồm các từ viết hoa chữ đầu ("Lay Dook Taw", "Dee-en Bee-en Foo"). Không bắt câu trích
# đứng sau tên ("Lê Đức Thọ, "for jointly having negotiated...""), nếu không sẽ xoá mất tên.
PRON_WORDS = r"[A-Z][A-Za-z'-]*(?: [A-Z][A-Za-z'-]*){0,5}"
PAREN_PRON = re.compile(rf"((?:{NAME_TOKEN}\s?){{1,4}}),(?: roughly)? \"({PRON_WORDS})\"(,?)")
INTRO_PRON = re.compile(rf"((?:{NAME_TOKEN}\s?){{1,4}})\. In English, roughly \"([^\"]+)\"\.")


def to_speech(text: str, names: dict[str, str]) -> str:
    """Văn bản trong kịch bản → văn bản gửi cho máy đọc."""
    def paren(m):
        if not has_accent(m.group(1)):
            return m.group(0)
        # Giữ dấu phẩy khi phía sau là cụm giải thích ("Kon Dow, the prison island"), bỏ khi câu chạy tiếp ("Tyew had to go")
        opened = m.string[:m.start()].rstrip().endswith(",")  # "president, Thiệu, ..." là cụm chen, cần đóng lại
        keep = m.group(3) and (opened or re.match(r"\s+(the|a|an)\b", m.string[m.end():]))
        return m.group(2) + ("," if keep else "")

    text = INTRO_PRON.sub(lambda m: (m.group(2) + ".") if has_accent(m.group(1)) else m.group(0), text)
    text = PAREN_PRON.sub(paren, text)
    for k in sorted(names, key=len, reverse=True):
        text = text.replace(k, names[k])
    text = strip_accents(text)  # tên chưa có trong từ điển: bỏ dấu
    text = text.replace("“", '"').replace("”", '"').replace("’", "'")
    # Cách đọc ghi kèm sau một cụm có chứa tên ("Điện Biên Phủ in the air", "Dee-en Bee-en Foo",): sau khi đổi tên,
    # cụm đã chứa cách đọc rồi, nên bỏ phần ghi kèm để máy không đọc lặp hai lần.
    for v in set(names.values()):
        text = re.sub(r'("[^"]*' + re.escape(v) + r'[^"]*")\s*,\s*"' + re.escape(v) + r'"(,?)', r"\1\2", text)
    return re.sub(r"\s{2,}", " ", text).strip()


# ---------- gọi API ----------

def seg_hash(text: str, cfg: dict) -> str:
    key = json.dumps({"t": text, "v": cfg["voice_id"], "m": cfg["model_id"], "s": cfg["voice_settings"],
                      "f": cfg["output_format"]}, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(key.encode("utf-8")).hexdigest()[:12]


def synthesize(text: str, prev_text: str, next_text: str, cfg: dict, key: str, fetch=None) -> dict:
    body = {"text": text, "model_id": cfg["model_id"], "voice_settings": cfg["voice_settings"]}
    if prev_text:
        body["previous_text"] = prev_text
    if next_text:
        body["next_text"] = next_text
    if fetch is not None:
        return fetch(body)
    req = urllib.request.Request(API.format(voice=cfg["voice_id"], fmt=cfg["output_format"]),
                                 data=json.dumps(body).encode("utf-8"), method="POST",
                                 headers={"xi-api-key": key, "Content-Type": "application/json",
                                          "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:300]
        raise SystemExit(f"Lỗi ElevenLabs {e.code}: {detail}")


def parse_range(spec: str | None, n: int) -> set[int]:
    if not spec:
        return set(range(1, n + 1))
    out = set()
    for part in spec.split(","):
        a, _, b = part.partition("-")
        out |= set(range(int(a), int(b or a) + 1))
    return {i for i in out if 1 <= i <= n}


def plan(episode: Path, cfg: dict, names: dict, include_flagged=False):
    script = (episode / "script.md").read_text(encoding="utf-8")
    segs, dropped = spoken_segments(script, include_flagged)
    outdir = ROOT / "assets" / "audio" / episode.name
    for i, s in enumerate(segs, 1):
        s["n"] = i
        s["speech"] = to_speech(s["text"], names)
        s["hash"] = seg_hash(s["speech"], cfg)
        s["file"] = f"{i:03d}-{s['hash']}.mp3"
        s["cached"] = (outdir / s["file"]).exists() and (outdir / (s["file"][:-4] + ".json")).exists()
    return segs, dropped, outdir


def run(episode: Path, cfg: dict, names: dict, key: str, only: set[int], fetch=None, include_flagged=False):
    segs, dropped, outdir = plan(episode, cfg, names, include_flagged)
    outdir.mkdir(parents=True, exist_ok=True)
    used = 0
    for s in segs:
        if s["n"] not in only or s["cached"]:
            continue
        prev_t = segs[s["n"] - 2]["speech"] if s["n"] > 1 else ""
        next_t = segs[s["n"]]["speech"] if s["n"] < len(segs) else ""
        res = synthesize(s["speech"], prev_t, next_t, cfg, key, fetch)
        (outdir / s["file"]).write_bytes(base64.b64decode(res["audio_base64"]))
        (outdir / (s["file"][:-4] + ".json")).write_text(
            json.dumps({"text": s["speech"], "alignment": res.get("alignment"),
                        "normalized_alignment": res.get("normalized_alignment")}, ensure_ascii=False), encoding="utf-8")
        s["cached"] = True
        used += len(s["speech"])
        print(f"  đoạn {s['n']:3d}: {len(s['speech'])} ký tự → {s['file']}", file=sys.stderr)
    manifest = []
    for s in segs:
        dur = None
        meta = outdir / (s["file"][:-4] + ".json")
        if meta.exists():
            al = json.loads(meta.read_text(encoding="utf-8")).get("alignment") or {}
            ends = al.get("character_end_times_seconds") or []
            dur = round(ends[-1], 3) if ends else None
        manifest.append({"n": s["n"], "section": s["section"], "file": s["file"] if s["cached"] else None,
                         "duration": dur, "script_text": s["text"], "speech_text": s["speech"]})
    (outdir / "manifest.json").write_text(json.dumps({"voice": cfg.get("voice_name"), "voice_id": cfg["voice_id"],
                                                       "model_id": cfg["model_id"], "segments": manifest},
                                                      ensure_ascii=False, indent=1), encoding="utf-8")
    return segs, dropped, used, outdir


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Đọc kịch bản thành giọng nói (ElevenLabs), theo từng đoạn.")
    ap.add_argument("episode", help="Thư mục tập, vd. episodes/01-le-duc-tho-nobel")
    ap.add_argument("--yes", action="store_true", help="Đọc thật (tốn credit). Không có cờ này thì chỉ xem trước.")
    ap.add_argument("--only", help="Chỉ đọc các đoạn này, vd. 1-5 hoặc 3,7,9")
    ap.add_argument("--show", action="store_true", help="In văn bản sẽ gửi đi đọc")
    ap.add_argument("--include-flagged", action="store_true", help="Đọc cả câu còn nhãn (chỉ để nghe thử, không dùng trong video)")
    a = ap.parse_args(argv)

    episode = (ROOT / a.episode).resolve() if not Path(a.episode).is_absolute() else Path(a.episode)
    cfg = json.loads((ROOT / "tools" / "tts_config.json").read_text(encoding="utf-8"))
    names = json.loads((ROOT / "tools" / "pronunciations.json").read_text(encoding="utf-8"))["names"]
    segs, dropped, outdir = plan(episode, cfg, names, a.include_flagged)
    only = parse_range(a.only, len(segs))
    todo = [s for s in segs if s["n"] in only and not s["cached"]]
    chars = sum(len(s["speech"]) for s in todo)
    total = sum(len(s["speech"]) for s in segs)

    print(f"{episode.name}: {len(segs)} đoạn, {total} ký tự lời đọc (khoảng {total / 15 / 60:.1f} phút).", file=sys.stderr)
    print(f"Giọng: {cfg.get('voice_name')} ({cfg['voice_id']}), model {cfg['model_id']}.", file=sys.stderr)
    if dropped:
        print(f"Bỏ {len(dropped)} câu còn nhãn [CẦN NGUỒN]/[CHƯA KIỂM CHỨNG]:", file=sys.stderr)
        for d in dropped:
            print(f"  - {d[:110]}", file=sys.stderr)
    print(f"Sẽ đọc {len(todo)} đoạn chưa có file, khoảng {chars} credit (mô hình chất lượng cao: khoảng 1 credit/ký tự).",
          file=sys.stderr)
    if a.show:
        for s in segs:
            mark = "đã có" if s["cached"] else ("SẼ ĐỌC" if s["n"] in only else "bỏ qua")
            print(f"\n[{s['n']:03d}] {s['section']} · {len(s['speech'])} ký tự · {mark}\n{s['speech']}")
    if not a.yes:
        print("\nChưa đọc gì. Thêm --yes để đọc thật.", file=sys.stderr)
        return 0
    key = os.environ.get("ELEVENLABS_API_KEY") or load_env(ROOT / ".env").get("ELEVENLABS_API_KEY")
    if not key:
        print("Chưa có ELEVENLABS_API_KEY trong .env (xem tools/README.md).", file=sys.stderr)
        return 2
    _, _, used, outdir = run(episode, cfg, names, key, only, include_flagged=a.include_flagged)
    print(f"Xong. Đã dùng khoảng {used} credit. File ở {outdir.relative_to(ROOT)}/ (manifest.json theo thứ tự đọc).",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
