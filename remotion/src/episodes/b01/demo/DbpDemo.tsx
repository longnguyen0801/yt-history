// Điện Biên Phủ: full demo of the battle-series toolkit (maps, real terrain, animated soldiers, effects).
// Not for publication. quality: "high" | "standard" (see components/battle3d/quality.ts).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { DemoSound } from "./sound";
import { Stage, CamKeys, Look, V3 } from "../../../components/battle3d/Stage";
import { QUALITY, QualityContext, QualityName } from "../../../components/battle3d/quality";
import { skyTex } from "../../../components/battle3d/tex";
import { fonts, palette } from "../../../components/brand/theme";
import { DemValley, TOWN, useDbpDem, FLOOR } from "./DemValley";
import { ValleyFeatures } from "./valleyFeatures";
import { AssaultSet, assaultH, AirStrikeSet, ASSAULT_BLASTS, BOMB_HITS, BOMB_POINTS } from "./sets3d3";
import { Plate, PLATES } from "../../../components/battle3d/plate";
import { CommanderScenes, COMMANDER_FRAMES } from "./CommanderScenes";
import { MapIndochina, MapSiege, MapForces, MAP_INDOCHINA_FRAMES, MAP_SIEGE_FRAMES, MAP_FORCES_FRAMES } from "./MapScenes";
import { BaseSet2, GunSet2, GUN_FIRES, hillH } from "./sets3d2";
import { PortersSet, portersRoadAt, HaulSet, haulGunAt, haulH } from "./sets3d";

const HDRI = "battle3d/hdri/kloofendal_misty_morning_puresky_2k.hdr";
export const lookClose = (o: Partial<Look> = {}): Look => ({
  sky: skyTex("#8A9DAD", "#CFCBBE", "#E6DECB"),
  hdri: HDRI,
  envIntensity: 0.55,
  fog: "#D9D2C1",
  fogDensity: 0.012,
  near: 0.1,
  far: 900,
  sun: { pos: [40, 45, 25], color: "#FFE0B5", intensity: 2.4, shadow: 45 },
  hemi: { sky: "#E8E2D0", ground: "#4A5E70", intensity: 0.55 },
  exposure: 1.0,
  focus: 8,
  aperture: 0.3,
  ink: 0.25,
  inkFade: [10, 60],
  ao: 0.55,
  vignette: 0.5,
  saturation: 0.85,
  ...o,
});

export const XF = 20;

export const lookDem = (): Look => ({
  sky: skyTex("#8A9DAD", "#CFCBBE", "#E6DECB"),
  fog: "#DCD5C4",
  fogDensity: 0.00003,
  near: 2,
  far: 60000,
  sun: { pos: [6000, 5000, 4000], color: "#FFE0B5", intensity: 2.8, shadow: 9000 },
  hemi: { sky: "#E8E2D0", ground: "#4A5E70", intensity: 1.0 },
  exposure: 1.05,
  focus: 5000,
  aperture: 0.06,
  ink: 0.35,
  inkFade: [800, 9000],
  ao: 0.4,
  vignette: 0.45,
  saturation: 0.82,
});

/** Camera keys relative to the town centre (metres; y absolute above the valley floor). */
const rel = (dem: { toLocal: (lo: number, la: number) => [number, number] }, p: V3): V3 => {
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  return [tx + p[0], p[1], tz + p[2]];
};

const DemShotInner: React.FC<{ pins?: number }> = ({ pins = 0 }) => {
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  return (
    <group position={[-tx, 0, -tz]}>
      <DemValley dem={dem} mist={[]} />
      <ValleyFeatures dem={dem} pins={pins} />
      {/* skirt beyond the DEM crop, so the wide top-down frame has no empty sides */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[tx, -60, tz]}>
        <planeGeometry args={[200000, 200000]} />
        <meshStandardMaterial color="#7F8873" roughness={1} />
      </mesh>
    </group>
  );
};

// Top-down (same framing as the end of the siege map: 18.9 km tall, fov 40) tilting down to an oblique view.
const TOP_H = 9450 / Math.tan((20 * Math.PI) / 180);
const ShotValley: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [0, TOP_H, 1], to: [5200, 900, -2600], lookFrom: [0, 0, 0], lookTo: [-2600, 100, 1900], fov: 40, fovTo: 38, sway: 0, ease: "inout" };
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookDem(), near: 20, far: 90000, fogDensity: 0.000018, focus: 6000, aperture: 0.04, ao: 0 }} cam={cam} dur={dur}>
        <DemShotInner pins={interpolate(useCurrentFrame(), [dur * 0.55, dur * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Stage>
    </AbsoluteFill>
  );
};

const lookFloor = () => lookClose({ fogDensity: 0.00016, far: 30000, near: 0.3, focus: 70, aperture: 0.15, inkFade: [30, 400], sun: { pos: [160, 140, 120], color: "#FFE0B5", intensity: 2.6, shadow: 110, target: [40, 0, -40] } });

const ShotDrop: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [56, 6, 82], to: [38, 15, 40], lookFrom: [-10, 30, -260], lookTo: [-25, 40, -250], fov: 48, fovTo: 44, sway: 0.4 };
  return (
    <AbsoluteFill>
      <Stage look={lookFloor()} cam={cam} dur={dur}>
        <BaseSet2 t0={0} />
      </Stage>
    </AbsoluteFill>
  );
};

const ShotTrench: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [38.3, -0.12, -89.2], to: [40.8, -0.1, -89.05], lookFrom: [56, -0.4, -89.0], lookTo: [57, -0.3, -89.0], fov: 46, sway: 0.3 };
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookFloor(), focus: 7, aperture: 0.3, fogDensity: 0.0001 }} cam={cam} dur={dur}>
        <BaseSet2 t0={9} trench />
      </Stage>
    </AbsoluteFill>
  );
};

const ShotGuns: React.FC<{ dur: number }> = ({ dur }) => {
  const shake = (f: number) => {
    let k = 0;
    for (const g of GUN_FIRES) if (f >= g) k = Math.max(k, (g === GUN_FIRES[0] ? 0.35 : 0.18) * Math.exp(-(f - g) / 6));
    return k;
  };
  const cam: CamKeys = { from: [13, hillH(13, -2) + 3.6, -2], to: [9.5, hillH(9.5, 4) + 2.8, 4], lookFrom: [-5, 1.2, 9], lookTo: [-7, 0.8, 12], fov: 46, fovTo: 42, sway: 0.4 };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.00035, far: 30000, focus: 13, aperture: 0.25, inkFade: [25, 300], sun: { pos: [140, 160, -120], color: "#FFE0B5", intensity: 2.6, shadow: 45, target: [-8, 0, 4] } })} cam={cam} dur={dur} shake={shake}>
        <GunSet2 />
      </Stage>
    </AbsoluteFill>
  );
};

const ShotAssault: React.FC<{ dur: number }> = ({ dur }) => {
  const shake = (f: number) => ASSAULT_BLASTS.reduce((k, b) => (f / 30 >= b.at ? Math.max(k, 0.12 * b.size * Math.exp(-(f / 30 - b.at) * 5)) : k), 0);
  const cam: CamKeys = { from: [11, assaultH(11, 19) + 1.7, 19], to: [9.5, assaultH(9.5, 11) + 1.6, 11], lookFrom: [-2, assaultH(-2, 2) + 2.5, 2], lookTo: [-3, assaultH(-3, -8) + 3, -8], fov: 48, sway: 0.5 };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.004, focus: 30, aperture: 0.14, inkFade: [25, 250], sun: { pos: [-160, 55, -50], color: "#FFC48A", intensity: 2.5, shadow: 70, target: [0, 6, -20] }, hemi: { sky: "#E8D9C0", ground: "#4A5E70", intensity: 0.5 } })} cam={cam} dur={dur} shake={shake}>
        <AssaultSet />
      </Stage>
      {/* Blender Mantaflow shell bursts composited on the projected impact points */}
      {ASSAULT_BLASTS.map((b, i) => (
        <Plate key={i} plate={PLATES.shell} at={[b.x, assaultH(b.x, b.z), b.z]} startFrame={b.at * 30} cam={cam} dur={dur} far={900} scale={b.size * 1.6} />
      ))}
    </AbsoluteFill>
  );
};

const ShotAir: React.FC<{ dur: number }> = ({ dur }) => {
  const shake = (f: number) => BOMB_HITS.reduce((k, h) => (f / 30 >= h ? Math.max(k, 0.45 * Math.exp(-(f / 30 - h) * 4)) : k), 0);
  const cam: CamKeys = { from: [72, 30, 22], to: [62, 25, 14], lookFrom: [-18, 6, -38], lookTo: [-13, 2, -38], fov: 50, sway: 0.4 };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.00035, far: 30000, focus: 80, aperture: 0.1, inkFade: [40, 400], sun: { pos: [140, 160, -120], color: "#FFE0B5", intensity: 2.6, shadow: 80, target: [-10, 0, -20] } })} cam={cam} dur={dur} shake={shake}>
        <AirStrikeSet />
      </Stage>
      {BOMB_POINTS.map((b, i) => (
        <Plate key={i} plate={PLATES.bomb} at={b.at} startFrame={b.hit * 30} cam={cam} dur={dur} far={30000} scale={1.4} />
      ))}
    </AbsoluteFill>
  );
};

const OPEN_FIRES = [18, 52, 88];
const ShotOpen: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const shake = (fr: number) => OPEN_FIRES.reduce((k, g) => (fr >= g ? Math.max(k, 0.5 * Math.exp(-(fr - g) / 5)) : k), 0);
  // low, beside the barrel, looking along it towards the valley
  const cam: CamKeys = { from: [6.5, 2.0, 8.5], to: [5.6, 1.9, 7.4], lookFrom: [0, 1.4, 3.5], lookTo: [0, 1.3, 3.2], fov: 44, sway: 0.3 };
  const k = interpolate(f, [24, 40, dur - 20, dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.00035, far: 30000, focus: 5, aperture: 0.3, inkFade: [25, 300], sun: { pos: [-90, 40, 120], color: "#FFC48A", intensity: 2.4, shadow: 30, target: [0, 0, 4] } })} cam={cam} dur={dur} shake={shake}>
        <GunSet2 fires={OPEN_FIRES} />
      </Stage>
      <div style={{ position: "absolute", left: 110, bottom: 110, opacity: k, textShadow: "0 2px 12px rgba(30,27,24,0.7)" }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 40, letterSpacing: 6, color: palette.paper }}>13 MARCH 1954 · 17:05</div>
      </div>
    </AbsoluteFill>
  );
};

// close, faceless: a porter's hands on the handlebar and the rice sack, camera at hand height tracking alongside
const ShotHands: React.FC<{ dur: number }> = ({ dur }) => {
  const i = 1, s0 = 141 + i * 6.5 + (i % 3) * 0.4, s1 = s0 - dur / 30;
  const A = portersRoadAt(s0), B = portersRoadAt(s1);
  const side = (p: typeof A, d: number, up: number): V3 => {
    const r = p.heading + Math.PI; // bike faces along -heading; porter on its left (+x local)
    return [p.pos[0] + Math.sin(r + Math.PI / 2) * 0 + Math.cos(r) * 0 + Math.sin(p.heading) * d, p.pos[1] + up, p.pos[2] + Math.cos(p.heading) * d];
  };
  const cam: CamKeys = { from: side(A, -1.9, 1.05), to: side(B, -1.9, 1.0), lookFrom: [A.pos[0], A.pos[1] + 0.95, A.pos[2]], lookTo: [B.pos[0], B.pos[1] + 0.95, B.pos[2]], fov: 32, sway: 0.25, ease: "linear" };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ focus: 2, aperture: 0.45 })} cam={cam} dur={dur}>
        <PortersSet t0={0} />
      </Stage>
    </AbsoluteFill>
  );
};

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const ShotPorters: React.FC<{ dur: number }> = ({ dur }) => {
  const a = portersRoadAt(137), b = portersRoadAt(152);
  const side: V3 = [Math.sin(a.heading) * 2.6, 1.7, Math.cos(a.heading) * 2.6];
  const cam: CamKeys = { from: add(a.pos, side), to: add(portersRoadAt(126).pos, add(side, [0, 0.5, 0])), lookFrom: add(b.pos, [0, 1.0, 0]), lookTo: add(portersRoadAt(138).pos, [0, 0.9, 0]), fov: 40, fovTo: 36, sway: 0.5 };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ focus: 12, aperture: 0.35 })} cam={cam} dur={dur}>
        <PortersSet t0={0} />
      </Stage>
    </AbsoluteFill>
  );
};

const ShotHaul: React.FC<{ dur: number }> = ({ dur }) => {
  const g0 = haulGunAt(0), g1 = haulGunAt(dur / 30);
  const cam: CamKeys = { from: [9, haulH(9, g0.z - 1) + 1.2, g0.z - 1], to: [7, haulH(7, g1.z - 6) + 2.6, g1.z - 6], lookFrom: [0, g0.y + 0.5, g0.z - 4], lookTo: [0, g1.y + 0.4, g1.z - 5.5], fov: 42, sway: 0.5 };
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ focus: 9, aperture: 0.3, hdri: "battle3d/hdri/kloofendal_overcast_puresky_1k.hdr", sun: { pos: [-30, 40, 10], color: "#F2E4CC", intensity: 1.6, shadow: 30 } })} cam={cam} dur={dur}>
        <HaulSet />
      </Stage>
    </AbsoluteFill>
  );
};

type Shot = { id: string; dur: number; C: React.FC<{ dur: number }>; cut?: boolean };
const Commanders: React.FC<{ dur: number }> = () => <CommanderScenes />;
const MapA: React.FC<{ dur: number }> = ({ dur }) => <MapIndochina dur={dur} />;
const MapF: React.FC<{ dur: number }> = ({ dur }) => <MapForces dur={dur} />;
const MapB: React.FC<{ dur: number }> = ({ dur }) => <MapSiege dur={dur} />;

const EndCard: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [10, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const z = interpolate(f, [0, dur], [1.04, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: palette.lacquer, justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", inset: 60, border: `2px solid ${palette.gold}`, opacity: 0.6 * k }} />
      <div style={{ textAlign: "center", opacity: k, transform: `scale(${z})` }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 34, letterSpacing: 8, color: palette.gold }}>8 MAY 1954</div>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 130, color: palette.paper, marginTop: 10 }}>Geneva</div>
        <div style={{ fontFamily: fonts.body, fontSize: 30, letterSpacing: 2, color: "rgba(242,232,213,0.7)", marginTop: 14 }}>The talks on Indochina begin</div>
      </div>
    </AbsoluteFill>
  );
};

// Shot lengths follow the narration (episodes/b01-dien-bien-phu/script.md); see sound.tsx for the cue sheet.
export const DEMO_SHOTS: Shot[] = [
  { id: "open", dur: 135, C: ShotOpen },
  { id: "mapA", dur: 465, C: MapA },
  { id: "commanders", dur: COMMANDER_FRAMES, C: Commanders },
  { id: "porters", dur: 360, C: ShotPorters },
  { id: "hands", dur: 165, C: ShotHands, cut: true },
  { id: "haul", dur: 240, C: ShotHaul },
  { id: "mapForces", dur: MAP_FORCES_FRAMES, C: MapF },
  { id: "mapB", dur: MAP_SIEGE_FRAMES, C: MapB },
  { id: "valley", dur: 255, C: ShotValley },
  { id: "assault", dur: 225, C: ShotAssault, cut: true },
  { id: "air", dur: 240, C: ShotAir, cut: true },
  { id: "drop", dur: 285, C: ShotDrop },
  { id: "trench", dur: 165, C: ShotTrench, cut: true },
  { id: "guns", dur: 330, C: ShotGuns, cut: true },
  { id: "end", dur: 150, C: EndCard },
];
void MAP_INDOCHINA_FRAMES;

export const shotStarts = () => {
  let from = 0;
  const out: Record<string, number> = {};
  for (const s of DEMO_SHOTS) {
    out[s.id] = from;
    from += s.dur - XF;
  }
  return out;
};

export const demoFrames = () => DEMO_SHOTS.reduce((a, s) => a + s.dur, 0) - XF * (DEMO_SHOTS.length - 1);

export const DbpDemo: React.FC<{ quality: QualityName; only?: string }> = ({ quality, only }) => {
  const frame = useCurrentFrame();
  let from = 0;
  const seq = DEMO_SHOTS.map((s) => {
    const f = from;
    from += s.dur - XF;
    return { ...s, from: f };
  });
  const total = demoFrames();
  const black = interpolate(frame, [0, 12, total - 15, total], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: palette.ink, fontFamily: fonts.body }}>
        {seq
          .filter((s) => !only || s.id === only)
          .map((s, i) => (
            <Sequence key={s.id} from={only ? 0 : s.from} durationInFrames={s.dur} name={s.id}>
              <Fade first={i === 0 || !!s.cut}>
                <s.C dur={s.dur} />
                {s.id.startsWith("map") || s.id === "end" || s.id === "commanders" ? null : (
                  <div style={{ position: "absolute", right: 40, bottom: 30, fontFamily: fonts.body, fontSize: 18, color: "rgba(242,232,213,0.8)", textShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
                    3D reconstruction · generic figures · not to scale
                  </div>
                )}
              </Fade>
            </Sequence>
          ))}
        <AbsoluteFill style={{ background: "#000", opacity: black }} />
        {only ? null : <DemoSound starts={shotStarts()} total={total} />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};

const Fade: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: first ? 1 : interpolate(frame, [0, XF], [0, 1], { extrapolateRight: "clamp", easing: (x) => x * x * (3 - 2 * x) }) }}>{children}</AbsoluteFill>;
};

export { rel, FLOOR };
