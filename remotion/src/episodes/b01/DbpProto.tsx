// Điện Biên Phủ, 3D battle-series prototype (about 30 s, no voice). Not for publication.
// Shots: 1 the basin from the eastern hills · 2 the airstrip and a supply drop · 3 the drop seen from a trench
//        4 a casemated gun on the hillside fires · 5 the camera rises overhead and the war-room map takes over.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, CamKeys, Look, camPose } from "../../components/battle3d/Stage";
import { Valley, DBP, valleyH, riverX } from "../../components/battle3d/terrain";
import { skyTex } from "../../components/battle3d/tex";
import { fonts, palette } from "../../components/brand/theme";
import { BaseSet, GunSet, GUN_FIRES } from "./sets";

const XF = 15; // cross-fade frames between shots

type Shot = { id: string; from: number; dur: number };
export const SHOTS: Shot[] = [
  { id: "valley", from: 0, dur: 190 },
  { id: "airstrip", from: 175, dur: 180 },
  { id: "drop", from: 340, dur: 160 },
  { id: "guns", from: 485, dur: 180 },
  { id: "map", from: 650, dur: 250 },
];
export const DBP_PROTO_FRAMES = 900;

// ---------- looks (the channel's 3D grade: cream haze, slate shadows, muted colour) ----------
const sky = () => skyTex("#8A9DAD", "#CFCBBE", "#E6DECB");
const lookValley = (): Look => ({
  sky: sky(), fog: "#DCD5C4", fogNear: 25, fogFar: 260, near: 0.3, far: 700,
  sun: { pos: [70, 45, 60], color: "#FFE0B5", intensity: 2.8, shadow: 120 },
  hemi: { sky: "#E8E2D0", ground: "#4A5E70", intensity: 1.15 },
  exposure: 1.05, focus: 30, aperture: 0.08, ink: 0.4, inkFade: [10, 70], vignette: 0.45, saturation: 0.8,
});
const lookBase = (): Look => ({
  sky: sky(), fog: "#DAD3C2", fogNear: 120, fogFar: 1500, near: 0.3, far: 3200,
  sun: { pos: [160, 140, 120], color: "#FFE0B5", intensity: 2.7, shadow: 110, target: [40, 0, -40] },
  hemi: { sky: "#E8E2D0", ground: "#4A5E70", intensity: 1.1 },
  exposure: 1.0, focus: 70, aperture: 0.18, ink: 0.55, inkFade: [30, 260], vignette: 0.5, saturation: 0.8,
});
const lookGuns = (): Look => ({
  sky: sky(), fog: "#DAD3C2", fogNear: 250, fogFar: 3200, near: 0.3, far: 4000,
  sun: { pos: [140, 160, -120], color: "#FFE0B5", intensity: 2.8, shadow: 45, target: [-8, 0, 4] },
  hemi: { sky: "#E8E2D0", ground: "#4A5E70", intensity: 1.1 },
  exposure: 1.0, focus: 13, aperture: 0.3, ink: 0.6, inkFade: [25, 200], vignette: 0.5, saturation: 0.8,
});

// ---------- cameras ----------
const camValley: CamKeys = {
  from: [27, valleyH(27, -8) + 9, -8], to: [24, valleyH(24, -3) + 8, -3],
  lookFrom: [-6, 5.5, -2], lookTo: [-7, 5, 3], fov: 46, fovTo: 43,
};
const camAirstrip: CamKeys = { from: [48, 9, 70], to: [36, 13, 40], lookFrom: [-10, 30, -260], lookTo: [-20, 34, -250], fov: 50 };
const camDrop: CamKeys = { from: [50, 1.75, -84.6], to: [49.6, 1.65, -84.8], lookFrom: [5, 27, -128], lookTo: [8, 21, -128], fov: 58 };
const camGuns: CamKeys = { from: [12, GUN_Yc(3.4), 0], to: [10.5, GUN_Yc(3.0), 2.5], lookFrom: [-6, 0.4, 10], lookTo: [-6, 0.2, 11], fov: 46 };
function GUN_Yc(dy: number) {
  return 0.8 + dy;
}
const MAP_GLIDE = 100;
const camMap: CamKeys = { from: [16, 26, 30], to: [0.8, 96, 3.5], lookFrom: [-1, 0, 0], lookTo: [0.8, 0, 1.6], fov: 40, sway: 0, glide: MAP_GLIDE };

// ---------- small text helpers (channel fonts; Special Elite has no Vietnamese diacritics) ----------
const ReconTag: React.FC = () => (
  <div style={{ position: "absolute", right: 40, bottom: 30, fontFamily: fonts.body, fontSize: 18, letterSpacing: 1, color: "rgba(242,232,213,0.75)", textShadow: "0 1px 3px rgba(0,0,0,0.6)" }}>
    3D reconstruction · not to scale
  </div>
);

const fadeIn = (frame: number, n = XF) => interpolate(frame, [0, n], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const ShotValley: React.FC = () => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [30, 55, 160, 185], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Stage look={lookValley()} cam={camValley} dur={SHOTS[0].dur}>
        <Valley />
      </Stage>
      <div style={{ position: "absolute", left: 110, bottom: 110, opacity: k, textShadow: "0 2px 12px rgba(30,27,24,0.55)" }}>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 96, color: palette.paper }}>Điện Biên Phủ</div>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 34, letterSpacing: 6, color: palette.paper, marginTop: 6 }}>NORTHWEST VIETNAM · MARCH 1954</div>
      </div>
      <ReconTag />
    </AbsoluteFill>
  );
};

const ShotAirstrip: React.FC = () => (
  <AbsoluteFill>
    <Stage look={lookBase()} cam={camAirstrip} dur={SHOTS[1].dur}>
      <BaseSet t0={0} />
    </Stage>
    <ReconTag />
  </AbsoluteFill>
);

const ShotDrop: React.FC = () => (
  <AbsoluteFill>
    <Stage look={{ ...lookBase(), focus: 55, aperture: 0.3 }} cam={camDrop} dur={SHOTS[2].dur}>
      <BaseSet t0={(SHOTS[2].from - SHOTS[1].from) / 30} soldiersInTrench />
    </Stage>
    <ReconTag />
  </AbsoluteFill>
);

const ShotGuns: React.FC = () => {
  const shake = (f: number) => {
    let k = 0;
    for (const g of GUN_FIRES) if (f >= g) k = Math.max(k, (g === GUN_FIRES[0] ? 0.35 : 0.18) * Math.exp(-(f - g) / 6));
    return k;
  };
  return (
    <AbsoluteFill>
      <Stage look={lookGuns()} cam={camGuns} dur={SHOTS[3].dur} shake={shake}>
        <GunSet />
      </Stage>
      <ReconTag />
    </AbsoluteFill>
  );
};

// ---------- shot 5: overhead, then the war-room overlay (style B) ----------
const project = (p: [number, number, number], frame: number, dur: number, fps: number, w: number, h: number) => {
  const pose = camPose(camMap, frame, dur, fps);
  const cam = new THREE.PerspectiveCamera(pose.fov, w / h, 0.3, 700);
  cam.position.copy(pose.pos);
  cam.lookAt(pose.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(cam);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
};

const ShotMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const dur = SHOTS[4].dur;
  const wash = interpolate(frame, [MAP_GLIDE - 10, MAP_GLIDE + 25], [0, 0.74], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const P = (x: number, z: number) => project([x, valleyH(x, z) + 0.2, z], frame, dur, fps, width, height);
  const names = Object.keys(DBP.points);
  const pinT = (i: number) => interpolate(frame, [MAP_GLIDE + 15 + i * 6, MAP_GLIDE + 27 + i * 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lineT = interpolate(frame, [MAP_GLIDE + 5, MAP_GLIDE + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const a0 = P(DBP.airstrip.x, DBP.airstrip.z0), a1 = P(DBP.airstrip.x, DBP.airstrip.z1);
  const river: string[] = [];
  for (let z = -45; z <= 45; z += 1.5) {
    const q = P(riverX(z), z);
    river.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
  }
  const titleK = interpolate(frame, [MAP_GLIDE + 70, MAP_GLIDE + 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookValley(), focus: 90, aperture: 0.05, fogFar: 400 }} cam={camMap} dur={dur}>
        <Valley mistOpacity={0.22} />
      </Stage>
      <AbsoluteFill style={{ background: palette.night, opacity: wash }} />
      <svg width={width} height={height} style={{ position: "absolute" }} opacity={lineT}>
        {Array.from({ length: 13 }).map((_, i) => (
          <line key={"v" + i} x1={i * 160} y1={0} x2={i * 160} y2={height} stroke="#3C5A78" strokeWidth={1} opacity={0.35} />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={"h" + i} x1={0} y1={i * 160} x2={width} y2={i * 160} stroke="#3C5A78" strokeWidth={1} opacity={0.35} />
        ))}
        <polyline points={river.join(" ")} fill="none" stroke={palette.glow} strokeWidth={3} opacity={0.6} />
        <line x1={a0.x} y1={a0.y} x2={a1.x} y2={a1.y} stroke="#DCEBF5" strokeWidth={10} strokeLinecap="butt" opacity={0.85} />
      </svg>
      <svg width={width} height={height} style={{ position: "absolute" }}>
        {names.map((n, i) => {
          const [x, z] = DBP.points[n];
          const q = P(x, z);
          const k = pinT(i);
          const red = n === "Béatrice";
          const left = x < 0;
          return (
            <g key={n} opacity={k}>
              <circle cx={q.x} cy={q.y} r={26 * k} fill={red ? palette.red : palette.glow} opacity={0.22} />
              <circle cx={q.x} cy={q.y} r={9} fill={red ? palette.red : "#FFFFFF"} />
              <text x={q.x + (left ? -22 : 22)} y={q.y + 10} textAnchor={left ? "end" : "start"} fill="#DCEBF5" fontFamily={fonts.body} fontWeight={600} fontSize={30} letterSpacing={2}>
                {n}
              </text>
              {red ? (
                <text x={q.x + 22} y={q.y + 46} fill={palette.glow} fontFamily={fonts.typewriter} fontSize={24} letterSpacing={3}>
                  13 MARCH 1954
                </text>
              ) : null}
            </g>
          );
        })}
        <text x={a1.x} y={a1.y + 30} textAnchor="middle" fill={palette.glow} fontFamily={fonts.typewriter} fontSize={22} letterSpacing={3} opacity={lineT}>
          AIRSTRIP
        </text>
      </svg>
      <div style={{ position: "absolute", left: 110, bottom: 96, opacity: titleK }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 6, color: palette.glow }}>FRENCH STRONGPOINTS, 1954</div>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 76, color: "#F2F6FA", marginTop: 6 }}>Điện Biên Phủ</div>
      </div>
      <div style={{ position: "absolute", right: 40, bottom: 30, fontFamily: fonts.body, fontSize: 18, color: "rgba(220,235,245,0.55)" }}>
        Schematic map · positions approximate · terrain procedural
      </div>
    </AbsoluteFill>
  );
};

const SHOT_COMPONENTS: Record<string, React.FC> = { valley: ShotValley, airstrip: ShotAirstrip, drop: ShotDrop, guns: ShotGuns, map: ShotMap };

const Fader: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: first ? 1 : fadeIn(frame) }}>{children}</AbsoluteFill>;
};

export const DbpProto: React.FC<{ only?: string }> = ({ only }) => {
  const frame = useCurrentFrame();
  const black = interpolate(frame, [0, 12, DBP_PROTO_FRAMES - 15, DBP_PROTO_FRAMES], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: palette.ink }}>
      {SHOTS.filter((s) => !only || s.id === only).map((s, i) => {
        const Comp = SHOT_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur} premountFor={0} name={s.id}>
            <Fader first={i === 0}>
              <Comp />
            </Fader>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ background: "#000", opacity: black }} />
    </AbsoluteFill>
  );
};
