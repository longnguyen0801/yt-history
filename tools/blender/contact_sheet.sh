#!/bin/sh
# Contact sheet of an RGBA PNG sequence over mid grey (checks alpha, framing, glow).
# usage: contact_sheet.sh <plate_dir> <out.png> [step=10] [cols=4]
# Frames are composited over #808080, every <step>th frame, tiled, half size; frames 1, 1+step, ... left-to-right.
set -e
DIR=$1; OUT=$2; STEP=${3:-10}; COLS=${4:-4}
N=$(ls "$DIR"/frame_*.png | wc -l | tr -d ' ')
ROWS=$(( ((N + STEP - 1) / STEP + COLS - 1) / COLS ))
/opt/homebrew/bin/ffmpeg -v error -y -start_number 1 -i "$DIR/frame_%04d.png" \
  -f lavfi -i "color=c=0x808080:s=1280x720" \
  -filter_complex "[1][0]overlay=shortest=1:format=auto,select='not(mod(n\,$STEP))',scale=640:360,tile=${COLS}x${ROWS}:padding=4:color=black" \
  -frames:v 1 "$OUT"
echo "$OUT"
