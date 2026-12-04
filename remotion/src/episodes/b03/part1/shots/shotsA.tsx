// b03 Part 1 · builder A shots (cold open + airfield), ids and lengths from episodes/b03-geneva-1954/shots-p1.md.
// Every camera here is NEW (R15): none reuses a prototype camera from b01/demo (DbpDemo, ShotsNight).
// Light: shots #1–#7 = 13 March 1954, 17:05 (T1): sun low in the WEST-south-west (azimuth ~255°, ~15° up), warm.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stage, CamKeys, Look, V3 } from "../../../../components/battle3d/Stage";
import { skyTex } from "../../../../components/battle3d/tex";
import { InstancedGlb } from "../../../../components/battle3d/dem";
import { Trooper, turnHead, gaitTime } from "../../../../components/battle3d/troops";
import { Blast } from "../../../../components/battle3d/fx";
import { Flash, SmokeBurst, Sandbags, Wire } from "../../../../components/battle3d/kit";
import { LiveRope, fistCentre, shoulderTop } from "../../../../components/battle3d/kit2";
import { SpriteCloud, Particle } from "../../../../components/battle3d/sprites";
import { rng, fbm as fbmV } from "../../../../components/battle3d/tex";
import { useDbpDem } from "../../../b01/demo/DemValley";
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
void siteH;
import { lookClose, lookDem } from "../../../b01/demo/DbpDemo";
import { TRENCH_HITS, AmmoBox } from "../../../b01/demo/sets3d2";
import { M } from "../../../b01/demo/sets3d";
import { VALLEY_CAM } from "../../lines";
import {
  GunSiteA, GUN_Y, AA_PAD, AA_Y, AA37, aaMuzzle, GearDakota, AirfieldA, ValleyA, useValleyPt, ThinSmokeA, chuteFrom, Parachute,
  WHEEL_R, WHEEL_DROP, MAIN_X, CrewDef, siteH, sm, GoreChute, TrenchSetA, ValleyFloor, EmplFx, DarkFlak,
} from "./setsA";

// ------------------------------------------------------------------------------------------------- helpers
const nrm = (v: V3, k = 1): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [(v[0] / l) * k, (v[1] / l) * k, (v[2] / l) * k];
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
/** a camera that follows exact functions of the shot frame (piecewise linear every `step` frames, no stalls) */
const follow = (pos: (f: number) => V3, look: (f: number) => V3, dur: number, o: Partial<CamKeys> = {}, step = 4): CamKeys => {
  const seg = (a: number): CamKeys => ({ from: pos(a), to: pos(a + step), lookFrom: look(a), lookTo: look(a + step), glide: step + 1, ease: "linear", sway: 0, ...o });
  const cuts: { at: number; cam: CamKeys }[] = [];
  for (let a = step; a < dur; a += step) cuts.push({ at: a, cam: seg(a) });
  return { ...seg(0), cuts };
};

// sun directions (unit), per set frame
// GunSiteA frame: +z = west, -x = north, +x = south (GunSet2's DEM is turned 90°)
const SUN_SITE = nrm([0.259, 0.27, 0.966]);
// DEM / valley / BaseSet2 frame: +x = east, -z = north
const SUN_1705 = nrm([-0.966, 0.27, 0.259]);
const SUN_MAY7 = nrm([-0.93, 0.45, -0.25]); // 7 May ~17:00: west-north-west, ~25° up
const SUN_MORNING = nrm([0.97, 0.45, 0.17]); // 28 March morning: east, ~25° up

const DAY: Partial<Look> = { godRays: 0, bloom: 0.2 };
/** skyTex has a seam where its painted clouds wrap (looking due +x): shots looking east use a copy turned half a turn */
const skyEast = (top: string, mid: string, hor: string) => {
  const t = skyTex(top, mid, hor).clone();
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.5;
  t.needsUpdate = true;
  return t;
};
/** QA r1 #18: skyTex paints a bright white cloud band; for the sky-heavy shots a plain graded overcast/afternoon dome
 *  (no painted clouds) so the frame's median can come down to the day target. Module constants. */
const plainSky = (zen: string, mid: string, hor: string) => {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 512;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, zen);
  gr.addColorStop(0.32, mid);
  gr.addColorStop(0.5, hor);
  gr.addColorStop(0.53, hor);
  gr.addColorStop(1, "#5A5C58");
  g.fillStyle = gr;
  g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const SKY_AA = plainSky("#46607C", "#6A7C8A", "#8E918C");
const SKY_APRIL = plainSky("#6A7278", "#7E868A", "#90969A");
const SKY_1705_E = skyEast("#7F93A6", "#D2C7B0", "#EBD9B8");
const lookSite = (o: Partial<Look> = {}): Look =>
  lookClose({
    fogDensity: 0.00012,
    far: 30000,
    inkFade: [25, 300],
    sky: skyTex("#7F93A6", "#D2C7B0", "#EBD9B8"),
    fog: "#DCCDB0",
    sun: { pos: mul(SUN_SITE, 220), color: "#FFC98E", intensity: 2.7, shadow: 22, target: [0, GUN_Y, 1] },
    hemi: { sky: "#E9DDC4", ground: "#4F5A62", intensity: 0.7 },
    exposure: 1.08,
    ...DAY,
    ...o,
  });

// crews (emplacement-local; pit floor y = 0; the gun points +z, breech near z 1.5)
const CREW_A: CrewDef[] = [
  { pos: [2.5, 0, 2.45], rotY: -Math.PI / 2 - 0.75, clip: "Crouch_Idle_Loop", seed: 17, ears: true },
  { pos: [-1.55, 0, 1.15], rotY: Math.PI / 2 - 0.25, clip: "Idle_Loop", seed: 23, ears: true },
  { pos: [0.95, 0, -2.3], rotY: 0.3, clip: "Fixing_Kneeling", seed: 31, kneel: 0.2 },
];
const AmmoA: React.FC = () => <AmmoBox pos={[0.95 + Math.sin(0.3) * 0.5, GUN_Y, -2.3 + Math.cos(0.3) * 0.5]} rotY={0.3} open />;

const shakeAt = (fires: number[], k0: number, tau = 5) => (f: number) => fires.reduce((k, g) => (f >= g ? Math.max(k, k0 * Math.exp(-(f - g) / tau)) : k), 0);

// =========================================================================================== #1 p1-gunBreech (77 f)
// Low behind the breech between the trails, looking along the barrel out of the pit mouth to the basin in the low sun.
// Fires at 0.40 s (frame 12): recoil towards the lens, flash, smoke pushed out of the mouth, dust off the leaf screen.
const F1 = [12];
export const ShotGunBreech: React.FC<{ dur: number }> = ({ dur }) => {
  const y = GUN_Y;
  const cam: CamKeys = { from: [2.2, y + 0.95, 0.75], to: [2.1, y + 0.97, 0.95], lookFrom: [-0.4, y + 1.6, 7.0], lookTo: [-0.45, y + 1.57, 7.1], fov: 60, sway: 0.15, focus: 2.4, aperture: 0.1 };
  return (
    <AbsoluteFill>
      <Stage look={lookSite({ focus: 2.4, aperture: 0.1, exposure: 1.25 })} cam={cam} dur={dur} shake={shakeAt(F1, 0.25)}>
        <GunSiteA fires={F1} fires2={[54]} crew={CREW_A} extra={<AmmoA />} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #3 p1-crewFace (60 f)
// Face of the standing crewman on the right of the gun (seed 23; the prototype close-up was the crouching loader, seed 9),
// low and in front of him; the shield edge soft in the foreground. Second round at 5.60 s = frame 27.
const F3 = [27];
export const ShotCrewFace: React.FC<{ dur: number }> = ({ dur }) => {
  const y = GUN_Y;
  const face: V3 = [-1.55, y + 1.58, 1.15];
  const cam: CamKeys = { from: [-0.35, y + 1.3, 1.5], to: [-0.4, y + 1.31, 1.45], lookFrom: face, lookTo: add(face, [0, -0.02, 0]), fov: 34, sway: 0.12, focus: 1.2, aperture: 0.55 };
  return (
    <AbsoluteFill>
      <Stage look={lookSite({ focus: 1.2, aperture: 0.55, exposure: 0.8, fog: "#BFB49D" })} cam={cam} dur={dur} shake={shakeAt(F3, 0.1)}>
        <GunSiteA fires={F3} fires2={[50]} crew={CREW_A} extra={<AmmoA />} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #7 p1-gunSide (57 f)
// Outside the emplacement, ~25 m to the south, level with the slope; cut brush close to the lens. Fires on "fire" (16.06 s
// = 0.56 s in, frame 17); the other gun fired a moment before.
const F7 = [17];
const SIDE_CAM: V3 = [22, GUN_Y + 3.1, 5.2];
// QA r1 #14: from outside the berm the loader read headless; for this shot he stands up in the pit behind the shield,
// hands on his ears, head above the berm line seen from the camera. Dust ring weaker and smaller, drifting AWAY from the
// lens (-x), smoke blown away from the lens too.
const CREW_7: CrewDef[] = [
  { pos: [1.35, 0, 0.9], rotY: -Math.PI / 2 + 0.5, clip: "Idle_Loop", seed: 17, ears: true },
  { pos: [-1.55, 0, 1.15], rotY: Math.PI / 2 - 0.25, clip: "Idle_Loop", seed: 23, ears: true },
  // the man the camera sees (QA r2): crouched just outside the berm on this side, turned 3/4 to the camera, hands over his
  // ears for the round, face lit by the low west sun (~50 px tall at 1080p on this 14° lens)
  { pos: [5.3, 0, 1.1], rotY: 1.05, clip: "Idle_Loop", seed: 31, ears: true },
];
const Ammo7: React.FC = () => <AmmoBox pos={[4.9, GUN_Y, 0.2]} rotY={0.4} open />;
const FX_7: EmplFx = { ring: 0.4, ringR: 4.5, drift: [-2.8, 0, 0.6], wind: [-2.2, 0.5, 1.4] };
const L0: V3 = [1.6, GUN_Y + 1.2, 2.2];
export const ShotGunSide: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: SIDE_CAM, to: add(SIDE_CAM, [-0.35, 0.04, -0.2]), lookFrom: L0, lookTo: add(L0, [0, 0, 0.2]), fov: 11.8, sway: 0.2, focus: 22, aperture: 0.3 };
  const near = useMemo(() => {
    // two leafy branches in the lower-left corner, ~2.5 m from the lens (their bases are below the frame)
    const f = nrm([L0[0] - SIDE_CAM[0], 0, L0[2] - SIDE_CAM[2]]);
    const rt: V3 = [-f[2], 0, f[0]];
    return [0, 1].map((i) => ({ x: SIDE_CAM[0] + f[0] * (2.4 + i * 0.6) - rt[0] * (0.95 + i * 0.3), y: SIDE_CAM[1] - 1.55 - i * 0.15, z: SIDE_CAM[2] + f[2] * (2.4 + i * 0.6) - rt[2] * (0.95 + i * 0.3), s: 0.9 }));
  }, []);
  return (
    <AbsoluteFill>
      <Stage look={lookSite({ focus: 25, aperture: 0.3, exposure: 1.62, ink: 0.08 })} cam={cam} dur={dur} shake={shakeAt(F7, 0.08)}>
        <GunSiteA smokeTone={0.75} fx={FX_7} fires={F7} fires2={[3]} crew={CREW_7} extra={<><Ammo7 /><InstancedGlb file={M("bush")} points={near} tint="#8FA078" seed={9} /></>} keepOut={[[22, 5.2, 5], [11, 4.4, 6], [16, 4.8, 5], [6, 4, 3]]} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #4 p1-flakFar (87 f)
// 37 mm AA gun (b01-W3) in its pit on the hillside; the barrel fills the left of the frame; far off a C-47 drops supply
// chutes; bursts beside/above/below its track, never on it; it flies on (no hit). No tracers (colour not sourced).
const AA_POS: V3 = [AA_PAD[0], AA_Y, AA_PAD[1]];
const NW: V3 = nrm([-0.707, 0, 0.707]);
const RIGHT: V3 = nrm([-0.707, 0, -0.707]); // screen-right when looking NW
const AA_FIRES = [5, 15, 25, 35, 45];
const AA_CAM: V3 = add(add(AA_POS, mul(NW, -2.1)), add(mul(RIGHT, 1.15), [0, 1.3, 0]));
const AIM_DIR: V3 = nrm([NW[0] * Math.cos(0.4), Math.sin(0.4), NW[2] * Math.cos(0.4)]);
const PLANE0: V3 = add(AA_CAM, mul(AIM_DIR, 560));
const PV = 68; // m/s along RIGHT
const planeAt = (t: number): V3 => add(PLANE0, mul(RIGHT, PV * (t - 1.45)));
const TOF = 1.3; // shell time of flight (s), schematic
const FLAK_A = (() => {
  const r = rng(907);
  const out: { at: V3; tb: number; size: number; seed: number }[] = [];
  // earlier bursts from other guns, behind the aircraft (it has already passed them)
  for (let k = 0; k < 9; k++) {
    const tb = -5 + k * 0.6 + r() * 0.3;
    const p = planeAt(tb);
    const up = (r() < 0.5 ? 1 : -1) * (28 + r() * 30);
    out.push({ at: add(add(p, [0, up, 0]), mul(NW, (r() - 0.5) * 80)), tb, size: 2.6 + r() * 0.8, seed: 100 + k });
  }
  // this gun's rounds, 1.3 s after each shot: just ahead/behind and above/below the track, never on it
  AA_FIRES.forEach((f, k) => {
    const tb = f / 30 + TOF;
    const p = planeAt(tb);
    const up = [34, -30, 44, -38, 30][k];
    const along = [26, -18, 40, 10, -30][k];
    out.push({ at: add(add(p, [0, up, 0]), add(mul(RIGHT, along), mul(NW, (r() - 0.5) * 50))), tb, size: 2.8 + r() * 0.6, seed: 200 + k });
  });
  return out;
})();
const aimAt = (t: number) => {
  const p = add(planeAt(t + TOF + 0.15), [0, 8, 0]);
  const d: V3 = [p[0] - AA_POS[0], p[1] - (AA_POS[1] + 1.55), p[2] - AA_POS[2]];
  return { tr: Math.atan2(d[0], d[2]), el: Math.atan2(d[1], Math.hypot(d[0], d[2])) };
};
const AAScene: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const { tr, el } = aimAt(t);
  const last = [...AA_FIRES].filter((f) => frame >= f).pop();
  const df = last === undefined ? 99 : frame - last;
  const recoil = df < 1 ? df : Math.exp(-(df - 1) / 1.6);
  const fired = AA_FIRES.filter((f) => frame >= f).length;
  const mz = aaMuzzle(AA_POS, tr, el);
  const bd: V3 = [Math.sin(tr) * Math.cos(el), Math.sin(el), Math.cos(tr) * Math.cos(el)];
  // empty cases thrown out under the breech, tumbling to the pit floor
  const cases: { p: V3; r: number }[] = [];
  for (const f of AA_FIRES) {
    const u = (frame - f) / 30;
    if (u < 0 || u > 1.2) continue;
    const back = mul(bd, -1.1);
    const v: V3 = [Math.cos(tr) * 1.6 - bd[0] * 1.2, 1.2, -Math.sin(tr) * 1.6 - bd[2] * 1.2];
    const y = AA_POS[1] + 1.35 + v[1] * u - 4.9 * u * u;
    cases.push({ p: [AA_POS[0] + back[0] * 0.4 + v[0] * u, Math.max(AA_POS[1] + 0.05, y), AA_POS[2] + back[2] * 0.4 + v[2] * u], r: u * 14 + f });
  }
  const p = planeAt(t);
  const vel = mul(RIGHT, PV);
  const heading = Math.atan2(-RIGHT[2], RIGHT[0]); // C47 nose +x → RIGHT
  const door: (tt: number) => V3 = (tt) => {
    const pp = planeAt(tt);
    // cargo door: left rear (local -4.2, 0.1, -1.2)
    const fx = RIGHT, lz: V3 = [Math.sin(heading) * -1, 0, Math.cos(heading) * -1];
    return add(add(pp, mul(fx, -4.2)), mul(lz, 1.3));
  };
  const drops = [0.15, 0.45, 0.75, 1.05, 1.35, 1.65, 1.95, 2.25];
  return (
    <group>
      <AA37 pos={AA_POS} traverse={tr} elev={el} recoil={recoil} clip={5 - fired} />
      <Flash pos={mz} dir={bd} k={df < 99 ? Math.exp(-df / 1.1) * 0.8 : 0} />
      {last !== undefined ? <SmokeBurst origin={mz} dir={[bd[0] * 0.4, 0.3, bd[2] * 0.4]} t={df / 30} n={8} seed={last} scale={0.18} color="#BDB6A8" /> : null}
      {cases.map((c, i) => (
        <mesh key={i} position={c.p} rotation={[c.r, c.r * 0.7, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.25, 10]} />
          <meshStandardMaterial color="#A88A4A" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
      <GearDakota pos={p} heading={heading} prop={t * 40} gear={false} roll={0.02} />
      {drops.map((d, i) => {
        const c = chuteFrom(door(d), vel, t - d, i);
        return c ? <Parachute key={i} pos={c.pos} open={c.open} swing={c.swing} color={["#D9CFB6", "#E8E2D2", "#C9BFA3"][i % 3]} /> : null;
      })}
      {FLAK_A.map((f, i) => (
        <DarkFlak key={i} at={f.at} t={t - f.tb} size={f.size * 1.1} seed={f.seed} />
      ))}
    </group>
  );
};
export const ShotFlakFar: React.FC<{ dur: number }> = ({ dur }) => {
  const lk = (t: number) => add(add(planeAt(t), mul(RIGHT, -38)), [0, -14, 0]);
  const cam: CamKeys = { from: AA_CAM, to: add(AA_CAM, [0.05, 0.02, 0.05]), lookFrom: lk(0.6), lookTo: lk(2.3), fov: 19, sway: 0.12, focus: 560, aperture: 0.04 };
  return (
    <AbsoluteFill>
      <Stage look={lookSite({ focus: 560, aperture: 0.05, fogDensity: 0.00012, exposure: 0.72, far: 4000, fog: "#7E8486", sky: SKY_AA, sun: { pos: mul(SUN_SITE, 600), color: "#FFC98E", intensity: 2.7, shadow: 40, target: AA_POS } })} cam={cam} dur={dur} shake={shakeAt(AA_FIRES, 0.05, 3)}>
        <GunSiteA fires={[]} fires2={[]} crew={[]} aa={<AAScene />} keepOut={[[AA_CAM[0], AA_CAM[2], 8], [AA_PAD[0] + NW[0] * 18, AA_PAD[1] + NW[2] * 18, 20], [AA_PAD[0] + NW[0] * 45, AA_PAD[1] + NW[2] * 45, 25]]} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #2 p1-himLamTele (65 f)
// Long lens from a ridge NNE of Him Lam (G1: 103.0245 E, 21.4055 N), 17:05: shells landing on the hill (dust columns),
// nobody visible. Side light from the west. Bushes close to the lens, soft.
const HIM_LAM: [number, number] = [103.0245, 21.4055];
const TELE_CAM: [number, number] = [103.035, 21.429];
const HL_BLASTS = [
  { at: -1.4, dx: -60, dz: 30, size: 5 },
  { at: -0.5, dx: 70, dz: -20, size: 4.5 },
  { at: 0.3, dx: 10, dz: -40, size: 5.5 },
  { at: 0.95, dx: -90, dz: -60, size: 5 },
  { at: 1.55, dx: 120, dz: 40, size: 4.5 },
];
const HimLamScene: React.FC<{ cam: V3; look: V3 }> = ({ cam, look }) => {
  const t = useCurrentFrame() / 30;
  const P = useValleyPt();
  const hl = P(HIM_LAM[0], HIM_LAM[1], 0);
  void cam;
  void look;
  const dem = useDbpDem();
  // the strongpoint hill: bare earth round the top (cleared ground), real trees (GLB) on the slopes round it
  const [hx, hz] = dem.toLocal(HIM_LAM[0], HIM_LAM[1]);
  const cleared = useMemo(() => (x: number, z: number) => clamp01(1.4 - Math.hypot(x - hx, z - hz) / 260), [hx, hz]);
  const trees = useMemo(() => {
    const r = rng(88);
    const out: { x: number; y: number; z: number; s: number }[] = [];
    let n = 0;
    while (out.length < 700 && n < 20000) {
      n++;
      const dx = (r() - 0.5) * 1400, dz = (r() - 0.5) * 1400;
      if (Math.hypot(dx, dz) < 300) continue;
      if (fbmV(dx * 0.006, dz * 0.006) < 0.45) continue;
      const lon = HIM_LAM[0] + dx / 103700, lat = HIM_LAM[1] - dz / 110574;
      const p = P(lon, lat, -1);
      out.push({ x: p[0], y: p[1], z: p[2], s: 1.6 + r() * 0.9 });
    }
    return out;
  }, [P]);
  return (
    <ValleyA trees={9000} cleared={cleared}>
      <InstancedGlb file={M("tree_broadleaf_a")} points={trees} tint="#1F9A3A" seed={6} />
      {HL_BLASTS.map((b, i) => {
        const at: V3 = [hl[0] + b.dx, 0, hl[2] + b.dz];
        const g = P(HIM_LAM[0] + b.dx / 103700, HIM_LAM[1] - b.dz / 110574, 6);
        at[1] = g[1];
        return <Blast key={i} at={at} t={t - b.at} size={b.size} seed={50 + i} dirt="#8A6E4A" light={0.4} />;
      })}
    </ValleyA>
  );
};
export const ShotHimLamTele: React.FC<{ dur: number }> = ({ dur }) => {
  const P = useValleyPt();
  const c = P(TELE_CAM[0], TELE_CAM[1], 45);
  const l = P(HIM_LAM[0], HIM_LAM[1], 25);
  const cam: CamKeys = { from: c, to: add(c, [6, 0, -3]), lookFrom: l, lookTo: add(l, [8, 0, 0]), fov: 5.2, sway: 0.05, focus: 2600, aperture: 0.06 };
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookDem(), ...DAY, sun: { pos: mul(SUN_1705, 6000), color: "#FFC68A", intensity: 2.9, shadow: 6000, target: l }, near: 2, far: 60000, fogDensity: 0.00006, fog: "#D8CBB2", ao: 0, exposure: 0.95, saturation: 0.9 }} cam={cam} dur={dur}>
        <HimLamScene cam={c} look={l} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #5 p1-ringFlashes (89 f)
// High and wide over the basin from the south-west, looking north-east, 17:05: small muzzle flashes ripple along the arc
// of hills (F2: guns in an arc round the basin; positions SCHEMATIC), slow smoke. The middle of the frame (valley floor)
// stays calm for the date overlay.
const RING_C: [number, number] = [103.012, 21.388];
const RingScene: React.FC = () => {
  const t = useCurrentFrame() / 30;
  const P = useValleyPt();
  const sites = useMemo(() => {
    const r = rng(1313);
    const out: { p: V3; fires: number[] }[] = [];
    for (let k = 0; k < 34; k++) {
      const brg = (-60 + (k / 33) * 210 + (r() - 0.5) * 6) * (Math.PI / 180); // from WNW through N and E to SSE
      const rad = 3600 + r() * 1600;
      const lon = RING_C[0] + (Math.sin(brg) * rad) / 103700, lat = RING_C[1] + (Math.cos(brg) * rad) / 110574;
      const fires = [-6 + r() * 4, -1.5 + r() * 1.2, 0.1 + r() * 1.3, 1.5 + r() * 1.4].filter(() => r() < 0.92);
      out.push({ p: P(lon, lat, 25), fires });
    }
    return out;
  }, [P]);
  const fire: Particle[] = [], smoke: Particle[] = [];
  sites.forEach((s, i) => {
    for (const f of s.fires) {
      const u = t - f;
      if (u < 0) continue;
      if (u < 0.2) {
        fire.push({ p: s.p, size: 220, rot: i, alpha: 1 - u / 0.2, variant: i % 4, col: new THREE.Color("#FFE2B0").multiplyScalar(8) });
        fire.push({ p: [s.p[0], s.p[1] + 10, s.p[2]], size: 520, rot: i + 1, alpha: 0.6 * (1 - u / 0.2), variant: (i + 1) % 4, col: new THREE.Color("#FF9A50").multiplyScalar(3) });
      }
      // a soft drifting plume per round: puffs emitted every 0.12 s for ~1.7 s, rising and spreading with the wind (R5)
      const life = 12;
      for (let j = 0; j < 16; j++) {
        const age = u - j * 0.45;
        if (age <= 0 || age > life) continue;
        const k = age / life;
        smoke.push({
          p: [s.p[0] + 14 * age, s.p[1] + 420 * Math.sqrt(k), s.p[2] + 4 * age],
          size: 110 + 420 * Math.sqrt(k),
          rot: i + j,
          alpha: Math.min(1, age * 4) * 0.15 * (1 - k) * (1 - j / 18),
          variant: (i + j) % 4,
          col: new THREE.Color("#B9AF9C"),
        });
      }
    }
  });
  return (
    <ValleyA trees={40000}>
      <ValleyFloor />
      <SpriteCloud kind="smoke" items={smoke} max={1600} />
      <SpriteCloud kind="fire" items={fire} max={160} />
    </ValleyA>
  );
};
export const ShotRingFlashes: React.FC<{ dur: number }> = ({ dur }) => {
  const P = useValleyPt();
  const c = P(102.992, 21.362, 1250);
  const l = P(103.03, 21.4, 260);
  const cam: CamKeys = { from: c, to: add(c, [140, -30, -110]), lookFrom: l, lookTo: add(l, [60, 0, -40]), fov: 46, sway: 0, focus: 6000, aperture: 0 };
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookDem(), ...DAY, sun: { pos: mul(SUN_1705, 6000), color: "#FFC68A", intensity: 2.9, shadow: 9000, target: l }, near: 20, far: 90000, fogDensity: 0.000035, fog: "#A9ADA6", ao: 0, exposure: 0.84, saturation: 0.9, sky: skyTex("#6A8096", "#AEAFA6", "#CFC6B2") }} cam={cam} dur={dur}>
        <RingScene />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #6 p1-frTrenchDuck (88 f)
// BaseSet2's dug trench (central sector), camera LOW near the floor (bug 27: below ground), 34° lens looking up the
// trench to the east and over the north parapet, raking 17:05 sun. Shells burst beyond the parapet at ~0.6 s; the men
// duck at 0.8 s (TRENCH_HITS), earth trickles off the lips. Prototype trench cams: eye-height along +x from x 38 (main),
// rain cut from 55.4 looking -x, aimer close-up: none reused (lower, longer lens, other light and moment).
const TrenchBursts: React.FC = () => {
  const t = useCurrentFrame() / 30;
  return (
    <>
      {[{ at: 0.55, p: [150, 0, -96] as V3, s: 5 }, { at: 0.72, p: [200, 0, -78] as V3, s: 4.5 }, { at: -0.9, p: [175, 0, -112] as V3, s: 4.8 }].map((b, i) => (
        <Blast key={i} at={b.p} t={t - b.at} size={b.s} seed={80 + i} dirt="#8C7658" light={0.5} />
      ))}
    </>
  );
};
export const ShotFrTrenchDuck: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [43.2, -0.9, -89.6], to: [43.45, -0.88, -89.58], lookFrom: [52.5, 0.55, -88.75], lookTo: [52.6, 0.6, -88.7], fov: 36, sway: 0.2, focus: 7.5, aperture: 0.3 };
  return (
    <AbsoluteFill>
      <Stage
        look={lookClose({ ...DAY, sky: SKY_1705_E, fog: "#DCCDB0", fogDensity: 0.00012, far: 30000, near: 0.15, inkFade: [10, 60], focus: 7.5, aperture: 0.3, sun: { pos: mul(SUN_1705, 220), color: "#FFC68A", intensity: 2.7, shadow: 30, target: [50, 0, -89] }, hemi: { sky: "#E9DDC4", ground: "#5A5650", intensity: 0.85 }, exposure: 1.6 })}
        cam={cam}
        dur={dur}
        shake={(f) => TRENCH_HITS.reduce((k, h) => (f / 30 >= h ? Math.max(k, 0.1 * Math.exp(-(f / 30 - h) * 4)) : k), 0)}
      >
        <TrenchSetA t0={0} />
        <TrenchBursts />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #8 / #9 the last landing (T4)
// One event clock for both shots: main wheels touch the PSP at 20.32 s (absolute). Landing towards the north (-z), strip
// along z (G7). Approach 34 m/s, flare, wheel landing (tail up), rolling with light braking.
const T_TD = 20.32;
const Z_TD = 200;
const V0 = 34;
const GROUND = 0.1;
const PITCH = 0.045;
const flight = (tAbs: number) => {
  const tau = T_TD - tAbs;
  let zMain: number, h: number, dist = 0;
  if (tau >= 0) {
    zMain = Z_TD + V0 * tau;
    h = 0.35 * tau + 1.05 * tau * tau;
  } else {
    const u = -tau;
    dist = V0 * u - 0.5 * 0.8 * u * u;
    zMain = Z_TD - dist;
    h = 0;
  }
  // wheel bottom in the pitched C47 frame
  const wx = MAIN_X + 0.05, wy = -WHEEL_DROP;
  const xp = wx * Math.cos(PITCH) - wy * Math.sin(PITCH), yp = wx * Math.sin(PITCH) + wy * Math.cos(PITCH);
  const origin: V3 = [0, GROUND + h - yp, zMain + xp];
  return { origin, zMain, h, dist, spin: -dist / WHEEL_R, t: tAbs };
};
/** world position of a main wheel's centre (side: -1 = west wheel at x -5.4) */
const wheelCentre = (tAbs: number, side: number): V3 => {
  const f = flight(tAbs);
  const wx = MAIN_X + 0.05, wy = -WHEEL_DROP + WHEEL_R;
  const xp = wx * Math.cos(PITCH) - wy * Math.sin(PITCH), yp = wx * Math.sin(PITCH) + wy * Math.cos(PITCH);
  return [side * 5.4, f.origin[1] + yp, f.origin[2] - xp];
};
const LandingScene: React.FC<{ t0: number }> = ({ t0 }) => {
  const tAbs = t0 + useCurrentFrame() / 30;
  const f = flight(tAbs);
  const since = tAbs - T_TD;
  return (
    <AirfieldA tyreMark={since > 0 ? [-5.4, 5.4].map((x) => ({ x, z0: Z_TD + 0.3, z1: f.zMain })) : []}>
      <GearDakota pos={f.origin} heading={Math.PI / 2} pitch={PITCH} prop={tAbs * 40} wheelSpin={f.spin} />
      {[-5.4, 5.4].map((x, i) => (
        <SmokeBurst key={i} origin={[x, GROUND + 0.12, Z_TD]} dir={[0, 0.35, 0.5]} t={since} n={26} seed={60 + i} scale={0.42} color="#CFCBC2" />
      ))}
    </AirfieldA>
  );
};
const lookAir = (o: Partial<Look> = {}): Look =>
  lookClose({
    ...DAY,
    sky: skyTex("#5E83A8", "#BFCBCF", "#EEDDBE"),
    fog: "#D8D2C2",
    fogDensity: 0.00015,
    far: 40000,
    near: 0.2,
    inkFade: [30, 400],
    sun: { pos: mul(SUN_MORNING, 400), color: "#FFD9A6", intensity: 3.0, shadow: 60, target: [0, 0, 200] },
    saturation: 0.9,
    hemi: { sky: "#E6E2D4", ground: "#56606A", intensity: 0.7 },
    exposure: 1.05,
    ...o,
  });
export const ShotDakotaFinal: React.FC<{ dur: number }> = ({ dur }) => {
  const T0 = 17.4;
  const C: V3 = [-30, 1.8, 40];
  const lk = (fr: number): V3 => {
    const o = flight(T0 + fr / 30).origin;
    return [o[0] - 1.5, o[1] - 1.2, o[2] - 6];
  };
  const cam = follow((fr) => add(C, [0.01 * fr, 0, -0.015 * fr]), lk, dur, { fov: 8, focus: 190, aperture: 0.03 }, 6);
  return (
    <AbsoluteFill>
      <Stage look={lookAir({ focus: 190, aperture: 0.04, exposure: 0.56, fog: "#6E7476", sky: skyTex("#5E676E", "#7F878B", "#959A99"), sun: { pos: mul(SUN_MORNING, 400), color: "#EADCC4", intensity: 1.3, shadow: 60, target: [0, 0, 200] }, hemi: { sky: "#B8C0C4", ground: "#4E5458", intensity: 1.1 } })} cam={cam} dur={dur}>
        <LandingScene t0={T0} />
      </Stage>
    </AbsoluteFill>
  );
};
export const ShotWheelPSP: React.FC<{ dur: number }> = ({ dur }) => {
  const T0 = 20.2;
  const pos = (fr: number): V3 => {
    const w = wheelCentre(T0 + fr / 30, -1);
    return [w[0] - 2.3, GROUND + 0.42, w[2] - 1.5];
  };
  const look = (fr: number): V3 => {
    const w = wheelCentre(T0 + fr / 30, -1);
    return [w[0], GROUND + 0.45, w[2] + 0.35];
  };
  const cam = follow(pos, look, dur, { fov: 40, focus: 2.6, aperture: 0.4 }, 3);
  return (
    <AbsoluteFill>
      <Stage look={lookAir({ focus: 2.6, aperture: 0.4, near: 0.05 })} cam={cam} dur={dur}>
        <LandingScene t0={T0} />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #10 p1-trenchChutes (110 f)
// NEW design (coordinator, R15 vs #6): OUTSIDE the trenches, eye level behind a low sandbag parapet on the central
// position, looking north over the open drop ground beside the strip under a grey April sky (b01-W2, T12). Supply canopies
// come down beyond the wire; one lands and collapses. Two French paratroopers (U1) are already out: one hauls in the line
// of a landed canopy over his shoulder (R1: LiveRope through the real fists), one stands by the wire looking up.
// No shelling, no one hit.
const DZ_CAM: V3 = [45, 1.62, 40];
const DZ_LOOK0: V3 = [43, -2.5, -60];
const DZ_LOOK1: V3 = [42, -2.7, -60];
const DZ_PARAPET: [number, number][] = [[39.5, 37.6], [50.5, 37.6]];
const DZ_WIRE_A: [number, number] = [8, 9];
const DZ_WIRE_B: [number, number] = [86, 9];
const DZ_DROPS = [
  { x: 55, z: 2, y0: 9.2, c: "#D8CFB6", land: true },
  { x: 30, z: -18, y0: 34, c: "#E2DCCB", land: false },
  { x: 70, z: -30, y0: 46, c: "#C9BFA3", land: false },
  { x: 18, z: -48, y0: 58, c: "#D3C8AA", land: false },
  { x: 48, z: -62, y0: 66, c: "#DDD5C0", land: false },
  { x: 84, z: -8, y0: 27, c: "#D8CFB6", land: false },
];
const HAULER = { x: 41.2, z0: 29.6, dist: 1.25 }; // walks +z (towards the camera) 1.25 m over the shot, line to a canopy 9 m behind
const LEAN = 0.38;
const toW = (m: { x: number; y: number; z: number }, p: V3): V3 => {
  const hip = new THREE.Vector3(0, 1.0, 0);
  const v = new THREE.Vector3(...p).sub(hip).applyEuler(new THREE.Euler(LEAN, 0, 0)).add(hip);
  return [m.x + v.x, m.y + v.y, m.z + v.z];
};
const LOOK_UP_AT: V3 = [40, 45, -20];
const DropScene: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const walked = HAULER.dist * Math.min(1, t / 3.67);
  const m = { x: HAULER.x, y: 0, z: HAULER.z0 + walked };
  const rRef = useRef<THREE.Object3D>(null);
  const lRef = useRef<THREE.Object3D>(null);
  const body = useRef<THREE.Group>(null);
  const reach = useMemo(() => ({ l: lRef, r: rRef }), []);
  const gr = toW(m, [-0.14, 1.3, 0.2]), gl = toW(m, [-0.14, 1.18, 0.21]);
  const load: V3 = [m.x + 0.6, 0.4, m.z - 9];
  const lookUp = useMemo(() => (o: THREE.Object3D) => turnHead(o, LOOK_UP_AT, 0.6), []);
  return (
    <AirfieldA>
      <Sandbags path={DZ_PARAPET} courses={4} seed={51} color="#C2B48C" />
      <Wire a={DZ_WIRE_A} b={DZ_WIRE_B} />
      <object3D ref={rRef} position={gr} />
      <object3D ref={lRef} position={gl} />
      <group ref={body}>
        <Trooper reach={reach} side="french" pos={[m.x, m.y, m.z]} rotY={0} clip="Walk_Loop" t={gaitTime("Walk_Loop", walked)} seed={21} pose="pull" lean={LEAN} />
      </group>
      <LiveRope
        nodes={[
          [load[0], 0.45, load[2] + 0.5],
          [m.x + 0.3, 0.9, m.z - 3.5],
          () => shoulderTop(body.current, "r") ?? new THREE.Vector3(...toW(m, [-0.15, 1.53, -0.03])),
          () => fistCentre(body.current, "r"),
          () => fistCentre(body.current, "l"),
          [m.x - 0.05, 0.05, m.z + 0.6],
          [m.x - 0.2, 0.03, m.z + 1.4],
        ]}
        r={0.014}
      />
      <GoreChute pos={[load[0], 0, load[2]]} open={1} collapse={1} rotY={Math.PI} color="#D3C9AE" />
      <Trooper side="french" pos={[47.6, 0, 20.5]} rotY={Math.PI + 0.5} clip="Idle_Loop" t={t} seed={13} customPose={lookUp} />
      {DZ_DROPS.map((d, i) => {
        const y = d.y0 - 5.5 * t;
        const tl = d.y0 / 5.5; // landing time
        if (!d.land) return y > 0.3 ? <GoreChute key={i} pos={[d.x + 0.9 * t, y, d.z + 0.3 * t]} open={1} swing={Math.sin(t * 1.3 + i) * 0.08} color={d.c} /> : null;
        const c = sm((t - tl) / 1.1);
        return <GoreChute key={i} pos={[d.x + 0.9 * Math.min(t, tl), Math.max(0, y), d.z + 0.3 * Math.min(t, tl)]} open={1} collapse={c} swing={t < tl ? Math.sin(t * 1.3 + i) * 0.08 : 0} color={d.c} />;
      })}
    </AirfieldA>
  );
};
export const ShotTrenchChutes: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: DZ_CAM, to: add(DZ_CAM, [-0.35, 0.02, -0.25]), lookFrom: DZ_LOOK0, lookTo: DZ_LOOK1, fov: 42, sway: 0.25, focus: 11, aperture: 0.08 };
  return (
    <AbsoluteFill>
      <Stage
        look={lookClose({
          ...DAY,
          sky: SKY_APRIL,
          hdri: "battle3d/hdri/kloofendal_overcast_puresky_1k.hdr",
          envIntensity: 0.6,
          fog: "#7C8285",
          fogDensity: 0.00045,
          near: 0.15,
          far: 30000,
          sun: { pos: [-40, 90, 30], color: "#D8DCDE", intensity: 0.75, shadow: 80, target: [45, 0, 0] },
          hemi: { sky: "#C8CED2", ground: "#4E5254", intensity: 1.15 },
          exposure: 0.68,
          saturation: 0.72,
          inkFade: [30, 400],
        })}
        cam={cam}
        dur={dur}
      >
        <DropScene />
      </Stage>
    </AbsoluteFill>
  );
};

// =========================================================================================== #11 p1-may7Rise (137 f)
// 7 May afternoon (T10, G8): guns silent, thin smoke drifting over the central sector, no people, no flags. The camera
// rises from low over the centre and tilts to straight down, ENDING on the composition's valley-map frame (VALLEY_CAM:
// 103.010 E 21.381 N, 0.115° of longitude across 1920 px, north up). The last ~0.6 s holds that frame for the cross-fade.
// QA r1 #13: thin smoke lying low and drawn out downwind from nine points in the central sector (streaks from above, not
// round puffs), a few small smouldering fires, a faint settling dust haze; all of it fades out in the last 0.6 s so
// nothing is left sitting on the map in the cross-fade. Positions schematic (G8 and the central strongpoints).
const SMOKE_PTS: [number, number][] = [
  [103.011, 21.385], [103.0135, 21.3835], [103.021, 21.382], [103.006, 21.376], [102.999, 21.387],
  [103.017, 21.39], [103.004, 21.381], [103.0195, 21.377], [103.009, 21.389],
];
const FIRE_PTS: [number, number][] = [[103.0112, 21.3851], [103.0205, 21.3815], [103.0063, 21.3765], [103.0168, 21.3898]];
const MAY_WIND: V3 = [8.5, 0, 2.2];
const MayScene: React.FC<{ fade: number }> = ({ fade }) => {
  const f = useCurrentFrame();
  const t = 300 + f / 30;
  const P = useValleyPt();
  const fires: Particle[] = [];
  FIRE_PTS.forEach(([lo, la], i) => {
    const p = P(lo, la, 16);
    for (let k = 0; k < 3; k++) {
      const fl = 0.75 + 0.25 * Math.sin(f * 0.37 + i * 2 + k * 1.7);
      fires.push({ p: [p[0] + k * 6 - 6, p[1] + 4 * k, p[2] + (k % 2) * 5], size: 22 - k * 4, rot: i + k, alpha: 0.75 * fl * fade, variant: (i + k) % 4, col: new THREE.Color("#FF9C52").multiplyScalar(2.4) });
    }
  });
  const dust: Particle[] = SMOKE_PTS.slice(0, 5).map(([lo, la], i) => {
    const p = P(lo, la, 30);
    return { p: [p[0] + 40 + 6 * (t - 300), p[1] - 6 * (t - 300) * 0.3, p[2] + 20], size: 420, rot: i, alpha: 0.07 * fade, variant: i % 4, col: new THREE.Color("#A8957A") };
  });
  return (
    <ValleyA trees={40000}>
      <ValleyFloor />
      {SMOKE_PTS.map(([lo, la], i) => (
        <ThinSmokeA key={i} at={P(lo, la, 12)} t={t + i * 9} n={170} life={75} rise={110} s0={30} s1={210} wind={MAY_WIND} alpha={0.2 * fade} col="#9C968C" seed={i + 3} />
      ))}
      <SpriteCloud kind="smoke" items={dust} max={5} />
      <SpriteCloud kind="fire" items={fires} max={12} />
    </ValleyA>
  );
};
export const MAY7_FOV = 16;
export const ShotMay7Rise: React.FC<{ dur: number }> = ({ dur }) => {
  const P = useValleyPt();
  const end = P(VALLEY_CAM.lon, VALLEY_CAM.lat, 0);
  // map frame: VALLEY_CAM.span degrees of longitude across the width; toLocal's metres per degree at the DEM centre
  const pxW = P(VALLEY_CAM.lon + VALLEY_CAM.span / 2, VALLEY_CAM.lat, 0)[0] - P(VALLEY_CAM.lon - VALLEY_CAM.span / 2, VALLEY_CAM.lat, 0)[0];
  const hM = (pxW * (1080 / 1920)) / 2 / Math.tan(((MAY7_FOV / 2) * Math.PI) / 180);
  const startC = P(103.016, 21.372, 230);
  const startL = P(103.009, 21.386, 30);
  const cam: CamKeys = {
    from: startC,
    to: [end[0], hM, end[2]],
    lookFrom: startL,
    lookTo: [end[0], 0, end[2] - hM * 0.0005],
    fov: 50,
    fovTo: MAY7_FOV,
    ease: "inout",
    glide: dur - 14,
    sway: 0,
    focus: 4000,
    aperture: 0,
  };
  return (
    <AbsoluteFill>
      <Stage look={{ ...lookDem(), ...DAY, sun: { pos: mul(SUN_MAY7, 8000), color: "#FFD3A0", intensity: 2.8, shadow: 9000, target: end }, far: 120000, fogDensity: 0.000012, fog: "#AEB1A8", ao: 0, exposure: 0.88, near: 120, sky: skyTex("#6A8096", "#AEAFA6", "#CFC6B2") }} cam={cam} dur={dur}>
        <MayScene fade={1 - sm((useCurrentFrame() - (dur - 22)) / 16)} />
      </Stage>
    </AbsoluteFill>
  );
};
