// b03 Part 2 sound (same scheme as Part 3 for a seamless join): YAL music bed ~18 dB under the narration, up only in pauses;
// quiet self-synthesised beds keyed on THIS part's shot designs (lesson A15); accents: typewriter ticks, Route 19 gunfire and mortar
// thumps far off (ambush seen from ~1.5 km: no close impacts). Beds stay ≥ 8 dB under accents (R12). No sting, no swell.
import React from "react";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { SEGS } from "./segs";

export const voiceK = (t: number) => {
  let k = 0;
  for (const s of SEGS) k = Math.max(k, Math.min(1, Math.max(0, Math.min(t - (s.start - 0.3), s.end + 0.3 - t) / 0.3)));
  return k;
};
const A = (f: string) => staticFile(`battle3d/audio/${f}`);
type Cue = { src: string; at: number; vol: number; len?: number; loop?: boolean; fade?: number; accent?: boolean; rate?: number };
const Clip: React.FC<Cue & { fps: number }> = ({ src, at, vol, len, loop, fade = 0.4, fps, accent, rate }) => {
  const dur = len ? Math.max(1, Math.round(len * fps)) : undefined;
  const fadeF = Math.max(1, Math.round(fade * fps));
  return (
    <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={dur} layout="none">
      <Audio src={src} loop={loop} playbackRate={rate}
        volume={(f: number) => {
          const inK = Math.min(1, f / fadeF), outK = dur ? Math.min(1, (dur - f) / fadeF) : 1;
          const v = voiceK(at + f / fps);
          return vol * Math.max(0, Math.min(inK, outK)) * (accent ? 1 - 0.5 * v : 1 - 0.6 * v);
        }} />
    </Sequence>
  );
};
export type SoundShot = { id: string; a: number; b: number; design: string };
/** typewriter tick times (s from shot start) for cards that type */
const TICKS: Record<string, number[]> = {
  S08: [0.5, 0.6, 0.7, 2.4, 2.5, 2.6, 2.7], S10: [0.9, 1.0, 1.1, 1.2], S14: [0.4, 0.5], S22: [0.4, 0.8, 1.2, 6.3], S33: [0.3, 0.4, 0.5, 0.6],
  S15: [0.2, 0.3, 0.4, 0.7, 0.8, 1.2, 1.3], S49: [0.4, 0.8, 1.2, 3.2],
};
export const P2Sound: React.FC<{ shots: SoundShot[] }> = ({ shots }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const cues: Cue[] = [];
  for (const s of shots) {
    const t0 = s.a, len = s.b - s.a + 0.3;
    const d = s.design;
    if (d.startsWith("3d:Room") || /nineseat|offers|foragainst|accounts|namestack|countdown|quote|doc:/.test(d)) cues.push({ src: A("amb_room.wav"), at: t0, vol: 0.18, len, loop: true });
    else if (d.startsWith("3d:Coast")) cues.push({ src: A("amb_wind.wav"), at: t0, vol: 0.26, len, loop: true });
    else if (d.startsWith("3d:R19")) cues.push({ src: A("amb_wind.wav"), at: t0, vol: 0.22, len, loop: true });
    else cues.push({ src: A("amb_room.wav"), at: t0, vol: 0.1, len, loop: true });
    for (const k of TICKS[s.id] ?? []) cues.push({ src: A("tick.wav"), at: t0 + k, vol: 0.3, accent: true });
    // Route 19: the column's engines as a low far rumble; the ambush as far gunfire + mortar thumps (seen from ~1.5 km)
    if (s.id === "S32" || s.id === "S33" || s.id === "S35") cues.push({ src: A("air_rumble.wav"), at: t0, vol: 0.16, len, loop: true, rate: 0.7 });
    if (s.id === "S36") {
      cues.push({ src: A("far_battle.wav"), at: t0, vol: 0.35, len: len + 0.6, fade: 0.25 });
      [0.15, 0.9, 1.7, 2.4].forEach((k, i) => cues.push({ src: A("gun_far.wav"), at: t0 + k, vol: 0.5, accent: true, rate: 0.9 + 0.07 * i }));
      [0.6, 1.9].forEach((k, i) => cues.push({ src: A("blast_big.wav"), at: t0 + k, vol: 0.28, accent: true, rate: 1.1 - 0.1 * i }));
    }
  }
  const music = staticFile("music/yal-singularity-the-grey-room.mp3");
  return (
    <>
      <Audio src={music} loop trimBefore={Math.round(150 * fps)} volume={(f: number) => {
        const t = f / fps, v = voiceK(t);
        const tail = Math.min(1, (durationInFrames - f) / (2.5 * fps));
        return (0.3 - 0.26 * v) * Math.max(0, tail) * Math.min(1, f / 30);
      }} />
      {cues.map((c, i) => <Clip key={i} {...c} fps={fps} />)}
    </>
  );
};
