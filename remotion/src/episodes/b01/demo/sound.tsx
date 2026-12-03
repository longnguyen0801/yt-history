// Sound for the Điện Biên Phủ demo: narration (ElevenLabs, Daniel Santorro, episodes/b01-dien-bien-phu/script.md),
// effects synthesised by tools/battle_sfx.py, and the self-made TEMP music bed from tools/temp_music.py
// (to be replaced by a YouTube Audio Library track before anything is published).
import React from "react";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { GUN_FIRES } from "./sets3d2";
import { ASSAULT_BLASTS, BOMB_HITS, RELEASE } from "./sets3d3";
import { rng } from "../../../components/battle3d/tex";
import { SIEGE_EVENT_TIMES, SIEGE_PIN_TIMES } from "./MapScenes";
import { NIGHT_BLASTS, FLAK } from "./ShotsNight";
import { TRENCH_HITS } from "./sets3d2";
import { FR_HIT } from "./sets3d4";
import { shotTimes, trooperGun } from "../../../components/battle3d/troops";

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

type Cue = { src: string; at: number; vol?: number; len?: number; loop?: boolean; fade?: number; rate?: number; dip?: number[] };

/** bed layers dip ~10 dB in the half second before a big blast and come back with it (a breath before the hit) */
const dipK = (t: number, hits: number[]) => {
  let k = 1;
  for (const h of hits) {
    const d = h - t;
    if (d > 0 && d < 0.7) k = Math.min(k, 1 - 0.7 * Math.min(1, (0.7 - d) / 0.35));
  }
  return k;
};

const Clip: React.FC<Cue & { fps: number }> = ({ src, at, vol = 1, len, loop, fade = 0.4, fps, rate = 1, dip }) => {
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
          return vol * Math.max(0, Math.min(inK, outK)) * (dip ? dipK(at + f / fps, dip) : 1);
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
  const has = (id: string) => starts[id] !== undefined;
  const span = (a: string, b: string) => (starts[b] - starts[a]) / fps + 0.6;
  // big hits: the bed layers take a breath just before them (competitor study: silence before the big blast)
  const BIG = [
    ...[18, 52, 88].map((f) => f / fps),
    ...BOMB_HITS.map((h) => S("air") + h),
    ...GUN_FIRES.map((f) => S("guns") + f / fps),
  ];
  // FOUR LAYERS per scene: bed (place), far (battle beyond the frame), near (people, things), accents (shots, blasts)
  const bed = (src: string, a: string, b: string, vol: number) => cues.push({ src: A(src), at: S(a), len: span(a, b), vol, loop: true, fade: 0.8, dip: BIG });
  const far = (a: string, b: string, vol: number) => cues.push({ src: A("far_battle.wav"), at: S(a), len: span(a, b), vol, loop: true, fade: 1, dip: BIG });
  // opening: the guns open fire on 13 March
  cues.push({ src: A("amb_wind.wav"), at: 0, len: S("mapA") + 0.6, vol: 0.4, loop: true, fade: 0.3, dip: BIG });
  cues.push({ src: A("far_battle.wav"), at: 0, len: S("mapA") + 0.6, vol: 0.35, loop: true, fade: 0.3, dip: BIG });
  [18, 52, 88].forEach((f, i) => cues.push({ src: A("gun_close.wav"), at: f / fps, vol: 1, rate: 1 - i * 0.05, fade: 0.01 }));
  // map A: pins, the Điện Biên Phủ hit, the zoom
  [0.5, 0.9, 1.3, 1.7, 2.1, 2.5].forEach((t) => cues.push({ src: A("tick.wav"), at: S("mapA") + t, vol: 0.35 }));
  cues.push({ src: A("hit.wav"), at: S("mapA") + 3.0, vol: 0.5 });
  cues.push({ src: A("whoosh.wav"), at: S("mapA") + 9.0, vol: 0.5 });
  // forest road: porters, the forces map (forest stays under it, low), the gun haul
  bed("amb_forest.wav", "porters", "mapB", 0.55);
  far("porters", "mapB", 0.12);
  cues.push({ src: A("steps.wav"), at: S("porters"), len: span("porters", "mapForces"), vol: 0.22, loop: true, fade: 0.6 });
  cues.push({ src: A("creak.wav"), at: S("porters") + 1, len: span("porters", "mapForces") - 1, vol: 0.18, loop: true, fade: 1 });
  cues.push({ src: A("creak.wav"), at: S("haul"), len: span("haul", "mapB"), vol: 0.3, loop: true, fade: 0.8 });
  cues.push({ src: A("steps.wav"), at: S("haul"), len: span("haul", "mapB"), vol: 0.3, loop: true, fade: 0.6, rate: 0.8 });
  // command posts: room tone, distant battle through the earth, the field telephone; a hit on the French post (FR_HIT)
  if (has("hqVM")) {
    cues.push({ src: A("amb_room.wav"), at: S("hqVM"), len: span("hqVM", "mapB"), vol: 0.5, fade: 0.5 });
    cues.push({ src: A("phone.wav"), at: S("hqVM") + 0.8, vol: 0.35 });
  }
  if (has("hqFrench")) {
    cues.push({ src: A("amb_room.wav"), at: S("hqFrench"), len: span("hqFrench", "trench"), vol: 0.55, fade: 0.5 });
    cues.push({ src: A("far_battle.wav"), at: S("hqFrench"), len: span("hqFrench", "trench"), vol: 0.35, loop: true, fade: 0.5 });
    cues.push({ src: A("gun_far.wav"), at: S("hqFrench") + FR_HIT / fps, vol: 1.0, rate: 0.9, fade: 0.01 });
  }
  if (has("sandTable")) cues.push({ src: A("amb_room.wav"), at: S("sandTable"), len: span("sandTable", "valley"), vol: 0.35, fade: 0.6 });
  // map B: strongpoints appear, siege steps
  SIEGE_PIN_TIMES.forEach((t) => cues.push({ src: A("tick.wav"), at: S("mapB") + t, vol: 0.28 }));
  SIEGE_EVENT_TIMES.forEach((t, i) => cues.push({ src: A(i === 0 ? "gun_far.wav" : "hit.wav"), at: S("mapB") + t, vol: i === 0 ? 0.9 : 0.35 }));
  cues.push({ src: A("whoosh.wav"), at: S("valley") - 0.4, vol: 0.55 });
  // valley and the fighting: wind bed, distant battle all along, the night has crickets instead of wind
  bed("amb_wind.wav", "valley", "night", 0.5);
  far("valley", "rain", 0.4);
  // assault: rifle fire both ways, shells bursting on the hill, men running
  {
    const r = rng(5);
    for (let tt = 0.2; tt < 7.2; tt += 0.08 + r() * 0.24) cues.push({ src: A("rifle.wav"), at: S("assault") + tt, vol: (0.15 + r() * 0.3) * 0.7, rate: 0.85 + r() * 0.3, fade: 0.01 });
  }
  cues.push({ src: A("steps.wav"), at: S("assault"), len: 7.5, vol: 0.3, loop: true, rate: 1.5, fade: 0.4 });
  ASSAULT_BLASTS.forEach((b, i) => cues.push({ src: A("gun_close.wav"), at: S("assault") + b.at, vol: 0.4 + b.size * 0.3, rate: 0.9 + (i % 3) * 0.06, fade: 0.01 }));
  // night assault (13 March, evening): crickets under the battle, flares, rifles, shells
  if (has("night")) {
    bed("amb_night.wav", "night", "air", 0.45);
    const r = rng(9);
    for (let tt = 0.3; tt < 6.8; tt += 0.1 + r() * 0.3) cues.push({ src: A("rifle.wav"), at: S("night") + tt, vol: (0.12 + r() * 0.25) * 0.7, rate: 0.85 + r() * 0.3, fade: 0.01 });
    NIGHT_BLASTS.forEach((b, i) => cues.push({ src: A("gun_close.wav"), at: S("night") + b.at, vol: 0.35 + b.size * 0.25, rate: 0.88 + (i % 3) * 0.05, fade: 0.01 }));
  }
  // air strike: the dive, the bombs' whistle, the blasts; the guns below keep firing
  bed("amb_wind.wav", "air", "rain", 0.45);
  // one dive and one whistle per pass (two bombers), a stick of three blasts each
  RELEASE.forEach((tr, i) => cues.push({ src: A("dive.wav"), at: S("air") + Math.max(0.1, tr - 2.1), vol: i ? 0.65 : 0.8 }));
  RELEASE.forEach((tr) => cues.push({ src: A("whistle.wav"), at: S("air") + tr, vol: 0.55 }));
  BOMB_HITS.forEach((h, i) => cues.push({ src: A("blast_big.wav"), at: S("air") + h, vol: i % 3 === 0 ? 1.0 : 0.8, rate: [1, 0.93, 0.97, 0.9, 0.95, 0.88][i % 6], fade: 0.01 }));
  GUN_FIRES.forEach((f) => cues.push({ src: A("gun_close.wav"), at: S("air") + f / fps, vol: 0.45 }));
  // flak around the transport: engines, bursts high up (every other one heard, quieter when far)
  if (has("flak")) {
    cues.push({ src: A("plane_pass.wav"), at: S("flak"), vol: 0.8, len: 7.5 });
    FLAK.filter((f, i) => f.tb >= 0 && f.tb < 7 && i % 2 === 0).forEach((f, i) =>
      cues.push({ src: A("flak.wav"), at: S("flak") + f.tb, vol: 0.25 + 0.2 * f.size, rate: 0.9 + (i % 4) * 0.05, fade: 0.01 }),
    );
  }
  // supply drop, trench
  cues.push({ src: A("plane_pass.wav"), at: S("drop") + 0.2, vol: 0.75 });
  cues.push({ src: A("steps.wav"), at: S("drop") + 3, len: 5, vol: 0.15, loop: true, fade: 0.6 });
  TRENCH_HITS.forEach((h, i) => cues.push({ src: A("gun_far.wav"), at: S("trench") + h, vol: i ? 0.7 : 0.9 }));
  cues.push({ src: A("steps.wav"), at: S("trench"), len: 6.5, vol: 0.2, loop: true, fade: 0.5 });
  // the rifleman at the firing step (BaseSet2 t0 = 9, seed 1): ONE shot sound per round the figure actually fires
  // (MAS-36: single bolt-action shots; a MAT-49 would give bursts) — not a random rattle
  const aimerShots = (id: string, durS: number) => {
    if (!has(id)) return;
    shotTimes(trooperGun("french", 1), 0.9, 1, 9, 9 + durS)
      .map((x) => x - 9)
      .filter((x) => !TRENCH_HITS.some((h) => x > h - 0.05 && x < h + 1.6))
      .forEach((x, i) => cues.push({ src: A("rifle.wav"), at: S(id) + x, vol: 0.7, rate: 0.95 + (i % 3) * 0.04, fade: 0.01 }));
  };
  aimerShots("trench", 7);
  aimerShots("rain", 7);
  // April rain in the trenches
  if (has("rain")) {
    bed("amb_rain.wav", "rain", "guns", 0.65);
    cues.push({ src: A("far_battle.wav"), at: S("rain"), len: span("rain", "guns"), vol: 0.25, loop: true, fade: 1 });
    [1.4, 4.6].forEach((t, i) => cues.push({ src: A("gun_far.wav"), at: S("rain") + t, vol: 0.6 - i * 0.15 }));
  }
  // guns
  bed("amb_wind.wav", "guns", "end", 0.35);
  far("guns", "end", 0.3);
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
          const base = 0.42 - 0.37 * duck(t); // about −18 dB under the voice (CLAUDE.md)
          const out = Math.min(1, Math.max(0, (total - f) / (1.5 * fps)));
          const inn = Math.min(1, f / (1.5 * fps));
          return base * out * inn;
        }}
      />
    </>
  );
};
