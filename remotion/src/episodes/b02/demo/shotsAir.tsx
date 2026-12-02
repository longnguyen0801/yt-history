// AirDemo shots at altitude: the cell over the cloud sea, chaff, bombing, the engagement, the end panorama.
// Each shot is self-contained (own Stage, own clock from 0 at the shot's first frame). Assets are imported read-only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { Stage, V3 } from "../../../components/battle3d/Stage";
import { SpriteLightContext, SpriteCloud, Particle } from "../../../components/battle3d/sprites";
import { FlightPath, flightPose, keyPath, linePath } from "../../../components/battle3d/air/flight";
import { B52, B52Contrails, B52FireTrail, ChaffCloud, TailGunFire, b52EngineExits, cellPaths } from "../../../components/battle3d/air/b52";
import { F4, MiG21, OnPath } from "../../../components/battle3d/air/fighters";
import { CloudDeck, LightEvent, NightSkyAir, Glows, Glow, lightLevel } from "../../../components/battle3d/air/sky";
import { HanoiNight, Fire, fireEvents } from "../../../components/battle3d/air/hanoi";
import { SamLaunch, SamBurst, samLayout, samTrajectory, SamShotOpts, FlakBarrage, SamTraj, samMiss, SamTarget } from "../../../components/battle3d/air/sam";
import { PoseCam, CamPose, chaseCam } from "../../../components/battle3d/air/camera";
import { ALT, DUMMY, MOON, MOON_DIR, MoonLights, SPEED, airLook, rel, relQ, smooth, useT, Chute, clamp01, NightEnv } from "./kit";

// ---------------------------------------------------------------------------------------------------------------
// World for the altitude shots. Deck: base 6 km, tops ~7.6 km (bombers 3 km above: compressed, "not to scale").
const DECK = { base: 6000, thick: 1600 };
const NIGHT_SMOKE = "#3C4558";
// fires already burning in the city (positions generic, not sourced)
export const FIRES: Fire[] = [
  { at: [2600, -1800], size: 1.2, t0: -30, seed: 1 },
  { at: [-900, 2600], size: 0.9, t0: -60, seed: 2 },
  { at: [5200, 1600], size: 1.4, t0: -40, seed: 4 },
];

const Env: React.FC<{ t: number; lights?: LightEvent[]; coverage?: number; seed?: number; city?: number; base?: number; thick?: number; stars?: number }> = ({
  t, lights = [], coverage = 0.72, seed = 1, city = 0.22, base = DECK.base, thick = DECK.thick, stars = 0.75,
}) => (
  <>
    <NightSkyAir moon={MOON} stars={stars} altitude={10000} />
    <HanoiNight t={t} moon={MOON} lights={city} fires={FIRES} events={lights} />
    <CloudDeck base={base} thick={thick} coverage={coverage} t={t} lights={[...lights, ...fireEvents(FIRES, 0.1)]} moon={MOON} seed={seed} />
  </>
);

const Air: React.FC<{ dur: number; children: React.ReactNode; exposure?: number; bloom?: number; near?: number }> = ({ dur, children, exposure, bloom, near }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Stage look={airLook({ exposure, bloom, near })} cam={DUMMY} dur={dur}>
      <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>{children}</SpriteLightContext.Provider>
    </Stage>
  </AbsoluteFill>
);

// the night's main cell: heading north-west over the city (generic track)
const HEAD = THREE.MathUtils.degToRad(-35);
const DIR: V3 = [Math.sin(HEAD), 0, -Math.cos(HEAD)];
const LEAD = linePath([-DIR[0] * 9000, ALT, -DIR[2] * 9000], DIR, SPEED);
const CELL = cellPaths(LEAD);
// tighter cell for close framing (not to scale)
const CELL_T = cellPaths(LEAD, { trail: 700, lateral: 380, step: 90 });

const Cell: React.FC<{ paths: FlightPath[]; t: number; contrails?: number; glow?: number; nav?: boolean }> = ({ paths, t, contrails = 0.3, glow = 0.12, nav }) => (
  <>
    {paths.map((p, i) => (
      <React.Fragment key={i}>
        <B52 path={p} t={t} camoSeed={1 + i * 7} engineGlow={glow} navLights={nav} />
        {contrails > 0 ? <B52Contrails path={p} t={t} opacity={contrails} life={70} /> : null}
      </React.Fragment>
    ))}
  </>
);

/** Moonlit glints on distant aircraft (never smaller than `minPx`): keeps a far cell readable (QA 1, subject ≥ 4 px). */
const Glints: React.FC<{ paths: FlightPath[]; t: number; minPx?: number; k?: number }> = ({ paths, t, minPx = 9, k = 1 }) => {
  const items: Glow[] = paths.map((p) => {
    const q = p(t);
    return { p: [q.x, q.y + 2, q.z] as V3, size: 6, color: new THREE.Color("#C4D2EC"), intensity: 2.2 * k, minPx, core: 0.5 };
  });
  return <Glows items={items} max={8} />;
};

// =================================================================================================================
// 1. Title: skimming the moonlit cloud tops (no aircraft yet)
export const ShotTitle: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT();
  const top = DECK.base + DECK.thick;
  const cam = (tt: number): CamPose => {
    if (v === 1) {
      // v1 (closing): low over the tops looking back west, rising slowly toward the dark horizon the next wave comes from
      const pos = new THREE.Vector3(-400 + 30 * tt, top + 90 + 12 * tt, -2000 + 150 * tt);
      return { pos, look: pos.clone().add(new THREE.Vector3(-2600, 260, 2400)), fov: 46 };
    }
    const pos = new THREE.Vector3(800 - 40 * tt, top + 140, 6000 - 170 * tt);
    return { pos, look: pos.clone().add(new THREE.Vector3(1600, -420, -3000)), fov: 52, roll: 0.025 * Math.sin(tt * 0.5) };
  };
  return (
    <Air dur={dur}>
      <PoseCam pose={cam} shake={0.15} />
      <Env t={t + 20} coverage={0.78} seed={6} stars={0.9} />
    </Air>
  );
};

// 2. Wide: a small 3-ship cell crossing the cloud sea
export const ShotCellWide: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT(20);
  const cam = (tt: number): CamPose => {
    const p = CELL[1](tt);
    const side = new THREE.Vector3(Math.cos(HEAD), 0, Math.sin(HEAD));
    const pos = p.clone().addScaledVector(side, -3000).setY(DECK.base + DECK.thick + 260).addScaledVector(new THREE.Vector3(...DIR), 600 - 40 * (tt - 20));
    if (v === 1) {
      // v1: from straight below the cell, long lens up into the dark sky: three moonlit shapes and their trails overhead
      const q = CELL[1](tt);
      // (QA 2/12: subject ≥ 8 % of the width) camera 420 m under #2, slightly behind, aimed at it
      return { pos: q.clone().add(new THREE.Vector3(0, -420, 0)).addScaledVector(new THREE.Vector3(...DIR), -260 + 25 * (tt - 20)), look: q.clone().addScaledVector(new THREE.Vector3(...DIR), 60), fov: 30 };
    }
    return { pos, look: p.clone().add(new THREE.Vector3(0, -900, 0)).addScaledVector(new THREE.Vector3(...DIR), 300), fov: 22 };
  };
  const lead = flightPose(LEAD, t).pos;
  return (
    <Air dur={dur}>
      <PoseCam pose={cam} t0={20} />
      <MoonLights at={lead} keyI={1.2} rim={0.5} box={2500} shadow={1024} />
      <Env t={t} coverage={0.74} seed={1} />
      <Cell paths={CELL} t={t} contrails={0.45} />
      <Glints paths={CELL} t={t} />
    </Air>
  );
};

// 3. Chase: above and behind #3, the rest of the cell ahead
export const ShotChase: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT(24);
  const p3 = CELL_T[2];
  const cam = (tt: number): CamPose => {
    const k = (tt - 24) / (dur / 30);
    if (v === 1) return { pos: rel(p3, tt, [30 - 8 * k, -22, -120 + 20 * k]), look: rel(p3, tt, [0, 4, 60]), fov: 36 }; // v1: low behind-below, belly and engines against the sky
    return { pos: rel(p3, tt, [-48 + 12 * k, 14, -110 + 16 * k]), look: rel(p3, tt, [240, -10, 700]), fov: 42, roll: 0.1 * Math.sin((tt - 24) * 0.9) };
  };
  return (
    <Air dur={dur} exposure={1.35}>
      <PoseCam pose={cam} t0={24} shake={0.2} />
      <MoonLights at={flightPose(p3, t).pos} />
      <Env t={t} coverage={0.7} seed={2} />
      <Cell paths={CELL_T} t={t} contrails={0.3} />
    </Air>
  );
};

// 4. Side tracking: the lead, close, from ahead-right sliding back along the fuselage
export const ShotSide: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT(30);
  const cam = (tt: number): CamPose => {
    const k = (tt - 30) / (dur / 30);
    if (v === 1) return { pos: rel(LEAD, tt, [40 - 10 * k, 32, 95 - 10 * k]), look: rel(LEAD, tt, [0, -6, -40]), fov: 40 }; // v1: high front quarter, the cell behind over the deck
    // v2: one bomber alone (#2), low front-left quarter looking back and up at the nose and wing root (line 18 "a bomber's own jamming")
    if (v === 2) return { pos: rel(CELL_T[1], tt, [-38 + 6 * k, -12, 85 - 14 * k]), look: rel(CELL_T[1], tt, [0, 1, 4]), fov: 38 };
    return { pos: rel(LEAD, tt, [-50 + 5 * k, 9 - 2 * k, 40 - 30 * k]), look: rel(LEAD, tt, [6, -2, -14 - 6 * k]), fov: 46 };
  };
  return (
    <Air dur={dur} exposure={1.4}>
      <PoseCam pose={cam} t0={30} shake={0.12} />
      <MoonLights at={flightPose(LEAD, t).pos} />
      <Env t={t} coverage={0.72} seed={3} />
      <Cell paths={CELL_T} t={t} contrails={0.25} />
    </Air>
  );
};

// 5. Under the lead, looking up past the black belly toward the moon
export const ShotBellyMoon: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(34);
  const tm = 34 + dur / 60;
  const cam = (tt: number): CamPose => {
    const p = flightPose(LEAD, tt).pos;
    const fwd = new THREE.Vector3(...DIR);
    const toMoon = MOON_DIR.clone();
    const side = new THREE.Vector3().crossVectors(toMoon, new THREE.Vector3(0, 1, 0)).normalize();
    const pos = p.clone().addScaledVector(toMoon, -170).addScaledVector(side, 95).addScaledVector(fwd, -22 * (tt - tm));
    const look = pos.clone().add(toMoon.clone().multiplyScalar(100)).add(p.clone().sub(pos).normalize().multiplyScalar(100));
    return { pos, look, fov: 50 };
  };
  return (
    <Air dur={dur} exposure={1.3} bloom={0.45}>
      <PoseCam pose={cam} t0={34} />
      <MoonLights at={flightPose(LEAD, t).pos} keyI={0.8} rim={1.4} rimDir={[-MOON_DIR.x, 0.2, -MOON_DIR.z]} />
      <Env t={t} coverage={0.72} seed={4} />
      <Cell paths={CELL_T} t={t} contrails={0.35} glow={0.2} />
    </Air>
  );
};

// 6. Chaff: two F-4s ahead of the bombers sowing a corridor of chaff (glitter in the moonlight)
const F4A = linePath([-DIR[0] * 3000 + 160, ALT + 500, -DIR[2] * 3000], DIR, 250);
const F4B: FlightPath = (t) => F4A(t - 0.3).add(new THREE.Vector3(Math.cos(HEAD) * 150, 12, Math.sin(HEAD) * 150));
export const ShotChaff: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(10);
  const cam = (tt: number): CamPose => {
    const c = chaseCam(F4A, tt, [-38, 9, -62], { fov: 48, lookAhead: 40 });
    c.look.add(new THREE.Vector3(0, -4, 0));
    return c;
  };
  const pa = flightPose(F4A, t).pos;
  return (
    <Air dur={dur} exposure={1.45} bloom={0.45}>
      <PoseCam pose={cam} t0={10} shake={0.2} />
      <MoonLights at={pa} keyI={1.8} rim={1.0} box={300} />
      <Env t={t} coverage={0.7} seed={5} />
      <OnPath path={F4A} t={t}>
        <F4 t={t} ab={0} tanks detail="high" />
      </OnPath>
      <OnPath path={F4B} t={t}>
        <F4 t={t} ab={0} tanks detail="standard" seed={5} />
      </OnPath>
      <ChaffCloud path={F4A} t={t} t0={9.2} dur={5} count={4500} local={[0, -0.5, -9]} seed={2} />
      <ChaffCloud path={F4B} t={t} t0={9.0} dur={5} count={3500} local={[0, -0.5, -9]} seed={5} />
    </Air>
  );
};

// =================================================================================================================
// Engagement geometry: SAM site at the origin (ground), the cell passing ~1.5 km east of it.
const LAYOUT = samLayout({ az: 0.05, elev: 0.55 });
const ENG_DIR: V3 = [0, 0, -1];
const ENG_LEAD = linePath([1400, ALT, 11500], ENG_DIR, SPEED);
const ENG_CELL = cellPaths(ENG_LEAD, { trail: 900, lateral: 420, step: 100 });

const solveLaunch = (o: Omit<SamShotOpts, "target">, want: number, path: FlightPath) => {
  let tL = want - 25;
  for (let k = 0; k < 6; k++) {
    const tr = samTrajectory({ ...o, fuze: true, target: (tm) => path(tm + tL) });
    tL = want - tr.tEnd;
  }
  return tL;
};
type Launch = { tr: SamTraj; tL: number; seed: number };
const launchAt = (i: number, target: FlightPath, burstAt: number, miss: V3, seed: number, extra: Partial<SamShotOpts> = {}): Launch => {
  const l = LAYOUT.launchers[i];
  const base = { pos: l.pos, az: l.az, elev: l.elev, miss, seed, ...extra };
  const tL = solveLaunch(base, burstAt, target);
  return { tL, seed, tr: samTrajectory({ ...base, target: (tm) => target(tm + tL) }) };
};
// engagement clock (world seconds): the miss bursts at 38 s behind #3; the hit bursts at 52 s beside #2
const ENG = (() => {
  const miss = launchAt(1, ENG_CELL[2], 38, [-60, 120, 380], 2, samMiss(ENG_CELL[2] as SamTarget, { passDist: 70, side: "above", fuze: "late" }));
  const hit = launchAt(0, ENG_CELL[1], 52, [32, -22, -10], 1);
  const extra = [launchAt(4, ENG_CELL[0], 44, [-200, 160, 500], 3, { wobble: 0.1 }), launchAt(5, ENG_CELL[2], 47, [160, -140, 420], 4, { wobble: 0.12 })];
  return { miss, hit, extra, hitT: 52 };
})();
const SamTrails: React.FC<{ list: Launch[]; t: number; light?: number }> = ({ list, t, light = 1 }) => (
  <>
    {list.map((L, i) => (
      <SamLaunch key={i} traj={L.tr} t={t - L.tL} smokeLight="#566078" seed={L.seed} light={light} />
    ))}
  </>
);
// the missile's flame lights the deck from inside as it climbs through (a chain of soft local lights)
const climbLights = (L: Launch): LightEvent[] => {
  const out: LightEvent[] = [];
  for (let k = 0; k < 40; k++) {
    const tau = k * 0.25;
    const p = L.tr.pos(tau);
    if (p.y < DECK.base - 400 || p.y > DECK.base + DECK.thick + 200) continue;
    out.push({ pos: [p.x, p.y, p.z], t: L.tL + tau, intensity: 0.9, color: "#FFD9A8", dur: 0.45, radius: 700 });
  }
  return out;
};
const ENG_LIGHTS = [...climbLights(ENG.miss), ...climbLights(ENG.hit), ...ENG.extra.flatMap(climbLights)];

// 7. Wide from above the deck: the cell small in the upper frame, a SAM trail climbing out of the cloud toward it
export const ShotClimbWide: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(31.5);
  const cam = (tt: number): CamPose => {
    // behind the climbing missile, the bomber small ahead (the missile's own view of the chase)
    const tau = tt - ENG.miss.tL;
    const m = ENG.miss.tr.pos(tau), d = ENG.miss.tr.dir(tau);
    const side = new THREE.Vector3(-d.z, 0, d.x).normalize();
    // (QA 2/12) further back so the missile sits in frame (it was cut at the top-left edge) with the cell ahead of it
    const pos = m.clone().addScaledVector(d, -170).addScaledVector(side, 24);
    return { pos, look: m.clone().lerp(ENG_CELL[2](tt), 0.3), fov: 40 };
  };
  return (
    <Air dur={dur} exposure={1.3}>
      <PoseCam pose={cam} t0={31.5} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.7} seed={7} />
      <Cell paths={ENG_CELL} t={t} contrails={0.4} />
      <Glints paths={ENG_CELL} t={t} />
      <SamTrails list={[ENG.miss]} t={t} />
    </Air>
  );
};

// 8. The miss (QA 2/12 item 7; owner on demo v3: the real sequence). The camera rides ~180 m ahead of #3, a little above
// and to its right, looking back past it: the missile climbs in from below (beyond the bomber), passes behind its tail,
// and bursts ~60 m above and ~150 m behind it: flash (0.12 s rise), growing fireball, fragment sparks,
// dark smoke that STAYS in world space. #3 flies on, whole and in frame for the whole shot; the smoke falls away behind.
// Look direction: from the bomber toward the missile (then the burst), capped at 24° so the bomber never leaves the
// frame, averaged over 0.5 s (no whip when the missile passes).
// Same launcher, same launch moment (±0.2 s) as ENG.miss (climbWide shows its climb), but aimed ~150 m behind and ~60 m above
// #3 with a proximity fuze: "late" put the burst ~640 m away, too far to frame with the bomber readable.
const MISS: Launch = launchAt(1, ENG_CELL[2], 38, [-10, 30, 150], 2, samMiss(ENG_CELL[2] as SamTarget, { passDist: 30, side: "above", fuze: "proximity" }));
/** Extra body for the warhead's smoke (SamBurst's own cloud thins quickly at a few hundred metres): ~30 soft puffs that
 *  appear behind the fireball, billow to ~35 m, drift a little and stay put in world space (no beads: overlapping, growing). */
const BurstSmoke: React.FC<{ at: V3; t: number; dir: V3; seed?: number }> = ({ at, t, dir, seed = 5 }) => {
  const P = useMemo(() => {
    let s = seed * 9301 + 49297;
    const r = () => ((s = (s * 233280 + 49297) % 233280), s / 233280);
    const ax = new THREE.Vector3(...dir).normalize();
    return Array.from({ length: 30 }, (_, i) => {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      return { d: new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b) * 0.75, Math.sin(b) * Math.sin(a)), along: (i % 3) * 7 * (r() + 0.3), ax, k: 0.35 + r() * 0.75, s: 0.7 + r() * 0.6, rot: r() * 6, v: Math.floor(r() * 4), sh: 0.8 + r() * 0.35, delay: 0.08 + r() * 0.18 };
    });
  }, [seed, dir[0], dir[1], dir[2]]);
  if (t < 0.08) return null;
  const items: Particle[] = [];
  for (const p of P) {
    const tt = t - p.delay;
    if (tt <= 0) continue;
    const grow = 1 - Math.exp(-tt * 2.2);
    const rad = 30 * p.k * grow + tt * 0.6;
    // same level as SamBurst's own smoke (burstSmoke × moonlit ambient): lighter read as a pale disc in the 12-frame check
    const c = new THREE.Color("#25262A").multiplyScalar(p.sh).lerp(new THREE.Color("#7A4E2A"), Math.exp(-tt * 4) * 0.5);
    items.push({
      p: [at[0] + p.ax.x * p.along + p.d.x * rad + 2.5 * tt, at[1] + p.ax.y * p.along + p.d.y * rad - 0.3 * tt, at[2] + p.ax.z * p.along + p.d.z * rad + 1.0 * tt],
      size: p.s * (10 + 34 * grow + tt * 0.8),
      rot: p.rot + 0.05 * tt,
      alpha: Math.min(1, tt * 2.5) * 0.7,
      variant: p.v,
      col: c,
    });
  }
  return <SpriteCloud items={items} kind="smoke" max={30} selfLit />;
};
const MISS_T0 = 35.8;
const MISS_BURST_T = MISS.tL + MISS.tr.tEnd;
export const ShotMiss: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(MISS_T0);
  const p3 = ENG_CELL[2];
  const M = MISS;
  const camAt = (tt: number) => rel(p3, tt, [96 - 5 * (tt - MISS_T0), 22, 178 - 6 * (tt - MISS_T0)]);
  const aim = (tt: number) => {
    const c = camAt(tt);
    const tau = Math.min(tt - M.tL, M.tr.tEnd);
    const m = M.tr.pos(Math.max(0, tau));
    const dB = flightPose(p3, tt).pos.add(new THREE.Vector3(0, 4, 0)).sub(c).normalize();
    const dM = m.sub(c).normalize();
    const ang = dB.angleTo(dM);
    const k = ang > 1e-4 ? Math.min(0.5, THREE.MathUtils.degToRad(24) / ang) : 0;
    return dB.lerp(dM, k).normalize();
  };
  const cam = (tt: number): CamPose => {
    const c = camAt(tt);
    const d = new THREE.Vector3();
    for (let i = 0; i < 8; i++) d.add(aim(tt - 0.5 * (i / 7)));
    return { pos: c, look: c.clone().addScaledVector(d.normalize(), 300), fov: 54 };
  };
  const n = M.tr.n - 1;
  const bDir: V3 = [M.tr.D[n * 3], M.tr.D[n * 3 + 1], M.tr.D[n * 3 + 2]];
  return (
    <Air dur={dur} exposure={1.35}>
      <PoseCam pose={cam} t0={MISS_T0} shake={0.12} />
      <MoonLights at={flightPose(p3, t).pos} keyI={1.5} box={70} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.7} seed={8} />
      <B52 path={p3} t={t} camoSeed={15} engineGlow={0.12} />
      <B52Contrails path={p3} t={t} opacity={0.3} life={60} />
      <SamLaunch traj={M.tr} t={t - M.tL} smokeLight="#566078" seed={M.seed} light={0.8} burst={false} />
      {M.tr.burst ? <SamBurst at={M.tr.burst} t={t - MISS_BURST_T} dir={bDir} size={1.1} seed={M.seed} smokeLight="#8A92A6" light={0.05} speed={M.tr.S[n]} /> : null}
      {M.tr.burst ? <BurstSmoke at={M.tr.burst} t={t - MISS_BURST_T} dir={bDir} /> : null}
    </Air>
  );
};

// 9. Flak bursting below and behind the cell (heavy AA), seen from behind the cell
export const ShotFlak: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(40);
  const cam = (tt: number): CamPose => {
    const p = ENG_CELL[1](tt);
    return { pos: p.clone().add(new THREE.Vector3(260, 1250, 900)), look: p.clone().add(new THREE.Vector3(0, -350, -250)), fov: 44 };
  };
  const p = ENG_LEAD(t);
  return (
    <Air dur={dur} exposure={1.35}>
      <PoseCam pose={cam} t0={40} shake={0.25} />
      <MoonLights at={flightPose(ENG_CELL[2], t).pos} keyI={1.2} box={80} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.7} seed={9} />
      <Cell paths={ENG_CELL} t={t} contrails={0.35} />
      <Glints paths={ENG_CELL} t={t} k={0.7} />
      <FlakBarrage t={t} box={[p.x - 700, p.x + 600, ALT - 700, ALT - 150, p.z - 700, p.z + 1500]} rate={2.2} caliber={100} seed={11} t0={30} />
    </Air>
  );
};

// =================================================================================================================
// Bombing: bomb-bay doors, then the string of bombs falling (then the film cuts straight to the ground)
const BOMB_PATH = linePath([0, ALT, 0], [0, 0, 1], SPEED);
const RELEASE = { t0: 3.4, count: 108, interval: 0.075 };
export const BOMB_T0 = RELEASE.t0;
export const ShotBayDoors: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const k = tt / (dur / 30);
    return { pos: rel(BOMB_PATH, tt, [-14 + 4 * k, -17 - 2 * k, -36 + 6 * k]), look: rel(BOMB_PATH, tt, [0, -3, -2]), fov: 46 };
  };
  const p = flightPose(BOMB_PATH, t).pos;
  return (
    <Air dur={dur} exposure={1.55} near={0.5}>
      <PoseCam pose={cam} shake={0.1} />
      <MoonLights at={p} keyI={1.0} rim={0.5} />
      {/* moonlight bounced off the cloud deck below: lights the belly */}
      <MoonLights at={p} keyI={0} rim={1.6} rimDir={[0.2, -0.9, 0.3]} />
      <Env t={t} coverage={0.75} seed={10} />
      <B52 variant="D" path={BOMB_PATH} t={t} bombRelease={RELEASE} />
      <B52Contrails path={BOMB_PATH} t={t} opacity={0.22} />
    </Air>
  );
};

// the stick streaming out of the bay, from below and behind: bombs trail back and down toward the deck
export const ShotBombString: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(4.4);
  const cam = (tt: number): CamPose => {
    const k = (tt - 4.4) / (dur / 30);
    return { pos: rel(BOMB_PATH, tt, [-22 + 4 * k, -34 - 3 * k, -62 + 6 * k]), look: rel(BOMB_PATH, tt, [0, -32, -22]), fov: 56 };
  };
  const p = flightPose(BOMB_PATH, t).pos;
  return (
    <Air dur={dur} exposure={1.55} near={0.5}>
      <PoseCam pose={cam} t0={4.4} shake={0.1} />
      <MoonLights at={p} keyI={1.0} rim={0.5} box={120} />
      <MoonLights at={p} keyI={0} rim={1.6} rimDir={[0.2, -0.9, 0.3]} />
      <Env t={t} coverage={0.75} seed={11} />
      <B52 variant="D" path={BOMB_PATH} t={t} bombRelease={RELEASE} />
      <B52Contrails path={BOMB_PATH} t={t} opacity={0.22} />
    </Air>
  );
};

// close on the nose at night: the warm glow of the instruments behind the windscreen (the crew inside)
export const ShotCockpitExt: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(50);
  const cam = (tt: number): CamPose => {
    const k = (tt - 50) / (dur / 30);
    return { pos: rel(LEAD, tt, [-9 + 1.5 * k, 3.2, 26 - 4 * k]), look: rel(LEAD, tt, [0, 1.6, 18.2]), fov: 40 };
  };
  return (
    <Air dur={dur} exposure={1.45} near={0.3}>
      <PoseCam pose={cam} t0={50} shake={0.08} />
      <MoonLights at={flightPose(LEAD, t).pos} />
      <Env t={t} coverage={0.72} seed={17} />
      <B52 path={LEAD} t={t} engineGlow={0.12} />
    </Air>
  );
};

// =================================================================================================================
// Tail gunner: four .50s firing rearward, no target and no hit drawn (the claim is disputed)
export const ShotTailGun: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const bursts: [number, number][] = [[0.5, 0.8], [2.4, 0.9]];
  const aim = (s: number): V3 => [0.12 * Math.sin(s * 0.45 + 0.5), 0.07 + 0.04 * Math.sin(s * 0.7), -1];
  const cam = (tt: number): CamPose => {
    const k = tt / (dur / 30);
    return { pos: relQ(BOMB_PATH, tt, [6.5 - 0.8 * k, 5.0 + 0.4 * k, -11.5 - 1.5 * k]), look: relQ(BOMB_PATH, tt, [-3, 1.5, -80]), fov: 52 };
  };
  const p = flightPose(BOMB_PATH, t).pos;
  return (
    <Air dur={dur} exposure={1.4} near={0.3} bloom={0.5}>
      <PoseCam pose={cam} shake={0.1} />
      <MoonLights at={p} />
      <Env t={t + 40} coverage={0.72} seed={12} />
      <B52 variant="D" path={BOMB_PATH} t={t} />
      <TailGunFire path={BOMB_PATH} t={t} bursts={bursts} aim={aim} />
    </Air>
  );
};

// =================================================================================================================
// The hit: wide and distant, real time, no lingering
// 10. Wide: the hit missile climbs and bursts beside #2 (fire starts on its wing)
const HIT_LOCAL = (() => {
  const e = b52EngineExits(1.6)[2];
  return [e[0], e[1] + 0.2, e[2] + 1.8] as V3;
})();
/** Readable proximity burst: a soft glow ≥ `px` pixels, rises over 0.15 s (flash safety) and fades over ~0.8 s. */
const BurstGlow: React.FC<{ at: V3 | null; t0: number; t: number; px?: number; size?: number }> = ({ at, t0, t, px = 16, size = 30 }) => {
  if (!at) return null;
  const a = t - t0;
  if (a < 0 || a > 3) return null;
  const k = Math.min(1, a / 0.15) * Math.exp(-Math.max(0, a - 0.15) / 0.7);
  return <Glows items={[{ p: at, size, color: new THREE.Color("#FFD9A6"), intensity: 3.2 * k, minPx: px * (0.6 + 0.4 * k), core: 0.6 }]} max={1} />;
};

// 10a. The missile that will hit (QA 2/12 item 12: the cell was dots at the top edge of an empty sky). A side chase on
// the missile itself, ~160 m behind and ~80 m beside it (climbWide is straight behind, on the earlier miss): it climbs out
// of the cloud tops with the deck falling away, and the cell above grows from glints into three bombers with contrails.
// The look sits between the missile and #2, so both stay in frame; the shot ends ~0.5 s before the burst (burstWide
// takes the moment itself, wide and distant).
export const ShotHitApproach: React.FC<{ dur: number }> = ({ dur }) => {
  const T0 = ENG.hitT - 0.5 - dur / 30;
  const t = useT(T0);
  const H = ENG.hit;
  const p2 = ENG_CELL[1];
  const cam = (tt: number): CamPose => {
    const tau = Math.min(tt - H.tL, H.tr.tEnd - 0.05);
    const m = H.tr.pos(tau), d = H.tr.dir(tau);
    const side = new THREE.Vector3(-d.z, 0, d.x).normalize();
    const pos = m.clone().addScaledVector(d, -160).addScaledVector(side, -82).add(new THREE.Vector3(0, -10, 0));
    const dM = m.clone().sub(pos).normalize(), dB = p2(tt).sub(pos).normalize();
    return { pos, look: pos.clone().addScaledVector(dM.lerp(dB, 0.5).normalize(), 300), fov: 46 };
  };
  return (
    <Air dur={dur} exposure={1.35} near={0.5}>
      <PoseCam pose={cam} t0={T0} shake={0.18} />
      <MoonLights at={p2(t)} keyI={1.5} box={80} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.66} seed={18} />
      <Cell paths={ENG_CELL} t={t} contrails={0.38} />
      <Glints paths={ENG_CELL} t={t} minPx={6} k={0.8} />
      <SamTrails list={[H]} t={t} light={1.2} />
    </Air>
  );
};

export const ShotBurstWide: React.FC<{ dur: number }> = ({ dur }) => {
  const T0 = ENG.hitT - 1.6;
  const t = useT(T0);
  const cam = (tt: number): CamPose => {
    const p = ENG_CELL[1](Math.min(tt, ENG.hitT + 0.8));
    return { pos: new THREE.Vector3(p.x - 2300, ALT - 260, p.z - 500 + 60 * (tt - T0)), look: new THREE.Vector3(p.x, ALT - 380, p.z + 250), fov: 30 };
  };
  const fire = clamp01((t - ENG.hitT - 0.2) * 0.8) * 0.85;
  return (
    <Air dur={dur} exposure={1.3}>
      <PoseCam pose={cam} t0={T0} />
      <MoonLights at={ENG_CELL[1](t)} keyI={1.3} box={80} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.7} seed={13} />
      <Cell paths={ENG_CELL} t={t} contrails={0.38} />
      <Glints paths={ENG_CELL} t={t} />
      <SamTrails list={[ENG.hit]} t={t} light={1} />
      <BurstGlow at={ENG.hit.tr.burst} t0={ENG.hitT} t={t} px={24} />
      {fire > 0 ? <B52FireTrail vapour={[HIT_LOCAL[0], HIT_LOCAL[1] + 0.9, HIT_LOCAL[2] - 3]} path={ENG_CELL[1]} t={t} local={HIT_LOCAL} fire={fire} t0={ENG.hitT + 0.2} smokeLight={0.5} light={0.4} /> : null}
    </Air>
  );
};

// 11. The hit bomber falls out of the cell, trailing fire and smoke; the other two fly on (camera far behind-right)
const FALL = (() => {
  // continues #2's track from the hit, then a shallow descending left turn
  const h0 = ENG_CELL[1](ENG.hitT);
  const d = new THREE.Vector3(...ENG_DIR);
  const pt = (s: number, side: number, drop: number): [number, [number, number, number]] => [
    ENG.hitT + s,
    [h0.x + side, h0.y - drop, h0.z + d.z * SPEED * s],
  ];
  return keyPath([pt(-4, 0, -0), pt(0, 0, 0), pt(4, 30, 140), pt(8, 140, 420), pt(12, 340, 800), pt(16, 620, 1250), pt(20, 980, 1750)]);
})();
const FALL_OPTS = { maxBank: 0.5, bankGain: 1, extraRoll: 0.06 };
export const ShotFalling: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(ENG.hitT + 2.5);
  const cam = (tt: number): CamPose => {
    const p = FALL(tt);
    return { pos: new THREE.Vector3(p.x - 900, ALT + 120, p.z + 1200 - 60 * (tt - ENG.hitT)), look: new THREE.Vector3(p.x + 40, p.y - 80, p.z - 150), fov: 34 };
  };
  const fire = 0.85 + 0.1 * smooth(ENG.hitT, ENG.hitT + 6, t);
  return (
    <Air dur={dur} exposure={1.3}>
      <PoseCam pose={cam} t0={ENG.hitT + 2.5} />
      <MoonLights at={FALL(t)} keyI={1.2} box={80} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.7} seed={14} />
      <B52 path={FALL} t={t} poseOpts={FALL_OPTS} camoSeed={8} engineGlow={0.1} />
      <B52FireTrail vapour={[HIT_LOCAL[0], HIT_LOCAL[1] + 0.9, HIT_LOCAL[2] - 3]} path={FALL} t={t} local={HIT_LOCAL} fire={fire} poseOpts={FALL_OPTS} t0={ENG.hitT + 0.2} smokeLight={0.5} light={0.5} />
      {[ENG_CELL[0], ENG_CELL[2]].map((p, i) => (
        <React.Fragment key={i}>
          <B52 path={p} t={t} camoSeed={1 + 14 * i} engineGlow={0.1} />
          <B52Contrails path={p} t={t} opacity={0.35} life={70} />
        </React.Fragment>
      ))}
    </Air>
  );
};

// 12. Two parachutes, far away, drifting down in the moonlight; the smoke trail far beyond
export const ShotChutes: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(ENG.hitT + 16);
  const c0 = ENG_CELL[1](ENG.hitT + 8).add(new THREE.Vector3(200, -1800, 0));
  const chute = (k: number) => c0.clone().add(new THREE.Vector3(k * 240 + 3 * (t - 60), -6 * (t - 60) - k * 120, k * 90));
  const cam = (tt: number): CamPose => {
    // from below the canopies, looking up: pale chutes against the dark sky, the smoke trail beyond
    const pos = c0.clone().add(new THREE.Vector3(-420 + 6 * (tt - 68), -260 - 3 * (tt - 68), 380 - 10 * (tt - 68)));
    return { pos, look: c0.clone().add(new THREE.Vector3(120, 0, -40)), fov: 36 };
  };
  return (
    <Air dur={dur} exposure={1.35}>
      <PoseCam pose={cam} t0={ENG.hitT + 16} />
      <MoonLights at={c0} keyI={1.6} rim={0.6} box={400} />
      <Env t={t} lights={ENG_LIGHTS} coverage={0.72} seed={15} />
      <Chute pos={chute(0)} open={1} swing={0.08 * Math.sin(t * 0.9)} scale={2.2} />
      <Chute pos={chute(1)} open={1} swing={0.08 * Math.sin(t * 0.8 + 1.3)} scale={2.2} />
      <Chute pos={chute(0.5).add(new THREE.Vector3(40, 110, -40))} open={1} swing={0.08 * Math.sin(t * 0.7 + 2.1)} scale={2.2} />
      <B52FireTrail vapour={[HIT_LOCAL[0], HIT_LOCAL[1] + 0.9, HIT_LOCAL[2] - 3]} path={FALL} t={t} local={HIT_LOCAL} fire={0.9} poseOpts={FALL_OPTS} t0={ENG.hitT + 0.2} smokeLight={0.5} light={0.3} />
      <B52 path={FALL} t={t} poseOpts={FALL_OPTS} camoSeed={8} />
    </Air>
  );
};

// =================================================================================================================
// 13. Closing panorama: several SAM trails and flashes under the deck; the cell turning away after the target
const TURN = keyPath([
  [0, [-6000, ALT, 9000]],
  [6, [-6000, ALT, 9000 - SPEED * 6]],
  [12, [-5300, ALT + 40, 9000 - SPEED * 11.6]],
  [18, [-3400, ALT + 80, 9000 - SPEED * 15.2]],
  [24, [-900, ALT + 120, 9000 - SPEED * 16.4]],
]);
const TURN_CELL = cellPaths(TURN, { trail: 700, lateral: 380, step: 90 });
const PANO_LAUNCH: Launch[] = (() => {
  const sites: V3[] = [[-9000, 0, -2000], [-2500, 0, -6500], [3000, 0, -1500], [-7000, 0, 6000]];
  return sites.map((s, i) => {
    const tL = 6 + i * 1.7;
    return { tL, seed: 20 + i, tr: samTrajectory({ pos: s, az: Math.atan2(-6000 - s[0], 6000 - s[2]) + 0.3 * (i - 1.5), elev: 0.62, target: (tm) => TURN(tm + tL).add(new THREE.Vector3(600 * (i - 1.5), -300, 1500)), miss: [400, 300, 900], fuze: true, wobble: 0.1, seed: 20 + i }) };
  });
})();
const PANO_FLASH: LightEvent[] = [
  { pos: [-4000, 150, -2500], t: 6.6, intensity: 0.55, color: "#FFE0B0", dur: 1.4, radius: 2200 },
  { pos: [1200, 150, 1200], t: 8.3, intensity: 0.45, color: "#FFD8A0", dur: 1.6, radius: 2000 },
  { pos: [-8200, 150, 3000], t: 9.9, intensity: 0.5, color: "#FFE0B8", dur: 1.4, radius: 2200 },
  { pos: [-1500, 150, -5500], t: 11.2, intensity: 0.4, color: "#FFD0A0", dur: 1.5, radius: 2000 },
  ...PANO_LAUNCH.flatMap((L) => [{ pos: [L.tr.pos(0).x, 80, L.tr.pos(0).z] as V3, t: L.tL, intensity: 0.7, color: "#FFE2B8", dur: 1.6, radius: 1800 }]),
];
export const PANO_T0 = 5;
export const ShotPanorama: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(PANO_T0);
  const cam = (tt: number): CamPose => {
    const u = tt - PANO_T0;
    const pos = new THREE.Vector3(-11500 + 90 * u, ALT + 1900, 13500 - 170 * u);
    const look = TURN(tt).lerp(new THREE.Vector3(-3500, 2500, 1000), 0.22);
    return { pos, look, fov: 52 };
  };
  const flashes = useMemo(() => PANO_FLASH, []);
  const glows: Glow[] = flashes.map((e) => ({ p: [e.pos[0], DECK.base - 200, e.pos[2]], size: 160, color: new THREE.Color(e.color ?? "#FFD8A0"), intensity: 2.5 * lightLevel(e, t), minPx: 3, core: 0.5 }));
  return (
    <Air dur={dur} exposure={1.3}>
      <PoseCam pose={cam} t0={PANO_T0} />
      <Env t={t} lights={[...flashes, ...PANO_LAUNCH.flatMap(climbLights)]} coverage={0.66} seed={16} city={0.28} />
      <Glows items={glows} max={16} />
      <Cell paths={TURN_CELL} t={t} contrails={0.45} />
      <SamTrails list={PANO_LAUNCH} t={t} light={0.4} />
    </Air>
  );
};

// 12b. The cell's steep post-target turn, from behind and above the last ship, the camera banking with it
const PTT_R = 2600;
const PTT: FlightPath = (t) => {
  const th = (SPEED / PTT_R) * Math.max(0, t);
  const straight = Math.min(0, t) * SPEED;
  return t < 0 ? new THREE.Vector3(0, ALT, straight) : new THREE.Vector3(PTT_R - PTT_R * Math.cos(th), ALT + 20 * t, PTT_R * Math.sin(th));
};
const PTT_CELL = cellPaths(PTT, { trail: 450, lateral: 260, step: 60 });
export const ShotPtt: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(1.5);
  const p3 = PTT_CELL[2];
  const cam = (tt: number): CamPose => {
    const c = chaseCam(p3, tt, [-40, 30, -150], { fov: 50, lookAhead: 60, bankFollow: 0.35, lag: 0.5 });
    return c;
  };
  return (
    <Air dur={dur} exposure={1.4}>
      <PoseCam pose={cam} t0={1.5} shake={0.25} />
      <MoonLights at={flightPose(p3, t).pos} box={60} />
      <Env t={t + 70} coverage={0.7} seed={19} />
      {PTT_CELL.map((p, i) => (
        <React.Fragment key={i}>
          <B52 path={p} t={t} camoSeed={1 + 7 * i} poseOpts={{ maxBank: 1.0 }} engineGlow={0.15} />
          <B52Contrails path={p} t={t} opacity={0.35} />
        </React.Fragment>
      ))}
    </Air>
  );
};

export { ENG, ENG_CELL, LAYOUT, PANO_LAUNCH, PANO_FLASH, RELEASE, Env, Air, Glints, BurstGlow, DECK };

// Size: a B-52 and a MiG-21 side by side in the same frame (scale cue only; not an event)
export const ShotSize: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(3);
  const B = linePath([0, ALT, 0], [0, 0, 1], SPEED);
  const M: FlightPath = (s) => B(s).add(new THREE.Vector3(-46, 14, -6));
  const cam = (tt: number): CamPose => {
    const k = (tt - 3) / (dur / 30);
    const p = B(tt);
    return { pos: p.clone().add(new THREE.Vector3(-150 + 10 * k, 22, 10 - 18 * k)), look: p.clone().add(new THREE.Vector3(-24, 6, -2)), fov: 40 };
  };
  return (
    <Air dur={dur} exposure={1.5}>
      <NightEnv intensity={1.0} />
      <PoseCam pose={cam} t0={3} shake={0.12} />
      <MoonLights at={B(t)} keyI={1.9} rim={1.2} box={90} />
      <Env t={t + 50} coverage={0.72} seed={23} />
      <B52 path={B} t={t} engineGlow={0.12} />
      <OnPath path={M} t={t}>
        <MiG21 t={t} ab={0} detail="high" />
      </OnPath>
    </Air>
  );
};
