// Sound for the Điện Biên Phủ demo: narration (ElevenLabs, Daniel Santorro, episodes/b01-dien-bien-phu/script.md),
// effects synthesised by tools/battle_sfx.py, and the self-made TEMP music bed from tools/temp_music.py
// (to be replaced by a YouTube Audio Library track before anything is published).
import React from "react";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { GUN_FIRES } from "./sets3d2";
import { ASSAULT_BLASTS, BOMB_HITS, RELEASE } from "./sets3d3";
import { rng } from "../../../components/battle3d/tex";

const A = (f: string) => staticFile(`battle3d/audio/${f}`);
const VOICE = [
  "001-44b0f299c6c0.mp3",
  "002-49709d66e88f.mp3",
  "003-da81dcbf461d.mp3",
  "004-2bb4e49f941e.mp3",
  "005-2dfe02078a5a.mp3",
  "006-5a351a911181.mp3",
  "007-8c0a5be25fe9.mp3",
  "008-c73e1b5aebb1.mp3",
].map((f) => staticFile(`battle3d/voice/${f}`));
const VOICE_LEN = [8.96, 4.55, 10.87, 6.5, 11.15, 8.73, 9.8, 3.48];

type Cue = { src: string; at: number; vol?: number; len?: number; loop?: boolean; fade?: number; rate?: number };

const Clip: React.FC<Cue & { fps: number }> = ({ src, at, vol = 1, len, loop, fade = 0.4, fps, rate = 1 }) => {
  const dur = len ? Math.round(len * fps) : undefined;
  const fadeF = Math.max(1, Math.round(fade * fps));
  return (
    <Sequence from={Math.round(at * fps)} durationInFrames={dur} layout="none">
      <Audio
        src={src}
        loop={loop}
        playbackRate={rate}
        volume={(f: number) => {
          const inK = Math.min(1, f / fadeF);
          const outK = dur ? Math.min(1, (dur - f) / fadeF) : 1;
          return vol * Math.max(0, Math.min(inK, outK));
        }}
      />
    </Sequence>
  );
};

export const DemoSound: React.FC<{ starts: Record<string, number>; total: number }> = ({ starts, total }) => {
  const { fps } = useVideoConfig();
  const S = (id: string) => starts[id] / fps; // shot start, seconds
  // narration placed on the shots it describes
  const vAt = [S("mapA") + 0.6, S("mapA") + 10.0, S("porters") + 0.5, S("haul") + 0.4, S("mapB") + 1.5, S("drop") + 0.6, S("guns") + 0.8, S("end") + 0.6];
  // 0..1, ramps over 0.6 s around each narration line, so the music ducks smoothly
  const duck = (t: number) => Math.max(0, ...vAt.map((a, i) => Math.min(1, Math.max(0, Math.min(t - (a - 0.6), a + VOICE_LEN[i] + 0.6 - t) / 0.6))));
  const cues: Cue[] = [];
  // opening: the guns open fire on 13 March
  cues.push({ src: A("amb_wind.wav"), at: 0, len: S("mapA") + 0.6, vol: 0.4, loop: true, fade: 0.3 });
  [18, 52, 88].forEach((f, i) => cues.push({ src: A("gun_close.wav"), at: f / fps, vol: 1, rate: 1 - i * 0.05, fade: 0.01 }));
  // map A: pins, the Điện Biên Phủ hit, the zoom
  [0.5, 0.9, 1.3, 1.7, 2.1, 2.5].forEach((t) => cues.push({ src: A("tick.wav"), at: S("mapA") + t, vol: 0.35 }));
  cues.push({ src: A("hit.wav"), at: S("mapA") + 3.0, vol: 0.5 });
  cues.push({ src: A("whoosh.wav"), at: S("mapA") + 9.0, vol: 0.5 });
  // forest: porters + haul
  cues.push({ src: A("amb_forest.wav"), at: S("porters"), len: (starts.mapB - starts.porters) / fps + 0.6, vol: 0.55, loop: true, fade: 0.8 });
  cues.push({ src: A("creak.wav"), at: S("porters") + 1, len: 10, vol: 0.18, loop: true, fade: 1 });
  cues.push({ src: A("creak.wav"), at: S("haul"), len: 7.5, vol: 0.3, loop: true, fade: 0.8 });
  // map B: strongpoints appear, siege steps
  [2.6, 2.9, 3.2, 3.5, 3.8, 4.1, 4.4, 4.7].forEach((t) => cues.push({ src: A("tick.wav"), at: S("mapB") + t, vol: 0.28 }));
  [10.5, 12.9, 15.2, 17.2, 19.6, 23.8, 25.4, 27.4, 29.0, 30.2, 31.4].forEach((t, i) => cues.push({ src: A(i === 0 ? "gun_far.wav" : "hit.wav"), at: S("mapB") + t, vol: i === 0 ? 0.9 : 0.35 }));
  cues.push({ src: A("whoosh.wav"), at: S("valley") - 0.4, vol: 0.55 });
  // valley floor: wind, the plane, distant guns
  cues.push({ src: A("amb_wind.wav"), at: S("valley"), len: (starts.guns - starts.valley) / fps + 0.6, vol: 0.5, loop: true, fade: 1 });
  cues.push({ src: A("plane_pass.wav"), at: S("drop") + 0.2, vol: 0.75 });
  cues.push({ src: A("gun_far.wav"), at: S("trench") + 0.8, vol: 0.9 });
  cues.push({ src: A("gun_far.wav"), at: S("trench") + 3.4, vol: 0.7 });
  // assault: rifle fire both ways, shells bursting on the hill
  {
    const r = rng(5);
    // each shot slightly different (pitch and level), near ones louder
    for (let tt = 0.2; tt < 7.2; tt += 0.08 + r() * 0.24) cues.push({ src: A("rifle.wav"), at: S("assault") + tt, vol: 0.15 + r() * 0.3, rate: 0.85 + r() * 0.3, fade: 0.01 });
  }
  ASSAULT_BLASTS.forEach((b, i) => cues.push({ src: A("gun_close.wav"), at: S("assault") + b.at, vol: 0.4 + b.size * 0.3, rate: 0.9 + (i % 3) * 0.06, fade: 0.01 }));
  // air strike: the dive, the bombs' whistle, the blasts; the guns below keep firing
  cues.push({ src: A("dive.wav"), at: S("air") + 0.1, vol: 0.8 });
  RELEASE.forEach((tr) => cues.push({ src: A("whistle.wav"), at: S("air") + tr, vol: 0.55 }));
  BOMB_HITS.forEach((h, i) => cues.push({ src: A("blast_big.wav"), at: S("air") + h, vol: 1.0, rate: i ? 0.93 : 1, fade: 0.01 }));
  GUN_FIRES.forEach((f) => cues.push({ src: A("gun_close.wav"), at: S("air") + f / fps, vol: 0.45 }));
  // guns
  cues.push({ src: A("amb_wind.wav"), at: S("guns"), len: (starts.end - starts.guns) / fps + 0.6, vol: 0.35, loop: true, fade: 0.8 });
  GUN_FIRES.forEach((f, i) => cues.push({ src: A("gun_close.wav"), at: S("guns") + f / fps, vol: 0.95, rate: 1 - i * 0.04, fade: 0.01 }));
  return (
    <>
      {VOICE.map((src, i) => (
        <Clip key={"v" + i} src={src} at={vAt[i]} fps={fps} fade={0.05} />
      ))}
      {cues.map((c, i) => (
        <Clip key={i} {...c} fps={fps} />
      ))}
      {/* temp music bed: about 18 dB under the voice, up in the pauses and on the end card */}
      <Audio
        src={A("music_temp.mp3")}
        volume={(f: number) => {
          const t = f / fps;
          const base = 0.42 - 0.3 * duck(t);
          const out = Math.min(1, Math.max(0, (total - f) / (1.5 * fps)));
          const inn = Math.min(1, f / (1.5 * fps));
          return base * out * inn;
        }}
      />
    </>
  );
};
