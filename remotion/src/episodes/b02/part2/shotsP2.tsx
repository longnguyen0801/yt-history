// Part 2 re-staging (docs/competitor-variety-b02-p2.md §4): new designs, one use each. Built from the read-only air assets.
import React from "react";
import * as THREE from "three";
import { V3 } from "../../../components/battle3d/Stage";
import { FlightPath, flightPose, linePath } from "../../../components/battle3d/air/flight";
import { B52 } from "../../../components/battle3d/air/b52";
import { F4, MiG21, OnPath, Vortices, F4_TIPS, MIG21_TIPS } from "../../../components/battle3d/air/fighters";
import { maneuver, level, breakTurn, Maneuver } from "../../../components/battle3d/air/maneuvers";
import { CamPose, PoseCam } from "../../../components/battle3d/air/camera";
import { Air, Env, DECK } from "../demo/shotsAir";
import { PointGlint } from "../demo/shotsCombat";
import { ALT, MOON_DIR, MoonLights, NightEnv, SPEED, rel, useT } from "../demo/kit";

const HI = 9700;
const TOP = DECK.base + DECK.thick;

const ManJet: React.FC<{ kind: "mig" | "f4"; m: Maneuver; t: number; ab?: number }> = ({ kind, m, t, ab = 0 }) => {
  const p = m.pose(t);
  return (
    <>
      <group position={p.pos} quaternion={p.quat}>
        {kind === "mig" ? <MiG21 t={t} ab={ab} detail="high" vapor={0.4 * m.load(t)} controls={m.controls(t)} /> : <F4 t={t} ab={ab} detail="high" tanks={false} vapor={0.4 * m.load(t)} controls={m.controls(t)} />}
      </group>
      <Vortices pose={(tt) => m.pose(tt)} t={t} tips={kind === "mig" ? MIG21_TIPS : F4_TIPS} strength={(tt) => Math.max(0.25, m.load(tt))} life={1.6} width={0.1} alpha={0.3} />
    </>
  );
};

// F-3: behind the MiG on a long lens, the F-4 a growing light ahead (moon glint), then a shape, closing head-on; it flashes
//      past at the very end of the shot (the reverse of ShotHeadOn's camera). QA b02-p2-late #9: the old 44° lens never
//      showed the F-4 at all.
const HM_PASS = 1.72;
const HM_MIG = linePath([0, HI, 0], [0, 0, 1], 290);
const HM_F4 = linePath([14, HI - 6, (290 + 250) * HM_PASS], [0, 0, -1], 250);
export const ShotHeadOnMig: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const p = HM_MIG(tt);
    return { pos: p.clone().add(new THREE.Vector3(5, 3.4, -72)), look: p.clone().add(new THREE.Vector3(2, 2.5, 400)), fov: 16 };
  };
  return (
    <Air dur={dur} exposure={1.45} bloom={0.5} near={0.5}>
      <NightEnv />
      <MoonLights at={HM_MIG(t)} keyI={1.9} rim={1.1} box={60} />
      <Env t={t + 40} coverage={0.74} seed={21} />
      <PoseCam pose={cam} shake={0.4} />
      <OnPath path={HM_MIG} t={t}>
        <MiG21 t={t} ab={1} detail="high" />
      </OnPath>
      <OnPath path={HM_F4} t={t}>
        <F4 t={t} ab={0.4} detail="high" tanks={false} navLights={false} />
      </OnPath>
      {t < HM_PASS - 0.3 ? <PointGlint path={HM_F4} t={t} /> : null}
    </Air>
  );
};

// F-5: from high above, after the pass the two jets break away from each other: two vortex/vapour trails form a Y over the deck
const SY_F4 = maneuver({ pos: [0, HI, 0], heading: 0, speed: 250 }, [...level(0.6), ...breakTurn(-1, 6, 3.2, false)]);
const SY_MIG = maneuver({ pos: [40, HI + 20, 60], heading: Math.PI, speed: 280 }, [...level(0.6), ...breakTurn(-1, 6.5, 3.2, false)]);
export const ShotSplitY: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => ({ pos: new THREE.Vector3(-160, HI + 380, -80 + 20 * tt), look: new THREE.Vector3(20, HI, 40), fov: 50 });
  return (
    <Air dur={dur} exposure={1.4} bloom={0.45} near={1}>
      <NightEnv />
      <MoonLights at={new THREE.Vector3(20, HI, 30)} keyI={1.6} rim={0.8} box={600} />
      <Env t={t + 41} coverage={0.76} seed={22} />
      <PoseCam pose={cam} shake={0.15} />
      <ManJet kind="f4" m={SY_F4} t={t} ab={0.6} />
      <ManJet kind="mig" m={SY_MIG} t={t} ab={1} />
    </Air>
  );
};

// B-6 + F-7: long lens on a B-52 filling the frame; an F-4 crosses PERPENDICULAR behind its tail (patrolling, not in formation)
const SZ_B = linePath([0, ALT, 0], [0, 0, 1], SPEED);
const SZ_F = linePath([-700, ALT + 6, SPEED * 2.4 - 70], [1, 0, 0], 300);
export const ShotSizeCross: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const p = SZ_B(tt);
    return { pos: p.clone().add(new THREE.Vector3(-420, 30, 80 - 12 * tt)), look: p.clone().add(new THREE.Vector3(0, 4, -20)), fov: 13 };
  };
  return (
    <Air dur={dur} exposure={1.5} near={2}>
      <NightEnv />
      <MoonLights at={SZ_B(t)} keyI={1.9} rim={1.1} box={60} />
      <Env t={t + 52} coverage={0.72} seed={23} />
      <PoseCam pose={cam} shake={0.08} />
      <B52 path={SZ_B} t={t} engineGlow={0.12} />
      <OnPath path={SZ_F} t={t}>
        <F4 t={t} ab={0} detail="high" tanks />
      </OnPath>
    </Air>
  );
};

// B-8: a B-52 crossing the moon's disc, very long lens
const MC_B = linePath([-300, ALT, 0], [1, 0, 0.15], SPEED);
export const ShotMoonCross: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const mid = MC_B(dur / 60);
  const eye = mid.clone().addScaledVector(MOON_DIR, -3000);
  const cam = (): CamPose => ({ pos: eye, look: eye.clone().addScaledVector(MOON_DIR, 100), fov: 2.2 });
  return (
    <Air dur={dur} exposure={1.3} bloom={0.6} near={5}>
      <MoonLights at={MC_B(t)} keyI={0.5} rim={0.2} box={60} />
      <Env t={t + 60} coverage={0.72} seed={24} stars={0.4} />
      <PoseCam pose={cam} shake={0.02} />
      <B52 path={MC_B} t={t} engineGlow={0.15} />
    </Air>
  );
};

// bay from straight below (the racks in the open bay), and a close on the racks as the stick releases
const BB_PATH = linePath([0, ALT, 0], [0, 0, 1], SPEED);
const BB_REL = { t0: 2.0, count: 108, interval: 0.075 };
export const ShotBayBelow: React.FC<{ dur: number; racks?: boolean }> = ({ dur, racks }) => {
  const t = useT(racks ? 1.6 : 0);
  const cam = (tt: number): CamPose =>
    racks
      ? { pos: rel(BB_PATH, tt, [-3.5, -5.5, -6]), look: rel(BB_PATH, tt, [0, -2, -3]), fov: 50 }
      : { pos: rel(BB_PATH, tt, [0.5, -22, -3]), look: rel(BB_PATH, tt, [0, 0, -3]), fov: 44 };
  const p = flightPose(BB_PATH, t).pos;
  return (
    <Air dur={dur} exposure={1.6} near={0.3}>
      <PoseCam pose={cam} t0={racks ? 1.6 : 0} shake={0.1} />
      <MoonLights at={p} keyI={0} rim={1.8} rimDir={[0.2, -0.9, 0.3]} />
      <MoonLights at={p} keyI={0.9} rim={0.4} />
      <Env t={t + 20} coverage={0.75} seed={25} />
      <B52 variant="D" path={BB_PATH} t={t} bombRelease={BB_REL} />
    </Air>
  );
};

// three B-52s stepped, three strings slanting down into the cloud tops (wide, from the side)
const SW_CELL: FlightPath[] = [0, 1, 2].map((i) => linePath([i * -120, ALT + i * 90, -i * 600], [0, 0, 1], SPEED));
export const ShotStringWide: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(16);
  const cam = (tt: number): CamPose => {
    const p = SW_CELL[1](tt);
    return { pos: new THREE.Vector3(p.x - 4200, ALT - 1400, p.z - 1800), look: new THREE.Vector3(p.x, ALT - 1500, p.z - 1900), fov: 46 };
  };
  return (
    <Air dur={dur} exposure={1.45}>
      <PoseCam pose={cam} t0={16} />
      <MoonLights at={SW_CELL[1](t)} keyI={1.2} rim={1.2} rimDir={[0.2, -0.9, 0.3]} box={1500} shadow={1024} />
      <Env t={t + 30} coverage={0.75} seed={26} />
      {SW_CELL.map((p, i) => (
        <B52 key={i} variant="D" path={p} t={t} camoSeed={1 + 7 * i} bombRelease={{ t0: 1.0 + i * 0.6, count: 108, interval: 0.075 }} />
      ))}
    </Air>
  );
};
void TOP;
export type { V3 };
