// b03 Part 3 sound: music bed (YouTube Audio Library) 18 dB under the narration, rising only in pauses; quiet self-synthesised
// beds keyed on THIS part's shot ids (lesson A15) — wind for maps/3D, room tone for document/table shots; accents: typewriter
// ticks on the countdown/clock cards. Beds stay ≥ 8 dB under accents (R12). No sting, no swell on the ending.
import React from "react";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { SEGS_P3 } from "./segs";
import type { CutSeg } from "./cuts";

/** 0..1 "voice is speaking" at part time t (s), with 0.3 s ramps */
export const voiceK = (t: number) => {
  let k = 0;
  for (const [, a, b] of SEGS_P3) k = Math.max(k, Math.min(1, Math.max(0, Math.min(t - (a - 0.3), b + 0.3 - t) / 0.3)));
  return k;
};
const A = (f: string) => staticFile(`battle3d/audio/${f}`);
type Cue = { src: string; at: number; vol: number; len?: number; loop?: boolean; fade?: number; accent?: boolean };
const Clip: React.FC<Cue & { fps: number; voice: (t: number) => number }> = ({ src, at, vol, len, loop, fade = 0.4, fps, accent, voice }) => {
  const dur = len ? Math.max(1, Math.round(len * fps)) : undefined;
  const fadeF = Math.max(1, Math.round(fade * fps));
  return (
    <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={dur} layout="none">
      <Audio src={src} loop={loop}
        volume={(f: number) => {
          const inK = Math.min(1, f / fadeF), outK = dur ? Math.min(1, (dur - f) / fadeF) : 1;
          const v = voice(at + f / fps);
          return vol * Math.max(0, Math.min(inK, outK)) * (accent ? 1 - 0.5 * v : 1 - 0.6 * v);
        }} />
    </Sequence>
  );
};
export type BedKind = "map" | "room" | "outdoor" | "sea" | "none";
export const P3Sound: React.FC<{ segs: CutSeg[]; voice: (t: number) => number }> = ({ segs, voice }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const cues: Cue[] = [];
  for (const s of segs) {
    const t0 = s.from / fps, len = s.dur / fps + 0.3;
    const bed = s.bed ?? "map";
    if (bed === "map") cues.push({ src: A("amb_room.wav"), at: t0, vol: 0.12, len, loop: true });
    if (bed === "room") cues.push({ src: A("amb_room.wav"), at: t0, vol: 0.2, len, loop: true });
    if (bed === "outdoor") cues.push({ src: A("amb_wind.wav"), at: t0, vol: 0.22, len, loop: true });
    if (bed === "sea") cues.push({ src: A("amb_wind.wav"), at: t0, vol: 0.26, len, loop: true });
    for (const a of s.ticks ?? []) cues.push({ src: A("tick.wav"), at: t0 + a, vol: 0.32, accent: true });
  }
  // music: one YAL track, ~−18 dB under the voice (0.30 → 0.04), up in pauses
  const music = staticFile("music/yal-singularity-the-grey-room.mp3");
  return (
    <>
      <Audio src={music} loop volume={(f: number) => {
        const t = f / fps, v = voice(t);
        const tail = Math.min(1, (durationInFrames - f) / (2.5 * fps));
        return (0.3 - 0.26 * v) * Math.max(0, tail) * Math.min(1, f / 30);
      }} />
      {cues.map((c, i) => <Clip key={i} {...c} fps={fps} voice={voice} />)}
    </>
  );
};
