// Part 1 sound (4 layers, SKILL "4-layer sound"): bed (wind/forest/night/rain/room) + far battle + near + accents, under the
// recorded narration. Music: "Singularity", The Grey Room / Density & Time (YouTube Audio Library), high-passed at 120 Hz
// (music-p1.m4a), ~18 dB under the voice, up only in the pauses. Effects: tools/battle_sfx.py (self-synthesised).
import React from "react";
import { Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { SEGS } from "./timeline";

const A = (f: string) => staticFile(`episodes/b03-geneva-1954/sfx/${f}`); // stereo + low layer, scripts/b03_p1_sfx.sh
const FPS = 30;

/** 0..1: how much the voice is speaking at second s (soft edges 0.25 s) */
const voiceK = (s: number) => {
  let k = 0;
  for (const g of SEGS) {
    const a = Math.min(1, Math.max(0, (s - (g.start - 0.25)) / 0.25));
    const b = Math.min(1, Math.max(0, (g.end + 0.35 - s) / 0.35));
    k = Math.max(k, Math.min(a, b));
  }
  return k;
};

type Bed = { src: string; from: number; to: number; vol: number };
type Hit = { src: string; at: number; vol: number; rate?: number; len?: number };

// beds by shot ranges (absolute seconds, shots-p1.md)
const BEDS: Bed[] = [
  { src: "amb_wind.wav", from: 0, to: 17.4, vol: 0.18 },
  { src: "far_battle.wav", from: 0, to: 17.4, vol: 0.2 },
  { src: "amb_wind.wav", from: 17.4, to: 30.45, vol: 0.14 },
  { src: "far_battle.wav", from: 22.25, to: 25.9, vol: 0.12 },
  { src: "amb_wind.wav", from: 52.25, to: 65.47, vol: 0.16 },
  { src: "amb_forest.wav", from: 74.4, to: 79.6, vol: 0.16 },
  { src: "amb_forest.wav", from: 93.95, to: 102.55, vol: 0.18 },
  { src: "steps.wav", from: 93.95, to: 98.2, vol: 0.12 },
  { src: "creak.wav", from: 98.2, to: 102.55, vol: 0.1 },
  { src: "amb_forest.wav", from: 114.6, to: 129.55, vol: 0.16 },
  { src: "creak.wav", from: 122.55, to: 129.55, vol: 0.1 },
  { src: "amb_night.wav", from: 134.5, to: 137.7, vol: 0.16 },
  { src: "far_battle.wav", from: 134.5, to: 137.7, vol: 0.18 },
  { src: "amb_wind.wav", from: 147.3, to: 153.55, vol: 0.12 },
  { src: "far_battle.wav", from: 153.55, to: 158.2, vol: 0.18 },
  { src: "amb_rain.wav", from: 158.2, to: 162.3, vol: 0.2 },
  { src: "amb_night.wav", from: 162.3, to: 169.8, vol: 0.14 },
  { src: "amb_room.wav", from: 187.1, to: 191.7, vol: 0.14 },
  { src: "far_battle.wav", from: 187.1, to: 191.7, vol: 0.08 },
  { src: "amb_forest.wav", from: 197.6, to: 201.35, vol: 0.14 },
];

// accents (absolute seconds). 3D builders' event times; the A1 mine has ~0.5 s of hush before it (C4).
export const HITS: Hit[] = [
  { src: "gun_close.wav", at: 0.4, vol: 0.85 },
  { src: "gun_far.wav", at: 3.1, vol: 0.4, rate: 1.05 },
  { src: "gun_far.wav", at: 3.9, vol: 0.32, rate: 0.92 },
  { src: "gun_close.wav", at: 5.6, vol: 0.7, rate: 0.95 },
  { src: "flak.wav", at: 6.8, vol: 0.5 },
  { src: "flak.wav", at: 8.0, vol: 0.4, rate: 1.08 },
  { src: "plane_pass.wav", at: 6.69, vol: 0.18, len: 2.9 },
  { src: "gun_far.wav", at: 10.2, vol: 0.28, rate: 1.1 },
  { src: "gun_far.wav", at: 11.3, vol: 0.25, rate: 0.9 },
  { src: "gun_far.wav", at: 13.3, vol: 0.35 },
  { src: "gun_close.wav", at: 16.06, vol: 0.85, rate: 1.03 },
  { src: "plane_pass.wav", at: 17.4, vol: 0.35, len: 4.9 },
  { src: "whoosh.wav", at: 20.2, vol: 0.25 },
  { src: "plane_pass.wav", at: 52.25, vol: 0.38, len: 6.2 },
  { src: "rifle.wav", at: 135.3, vol: 0.25 },
  { src: "rifle.wav", at: 136.4, vol: 0.22, rate: 1.1 },
  { src: "gun_far.wav", at: 154.6, vol: 0.3 },
  { src: "rifle.wav", at: 156.6, vol: 0.32 },
  { src: "rifle.wav", at: 157.9, vol: 0.3, rate: 0.95 },
  { src: "blast_big.wav", at: 165.18, vol: 0.75 },
];
/** seconds of the hush before a big hit: beds dip ~10 dB in the 0.6 s before */
const BIG = [0.4, 16.06, 165.18];
const dip = (s: number) => {
  let k = 1;
  for (const h of BIG) {
    const d = h - s;
    if (d > 0 && d < 0.7) k = Math.min(k, 1 - 0.7 * Math.min(1, (0.7 - d) / 0.35));
  }
  return k;
};

export const P1Sound: React.FC = () => (
  <>
    {/* music: 0.36 in the clear, 0.045 under the voice (≈ −18 dB) */}
    <Audio src={staticFile("episodes/b03-geneva-1954/music-p1.m4a")} volume={(f) => 0.045 + (0.36 - 0.045) * (1 - voiceK(f / FPS))} />
    {BEDS.map((b, i) => (
      <Sequence key={"b" + i} from={Math.round(b.from * FPS)} durationInFrames={Math.round((b.to - b.from) * FPS)} layout="none">
        <Audio src={A(b.src)} loop
          volume={(f) => {
            const s = b.from + f / FPS, len = b.to - b.from, t = f / FPS;
            const edge = Math.min(1, t / 0.4, (len - t) / 0.4);
            return Math.max(0, b.vol * edge * dip(s) * (1 - 0.45 * voiceK(s)));
          }} />
      </Sequence>
    ))}
    {HITS.map((h, i) => (
      <Sequence key={"h" + i} from={Math.round(h.at * FPS)} durationInFrames={Math.round((h.len ?? 6) * FPS)} layout="none">
        <Audio src={A(h.src)} playbackRate={h.rate ?? 1} volume={h.vol} />
      </Sequence>
    ))}
  </>
);
