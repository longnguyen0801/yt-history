#!/usr/bin/env bash
# b03 Part 1: stereo versions of the mono battle_sfx files (Pearl Harbor review D1: side ~8–12 dB under mid) and a 20–100 Hz
# low layer on the gun and the A1 mine (D2). Input public/battle3d/audio/*.wav (tools/battle_sfx.py), output
# public/episodes/b03-geneva-1954/sfx/*.wav. Run from remotion/:  bash scripts/b03_p1_sfx.sh
set -euo pipefail
A=public/battle3d/audio
O=public/episodes/b03-geneva-1954/sfx
mkdir -p "$O"
SIDE='[0:a]asplit=2[m][s];[s]adelay=13,highpass=f=70,volume=0.6[sd];[m][sd]join=inputs=2:channel_layout=stereo[j];[j]pan=stereo|c0=c0+c1|c1=c0-c1'
for f in far_battle amb_wind amb_forest amb_night amb_rain flak plane_pass rifle steps creak amb_room whoosh gun_far; do
  ffmpeg -v error -y -i "$A/$f.wav" -filter_complex "${SIDE}[o]" -map "[o]" -ar 48000 "$O/$f.wav"
done
lowmix() {
  ffmpeg -v error -y -i "$A/$1.wav" -f lavfi -i "aevalsrc='0.9*sin(2*PI*(35*t+35*(1-exp(-t*3))/3))*exp(-t*$2)':s=48000:d=4" \
    -filter_complex "${SIDE}[st];[1:a]lowpass=f=100,pan=stereo|c0=c0|c1=c0[lo];[st][lo]amix=inputs=2:normalize=0:weights=1 0.55,alimiter=limit=0.95[o]" \
    -map "[o]" -ar 48000 "$O/$1.wav"
}
lowmix gun_close 2.2
lowmix blast_big 1.2
for f in far_battle gun_close blast_big; do
  m=$(ffmpeg -i "$O/$f.wav" -af "pan=mono|c0=0.5*c0+0.5*c1,volumedetect" -f null - 2>&1 | grep -o "mean_volume: [-0-9.]*" | awk '{print $2}')
  s=$(ffmpeg -i "$O/$f.wav" -af "pan=mono|c0=0.5*c0-0.5*c1,volumedetect" -f null - 2>&1 | grep -o "mean_volume: [-0-9.]*" | awk '{print $2}')
  echo "$f mid $m side $s"
done
