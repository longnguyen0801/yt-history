"""Nhạc nền TẠM, tự tổng hợp bằng ffmpeg (không có giấy phép của ai khác: ta tự tạo).

Dùng để dựng thử cho đến khi có bài từ YouTube Audio Library. Nền pad trầm, giọng thứ, đổi hợp âm chậm,
thêm lớp tiếng ồn nâu rất nhỏ cho "không khí phòng lưu trữ".

    python3 tools/temp_music.py 175 remotion/public/music/temp-ambient.mp3
"""

import subprocess
import sys
import tempfile
from pathlib import Path

SR = 44100
CHORD_LEN = 12.0  # giây mỗi hợp âm
XF = 4.0  # giây chồng giữa hai hợp âm
# Dm – Bb – F – Am, quãng trầm
CHORDS = [
    [73.42, 110.0, 146.83, 174.61],
    [58.27, 87.31, 146.83, 174.61],
    [87.31, 130.81, 174.61, 220.0],
    [55.0, 82.41, 130.81, 164.81],
]


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def chord_expr(freqs):
    # mỗi nốt hai sóng sin lệch nhẹ (chorus), bè trên nhỏ hơn; đường bao phồng lên rồi lắng xuống
    parts = []
    for i, f in enumerate(freqs):
        amp = 0.16 / (1 + i * 0.45)
        parts.append(f"{amp}*sin(2*PI*{f}*t)+{amp * 0.7}*sin(2*PI*{f * 1.004}*t+1)")
    # lớp cao rất nhỏ (gấp đôi hai nốt trên) để loa điện thoại vẫn nghe được
    for f in freqs[-2:]:
        parts.append(f"0.035*sin(2*PI*{f * 2}*t)*(0.5+0.5*sin(2*PI*0.13*t))")
    env = f"(0.55+0.45*sin(PI*t/{CHORD_LEN}))"
    return f"({'+'.join(parts)})*{env}"


def main(seconds: float, out: Path):
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        segs = []
        n = int(seconds // (CHORD_LEN - XF)) + 2
        for k in range(n):
            seg = d / f"c{k}.wav"
            ff("-f", "lavfi", "-i", f"aevalsrc='{chord_expr(CHORDS[k % len(CHORDS)])}':s={SR}:d={CHORD_LEN}", str(seg))
            segs.append(seg)
        # nối các hợp âm bằng crossfade
        cur = segs[0]
        for k, seg in enumerate(segs[1:], 1):
            nxt = d / f"m{k}.wav"
            ff("-i", str(cur), "-i", str(seg), "-filter_complex", f"acrossfade=d={XF}:c1=qsin:c2=qsin", str(nxt))
            cur = nxt
        ff(
            "-i", str(cur),
            "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.03:d={seconds}:r={SR}",
            "-filter_complex",
            "[0]lowpass=f=1400,aecho=0.8:0.7:120|260:0.35|0.22,atrim=0:" + str(seconds) + "[pad];"
            "[1]lowpass=f=350[n];"
            "[pad][n]amix=inputs=2:weights=1 0.6:normalize=0,"
            f"afade=t=in:d=3,afade=t=out:st={seconds - 4}:d=4,loudnorm=I=-24:TP=-3",
            "-ac", "2", "-b:a", "192k", str(out),
        )
    print(f"{seconds:.0f}s → {out}")


if __name__ == "__main__":
    main(float(sys.argv[1]), Path(sys.argv[2]))
