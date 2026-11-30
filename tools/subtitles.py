"""Phụ đề SRT và chapter YouTube cho một tập, từ timeline lời đọc (tools/narration.py).

    python3 tools/subtitles.py 01-le-duc-tho-nobel timeline-1-107.json

Ghi episodes/<tập>/<tập>.en.srt và chapters.txt.
- Chữ phụ đề lấy theo kịch bản (giữ tên có dấu: Lê Đức Thọ), bỏ phần ghi cách đọc ("roughly "Lay Dook Taw"").
- Mỗi câu một cue; câu dài chia cue theo dấu phẩy/độ dài, tối đa 2 dòng x 42 ký tự.
- Thời gian chia theo tỉ lệ độ dài chữ trong từng đoạn lời đọc (đủ khớp để đọc; không phải khớp từng từ).
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINE = 42
NAME = r"[A-ZÀ-Ỹ][\wÀ-ỹ'-]*(?:\s[A-ZÀ-Ỹ][\wÀ-ỹ'-]*){0,4}"
PRON = r"[A-Z][A-Za-z'-]*(?:\s[A-Z][A-Za-z'-]*){0,5}"


def strip_pron(text: str) -> str:
    text = re.sub(rf"\.\s*In English, roughly \"{PRON}\"\.", ".", text)
    text = re.sub(rf",(?: roughly)? \"{PRON}\"(,?)", r"\1", text)
    return re.sub(r"\s{2,}", " ", text).strip()


def sentences(text: str) -> list[str]:
    parts = re.split(r'(?:(?<=[.!?])|(?<=[.!?]["”]))\s+(?=[A-Z"“À-Ỹ0-9])', text)
    return [p.strip() for p in parts if p.strip()]


def wrap(s: str) -> list[str]:
    """Chia một câu thành các cue <= 2 dòng x LINE ký tự."""
    words, cues, cur = s.split(), [], ""
    for w in words:
        if len(cur) + 1 + len(w) > LINE * 2 - 4 and cur:
            cues.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        cues.append(cur)
    out = []
    for c in cues:
        if len(c) <= LINE:
            out.append(c)
        else:  # bẻ dòng gần giữa
            mid = len(c) // 2
            i = c.rfind(" ", 0, mid + 8)
            out.append(c[:i] + "\n" + c[i + 1:])
    return out


def ts(t: float) -> str:
    t = max(0.0, t)
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}"


def build_srt(segs: list[dict]) -> str:
    cues = []
    for sg in segs:
        pieces = [c for snt in sentences(strip_pron(sg["text"])) for c in wrap(snt)]
        total = sum(len(p) for p in pieces) or 1
        t, span = sg["start"], sg["end"] - sg["start"]
        for p in pieces:
            d = span * len(p) / total
            cues.append((t, t + d, p))
            t += d
    return "\n".join(f"{i}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(cues, 1))


def chapters(segs: list[dict], names: dict[str, str] | None = None) -> str:
    out, seen = [], set()
    for sg in segs:
        sec = sg["section"]
        if sec in seen:
            continue
        seen.add(sec)
        t = 0 if not out else max(0, int(sg["start"] - 0.5))
        title = (names or {}).get(sec) or (sec.split("·", 1)[-1].strip() if "·" in sec else sec)
        out.append(f"{t // 60}:{t % 60:02d} {title}")
    return "\n".join(out)


def chapter_names(ep: Path) -> dict:
    """Tên chương YouTube cho từng phần. episodes/<tập>/chapter-names.json nếu có ({"Cold open": "..."});
    không có thì chương đầu (Cold open) lấy tiêu đề '# ' của script.md."""
    f = ep / "chapter-names.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    script = ep / "script.md"
    if script.exists():
        m = re.search(r"^# (.+)$", script.read_text(encoding="utf-8"), re.M)
        if m:
            return {"Cold open": m.group(1).strip()}
    return {}


def main(episode: str, timeline: str):
    ep = ROOT / "episodes" / episode
    tl = json.loads((ROOT / "remotion" / "public" / "episodes" / episode / timeline).read_text(encoding="utf-8"))
    segs = tl["segments"]
    (ep / f"{episode}.en.srt").write_text(build_srt(segs), encoding="utf-8")
    (ep / "chapters.txt").write_text(chapters(segs, chapter_names(ep)) + "\n", encoding="utf-8")
    print(f"{len(segs)} đoạn → {episode}.en.srt, chapters.txt")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
