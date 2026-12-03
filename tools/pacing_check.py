#!/usr/bin/env python3
"""Đo nhịp hình của một bản xuất video của kênh, bằng ĐÚNG thước đo đã dùng cho video đối thủ (tools/video_analysis.py),
để so được với nhau trước khi gửi bản nháp cho chủ kênh (cổng 3).

    python3 tools/pacing_check.py out/ep02-full-draft.mp4
    python3 tools/pacing_check.py out/ep02-full-draft.mp4 --timeline remotion/public/episodes/02-nguyen-thi-binh/timeline.json

Cách đo: lấy một khung mỗi 10 giây (và mỗi 5 giây để tìm chỗ đứng hình), thu về 32x18 điểm ảnh xám;
hai khung liền nhau lệch trung bình > 28 (thang 0–255) thì tính là "hình mới" (CHANGE_THRESHOLD trong video_analysis.py).

Ngưỡng của kênh (CLAUDE.md, mục "Cách dựng", chốt 1/12/2026 sau khi so 8 video đối thủ: 80–97%, phút đầu phần lớn 100%):
- ≥ 85% khoảng 10 giây có hình mới;
- phút đầu ≥ 90%;
- không đoạn nào đứng hình quá 15 giây: tìm chỗ nghi bằng bước 5 giây, rồi kiểm lại bằng dò cắt cảnh thật của ffmpeg
  (select=gt(scene,0.08)) vì mẫu thô báo nhầm ở các cảnh tối giống nhau.
Thoát mã 1 nếu không đạt. Cần ffmpeg. Chỉ dùng thư viện chuẩn của Python.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

THRESHOLD = 28  # giữ khớp với tools/video_analysis.py (CHANGE_THRESHOLD)
W, H = 32, 18
MIN_SHARE, MIN_FIRST, MAX_STILL = 0.85, 0.90, 15


def frames(video: Path, step: float) -> list[bytes]:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"fps=1/{step},scale={W}:{H}:flags=area,format=gray",
         "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = W * H
    return [raw[i:i + n] for i in range(0, len(raw) - n + 1, n)]


def changed(fr: list[bytes]) -> list[bool]:
    n = W * H
    return [sum(abs(a - b) for a, b in zip(f1, f2)) / n > THRESHOLD for f1, f2 in zip(fr, fr[1:])]


def still_runs(flags: list[bool], step: float, min_s: float) -> list[tuple[float, float]]:
    runs, i = [], 0
    while i < len(flags):
        if flags[i]:
            i += 1
            continue
        j = i
        while j < len(flags) and not flags[j]:
            j += 1
        if (j - i) * step >= min_s:
            runs.append((i * step, j * step))
        i = j
    return runs


SCENE = 0.08  # ngưỡng dò cắt cảnh của ffmpeg (select=gt(scene,…)) để kiểm lại chỗ nghi đứng hình


def scene_cuts(video: Path, a: float, b: float) -> list[float]:
    """Thời điểm cắt cảnh thật trong [a, b], dò ở độ phân giải đầy đủ bằng ffmpeg scene detection."""
    out = subprocess.run(
        ["ffmpeg", "-v", "info", "-ss", f"{a:.2f}", "-to", f"{b:.2f}", "-i", str(video),
         "-vf", f"select='gt(scene,{SCENE})',showinfo", "-an", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    cuts = []
    for line in out.splitlines():
        if "showinfo" in line and "pts_time:" in line:
            cuts.append(a + float(line.split("pts_time:")[1].split()[0]))
    return cuts


def longest_hold(video: Path, a: float, b: float) -> float:
    """Đoạn dài nhất (giây) trong [a, b] mà hình không đổi: một "hình" kết thúc ở cắt cảnh thật, hoặc khi khung (lấy mỗi 1 s)
    đã lệch khỏi khung đầu của nó quá THRESHOLD (cùng thước đo với phần 10 s), ví dụ bản đồ lia máy/vẽ tuyến liên tục,
    chuyển cảnh hòa trộn chậm mà dò cắt cảnh không bắt được."""
    cuts = scene_cuts(video, a, b)
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{a:.2f}", "-to", f"{b:.2f}", "-i", str(video), "-vf",
         f"fps=1,scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = W * H
    fr = [raw[i:i + n] for i in range(0, len(raw) - n + 1, n)]
    marks = [a] + cuts + [b]
    start = 0
    for k in range(1, len(fr)):
        if sum(abs(x - y) for x, y in zip(fr[start], fr[k])) / n > THRESHOLD:
            marks.append(a + k)
            start = k
        elif any(a + start < c <= a + k for c in cuts):
            start = k
    marks.sort()
    return max(y - x for x, y in zip(marks, marks[1:]))


def mmss(t: float) -> str:
    return f"{int(t) // 60}:{int(t) % 60:02d}"


def report(video: Path, timeline: Path | None = None) -> bool:
    f10 = changed(frames(video, 10))
    share = sum(f10) / len(f10)
    first = f10[:6]
    first_share = sum(first) / len(first)
    f5 = changed(frames(video, 5))
    cand = still_runs(f5, 5, MAX_STILL + 5)  # 20 s trở lên ở bước 5 s = nghi quá 15 s
    # Lấy mẫu 5 s ở 32x18 xám báo nhầm khi các cảnh tối/cùng nền giống nhau (b02 Phần 2, 3/12/2026: báo 0:35–0:55 trong khi
    # cứ ~3 s một cảnh). Kiểm lại từng chỗ nghi bằng dò cắt cảnh thật; chỉ giữ chỗ có một cảnh dài quá ngưỡng.
    runs, cleared = [], []
    for a, b in cand:
        hold = longest_hold(video, max(0.0, a - 5), b + 5)
        (runs if hold > MAX_STILL else cleared).append((a, b, hold))
    segs = json.loads(timeline.read_text(encoding="utf-8"))["segments"] if timeline else []

    def seg_at(t: float) -> str:
        for s in segs:
            if s["start"] <= t <= s["end"] + 1.5:
                return f" (đoạn {s['n']})"
        return ""

    ok = share >= MIN_SHARE and first_share >= MIN_FIRST and not runs
    print(f"{video.name}: {share:.0%} khoảng 10 s có hình mới (ngưỡng ≥ {MIN_SHARE:.0%}), "
          f"phút đầu {first_share:.0%} (ngưỡng ≥ {MIN_FIRST:.0%})")
    print("  Đối thủ đã đo (research/video-*.json): 80–97%, phút đầu phần lớn 100%.")
    for a, b, hold in runs:
        print(f"  ĐỨNG HÌNH {mmss(a)}–{mmss(b)}: cảnh dài nhất {hold:.1f} s theo cắt cảnh thật{seg_at(a)}")
    for a, b, hold in cleared:
        print(f"  (mẫu thô nghi đứng hình {mmss(a)}–{mmss(b)}, dò cắt cảnh thật: cảnh dài nhất {hold:.1f} s ≤ {MAX_STILL} s → không tính)")
    print("ĐẠT" if ok else "CHƯA ĐẠT: sửa trước khi gửi bản nháp (CLAUDE.md, Cách dựng).")
    return ok


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Đo nhịp hình bản xuất video, so với ngưỡng kênh.")
    ap.add_argument("video")
    ap.add_argument("--timeline", help="timeline.json để chỉ ra đoạn lời đọc ở chỗ đứng hình")
    a = ap.parse_args(argv)
    return 0 if report(Path(a.video), Path(a.timeline) if a.timeline else None) else 1


if __name__ == "__main__":
    sys.exit(main())
