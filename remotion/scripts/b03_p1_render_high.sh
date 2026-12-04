#!/usr/bin/env bash
# b03 Part 1 `high` render in fresh-process video segments (INBOX 4/12 Part 3 OOM workaround), audio once as WAV, concat,
# mux, master to −14 LUFS (volume + alimiter, see docs/handoff-b03-p1.md). Run from remotion/ AFTER checking that no other
# part is rendering (pgrep -fl "remotion render"). Usage: bash scripts/b03_p1_render_high.sh
set -euo pipefail
B=out/bundleP1
O=out/b03p1/high
TOTAL=6315   # part1Frames()
SEG=1200
mkdir -p "$O"
: > "$O/list.txt"
a=0
while [ $a -lt $TOTAL ]; do
  b=$(( a + SEG - 1 )); [ $b -ge $TOTAL ] && b=$(( TOTAL - 1 ))
  f="$O/seg_$(printf %05d $a).mp4"
  if [ ! -s "$f" ]; then
    echo "segment $a-$b $(date +%H:%M:%S)"
    npx remotion render "$B" B03Part1 "$f" --gl=angle --concurrency=2 --crf=16 --timeout=120000 --log=error --muted --frames=$a-$b
  fi
  echo "file '$(basename "$f")'" >> "$O/list.txt"
  a=$(( b + 1 ))
done
echo "audio $(date +%H:%M:%S)"
[ -s "$O/audio.wav" ] || npx remotion render "$B" B03Part1 "$O/audio.wav" --codec=wav --concurrency=2 --timeout=120000 --log=error
ffmpeg -v error -y -f concat -safe 0 -i "$O/list.txt" -c copy "$O/video.mp4"
I=$(ffmpeg -nostats -i "$O/audio.wav" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated loudness" | grep -o "I: *[-0-9.]*" | awk '{print $2}')
G=$(python3 -c "print(round(-14 - ($I) + 0.6, 2))")
echo "measured I=$I LUFS, gain $G dB"
ffmpeg -v error -y -i "$O/video.mp4" -i "$O/audio.wav" -map 0:v -map 1:a -c:v copy \
  -af "volume=${G}dB,aresample=192000,alimiter=limit=0.74:attack=1:level=false,aresample=48000" -c:a aac -b:a 320k -ar 48000 -shortest out/b03p1/b03p1-high-final.mp4
echo "done $(date +%H:%M:%S)"
