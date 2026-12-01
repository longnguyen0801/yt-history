#!/usr/bin/env python3
"""Kiểm tra nhấp nháy (an toàn cho người động kinh nhạy sáng) trên một video đã render.

    python3 tools/flash_check.py remotion/out/dbp-demo-high-final.mp4

Cách làm (đơn giản hoá theo WCAG 2.3.1 / ITU-R BT.1702): lấy độ sáng trung bình từng khung (ffmpeg signalstats),
một "lần nháy" là cặp thay đổi sáng lên rồi tối xuống (hoặc ngược lại) với chênh lệch ≥ 10% độ sáng tối đa
khi khung tối hơn dưới 0,8. Quá 3 lần nháy trong bất kỳ 1 giây nào là KHÔNG ĐẠT. Chỉ đo trung bình cả khung
(không đo vùng 25% màn hình như chuẩn đầy đủ), nên coi là cảnh báo sớm, không thay kiểm định chính thức.
Cũng báo khung có thay đổi sáng đột ngột lớn (≥ 25%) để xem lại chớp nổ.
"""
import re
import subprocess
import sys


def lumas(path):
    out = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path, "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    vals = [float(m) / 255.0 for m in re.findall(r"YAVG=([0-9.]+)", out)]
    fps_m = re.search(r"(\d+(?:\.\d+)?) fps", out)
    return vals, float(fps_m.group(1)) if fps_m else 30.0


def main(path):
    y, fps = lumas(path)
    if not y:
        print("Không đọc được độ sáng khung nào.")
        return 2
    # transitions: local extrema with a big enough swing
    events = []  # (frame, direction)
    last_ext, last_dir = y[0], 0
    for i in range(1, len(y)):
        d = y[i] - last_ext
        if abs(d) >= 0.10 and min(y[i], last_ext) < 0.8:
            dirn = 1 if d > 0 else -1
            if dirn != last_dir:
                events.append((i, dirn))
                last_dir = dirn
            last_ext = y[i]
        elif (d > 0 and last_dir == 1) or (d < 0 and last_dir == -1):
            last_ext = y[i]
    flashes = [events[k][0] for k in range(1, len(events))]  # each pair of opposite transitions = one flash
    win = int(round(fps))
    worst, worst_at = 0, 0
    for i in range(len(y)):
        n = sum(1 for f in flashes if i <= f < i + win) // 2
        if n > worst:
            worst, worst_at = n, i
    jumps = [i for i in range(1, len(y)) if abs(y[i] - y[i - 1]) >= 0.25]
    print(f"{len(y)} khung, {fps:g} fps. Nhiều nháy nhất trong 1 giây: {worst} (từ giây {worst_at / fps:.1f}).")
    if jumps:
        print("Khung đổi sáng đột ngột ≥ 25%:", ", ".join(f"{j / fps:.2f}s" for j in jumps[:20]))
    ok = worst <= 3
    print("ĐẠT" if ok else "KHÔNG ĐẠT: giảm chớp sáng hoặc giãn khoảng cách giữa các chớp")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
