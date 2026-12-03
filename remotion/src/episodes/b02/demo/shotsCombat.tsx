// AirDemo v3: the escort fight (~32 s, cuts every 2.5–4 s). F-4 escorts weave ahead of the cell; a MiG-21 climbs hard out of
// the deck, passes head-on, both break; scissors over the cloud tops; the MiG fires an R-3S, the F-4 breaks hard and the
// missile bursts behind it; the MiG rolls over and dives into the deck. NO HIT on any fighter (claims disputed, balance
// rules): every missile here misses by design. Each shot has its own clean geometry (continuity is carried by the cut).
import React from "react";
import * as THREE from "three";
import { V3 } from "../../../components/battle3d/Stage";
import { FlightPath, flightPose, keyPath, linePath } from "../../../components/battle3d/air/flight";
import { F4, MiG21, OnPath, Vortices, SpeedField, AirMissile, simulateMissile, MIG21_TIPS, F4_TIPS, MIG21_STATIONS, controlsFromPath } from "../../../components/battle3d/air/fighters";
import { CamPose, PoseCam, chaseCam } from "../../../components/battle3d/air/camera";
import { Maneuver, maneuver, level, breakTurn } from "../../../components/battle3d/air/maneuvers";
import { Air, Env, Glints, BurstGlow, DECK } from "./shotsAir";
import { CloudWisps, Glows } from "../../../components/battle3d/air/sky";
import { MoonLights, NightEnv, clamp01, useT } from "./kit";

const TOP = DECK.base + DECK.thick; // cloud tops
const HI = 9700; // escorts' height (compressed, not to scale)
const MB = 1.4; // max bank for fighters

/** Vortex strength from the bank angle (hard turns only). */
const vort = (path: FlightPath, extraRoll?: (t: number) => number) => (t: number) => clamp01((Math.abs(flightPose(path, t, { maxBank: MB }).bank) - 0.55) / 0.5) + (extraRoll ? 0 : 0);

const Fighter: React.FC<{ kind: "mig" | "f4"; path: FlightPath; t: number; ab?: number; fired?: number[]; extraRoll?: (t: number) => number; vortices?: boolean }> = ({ kind, path, t, ab = 0, fired, extraRoll, vortices = true }) => (
  <>
    <OnPath path={path} t={t} maxBank={MB} extraRoll={extraRoll}>
      {kind === "mig" ? (
        <MiG21 t={t} ab={ab} fired={fired} detail="high" vapor={vortices ? 0.45 * vort(path)(t) : 0} controls={controlsFromPath(path, t, { maxBank: MB, extraRoll })} />
      ) : (
        <F4 t={t} ab={ab} detail="high" tanks={false} vapor={vortices ? 0.45 * vort(path)(t) : 0} controls={controlsFromPath(path, t, { maxBank: MB, extraRoll })} />
      )}
    </OnPath>
    {vortices ? <Vortices path={path} t={t} tips={kind === "mig" ? MIG21_TIPS : F4_TIPS} strength={vort(path)} maxBank={MB} extraRoll={extraRoll} life={0.6} width={kind === "mig" ? 0.08 : 0.1} alpha={0.28} /> : null}
  </>
);

/** Combat set: night env, moonlight on the jets, the deck; with `cam` + `track`: speed cues (SpeedField specks and
 *  CloudWisps streaming past the camera, near field). */
const Fight: React.FC<{ dur: number; t: number; at: THREE.Vector3; children: React.ReactNode; exposure?: number; cam?: (tt: number) => CamPose; track?: FlightPath; wisps?: number }> = ({
  dur, t, at, children, exposure = 1.45, cam, track, wisps = 1,
}) => (
  <Air dur={dur} exposure={exposure} bloom={0.5} near={0.5}>
    <NightEnv intensity={1.0} />
    <MoonLights at={at} keyI={1.9} rim={1.1} box={60} />
    <Env t={t + 40} coverage={0.74} seed={21} />
    {cam ? <SpeedField cam={(tt) => cam(tt).pos} t={t} density={0.6} /> : null}
    {cam && track ? <CloudWisps path={track} t={t} density={0.6 * wisps} opacity={0.32} near={{ camPath: (tt) => cam(tt).pos }} /> : null}
    {children}
  </Air>
);

// ---------------------------------------------------------------------------------------------------------------
// C1. Escorts weaving ahead of the cell (chase, banking with them)
const W1: FlightPath = (t) => new THREE.Vector3(130 * Math.sin(0.38 * t), HI + 15 * Math.sin(0.9 * t), 250 * t);
const W2: FlightPath = (t) => new THREE.Vector3(-180 + 130 * Math.sin(0.38 * t + 0.9), HI + 30, 250 * t - 160);
export const ShotEscorts: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(2);
  const cam = (tt: number): CamPose => chaseCam(W1, tt, [-14, 5, -34], { fov: 50, lookAhead: 90, bankFollow: 0.12, lag: 0.25 });
  return (
    <Fight dur={dur} t={t} at={W1(t)} cam={cam} track={W1}>
      <PoseCam pose={cam} t0={2} shake={0.35} />
      <Fighter kind="f4" path={W1} t={t} />
      <Fighter kind="f4" path={W2} t={t} />
      <Glints paths={[W2]} t={t} minPx={4} k={0.5} />
    </Fight>
  );
};

// C2. The MiG bursts up out of the deck on afterburner, close past the camera sitting on the cloud tops
const CLIMB = linePath([0, TOP - 250, 200], [0.05, 0.82, 0.57], 330);
export const ShotMigClimb: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const eye = new THREE.Vector3(70, TOP + 40, 420);
  const cam = (tt: number): CamPose => {
    const p = CLIMB(tt + 0.06);
    const pos = eye.clone().add(new THREE.Vector3(0, 6 * tt, 0));
    // the lens follows the range once the MiG is past, so it stays ~10% of frame width instead of shrinking to a dot in
    // empty sky for the last 1.5 s (QA b02-p2-late #12, ~3:40)
    const d = pos.distanceTo(CLIMB(tt));
    const fov = THREE.MathUtils.clamp((2 * Math.atan(40 / (d * 1.778)) * 180) / Math.PI, 3, 42); // tail-on span 7 m → ~9%
    return { pos, look: p, fov };
  };
  return (
    <Fight dur={dur} t={t} at={CLIMB(t)} cam={cam}>
      <PoseCam pose={cam} shake={0.6} />
      <Fighter kind="mig" path={CLIMB} t={t} ab={1} vortices={false} />
    </Fight>
  );
};

// C3. Behind the climbing MiG: the escorts are two glints above and ahead
const CLIMB2 = linePath([0, HI - 1300, 0], [0.02, 0.45, 0.89], 300);
export const ShotMigChase: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const esc = [linePath([-200, HI, 3600], [0, 0, -1], 250), linePath([150, HI + 30, 3800], [0, 0, -1], 250)];
  const cam = (tt: number): CamPose => {
    const p = flightPose(CLIMB2, tt);
    const d = p.vel.clone().normalize();
    const pos = p.pos.clone().addScaledVector(d, -24).add(new THREE.Vector3(-6, 3, 0));
    return { pos, look: p.pos.clone().addScaledVector(d, 60), fov: 52 };
  };
  return (
    <Fight dur={dur} t={t} at={CLIMB2(t)} cam={cam} track={CLIMB2}>
      <PoseCam pose={cam} shake={0.5} />
      <Fighter kind="mig" path={CLIMB2} t={t} ab={1} vortices={false} />
      <Glints paths={esc} t={t} minPx={6} />
    </Fight>
  );
};

/** A small moonlight glint on a far jet (a light, not a halo: Glints' 6 m glow blooms into a disc on a long lens). */
export const PointGlint: React.FC<{ path: FlightPath; t: number; k?: number }> = ({ path, t, k = 1 }) => {
  const q = path(t);
  return <Glows items={[{ p: [q.x, q.y + 1, q.z], size: 0.9, color: new THREE.Color("#C8D4EC"), intensity: 1.3 * k, minPx: 2.5, core: 0.85 }]} max={2} />;
};

// C4. Head-on: over the F-4's shoulder on a long lens, the MiG a growing light then a shape ahead; it flashes past ~12 m off
//     the F-4 and the camera whip-pans (widening) after it. No near-field cloud wisps (they read as cotton balls in the pan,
//     QA b02-p2-late #9); speed comes from the specks and the pan itself.
const HO_PASS = 1.95; // the MiG passes the F-4
const HO_F4 = linePath([0, HI, 0], [0, 0, 1], 250);
const HO_MIG = linePath([-12, HI + 6, (250 + 290) * HO_PASS], [0, 0, -1], 290);
export const ShotHeadOn: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const p = flightPose(HO_F4, tt).pos;
    const pos = p.clone().add(new THREE.Vector3(-4, 3.2, -80));
    const fwd = p.clone().add(new THREE.Vector3(-3, 3, 400));
    const k = THREE.MathUtils.smoothstep(tt, 2.08, 2.42); // whip-pan: forward → the MiG going away behind (it passes the lens at ~2.1 s)
    const back = HO_MIG(tt).clone();
    return { pos, look: fwd.lerp(back, k), fov: 15 + 33 * k };
  };
  const shake = (tt: number) => 0.2 + 1.6 * Math.exp(-Math.pow((tt - 2.1) / 0.2, 2));
  return (
    <Fight dur={dur} t={t} at={HO_F4(t)} cam={cam}>
      <PoseCam pose={(tt) => { const c = cam(tt); const s = shake(tt) * 0.4; c.look.add(new THREE.Vector3(Math.sin(tt * 37) * s, Math.sin(tt * 29 + 1) * s, 0)); return c; }} />
      <Fighter kind="f4" path={HO_F4} t={t} />
      <Fighter kind="mig" path={HO_MIG} t={t} ab={1} vortices={false} />
      {/* moonlight glint on the MiG's canopy/intake: readable as a light while it is still far */}
      {t < HO_PASS - 0.25 ? <PointGlint path={HO_MIG} t={t} /> : null}
    </Fight>
  );
};

// C5. The F-4's break turn: hard left, ~80° bank, vortices off both wingtips (camera inside the turn)
const R5 = 950;
const BREAK: FlightPath = (t) => {
  const w = (250 / R5) * Math.min(1, 0.4 + t * 0.6);
  const th = 0.2 + w * t;
  return new THREE.Vector3(R5 * Math.cos(th), HI - 30 * t, R5 * Math.sin(th));
};
// maneuver library (air/maneuvers.ts): level 0.7 s, then a left break (snap roll ~81°, 6.5 g pull), so the roll and the pull
// both happen on screen. Camera: LAGGED chase (0.3 s behind), level, looking at the jet: it rolls and slides in the frame.
const BRK = maneuver({ pos: [0, HI, 0], heading: 0, speed: 250 }, [...level(0.7), ...breakTurn(-1, 6.5, 3, false)]);
const lagCam = (m: Maneuver, back: number, up: number, side: number, lag: number, fov: number) => (tt: number): CamPose => {
  const a = m.pose(tt - lag), b = m.pose(tt);
  const hd = a.vel.clone().setY(0).normalize();
  const left = new THREE.Vector3(0, 1, 0).cross(hd);
  const pos = a.pos.clone().addScaledVector(hd, -back).addScaledVector(left, side).add(new THREE.Vector3(0, up, 0));
  return { pos, look: b.pos.clone().addScaledVector(b.vel.clone().normalize(), 8), fov };
};
const ManFighter: React.FC<{ kind: "mig" | "f4"; m: Maneuver; t: number; ab?: number }> = ({ kind, m, t, ab = 0 }) => {
  const p = m.pose(t);
  const load = m.load(t);
  return (
    <>
      <group position={p.pos} quaternion={p.quat}>
        {kind === "mig" ? <MiG21 t={t} ab={ab} detail="high" vapor={0.45 * load} controls={m.controls(t)} /> : <F4 t={t} ab={ab} detail="high" tanks={false} vapor={0.45 * load} controls={m.controls(t)} />}
      </group>
      <Vortices pose={(tt) => m.pose(tt)} t={t} tips={kind === "mig" ? MIG21_TIPS : F4_TIPS} strength={(tt) => m.load(tt)} life={0.6} width={0.08} alpha={0.28} />
    </>
  );
};
export const ShotBreak: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = lagCam(BRK, 22, -6, -6, 0.12, 36); // from slightly below: the jet against the night sky
  return (
    <Fight dur={dur} t={t} at={BRK.pose(t).pos} cam={cam}>
      <PoseCam pose={cam} shake={0.45} />
      <ManFighter kind="f4" m={BRK} t={t} ab={0.8} />
    </Fight>
  );
};
void BREAK;

// C6. The MiG turning hard after it (behind the MiG, the F-4 across the circle)
const R6 = 1050;
const MTURN: FlightPath = (t) => {
  const th = -0.35 + (270 / R6) * t;
  return new THREE.Vector3(R6 * Math.cos(th), HI - 60 - 25 * t, R6 * Math.sin(th));
};
const FTURN: FlightPath = (t) => {
  const th = 0.6 + (250 / 980) * t;
  return new THREE.Vector3(980 * Math.cos(th), HI - 40 - 25 * t, 980 * Math.sin(th));
};
export const ShotMigTurn: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const pm = flightPose(MTURN, tt, { maxBank: MB });
    const pf = flightPose(FTURN, tt, { maxBank: MB });
    const q = pm.quat.clone().slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), pm.vel.clone().normalize().negate(), new THREE.Vector3(0, 1, 0))), 0.5);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const back = pm.pos.clone().sub(pf.pos).normalize();
    const pos = pm.pos.clone().addScaledVector(back, 22).addScaledVector(up, 5);
    const c: CamPose = { pos, look: pm.pos.clone().lerp(pf.pos, 0.25), fov: 46 };
    return c;
  };
  return (
    <Fight dur={dur} t={t} at={MTURN(t)} cam={cam}>
      <PoseCam pose={cam} shake={0.45} />
      <Fighter kind="mig" path={MTURN} t={t} ab={1} />
      <Fighter kind="f4" path={FTURN} t={t} ab={0.8} />
    </Fight>
  );
};

// C7–C8. Scissors skimming the cloud tops: the two jets weave across each other, low over the moonlit billows
const SC_Y = TOP + 120;
const SC_F4: FlightPath = (t) => new THREE.Vector3(300 * Math.sin(0.85 * t), SC_Y + 20 * Math.sin(0.85 * t + 1), 240 * t);
const SC_MIG: FlightPath = (t) => new THREE.Vector3(-300 * Math.sin(0.85 * t - 0.5), SC_Y + 35, 240 * t - 420);
export const ShotScissorsWide: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(1);
  const cam = (tt: number): CamPose => {
    const c = chaseCam(SC_MIG, tt, [-40, 16, -110], { fov: 40, lookAhead: 200, lag: 0.6 });
    c.roll = 0.04 * Math.sin(tt * 1.3);
    return c;
  };
  return (
    <Fight dur={dur} t={t} at={SC_F4(t)} cam={cam}>
      <PoseCam pose={cam} t0={1} shake={0.4} />
      <Fighter kind="f4" path={SC_F4} t={t} ab={0.6} />
      <Fighter kind="mig" path={SC_MIG} t={t} ab={1} />
    </Fight>
  );
};
export const ShotScissorsClose: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(5);
  const cam = (tt: number): CamPose => {
    const c = chaseCam(SC_MIG, tt, [-5, 3, -24], { fov: 52, lookAhead: 60, bankFollow: 0.2, lag: 0.2 });
    return c;
  };
  return (
    <Fight dur={dur} t={t} at={SC_MIG(t)} cam={cam} track={SC_MIG}>
      <PoseCam pose={cam} t0={5} shake={0.5} />
      <Fighter kind="f4" path={SC_F4} t={t} ab={0.6} />
      <Fighter kind="mig" path={SC_MIG} t={t} ab={1} />
    </Fight>
  );
};

// C9–C10. The MiG fires an R-3S; the F-4 breaks hard and the missile bursts behind it (a miss)
const FIRE_T = 0.7;
const F_F4 = keyPath([
  [-2, [0, HI - 300, 900 - 2 * 250]],
  [0, [0, HI - 300, 900]],
  [1.4, [10, HI - 300, 900 + 350]],
  [2.2, [120, HI - 330, 900 + 540]],
  [3.0, [380, HI - 380, 900 + 660]],
  [3.8, [700, HI - 430, 900 + 680]],
  [5.0, [1150, HI - 480, 900 + 600]],
]);
const F_MIG = linePath([-40, HI - 310, 0], [0.02, 0, 1], 270);
const F_ROLL = (t: number) => 0.9 * THREE.MathUtils.smoothstep(t, 1.5, 2.0) * (1 - 0.3 * THREE.MathUtils.smoothstep(t, 3.4, 4.2));
const R3S = (() => {
  const p = flightPose(F_MIG, FIRE_T);
  const st = new THREE.Vector3(...MIG21_STATIONS[0].pos).applyQuaternion(p.quat).add(p.pos);
  return simulateMissile({ t0: FIRE_T, pos: st, vel: p.vel, target: F_F4, kind: "r3s", miss: [-10, 15, -40], fuse: 25, tMax: 7, boost: 210, burn: 2.2 });
})();
export const ShotMigFire: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const p = flightPose(F_MIG, tt).pos;
    return { pos: p.clone().add(new THREE.Vector3(-14, 5, -30)), look: p.clone().add(new THREE.Vector3(0, 1, 160)).lerp(F_F4(tt), 0.15), fov: 46 };
  };
  return (
    <Fight dur={dur} t={t} at={F_MIG(t)} cam={cam} track={F_MIG}>
      <PoseCam pose={cam} shake={0.4} />
      <Fighter kind="mig" path={F_MIG} t={t} ab={0.5} fired={t >= FIRE_T ? [0] : []} vortices={false} />
      <Fighter kind="f4" path={F_F4} t={t} extraRoll={F_ROLL} ab={0.6} />
      <AirMissile sim={R3S} t={t} night />
      <Glints paths={[F_F4]} t={t} minPx={5} k={0.6} />
    </Fight>
  );
};
export const ShotF4Evade: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(1.35);
  const cam = (tt: number): CamPose => {
    const ms = Math.min(tt, R3S.burst - 0.05);
    const k = Math.max(0, Math.min(R3S.P.length - 2, Math.round((ms - R3S.t0) / R3S.dt)));
    const mp = R3S.P[k], md = R3S.P[k + 1].clone().sub(mp).normalize();
    const pos = mp.clone().addScaledVector(md, -70).add(new THREE.Vector3(0, 9, 0));
    return { pos, look: F_F4(tt).clone().lerp(mp, 0.3), fov: 24 };
  };
  const burstAt = R3S.burst < 50 ? (R3S.P[Math.min(R3S.P.length - 1, Math.round((R3S.burst - R3S.t0) / R3S.dt))].toArray() as V3) : null;
  return (
    <Fight dur={dur} t={t} at={F_F4(t)} cam={cam}>
      <PoseCam pose={cam} t0={1.35} shake={0.45} />
      <Fighter kind="f4" path={F_F4} t={t} extraRoll={F_ROLL} ab={1} />
      <AirMissile sim={R3S} t={t} night />
      <BurstGlow at={burstAt} t0={R3S.burst} t={t} px={14} size={7} />
    </Fight>
  );
};
export const R3S_BURST = R3S.burst;

// C11. The MiG rolls over and dives into the deck (split-S), seen from the cloud tops
const DIVE = keyPath([
  [-1, [0, TOP + 900, -280]],
  [0, [0, TOP + 900, 0]],
  [0.8, [0, TOP + 880, 220]],
  [1.6, [0, TOP + 760, 400]],
  [2.4, [0, TOP + 480, 470]],
  [3.2, [0, TOP + 120, 420]],
  [4.0, [0, TOP - 260, 330]],
]);
const DIVE_ROLL = (t: number) => Math.PI * THREE.MathUtils.smoothstep(t, 0.1, 0.8);
export const ShotMigDive: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  // follows the dive from the side and above (was a fixed camera ~450 m off: the MiG ~4% wide, QA #12); the camera stops
  // above the tops so the MiG plunges away below it into the deck
  const cam = (tt: number): CamPose => {
    const m = DIVE(Math.max(0, tt - 0.12));
    const pos = new THREE.Vector3(m.x - 95, Math.max(TOP + 90, m.y + 45), m.z - 35);
    return { pos, look: DIVE(tt).clone(), fov: 28 };
  };
  return (
    <Fight dur={dur} t={t} at={DIVE(t)} cam={cam}>
      <PoseCam pose={cam} shake={0.3} />
      <Fighter kind="mig" path={DIVE} t={t} extraRoll={DIVE_ROLL} ab={0} />
    </Fight>
  );
};
