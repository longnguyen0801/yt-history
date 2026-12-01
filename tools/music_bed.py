#!/usr/bin/env python3
"""Ghép nhạc nền cho một tập: mỗi nhóm phần một bài, lặp bài khi cần, chuyển bài êm ở chỗ nghỉ giữa các phần.

    python3 tools/music_bed.py 02-nguyen-thi-binh

Đọc episodes/<tập>/music.json:
    {"tracks": [{"file": "music/yal-pulsar-the-grey-room.mp3", "until_segment": 39}, ...],
     "crossfade": 4, "lufs": -27}
- `file`: đường dẫn trong remotion/public/ (bài phải có dòng trong assets.csv: nguồn + giấy phép).
- `until_segment`: bài này phát tới hết khoảng nghỉ sau đoạn lời đọc số n (thường là đoạn cuối của một phần);
  bài cuối bỏ trống = tới hết video.
- `lufs`: độ to cả lớp nhạc (lời đọc chuẩn hóa -16 LUFS trong narration.py). Composition còn hạ thêm khi có lời
  (UNDER trong Ep*.tsx), tổng cộng khoảng 18 dB dưới lời đọc theo CLAUDE.md.
Kết quả: remotion/public/episodes/<tập>/music-bed.mp3 (không đưa lên GitHub). Cần ffmpeg. Không gọi API.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAIL = 6.0  # giây nhạc sau câu cuối (thẻ kết), khớp END_CARD_S trong Ep02.tsx


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def duration(p: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def boundaries(timeline: dict, tracks: list[dict]) -> list[tuple[float, float]]:
    """(bắt đầu, kết thúc) của từng bài, tính bằng giây trên video."""
    segs = {s["n"]: s for s in timeline["segments"]}
    order = [s["n"] for s in timeline["segments"]]
    total = timeline["duration"] + TAIL
    spans, start = [], 0.0
    for t in tracks:
        n = t.get("until_segment")
        if n is None:
            end = total
        else:
            nxt = order[order.index(n) + 1] if order.index(n) + 1 < len(order) else None
            # đổi bài ở giữa khoảng nghỉ sau đoạn n (chỗ thẻ chương), không đè lên lời đọc
            end = (segs[n]["end"] + segs[nxt]["start"]) / 2 if nxt else total
        spans.append((start, end))
        start = end
    return spans


def build(ep: str) -> Path:
    cfg = json.loads((ROOT / "episodes" / ep / "music.json").read_text(encoding="utf-8"))
    pub = ROOT / "remotion" / "public"
    timeline = json.loads((pub / "episodes" / ep / "timeline.json").read_text(encoding="utf-8"))
    xf = float(cfg.get("crossfade", 4))
    spans = boundaries(timeline, cfg["tracks"])
    work = ROOT / "assets" / "audio" / ep / "music"
    work.mkdir(parents=True, exist_ok=True)
    pieces = []
    for i, (t, (a, b)) in enumerate(zip(cfg["tracks"], spans)):
        src = pub / t["file"]
        need = (b - a) + (xf if i < len(spans) - 1 else 0)
        loops = int(need // max(1.0, duration(src) - xf)) + 1
        out = work / f"{i:02d}.wav"
        # lặp bài (nối chính nó, hòa trộn xf giây ở chỗ nối), cắt đúng độ dài, mờ vào/ra
        chain = "[0:a]" + "".join(f"[{k}:a]acrossfade=d={xf}:c1=tri:c2=tri" + (f"[x{k}];[x{k}]" if k < loops - 1 else "")
                                   for k in range(1, loops)) if loops > 1 else "[0:a]anull"
        flt = f"{chain},atrim=0:{need:.3f},afade=t=in:d={xf if i else 2}," \
              f"afade=t=out:st={max(0.0, need - xf):.3f}:d={xf}[o]"
        args = []
        for _ in range(loops):
            args += ["-i", str(src)]
        ff(*args, "-filter_complex", flt, "-map", "[o]", "-ar", "44100", "-ac", "2", str(out))
        pieces.append((out, a))
        print(f"  {t['file']}: {a / 60:.2f}–{b / 60:.2f} phút ({loops} lần phát)", file=sys.stderr)
    # đặt từng mảnh đúng thời điểm, cộng lại (chỗ đổi bài chồng xf giây), chuẩn hóa độ to
    args, delays = [], []
    for k, (p, a) in enumerate(pieces):
        args += ["-i", str(p)]
        ms = int(round(a * 1000))
        delays.append(f"[{k}:a]adelay={ms}|{ms}[d{k}]")
    mix = ";".join(delays) + ";" + "".join(f"[d{k}]" for k in range(len(pieces))) + \
        f"amix=inputs={len(pieces)}:normalize=0,loudnorm=I={cfg.get('lufs', -27)}:TP=-3:LRA=11[o]"
    out = pub / "episodes" / ep / "music-bed.mp3"
    ff(*args, "-filter_complex", mix, "-map", "[o]", "-t", f"{timeline['duration'] + TAIL:.3f}",
       "-c:a", "libmp3lame", "-b:a", "192k", str(out))
    print(f"→ {out.relative_to(ROOT)} ({duration(out) / 60:.2f} phút)", file=sys.stderr)
    return out


if __name__ == "__main__":
    build(sys.argv[1].rstrip("/").split("/")[-1])
