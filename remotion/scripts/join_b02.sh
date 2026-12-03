#!/bin/bash
# Ghép 4 phần b02 (bản `high`, âm thanh gốc) thành một video, chuẩn âm lượng cả video một lần, rồi đo.
#   bash remotion/scripts/join_b02.sh P1 P2 P3 P4 [OUT]
# P1..P4: đường dẫn bản high 1080p của từng phần (mỗi phần ở worktree riêng). OUT mặc định remotion/out/b02-final.mp4.
# - Video: nối cứng (mỗi phần đã mở/kết bằng cảnh riêng), mã lại H.264 CRF 16, 30 fps, yuv420p.
# - Âm thanh: nối liền, ở mỗi mối nối làm mờ 0,25 s cuối phần trước / đầu phần sau để không có tiếng "tách";
#   loudnorm 2 lượt về −14 LUFS, TP −1,5 trên CẢ video (không chuẩn từng phần: các phần sẽ lệch nhau).
# - Đo: pacing_check (checkout main), flash_check, silencedetect (lời đọc không được dừng > 2,5 s), blackdetect quanh mối nối.
# - Ghi thời điểm bắt đầu từng phần vào OUT.parts.txt (dùng làm chapter).
set -euo pipefail
[ $# -ge 4 ] || { echo "cần 4 file"; exit 2; }
HERE="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(git -C "$HERE" rev-parse --show-toplevel)"
MAIN="$(git -C "$HERE" worktree list | head -1 | awk '{print $1}')"
OUT="${5:-$HERE/out/b02-final.mp4}"
TMP="$HERE/out/join-tmp"; mkdir -p "$TMP"
F=0.25

durs=(); starts=(); t=0
for i in 1 2 3 4; do
  f="${!i}"; [ -f "$f" ] || { echo "thiếu $f"; exit 2; }
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  durs+=("$d"); starts+=("$t"); t=$(python3 -c "print($t+$d)")
done

# mỗi phần: chuẩn hoá khung + làm mờ âm ở hai đầu
for i in 1 2 3 4; do
  f="${!i}"; d="${durs[$((i-1))]}"
  af="afade=t=in:st=0:d=$F,afade=t=out:st=$(python3 -c "print(max(0,$d-$F))"):d=$F"
  [ "$i" = 1 ] && af="afade=t=out:st=$(python3 -c "print(max(0,$d-$F))"):d=$F"
  [ "$i" = 4 ] && af="afade=t=in:st=0:d=$F"
  # đã chuẩn bị sẵn (cùng file nguồn, mới hơn nguồn) thì dùng lại: cho phép mã sẵn từng phần khi nó vừa render xong
  if [ -f "$TMP/p$i.mov" ] && [ "$TMP/p$i.mov" -nt "$f" ] && [ "$(cat "$TMP/p$i.src" 2>/dev/null)" = "$f" ]; then echo "dùng lại p$i"; continue; fi
  echo "$f" > "$TMP/p$i.src"
  ffmpeg -v error -y -i "$f" -vf "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -crf 16 -preset medium \
    -af "aresample=48000,$af" -c:a pcm_s16le "$TMP/p$i.mov"
done
printf "file '%s'\n" "$TMP/p1.mov" "$TMP/p2.mov" "$TMP/p3.mov" "$TMP/p4.mov" > "$TMP/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy "$TMP/joined.mov"

# loudnorm 2 lượt
M=$(ffmpeg -hide_banner -i "$TMP/joined.mov" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
LN="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
ffmpeg -v error -y -i "$TMP/joined.mov" -c:v copy -af "$LN,aresample=48000" -c:a aac -b:a 320k -movflags +faststart "$OUT"
ffmpeg -v error -y -i "$OUT" -vf scale=1280:720:flags=lanczos -c:v libx264 -crf 24 -preset slow -c:a aac -b:a 160k "${OUT%.mp4}-720p.mp4"

{ for i in 1 2 3 4; do python3 -c "s=${starts[$((i-1))]};print(f'Phần $i  {int(s)//60}:{int(s)%60:02d}  ({s:.2f} s, dài ${durs[$((i-1))]} s)')"; done; } | tee "$OUT.parts.txt"
echo "--- đo"
ffmpeg -hide_banner -i "$OUT" -af ebur128 -f null - 2>&1 | grep -E "^\s+(I|LRA):" | head -2
python3 "$MAIN/tools/pacing_check.py" "$OUT" || true
python3 "$ROOT/tools/flash_check.py" "$OUT" | tail -2 || true
echo "khoảng lặng > 2,5 s:"; ffmpeg -hide_banner -i "$OUT" -af silencedetect=n=-40dB:d=2.5 -f null - 2>&1 | grep -E "silence_(start|end)" || echo "  không có"
for i in 2 3 4; do s=${starts[$((i-1))]}; a=$(python3 -c "print(max(0,$s-1.5))")
  echo "mối nối Phần $i:"; ffmpeg -hide_banner -ss "$a" -t 3 -i "$OUT" -vf blackdetect=d=0.1:pix_th=0.08 -an -f null - 2>&1 | grep -o "black_start.*" || echo "  không khung đen"; done
ls -la "$OUT" "${OUT%.mp4}-720p.mp4"
