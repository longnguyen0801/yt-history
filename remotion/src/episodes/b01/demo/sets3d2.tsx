// Valley-floor and hillside sets for the demo: French base with a supply drop, a French trench, Việt Minh guns.
// The real basin (Copernicus DEM) is the backdrop in every set. 1 unit = 1 m.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Model, PbrMat } from "../../../components/battle3d/assets";
import { InstancedGlb } from "../../../components/battle3d/dem";
import { SplatGround } from "../../../components/battle3d/ground";
import { Trooper, gaitTime } from "../../../components/battle3d/troops";
import { C47, Parachute, Howitzer, SmokeBurst, Flash, Dugout, Wire, Cyl, Box, Sandbags, ring, BARK } from "../../../components/battle3d/kit";
import { useTexSet } from "../../../components/battle3d/assets";
import { SpriteCloud, Particle } from "../../../components/battle3d/sprites";
import { Mist } from "../../../components/battle3d/terrain";
import { useQuality } from "../../../components/battle3d/quality";
import { fbm, pspTex, rng, smooth } from "../../../components/battle3d/tex";
import { V3 } from "../../../components/battle3d/Stage";
import { DemValley, FLOOR, TOWN, useDbpDem } from "./DemValley";
import { TEX, M } from "./sets3d";

const usePlace = () => {
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  return { dem, tx, tz };
};

// ---------------------------------------------------------------------------------------------
// Men at work with their hands ON something (review 4, item 26: no `PickUp_Table` lifting thin air).
// `Fixing_Kneeling` (mannequin clip) kneels from 0.65 s to 4.2 s with both wrists 0.31–0.39 m above the ground and the
// fingertips (pointing down) at 0.16–0.25 m, 0.37–0.6 m in front of the feet, 0.3 m either side (measured on the
// clip's bones with three.js AnimationMixer, 2/12/2026). Played back and forth inside that window (never the stand-up at the clip's ends), with an
// ammunition box whose top (or the rounds in it) sits at the fingertips: 0.2 m open, 0.15 m + lid closed.
export const kneelT = (t: number, phase = 0) => {
  const u = ((t / 3.0 + phase) % 1 + 1) % 1;
  return 0.95 + 3.1 * (1 - Math.abs(2 * u - 1));
};
/** wooden ammunition box (figure-local, in front of a `Fixing_Kneeling` man): open with rounds inside, or lidded */
export const AmmoBox: React.FC<{ pos: V3; rotY?: number; open?: boolean; len?: number; H?: number; D?: number }> = ({ pos, rotY = 0, open = false, len = 0.86, H = 0.2, D = 0.42 }) => {
  const w = "#6E5638";
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box size={[len, 0.03, D]} pos={[0, 0.015, 0]} color={w} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Box size={[len, H, 0.025]} pos={[0, H / 2, k * (D / 2 - 0.0125)]} color={w} />
          <Box size={[0.025, H, D]} pos={[k * (len / 2 - 0.0125), H / 2, 0]} color={w} />
          {/* rope handles on the ends */}
          <Cyl r={0.012} h={0.14} pos={[k * (len / 2 + 0.012), H * 0.7, 0]} rot={[Math.PI / 2, 0, 0]} color="#B8A27A" />
        </group>
      ))}
      {open ? (
        // 105 mm rounds lying side by side: brass case, olive shell, nose to the right
        [-0.12, 0, 0.12].map((z) => (
          <group key={z} position={[0, H - 0.065, z]} rotation={[0, 0, -Math.PI / 2]}>
            <Cyl r={0.058} h={0.37} pos={[0, -0.17, 0]} seg={14} color="#B08A3E" rough={0.45} />
            <Cyl r={0.053} h={0.2} pos={[0, 0.115, 0]} seg={14} color="#4D5236" rough={0.7} />
            <Cyl r={0.053} r2={0.012} h={0.17} pos={[0, 0.3, 0]} seg={14} color="#4D5236" rough={0.7} />
          </group>
        ))
      ) : (
        <Box size={[len + 0.02, 0.025, D + 0.02]} pos={[0, H + 0.0125, 0]} color="#7A6142" />
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// French base around the airstrip (local origin = airstrip centre, near the town).
const baseH = (x: number, z: number) => (fbm(x * 0.01, z * 0.01, 4) - 0.5) * 1.2 * smooth(30, 80, Math.abs(x));

export const TRENCH_HITS = [0.8, 3.4]; // distant shells heard in the trench shot (seconds)
export const PLANE = { x0: -230, v: 75, z: -70, y: 55 };
const DROPS = Array.from({ length: 10 }).map((_, i) => ({ ti: 1.6 + i * 0.3, dz: ((i * 37) % 9) - 4, col: ["#D9CFB6", "#E8E2D2", "#B8A47A", "#C9BFA3"][i % 4] }));
export const chuteAt = (i: number, t: number) => {
  const d = DROPS[i];
  const dt = t - d.ti;
  if (dt < 0) return null;
  const xr = PLANE.x0 + PLANE.v * d.ti;
  const x = xr - 6 + (PLANE.v * (1 - Math.exp(-1.5 * dt))) / 1.5;
  const z = PLANE.z + d.dz + dt * 1.2;
  const fall = dt < 0.9 ? 4.9 * dt * dt : 4.9 * 0.81 + 7 * (dt - 0.9);
  const y = Math.max(0, PLANE.y - 1 - fall);
  return { pos: [x, y, z] as V3, open: smooth(0.6, 1.4, dt), swing: Math.sin(dt * 1.7 + i) * 0.12 * smooth(0.6, 1.4, dt), color: d.col };
};

export const BaseSet2: React.FC<{ t0: number; trench?: boolean }> = ({ t0, trench }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = t0 + frame / 30;
  const { dem, tx, tz } = usePlace();
  const psp = useMemo(() => {
    const tx2 = pspTex([5, 180]);
    return tx2;
  }, []);
  const scatterProps = useMemo(() => {
    const r = rng(77);
    const out: { kind: number; p: V3; ry: number }[] = [];
    let n = 0;
    while (out.length < Math.round(90 * q.crowd) && n < 3000) {
      n++;
      const x = (r() - 0.5) * 900, z = -700 + r() * 900;
      if (Math.abs(x) < 35 || Math.hypot(x - 50, z + 30) < 90) continue;
      out.push({ kind: Math.floor(r() * 4), p: [x, baseH(x, z), z], ry: r() * Math.PI });
    }
    return out;
  }, [q.crowd]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.1, 0.22, 0.42 + fbm(x * 0.02, z * 0.02, 3) * 0.12), []);
  const splat = useMemo(
    () => (x: number, z: number): [number, number, number] => {
      const dirt = 1 - smooth(250, 450, Math.hypot(x * 0.8, (z + 150) * 0.5)) * 0.8;
      return [1 - dirt, dirt, 0];
    },
    [],
  );
  const clutter = useMemo(() => {
    const r = rng(91);
    const kinds = ["crate", "crate", "oil_drums", "barrel_wood", "sandbags_pile", "sandbag_wall_small", "sandbag_wall"];
    const out: { k: string; p: V3; ry: number }[] = [];
    while (out.length < Math.round(60 * q.crowd)) {
      const x = 26 + r() * 70, z = -70 + r() * 120;
      if (Math.hypot(x - 52, z - 75) < 20) continue; // keep the camera start clear
      out.push({ k: kinds[Math.floor(r() * kinds.length)], p: [x, 0, z], ry: r() * Math.PI * 2 });
    }
    return out;
  }, [q.crowd]);
  const flatBase = useMemo(() => (x: number, z: number, e: number) => (Math.hypot(x - tx, (z - tz) * 0.8) < 700 ? Math.min(e, FLOOR) : e), [tx, tz]);
  return (
    <group>
      <SplatGround fn={baseH} size={[1400, 1400]} center={[0, -200]} segs={q.name === "high" ? [180, 180] : [90, 90]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <group position={[-tx, -2.5, -tz]}>
        <DemValley dem={dem} mist={[]} trees={30000} modElev={flatBase} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, -250]} receiveShadow>
        <planeGeometry args={[30, 1100]} />
        <meshStandardMaterial map={psp} roughness={0.85} metalness={0.2} />
      </mesh>
      <Wire a={[22, -240]} b={[22, 80]} />
      <Wire a={[-22, -240]} b={[-22, 80]} />
      {/* hero area east of the strip */}
      <Dugout pos={[40, 0, 20]} rotY={0.2} seed={3} />
      <Dugout pos={[58, 0, -28]} rotY={-0.3} w={5} seed={5} />
      <Model file={M("tent_military")} pos={[74, 0, 38]} rot={[0, 0.1, 0]} tint="#B8B49A" />
      <Model file={M("tent_military")} pos={[84, 0, 10]} rot={[0, 0.4, 0]} tint="#B8B49A" />
      <Model file={M("tent")} pos={[68, 0, -8]} rot={[0, -0.2, 0]} tint="#A9A58A" />
      <Model file={M("truck")} pos={[30, 0, 40]} rot={[0, -1.2, 0]} tint="#8E9478" />
      <Model file={M("oil_drums")} pos={[46, 0, 26]} tint="#6B6F55" />
      <Model file={M("crate")} pos={[36, 0, 29]} rot={[0, 0.3, 0]} />
      <Model file={M("crate")} pos={[37.3, 0, 30.4]} rot={[0, -0.2, 0]} />
      <Model file={M("sandbags_pile")} pos={[33, 0, 24]} />
      <group position={[34, 0, -58]}>
        <Sandbags path={ring(0, 0, 4.2, 14, 2)} courses={4} seed={11} />
        <Howitzer pos={[0, 0, 0]} rotY={-2.2} elev={0.25} />
      </group>
      {trench ? (
        <group>
          {/* a real dug trench: 1.3 m deep, plank revetment, duckboards, sandbag parapets on both lips */}
          <mesh position={[50, -1.3, -89.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[25, 1.4]} />
            <PbrMat set={TEX.mud} repeat={4} color="#8C7860" />
          </mesh>
          {Array.from({ length: 24 }).map((_, i) => (
            <mesh key={"d" + i} position={[38.6 + i * 1.0, -1.24, -89.1]} receiveShadow castShadow>
              <boxGeometry args={[0.16, 0.05, 1.0]} />
              <meshStandardMaterial color="#6B5236" roughness={1} />
            </mesh>
          ))}
          {[-88.4, -89.8].map((z, k) => (
            <mesh key={"w" + k} position={[50, -0.65, z]} rotation={[0, k ? 0 : Math.PI, 0]} receiveShadow castShadow>
              <planeGeometry args={[25, 1.3]} />
              <PbrMat set={TEX.planks} repeat={3} color="#B5A486" />
            </mesh>
          ))}
          {Array.from({ length: 13 }).map((_, i) =>
            [-88.45, -89.75].map((z) => (
              <mesh key={"p" + i + z} position={[38 + i * 2, -0.6, z]} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 1.5, 6]} />
                <meshStandardMaterial color="#4E3B27" roughness={1} />
              </mesh>
            )),
          )}
          {[37.5, 62.5].map((x) => (
            <mesh key={"e" + x} position={[x, -0.65, -89.1]} rotation={[0, x < 50 ? Math.PI / 2 : -Math.PI / 2, 0]}>
              <planeGeometry args={[1.4, 1.3]} />
              <PbrMat set={TEX.mud} repeat={1} color="#7A6852" />
            </mesh>
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <group key={i}>
              {i !== 2 ? <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[39.5 + i * 3.6, 0, -88.1]} /> : null}
              <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[39.5 + i * 3.6, 0, -90.1]} rot={[0, Math.PI, 0]} />
            </group>
          ))}
          {/* firing loophole in front of the man on the firing step (x 46.2): the parapet is 1.2 m of sandbags above a
              1.3 m trench, so his rifle (at ~0.3 m above ground) went INTO the bags. Gap 45.8–46.6 with one course as a sill
              for the rifle; the two walls either side overlap their neighbours (set back 3 cm so the faces never coincide). */}
          <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[44.22, 0, -88.07]} rot={[0, 0.015, 0]} />
          <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[48.18, 0, -88.07]} rot={[0, -0.015, 0]} />
          <Sandbags path={[[45.78, -88.05], [46.62, -88.05]]} courses={1} y={-0.02} seed={17} color="#B8A67C" />
          {/* the firing step he stands on: packed earth faced with a plank, 20 cm above the duckboards (owner 2/12/2026, 2:28:
              without it he floated over the boards and, crouched, his boots dropped past them: "sunk into the ground") */}
          <Box size={[1.0, 0.2, 0.5]} pos={[46.2, -1.2, -88.72]} color="#6E5A42" />
          <Box size={[1.02, 0.04, 0.52]} pos={[46.2, -1.11, -88.72]} color="#7C6A50" />
          <Box size={[1.02, 0.2, 0.03]} pos={[46.2, -1.2, -88.97]} color="#5E5040" />
          {/* life in the trench: a man walks down it, one fires over the parapet, one carries an ammo box,
              everyone ducks when a shell lands nearby and earth trickles from the parapet */}
          {(() => {
            const lt = t - t0; // seconds into the shot
            // duck SOFTLY: crouch blends in over 0.35 s after a shell lands and back out over 0.45 s (owner: "ngồi đứng bất chợt")
            const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
            const duckK = Math.max(0, ...TRENCH_HITS.map((h) => sm((lt - h) / 0.35) * (1 - sm((lt - h - 1.1) / 0.45))));
            const duck = duckK > 0.5;
            // the walker stops behind the man kneeling at the ammunition box (he used to walk through him), and passes the
            // talker on the far side of the duckboards
            const walked = Math.min(5.5, Math.max(0, lt - 0.3) * 1.1);
            const walking = walked < 5.5;
            const walkX = 57 - walked;
            return (
              <>
                <Trooper side="french" pos={[walkX, -1.3, -89.35]} rotY={-Math.PI / 2} clip={walking ? "Walk_Loop" : "Idle_Loop"} clipB={walking ? "Crouch_Fwd_Loop" : "Crouch_Idle_Loop"} blend={duckK} t={walking ? gaitTime(duck ? "Crouch_Fwd_Loop" : "Walk_Loop", walked) : t} seed={6} />
                <Trooper side="french" pos={[46.2, -1.1, -88.75]} rotY={0} clip="Idle_Loop" clipB="Crouch_Idle_Loop" blend={duckK} t={t} seed={1} pose="aim" shootEvery={duckK < 0.05 ? 0.9 : undefined} />
                {/* kneeling on the duckboards at a lidded ammunition box, hands on the lid (was PickUp_Table lifting nothing);
                    already below the parapet, so he keeps kneeling when the shells land (no pop into a crouch) */}
                <Trooper side="french" pos={[49.85, -1.3, -89.1]} rotY={Math.PI * 0.5} clip="Fixing_Kneeling" t={kneelT(t, 0.3)} seed={2} />
                <AmmoBox pos={[50.3, -1.3, -89.1]} rotY={Math.PI / 2} len={0.62} H={0.15} />
                <Trooper side="french" pos={[53.5, -1.3, -88.72]} rotY={Math.PI * 1.05} clip="Idle_Talking_Loop" clipB="Crouch_Idle_Loop" blend={duckK} t={t + 1.3} seed={3} />
                {TRENCH_HITS.map((h, i) => (
                  <SpriteCloud
                    key={"dust" + i}
                    kind="smoke"
                    max={24}
                    items={lt < h ? [] : Array.from({ length: 24 }).map((_, k) => {
                      const u = lt - h - (k % 6) * 0.05;
                      const x = 41 + ((k * 37) % 20), z = k % 2 ? -88.45 : -89.75;
                      return { p: [x, Math.max(-1.3, -0.1 - 2.2 * u * u), z] as V3, size: 0.25 + (k % 3) * 0.1, rot: k, alpha: u < 0 ? 0 : Math.max(0, 0.7 - u * 0.35), variant: k % 4, col: new THREE.Color("#8C7658").multiplyScalar(1.3) };
                    })}
                  />
                ))}
              </>
            );
          })()}
        </group>
      ) : null}
      {/* clutter around the hero area: supply dumps, sandbag walls, more men at work */}
      {clutter.map((c, i) => (
        <Model key={"c" + i} file={M(c.k)} pos={c.p} rot={[0, c.ry, 0]} tint={c.k === "oil_drums" ? "#6B6F55" : c.k.startsWith("sandbag") ? "#C8B88E" : undefined} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const z = 10 - i * 9, x = 60 + (i % 2) * 8 - ((t * 1.1 + i * 3) % 30);
        return <Trooper key={"w" + i} side="french" pos={[x, 0, z]} rotY={-Math.PI / 2} clip="Walk_Loop" t={gaitTime("Walk_Loop", t * 1.1) + i * 0.4} seed={30 + i} />;
      })}
      <Trooper side="french" pos={[49, 0, 8]} rotY={0.8} clip="Fixing_Kneeling" t={t} seed={40} />
      <Trooper side="french" pos={[52, 0, 12]} rotY={-2.2} clip="Idle_Talking_Loop" t={t + 0.6} seed={41} />
      {/* soldiers on the ground watching the drop, one walking */}
      <Trooper side="french" pos={[44, 0, 31]} rotY={2.6} clip="Idle_Loop" t={t} seed={5} />
      <Trooper side="french" pos={[41.5, 0, 32.5]} rotY={2.9} clip="Idle_Talking_Loop" t={t + 0.4} seed={6} />
      <Trooper side="french" pos={[38 - t * 1.2, 0, 26]} rotY={-Math.PI / 2} clip="Walk_Loop" t={gaitTime("Walk_Loop", t * 1.2)} seed={7} />
      {/* kneeling at a lidded ammunition box beside the crates, hands on the lid (was PickUp_Table lifting nothing) */}
      <Trooper side="french" pos={[35.0, 0, 30.8]} rotY={Math.PI / 2} clip="Fixing_Kneeling" t={kneelT(t, 0.6)} seed={8} />
      <AmmoBox pos={[35.5, 0, 30.8]} rotY={Math.PI / 2} len={0.62} H={0.15} />
      {scatterProps.map((s, i) =>
        s.kind === 0 ? <Model key={i} file={M("tent_military")} pos={s.p} rot={[0, s.ry, 0]} tint="#B8B49A" /> : s.kind === 1 ? <Model key={i} file={M("tent")} pos={s.p} rot={[0, s.ry, 0]} tint="#A9A58A" /> : <Dugout key={i} pos={s.p} rotY={s.ry} seed={i + 30} />,
      )}
      <C47 pos={[PLANE.x0 + PLANE.v * t, PLANE.y, PLANE.z]} bank={0.03} prop={t * 40} />
      {DROPS.map((_, i) => {
        const c = chuteAt(i, t);
        return c ? <Parachute key={i} pos={c.pos} open={c.open} swing={c.swing} color={c.color} /> : null;
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Việt Minh artillery casemates on the eastern hills, the basin below.
const GUN_Y = 0.8;
export const hillH = (x: number, z: number) => {
  let y = 6 - 101 * smooth(-30, 170, z + Math.sin(x * 0.02) * 15) + (fbm(x * 0.04, z * 0.04, 2) - 0.5) * 6;
  y += (fbm(x * 0.15, z * 0.15, 8) - 0.5) * 1.2;
  for (const [gx, gz] of [[0, 0], [-24, 9]]) {
    const k = 1 - smooth(5, 12, Math.hypot(x - gx, z - gz));
    y = y * (1 - k) + (GUN_Y + (gx === 0 ? 0 : -1.2)) * k;
  }
  return y;
};

/** 0..1: hands over the ears from 0.55 s before a round to 0.8 s after it, eased in over 0.35 s and out over 0.4 s */
const earsK = (frame: number, fires: number[]) => {
  const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  return Math.max(0, ...fires.map((f) => sm((frame - (f - 16.5)) / 10.5) * (1 - sm((frame - (f + 24)) / 12))));
};
const Casemate: React.FC<{ pos: V3; rotY?: number; fire: number; frame: number; seed?: number; crew?: boolean; allFires?: number[] }> = ({ pos, rotY = 0, fire, frame, seed = 1, crew = true, allFires = [] }) => {
  const df = frame - fire;
  const recoil = df < 0 ? 0 : df < 2 ? df / 2 : Math.exp(-(df - 2) / 12);
  const flash = df < 0 ? 0 : Math.exp(-df / 1.6);
  const r = rng(seed);
  const t = frame / 30;
  const bark = useTexSet(BARK, 1);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Howitzer pos={[0, 0, 1.6]} rotY={-Math.PI / 2} elev={0.1} recoil={recoil} />
      {[-2.4, 2.4].map((x) => (
        <group key={x}>
          {[0, 1, 2, 3].map((k) => (
            <Cyl key={k} r={0.18} h={5} pos={[x, 0.2 + k * 0.36, -1]} rot={[Math.PI / 2, 0, 0]} color="#B49A7C" map={bark.map} />
          ))}
        </group>
      ))}
      {Array.from({ length: 15 }).map((_, i) => (
        <Cyl key={i} r={0.17} h={5.6} pos={[0, 1.7, -3.3 + i * 0.34]} rot={[0, 0, Math.PI / 2]} color="#B49A7C" map={bark.map} />
      ))}
      <mesh position={[0, 1.9, -1]} scale={[3.2, 0.75, 3.0]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 3]} />
        <PbrMat set={TEX.mud} repeat={3} color="#B8A88A" />
      </mesh>
      <InstancedGlb file={M("bush")} points={Array.from({ length: 14 }).map(() => ({ x: (r() - 0.5) * 5.5, y: 2.1 + r() * 0.3, z: -1 + (r() - 0.5) * 4.5, s: 0.8 + r() * 0.6 }))} tint="#9FAF8A" />
      <Sandbags path={[[-2.6, 1.7], [-0.9, 1.7]]} courses={4} seed={seed + 3} />
      <Sandbags path={[[0.9, 1.7], [2.6, 1.7]]} courses={4} seed={seed + 4} />
      {crew ? (
        <>
          {/* loaders behind the gun with their hands ON something (was a crouch with empty hands and a PickUp_Table lifting
              nothing): one squats with a hand on a box of rounds, one kneels at an open box with his hands on the rounds */}
          {/* crewFace close-up: squatting loader, his right hand resting on a lidded box of rounds beside him
              (Crouch_Idle_Loop right fingertips 0.31–0.39 m up at x −0.33; lid top 0.32 m) */}
          {/* he knows the gun is about to fire: hands up over his ears ~0.5 s before each round (either gun), eyes shut
              through the blast, hands down again after (owner 2/12/2026, 2:35) */}
          <Trooper side="pavn" pos={[1.1, 0, -1.6]} rotY={0} clip="Crouch_Idle_Loop" t={t * 0.6} seed={seed + 8} pose="ears" poseK={earsK(frame, allFires)} />
          <AmmoBox pos={[1.1 - 0.44, 0, -1.6 + 0.04]} rotY={Math.PI / 2} len={0.44} D={0.36} H={0.295} />
          <Trooper side="pavn" pos={[-1.2, 0, -4.4]} rotY={0.3} clip="Fixing_Kneeling" t={kneelT(t, 0.55)} seed={seed + 9} />
          <AmmoBox pos={[-1.2 + Math.sin(0.3) * 0.5, 0, -4.4 + Math.cos(0.3) * 0.5]} rotY={0.3} open />
          <Trooper side="pavn" pos={[1.6, 0, -5.6]} rotY={-0.4} clip="Idle_Loop" t={t} seed={seed + 10} />
        </>
      ) : null}
      <Flash pos={[0, 1.35, 5.0]} k={flash} />
      <SmokeBurst origin={[0, 1.2, 5.1]} dir={[0, 0.2, 1]} t={df / 30} seed={seed + 30} />
      <SmokeBurst origin={[0, 0.2, 3.5]} dir={[0, 0.35, 0.5]} t={df / 30} n={14} seed={seed + 40} color="#B8A27C" scale={0.8} />
    </group>
  );
};

export const GUN_FIRES = [62, 140, 236];

export type BlastHit = { at: V3; hit: number; radius?: number };
export const GunSet2: React.FC<{ fires?: number[]; blasts?: BlastHit[] }> = ({ fires = GUN_FIRES, blasts = [] }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const { dem, tx, tz } = usePlace();
  const veg = useMemo(() => {
    const r = rng(5);
    const pts: { x: number; y: number; z: number; s: number }[] = [];
    while (pts.length < Math.round(500 * q.trees)) {
      const x = (r() - 0.5) * 300, z = -100 + r() * 260;
      if (Math.hypot(x, z) < 14 || Math.hypot(x + 24, z - 9) < 13) continue;
      if (fbm(x * 0.05, z * 0.05, 9) < 0.42) continue;
      if (z > 4 && Math.abs(x) < 70 && r() < 0.85) continue;
      pts.push({ x, y: hillH(x, z) - 0.2, z, s: 0.7 + r() * 0.5 });
    }
    return pts;
  }, [q.trees]);
  const grass = useMemo(() => {
    const r = rng(6);
    return Array.from({ length: Math.round(1500 * q.trees) }).map(() => {
      const x = (r() - 0.5) * 70, z = -30 + r() * 60;
      return { x, y: hillH(x, z), z, s: 0.8 + r() * 0.7 };
    }).filter((p) => Math.hypot(p.x, p.z) > 6 && Math.hypot(p.x + 24, p.z - 9) > 6);
  }, [q.trees]);
  const nearBlast = (p: { x: number; z: number }) => blasts.some((b) => Math.hypot(p.x - b.at[0], p.z - b.at[2]) < (b.radius ?? 22));
  const tint = useMemo(() => () => new THREE.Color("#6E6A50"), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const dirt = Math.max(1 - smooth(3, 9, Math.hypot(x, z)), 1 - smooth(3, 9, Math.hypot(x + 24, z - 9)));
      const rock = smooth(0.35, 0.55, slope) * (1 - dirt);
      return [Math.max(0, 1 - dirt - rock), dirt, rock];
    },
    [],
  );
  // the basin seen from its eastern rim: town 2.6 km to the west (+z here), DEM east of x = town+1.6 km flattened
  const ox = 2600;
  const flatEast = useMemo(() => (x: number, _z: number, e: number) => (x - tx > 1400 ? FLOOR + (e - FLOOR) * Math.max(0, 1 - (x - tx - 1400) / 400) : e), [tx]);
  return (
    <group>
      <SplatGround fn={hillH} size={[320, 520]} center={[0, 160]} segs={q.name === "high" ? [160, 260] : [80, 130]} tint={tint} splat={splat} tex={{ grass: TEX.forest, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_a")} points={veg.filter((p, i) => i % 3 === 0 && !nearBlast(p))} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_b")} points={veg.filter((p, i) => i % 3 === 1 && !nearBlast(p))} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.filter((p, i) => i % 3 === 2 && !nearBlast(p))} />
      {/* trees near a bomb: thrown back by the blast, shaken, scorched; the closest are knocked down */}
      {veg.map((p, i) => (nearBlast(p) ? <BlastTree key={"bt" + i} p={p} kind={["tree_broadleaf_a", "tree_broadleaf_b", "bamboo"][i % 3]} blasts={blasts} t={frame / 30} seed={i} /> : null))}
      <InstancedGlb file={M("grass_tuft")} points={grass} tint="#B8B590" />
      <group position={[0, -97, ox]} rotation={[0, Math.PI / 2, 0]}>
        <group position={[-tx, 0, -tz]}>
          <DemValley dem={dem} mist={[30]} mistOpacity={0.08} trees={30000} modElev={flatEast} />
        </group>
      </group>
      <Casemate pos={[0, GUN_Y, 0]} fire={[...fires].filter((f, k) => k !== 1 && frame >= f).pop() ?? fires[0]} frame={frame} seed={1} allFires={fires} />
      <Casemate pos={[-24, GUN_Y - 1.2, 9]} rotY={0.15} fire={fires[1]} frame={frame} seed={2} crew={false} />
      <Mist y={-70} size={2000} opacity={0.06} rep={4} />
    </group>
  );
};


/** A tree hit by a blast wave: leans away and springs back (or falls if very close), foliage darkens, leaves fly. */
const BlastTree: React.FC<{ p: { x: number; y: number; z: number; s: number }; kind: string; blasts: BlastHit[]; t: number; seed: number }> = ({ p, kind, blasts, t, seed }) => {
  let rx = 0, rz = 0, scorch = 0;
  const leaves: Particle[] = [];
  const r = rng(seed * 11 + 3);
  for (const b of blasts) {
    const dt = t - b.hit;
    if (dt < 0) continue;
    const dx = p.x - b.at[0], dz = p.z - b.at[2], d = Math.max(1, Math.hypot(dx, dz));
    const R = b.radius ?? 22;
    const power = Math.max(0, 1 - d / R);
    const arrive = d / 340; // the blast wave reaches farther trees a little later
    const u = dt - arrive;
    if (u < 0) continue;
    // knocked down when close, otherwise a damped swing that settles into a slight permanent lean
    const fall = d < R * 0.3 ? Math.min(1.35, u * 2.2) * Math.min(1, power * 1.6) : 0;
    const swing = 0.55 * power * Math.exp(-u * 2.2) * Math.cos(u * 9) + 0.12 * power;
    const ang = fall > 0 ? fall : swing;
    rx += (dz / d) * ang;
    rz += (-dx / d) * ang;
    scorch = Math.max(scorch, Math.min(1, power * 1.5));
    for (let k = 0; k < 10 * power; k++) {
      const vx = (dx / d) * (3 + r() * 6) + (r() - 0.5) * 3, vy = 3 + r() * 5, vz = (dz / d) * (3 + r() * 6) + (r() - 0.5) * 3;
      const life = 2.5 + r() * 1.5;
      if (u > life) continue;
      leaves.push({
        p: [p.x + vx * u, p.y + 6 * p.s + vy * u - 2 * u * u, p.z + vz * u],
        size: 0.35 + r() * 0.3,
        rot: r() * 6 + u * 3,
        alpha: 1 - u / life,
        variant: Math.floor(r() * 4),
        col: new THREE.Color(r() < 0.5 ? "#4E6B37" : "#6B5A35").multiplyScalar(1.3),
      });
    }
  }
  const tint = new THREE.Color("#B4BCA0").lerp(new THREE.Color("#3A3328"), scorch * 0.75).getStyle();
  return (
    <group>
      <group position={[p.x, p.y, p.z]} rotation={[rx, seed, rz]} scale={p.s}>
        <Model file={M(kind)} tint={tint} />
      </group>
      {leaves.length ? <SpriteCloud items={leaves} kind="smoke" max={64} /> : null}
    </group>
  );
};
