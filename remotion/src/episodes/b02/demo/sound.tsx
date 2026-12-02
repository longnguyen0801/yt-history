// Sound for the b02 air demo. Every effect is self-synthesised (tools/air_sfx.py, tools/battle_sfx.py): no licence needed.
// No music (nothing licensed yet), no narration (not approved yet). Four layers per shot: bed (air / night city / room),
// far (drone of the bombers, distant battle), near (engines, doors, racks), accents (launches, bursts, guns).
// No stings or swells on the hit (balance rules): the burst beside the bomber is heard as a distant thud only.
import React from "react";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { rng } from "../../../components/battle3d/tex";
import { R3S_BURST } from "./shotsCombat";

const A = (f: string) => staticFile(`battle3d/audio/${f}`);
type Cue = { src: string; at: number; vol?: number; len?: number; loop?: boolean; fade?: number; rate?: number; dip?: number[]; duck?: (t: number) => number };

const dipK = (t: number, hits: number[]) => {
  let k = 1;
  for (const h of hits) {
    const d = h - t;
    if (d > 0 && d < 0.7) k = Math.min(k, 1 - 0.7 * Math.min(1, (0.7 - d) / 0.35));
  }
  return k;
};

const Clip: React.FC<Cue & { fps: number }> = ({ src, at, vol = 1, len, loop, fade = 0.4, fps, rate = 1, dip, duck }) => {
  const dur = len ? Math.max(1, Math.round(len * fps)) : undefined;
  const fadeF = Math.max(1, Math.round(fade * fps));
  return (
    <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={dur} layout="none">
      <Audio
        src={src}
        loop={loop}
        playbackRate={rate}
        volume={(f: number) => {
          const inK = Math.min(1, f / fadeF);
          const outK = dur ? Math.min(1, (dur - f) / fadeF) : 1;
          return vol * Math.max(0, Math.min(inK, outK)) * (dip ? dipK(at + f / fps, dip) : 1) * (duck ? duck(at + f / fps) : 1);
        }}
      />
    </Sequence>
  );
};

/** `voice(t)` 0..1 = narration speaking at t (s): beds duck −18 dB, accents −6 dB under it (CLAUDE.md, music/SFX under voice). */
export const AirDemoSound: React.FC<{ starts: Record<string, number>; total: number; voice?: (t: number) => number }> = ({ starts, total, voice }) => {
  const { fps } = useVideoConfig();
  const S = (id: string) => starts[id] / fps;
  const span = (a: string, b: string) => (b === "END" ? total / fps : S(b)) - S(a) + 0.3;
  const cues: Cue[] = [];
  const BIG = [S("samLaunch") + 1.5, S("migTakeoff") + 0.1, S("headOn") + 1.65, S("break") + 0.35, S("f4Evade") + R3S_BURST - 1.35, S("tailGun") + 0.5, S("tailGun") + 2.4];
  const add = (src: string, at: number, o: Partial<Cue> = {}) => cues.push({ src: A(src), at, ...o });
  const bed = (src: string, a: string, b: string, vol: number, o: Partial<Cue> = {}) => add(src, S(a), { len: span(a, b), vol, loop: true, fade: 0.25, dip: BIG, ...o });

  // --- the approach: wind at altitude, the bombers' drone (louder when close)
  bed("air_wind.wav", "title", "map", 0.32, { fade: 0.8 });
  bed("air_drone.wav", "title", "cellWide", 0.06, { fade: 1.2 });
  bed("air_drone.wav", "cellWide", "chase", 0.14);
  bed("air_drone.wav", "chase", "map", 0.14);
  // the map: a quiet room tone, a tick as each site ring appears
  bed("amb_room.wav", "map", "side", 0.3);
  [0.4, 0.57, 0.73, 0.9, 1.07, 1.23, 1.4].forEach((t) => add("tick.wav", S("map") + t, { vol: 0.25 }));
  bed("air_wind.wav", "side", "radarRoom", 0.3);
  bed("air_drone.wav", "side", "radarRoom", 0.19, { rate: 0.97 });
  // --- the radar cabin: hum, jamming that clears when the three returns show
  bed("air_radar_room.wav", "radarRoom", "bellyMoon", 0.4);
  add("air_jam.wav", S("radarRoom"), { len: span("radarRoom", "scope") + 1.6, vol: 0.32, fade: 0.3 });
  add("air_jam.wav", S("scope") + 1.6, { len: 1.8, vol: 0.12, fade: 0.6 });
  add("tick.wav", S("scope") + 1.72, { vol: 0.3 });
  // --- under the bomber, then the city: night, the siren far across the rooftops
  bed("air_drone.wav", "bellyMoon", "roofSiren", 0.32);
  bed("air_wind.wav", "bellyMoon", "roofSiren", 0.25);
  add("air_siren.wav", S("roofSiren") - 0.6, { vol: 0.55, fade: 0.6 });
  add("air_speaker.wav", S("roofSiren") + 0.8, { vol: 0.3, fade: 0.3 });
  add("air_speaker.wav", S("roofRumble") + 0.2, { vol: 0.22, fade: 0.3, rate: 0.97 });
  bed("amb_night.wav", "roofSiren", "cockpit", 0.4, { fade: 0.6 });
  bed("far_battle.wav", "roofSiren", "samSlew", 0.12);
  [1.2, 2.6, 3.9].forEach((t, i) => add("gun_far.wav", S("roofSiren") + t, { vol: 0.18 - i * 0.03, rate: 1.3 }));
  // --- the SAM site: the launcher's hydraulics, the radar hum outside
  add("air_bay.wav", S("samSlew") + 0.3, { vol: 0.35, rate: 0.7 });
  add("air_bay.wav", S("samSlew") + 2.0, { vol: 0.25, rate: 0.62 });
  // --- B-52 cockpit
  bed("air_cockpit.wav", "cockpit", "samLaunch", 0.2, { fade: 0.15 });
  // the SAM radar locks on: the warning tone in the cockpit (synthetic, generic)
  add("air_rwr.wav", S("cockpit") + 0.6, { vol: 0.55, fade: 0.02 });
  add("air_rwr.wav", S("hitApproach") + 0.1, { vol: 0.3, fade: 0.02, len: 2.0 });
  // --- launch (LabSam "launch": ignition 1.5 s in), the climb, through the deck
  bed("amb_night.wav", "samLaunch", "deckPunch", 0.3);
  add("air_sam.wav", S("samLaunch") + 1.5, { vol: 1.0, fade: 0.01 });
  add("air_rumble.wav", S("samLaunch") + 1.5, { vol: 0.7, rate: 1.4, fade: 0.01 });
  add("air_sam_far.wav", S("trailUp") - 0.1, { vol: 0.6, fade: 0.4, rate: 0.95 });
  add("air_sam_far.wav", S("trailUp") + 2.6, { vol: 0.4, fade: 0.4, rate: 1.05 });
  [0.8, 1.9, 3.1].forEach((t, i) => add("flak.wav", S("trailUp") + t, { vol: 0.16, rate: 0.7 + 0.05 * i }));
  bed("air_wind.wav", "deckPunch", "migTakeoff", 0.3);
  add("air_sam_far.wav", S("deckPunch") + 0.4, { vol: 0.55, rate: 1.25, fade: 0.2 });
  bed("air_drone.wav", "climbWide", "flak", 0.13);
  // --- the miss: bursts behind #3
  bed("air_drone.wav", "miss", "flak", 0.25);
  add("air_burst.wav", S("miss") + 2.8 + 0.4, { vol: 0.95, rate: 0.95, fade: 0.01 });
  // --- heavy flak around the cell
  bed("air_drone.wav", "flak", "migTakeoff", 0.2);
  bed("amb_night.wav", "migTakeoff", "escorts", 0.3);
  {
    const r = rng(3);
    for (let t = 0.3; t < 3.8; t += 0.35 + r() * 0.5) add("flak.wav", S("flak") + t, { vol: 0.18 + r() * 0.25, rate: 0.75 + r() * 0.3, fade: 0.01 });
  }
  // --- bombs: doors, racks; then the ground
  bed("air_drone.wav", "bayDoors", "cityFlashes", 0.16);
  add("air_bay.wav", S("bayDoors") + 1.9, { vol: 0.6 });
  add("air_racks.wav", S("bayDoors") + 3.4, { len: span("bayDoors", "cityFlashes") - 3.4, vol: 0.95 });
  bed("air_wind.wav", "cityFlashes", "roofRumble", 0.3);
  [0.9, 2.1, 3.0].forEach((t, i) => add("air_rumble.wav", S("cityFlashes") + t, { vol: 0.75 - i * 0.12, rate: 1 - i * 0.05, fade: 0.05 }));
  bed("amb_night.wav", "roofRumble", "hitApproach", 0.18);
  add("air_siren.wav", S("roofRumble") - 0.3, { vol: 0.25, len: span("roofRumble", "hitApproach"), fade: 0.4, rate: 0.98 });
  [1.3, 2.3, 3.4].forEach((t, i) => add("air_rumble.wav", S("roofRumble") + t, { vol: 0.9 - i * 0.12, rate: 0.95 + i * 0.03, fade: 0.05 }));
  // --- MiG-21: take-off, the pass, under the bombers
  add("air_ab.wav", S("migTakeoff") + 0.1, { vol: 0.9, fade: 0.05 });
  // --- the escort fight: wind rush under everything, engines, the pass, the R-3S, the burst behind the F-4
  bed("air_wind.wav", "escorts", "twoRows", 0.15);
  bed("air_wind.wav", "twoRows", "tailGun", 0.3);
  bed("air_drone.wav", "size", "tailGun", 0.25);
  add("air_jetpass.wav", S("escorts") + 0.2, { vol: 0.6, rate: 0.85 });
  add("air_ab.wav", S("migClimb") + 0.2, { vol: 1.0, fade: 0.03, rate: 1.15 });
  add("air_jetpass.wav", S("migClimb") + 0.4, { vol: 0.9, rate: 1.2 });
  add("air_ab.wav", S("migChase"), { vol: 0.55, len: span("migChase", "headOn"), rate: 1.2 });
  add("air_jetpass.wav", S("headOn") + 1.65 - 2.2, { vol: 1.0, rate: 1.0, fade: 0.05 });
  add("whoosh.wav", S("headOn") + 1.55, { vol: 0.8, rate: 1.3 });
  add("air_jetpass.wav", S("break") - 1.6, { vol: 1.0, rate: 0.9, fade: 0.02 });
  add("air_ab.wav", S("break"), { vol: 0.15, len: span("break", "scissorsWide"), rate: 1.05 });
  add("air_jetpass.wav", S("migTurn") + 0.2, { vol: 0.6, rate: 1.1 });
  add("air_jetpass.wav", S("scissorsWide") + 0.3, { vol: 0.75, rate: 0.95 });
  add("air_jetpass.wav", S("scissorsWide") + 2.0, { vol: 0.6, rate: 1.15 });
  add("air_ab.wav", S("scissorsClose"), { vol: 0.6, len: span("scissorsClose", "migFire"), rate: 1.2 });
  add("air_sam_far.wav", S("migFire") + 0.7, { vol: 0.8, rate: 2.0, fade: 0.02 });
  add("whoosh.wav", S("migFire") + 0.8, { vol: 0.7, rate: 1.6 });
  add("air_ab.wav", S("f4Evade"), { vol: 0.15, len: span("f4Evade", "migDive"), rate: 1.1 });
  add("air_burst.wav", S("f4Evade") + Math.max(0.2, R3S_BURST - 1.35) + 0.1, { vol: 1.0, fade: 0.01 });
  add("air_rumble.wav", S("f4Evade") + Math.max(0.2, R3S_BURST - 1.35) + 0.1, { vol: 0.6, rate: 1.5, fade: 0.01 });
  add("air_jetpass.wav", S("migDive") + 0.4, { vol: 0.7, rate: 0.8 });
  bed("air_wind.wav", "twoRows", "bayDoors", 0.3);
  bed("air_drone.wav", "twoRows", "tailGun", 0.08);
  // --- tail guns (TailGunFire bursts at 0.5 s and 2.6 s)
  bed("air_drone.wav", "tailGun", "bayDoors", 0.1);
  add("air_tailgun.wav", S("tailGun") + 0.5, { vol: 1.0, fade: 0.01, len: 0.85 });
  add("air_tailgun.wav", S("tailGun") + 2.4, { vol: 1.0, fade: 0.01, len: 0.95, rate: 0.97 });
  // --- the hit: the climb (a far roar), the burst heard as a distant hard thud (no sting), then wind
  bed("air_wind.wav", "hitApproach", "chutes", 0.3);
  bed("air_drone.wav", "hitApproach", "falling", 0.12);
  add("air_sam_far.wav", S("hitApproach"), { vol: 0.7, rate: 1.15, fade: 0.2 });
  add("air_burst.wav", S("burstWide") + 1.6 + 0.6, { vol: 0.45, rate: 0.7, fade: 0.01 }); // a distant, low thud (balance rule: no loud hit)
  add("air_rumble.wav", S("burstWide") + 1.9, { vol: 0.35, rate: 1.1, fade: 0.05 });
  add("air_rumble.wav", S("falling") + 0.5, { vol: 0.4, rate: 1.25 });
  bed("air_wind.wav", "chutes", "END", 0.32, { fade: 1.0 });
  // --- panorama: launches far below, bombs felt through the deck, the drone turning away
  bed("air_drone.wav", "panorama", "END", 0.11, { fade: 2.0 });
  [0.6, 2.3, 3.9].forEach((t, i) => add("air_sam_far.wav", S("panorama") + t, { vol: 0.35 - i * 0.04, rate: 0.9 + i * 0.05 }));
  [1.6, 3.3].forEach((t, i) => add("air_rumble.wav", S("panorama") + t, { vol: 0.5 - i * 0.08, rate: 1 - i * 0.04 }));
  return (
    <>
      {cues.filter((c) => Number.isFinite(c.at) && (c.len === undefined || (Number.isFinite(c.len) && c.len > 0))).map((c, i) => (
        <Clip key={i} {...c} fps={fps} duck={voice ? (t) => 1 - (c.loop ? 0.874 : 0.5) * voice(t) : undefined} />
      ))}
    </>
  );
};
