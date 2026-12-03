// Dev-only close-ups of hands on what they hold (owner, 2/12/2026: "trau chuốt phần tay cầm của tất cả mọi thứ").
// Render with DevShots: --props='{"id":"handsRope"}' etc. Not part of the demo.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stage, CamKeys } from "../../../components/battle3d/Stage";
import { useQuality } from "../../../components/battle3d/quality";
import { WRIST_TRY, DEV_MARKS } from "../../../components/battle3d/troops";
import type { V3 } from "../../../components/battle3d/Stage";
import { HaulSet, haulGunAt, haulH, PorterBikeRig } from "./sets3d";
import { Trooper } from "../../../components/battle3d/troops";
import { lookClose } from "./DbpDemo";
import type { ShotDef } from "./ShotsInterior";

const HandsRope: React.FC<{ dur: number; wrist?: { l: V3; r: V3 }; view?: number }> = ({ dur, wrist, view = 0 }) => {
  WRIST_TRY.v = wrist ?? null;
  DEV_MARKS.on = view === 3;
  const nP = Math.round(6 * useQuality().crowd);
  // the LEAD man on the +0.75 rope (faces -z, so his right shoulder, with the rope, is on +x)
  const z = haulGunAt(1).z - 2.4 - (nP - 1) * 1.35, x = 0.75 * (0.9 + ((nP - 1) / nP) * 0.7), y = haulH(x, z);
  const cams: CamKeys[] = [
    // in front, on his right, at chest height (review 4 item 1: the old camera stood behind him)
    { from: [x + 0.7, y + 1.2, z - 1.0], to: [x + 0.7, y + 1.2, z - 1.0], lookFrom: [x + 0.1, y + 1.12, z - 0.25], fov: 30, sway: 0, focus: 1.0, aperture: 0.15 },
    // level from his right side: the rope over the shoulder, down the chest through both fists
    { from: [x + 1.1, y + 1.15, z - 0.3], to: [x + 1.1, y + 1.15, z - 0.3], lookFrom: [x, y + 1.12, z - 0.3], fov: 28, sway: 0, focus: 1.1, aperture: 0.15 },
    // straight in front, a little low (knuckles forward, thumbs up)
    // (fix 5, N5) from a little above, looking down onto the fists: the old low camera looked up into the bright sky and the
    // whole frame washed out
    { from: [x + 0.15, y + 1.45, z - 1.2], to: [x + 0.15, y + 1.45, z - 1.2], lookFrom: [x + 0.05, y + 1.1, z - 0.15], fov: 30, sway: 0, focus: 1.1, aperture: 0.15 },
    // dev markers (DEV_MARKS): side view, wide
    { from: [x + 1.8, y + 1.1, z - 0.3], to: [x + 1.8, y + 1.1, z - 0.3], lookFrom: [x, y + 1.0, z - 0.3], fov: 40, sway: 0, focus: 1.0, aperture: 0.15 },
  ];
  return (
    <AbsoluteFill>
      {/* (fix 5, N5) thin fog: the front view looked through 1 m of haze into the bright sky and washed out white */}
      <Stage look={lookClose({ focus: 1.0, aperture: 0.15, fogDensity: 0.001 })} cam={cams[view]} dur={dur}>
        <HaulSet />
      </Stage>
    </AbsoluteFill>
  );
};

const Flat: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[40, 40]} />
    <meshStandardMaterial color="#8A7A5E" />
  </mesh>
);

// bike grip check: porter + loaded bike (the real rig from PortersSet), bike faces +z, porter on its left (+x)
const HandsBike: React.FC<{ dur: number; view?: number }> = ({ dur, view = 0 }) => {
  const f = useCurrentFrame();
  const travelled = 3 + f / 30;
  const cams: CamKeys[] = [
    // in front of the handlebar grip, a little above (fingers round the bar)
    { from: [0.62, 1.12, 1.0], to: [0.62, 1.12, 1.0], lookFrom: [0.37, 1.0, 0.44], fov: 28, sway: 0, focus: 0.8, aperture: 0.1 },
    // above and outside the right hand on the sack (palm flat on the sack)
    { from: [0.05, 1.1, 0.8], to: [0.05, 1.1, 0.8], lookFrom: [0.28, 0.98, 0.02], fov: 30, sway: 0, focus: 0.8, aperture: 0.1 },
    // whole figure from the front-left (no arm across the body)
    { from: [2.2, 1.3, 2.6], to: [2.2, 1.3, 2.6], lookFrom: [0.4, 0.95, 0.2], fov: 32, sway: 0, focus: 3.3, aperture: 0.1 },
    // (fix 5) feet from the outside, low: sandals under the soles through the walk (compare frames ~15 apart)
    { from: [1.5, 0.3, 0.6], to: [1.5, 0.3, 0.6], lookFrom: [0.55, 0.1, 0.1], fov: 30, sway: 0, focus: 1.05, aperture: 0.1 },
    // (fix 5) porter's back bundle and its tie, from behind-left
    { from: [1.6, 1.5, -1.4], to: [1.6, 1.5, -1.4], lookFrom: [0.55, 1.2, 0.0], fov: 30, sway: 0, focus: 1.9, aperture: 0.1 },
  ];
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.001 })} cam={cams[view]} dur={dur}>
        <Flat />
        <PorterBikeRig i={1} pos={[0, 0, 0]} rot={0} pitch={0} travelled={travelled} porterDy={0} />
      </Stage>
    </AbsoluteFill>
  );
};

// indoor work poses on a plain table: palms flat, pointing index, phone receiver at the ear (all start from the Idle_Loop fist)
const HandsWork: React.FC<{ dur: number; view?: number; marks?: boolean }> = ({ dur, view = 0, marks = false }) => {
  DEV_MARKS.on = marks;
  const f = useCurrentFrame();
  const a = { l: useRef<THREE.Object3D>(null), r: useRef<THREE.Object3D>(null) };
  const b = { l: useRef<THREE.Object3D>(null), r: useRef<THREE.Object3D>(null) };
  const reachA = useMemo(() => ({ l: a.l, r: a.r }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const reachB = useMemo(() => ({ l: b.l, r: b.r }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const t = 1 + f / 30;
  const cams: CamKeys[] = [
    // palms on the table (left man) and the pointing hand (right man), from across the table
    { from: [0.6, 1.45, 1.75], to: [0.6, 1.45, 1.75], lookFrom: [0.6, 0.85, 0.5], fov: 34, sway: 0, focus: 1.4, aperture: 0.1 },
    // phone: right side of the head (receiver across the palm, earpiece at the ear)
    { from: [-2.0, 1.6, 0.55], to: [-2.0, 1.6, 0.55], lookFrom: [-1.55, 1.55, 0.0], fov: 32, sway: 0, focus: 0.7, aperture: 0.1 },
    // phone from the front
    { from: [-1.5, 1.55, 0.75], to: [-1.5, 1.55, 0.75], lookFrom: [-1.52, 1.55, 0.0], fov: 32, sway: 0, focus: 0.75, aperture: 0.1 },
  ];
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.001 })} cam={cams[view]} dur={dur}>
        <Flat />
        <mesh position={[0.6, 0.39, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.78, 0.5]} />
          <meshStandardMaterial color="#6B5236" />
        </mesh>
        <mesh position={[0.6, 0.781, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.2, 0.4]} />
          <meshStandardMaterial color="#D8CDA8" />
        </mesh>
        {/* (fix 5, N4) the left man stands 12 cm further in (x 0.12), so his right palm lands 14 cm inside the table's side
            instead of on its corner; his right arm (shorter in the Idle clip) keeps the old reach */}
        <object3D ref={a.l} position={[0.32, 0.79, 0.5]} />
        <object3D ref={a.r} position={[-0.06, 0.79, 0.5]} />
        <object3D ref={b.l} position={[1.15, 0.79, 0.48]} />
        <object3D ref={b.r} position={[0.85, 0.79, 0.68]} />
        <Trooper side="french" pos={[0.12, 0, 0.12]} clip="Idle_Loop" t={t} seed={1} pose="table" lean={0.55} reach={reachA} kit={false} hat={false} />
        <Trooper side="french" pos={[1.0, 0, 0.12]} clip="Idle_Loop" t={t} seed={3} pose="point" lean={0.45} reach={reachB} kit={false} hat={false} />
        <Trooper side="pavn" pos={[-1.5, 0, 0]} clip="Idle_Loop" t={t} seed={5} pose="phone" holds="receiver" kit={false} hat={false} />
      </Stage>
    </AbsoluteFill>
  );
};

// rifle grip check: a French and a Việt Minh rifleman aiming, seen from their right side and from the front-left
const HandsRifle: React.FC<{ dur: number; view?: number; fire?: boolean }> = ({ dur, view = 0, fire = false }) => {
  const f = useCurrentFrame();
  const t = fire ? 1 + f / 30 : 1;
  const cams: CamKeys[] = [
    { from: [-1.7, 1.45, 0.9], to: [-1.7, 1.45, 0.9], lookFrom: [0, 1.3, 0.35], fov: 30, sway: 0, focus: 1.9, aperture: 0.1 },
    { from: [1.2, 1.5, 2.2], to: [1.2, 1.5, 2.2], lookFrom: [0, 1.35, 0.3], fov: 32, sway: 0, focus: 2.4, aperture: 0.1 },
    // close: French MAS-36, right hand on the stock wrist (from his right, slightly below)
    { from: [-0.8, 1.45, 0.5], to: [-0.8, 1.45, 0.5], lookFrom: [-0.05, 1.4, 0.3], fov: 30, sway: 0, focus: 0.75, aperture: 0.1 },
    // close: French MAS-36, left hand under the forend (from his left, below)
    { from: [0.7, 1.15, 1.0], to: [0.7, 1.15, 1.0], lookFrom: [0.0, 1.38, 0.5], fov: 30, sway: 0, focus: 0.85, aperture: 0.1 },
    // close: Việt Minh MAT-49 (at x 1.4, z -0.6): left side, hand round the magazine housing
    { from: [2.15, 1.25, -0.05], to: [2.15, 1.25, -0.05], lookFrom: [1.45, 1.3, -0.3], fov: 30, sway: 0, focus: 0.8, aperture: 0.1 },
    // close: Việt Minh MAT-49 from its right side (pistol grip)
    { from: [0.75, 1.3, -0.05], to: [0.75, 1.3, -0.05], lookFrom: [1.35, 1.3, -0.4], fov: 30, sway: 0, focus: 0.75, aperture: 0.1 },
    // (fix 5, item 21) French rifleman's head from his right, level with the sights: eye behind the rear sight, cheek on the stock
    { from: [-1.05, 1.62, 0.3], to: [-1.05, 1.62, 0.3], lookFrom: [-0.1, 1.52, 0.2], fov: 30, sway: 0, focus: 0.95, aperture: 0.08 },
  ];
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.001 })} cam={cams[view]} dur={dur}>
        <Flat />
        <Trooper side="french" pos={[0, 0, 0]} clip="Idle_Loop" t={t} seed={1} pose="aim" shootEvery={fire ? 1.0 : undefined} />
        <Trooper side="pavn" pos={[1.4, 0, -0.6]} clip="Idle_Loop" t={t} seed={2} pose="aim" shootEvery={fire ? 1.0 : undefined} />
      </Stage>
    </AbsoluteFill>
  );
};

// "port": rifle carried across the chest while advancing (request C): a French MAS-36 and a Việt Minh MAT-49, running crouched
const HandsPort: React.FC<{ dur: number; view?: number }> = ({ dur, view = 0 }) => {
  const f = useCurrentFrame();
  const cams: CamKeys[] = [
    { from: [0.7, 1.25, 2.4], to: [0.7, 1.25, 2.4], lookFrom: [0.7, 1.0, 0], fov: 34, sway: 0, focus: 2.4, aperture: 0.1 },
    { from: [-1.6, 1.15, 1.3], to: [-1.6, 1.15, 1.3], lookFrom: [0.2, 0.95, 0.1], fov: 34, sway: 0, focus: 2.0, aperture: 0.1 },
  ];
  return (
    <AbsoluteFill>
      <Stage look={lookClose({ fogDensity: 0.001 })} cam={cams[view]} dur={dur}>
        <Flat />
        <Trooper side="french" pos={[0, 0, 0]} clip="Crouch_Fwd_Loop" t={1 + f / 30} seed={1} pose="port" />
        <Trooper side="pavn" pos={[1.4, 0, -0.3]} clip="Crouch_Fwd_Loop" t={1.3 + f / 30} seed={2} pose="port" />
      </Stage>
    </AbsoluteFill>
  );
};

export const CHECK_SHOTS: Record<string, ShotDef> = {
  handsRifle: { C: HandsRifle, dur: 30 },
  handsRifle1: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={1} />, dur: 30 },
  handsRope: { C: HandsRope, dur: 60 },
  handsRopeSide: { C: (p: { dur: number }) => <HandsRope dur={p.dur} view={1} />, dur: 60 },
  handsRopeFront: { C: (p: { dur: number }) => <HandsRope dur={p.dur} view={2} />, dur: 60 },
  handsRopeMarks: { C: (p: { dur: number }) => <HandsRope dur={p.dur} view={3} />, dur: 60 },
  handsRifleR: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={2} />, dur: 30 },
  handsRifleL: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={3} />, dur: 30 },
  handsMat49: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={4} />, dur: 30 },
  handsMat49R: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={5} />, dur: 30 },
  handsBike: { C: HandsBike, dur: 60 },
  handsPort: { C: HandsPort, dur: 60 },
  handsPortR: { C: (p: { dur: number }) => <HandsPort dur={p.dur} view={1} />, dur: 60 },
  handsBikeSack: { C: (p: { dur: number }) => <HandsBike dur={p.dur} view={1} />, dur: 60 },
  handsBikeFull: { C: (p: { dur: number }) => <HandsBike dur={p.dur} view={2} />, dur: 60 },
  handsFeet: { C: (p: { dur: number }) => <HandsBike dur={p.dur} view={3} />, dur: 60 },
  handsBundle: { C: (p: { dur: number }) => <HandsBike dur={p.dur} view={4} />, dur: 60 },
  handsBurst: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={1} fire />, dur: 90 },
  handsAimEye: { C: (p: { dur: number }) => <HandsRifle dur={p.dur} view={6} />, dur: 30 },
  handsTable: { C: HandsWork, dur: 60 },
  handsTableMarks: { C: (p: { dur: number }) => <HandsWork dur={p.dur} marks />, dur: 60 },
  handsPhone: { C: (p: { dur: number }) => <HandsWork dur={p.dur} view={1} />, dur: 60 },
  handsPhoneFront: { C: (p: { dur: number }) => <HandsWork dur={p.dur} view={2} />, dur: 60 },
  ...Object.fromEntries(
    ([
      [[0, -Math.PI / 2, Math.PI], [0, Math.PI / 2, Math.PI]],
      [[Math.PI / 2, -Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2, 0]],
      [[-Math.PI / 2, -Math.PI / 2, 0], [-Math.PI / 2, Math.PI / 2, 0]],
      [[0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]],
      [[0, Math.PI, Math.PI / 2], [0, Math.PI, -Math.PI / 2]],
      [[Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]],
    ] as [V3, V3][]).map(([l, r], i) => [`handsRope${i}`, { C: (p: { dur: number }) => <HandsRope dur={p.dur} wrist={{ l, r }} />, dur: 60 }]),
  ),
};
