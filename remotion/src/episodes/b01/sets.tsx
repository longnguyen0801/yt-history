// Sets for the Điện Biên Phủ prototype (battle series b01). 1 unit = 1 m unless noted.
// Everything here is an illustration: layout approximate, soldiers generic, no real people.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { C, C47, Crate, Drum, Dugout, Flash, Howitzer, Parachute, Sandbags, SmokeBurst, Soldier, Tent, Wire, Bush, Box, Cyl, ring } from "../../components/battle3d/kit";
import { HeightMesh, Trees, Valley, valleyH } from "../../components/battle3d/terrain";
import { fbm, pspTex, rng, smooth } from "../../components/battle3d/tex";
import { V3 } from "../../components/battle3d/Stage";

// ---------------------------------------------------------------------------------------------
// French base on the valley floor, around the main airstrip. North = -z.
const baseGround = (x: number, z: number) => (fbm(x * 0.02, z * 0.02, 4) - 0.5) * 1.2 * smooth(25, 60, Math.abs(x));
const baseColor = (x: number, z: number, _y: number, slope: number, r: () => number) => {
  const d = Math.hypot(x * 0.8, (z + 150) * 0.5);
  const earth = new THREE.Color(r() < 0.5 ? "#A38A62" : "#9A815A");
  const field = new THREE.Color(r() < 0.5 ? "#A29C6C" : "#939663");
  const c = earth.lerp(field, smooth(260, 420, d));
  return c.multiplyScalar((0.92 + r() * 0.12) * (1 - slope * 0.3));
};

// supply drop: one C-47 pass, 8 bundles
export const PLANE = { x0: -300, v: 80, z: -120, y: 75 };
const DROPS = Array.from({ length: 8 }).map((_, i) => ({ ti: 2.0 + i * 0.32, dz: ((i * 37) % 7) - 3, col: [C.canvas, "#E8E2D2", C.sand, "#C9BFA3"][i % 4] }));
export const chuteAt = (i: number, t: number) => {
  const d = DROPS[i];
  const dt = t - d.ti;
  if (dt < 0) return null;
  const xr = PLANE.x0 + PLANE.v * d.ti;
  const x = xr - 4 + (PLANE.v * (1 - Math.exp(-1.5 * dt))) / 1.5;
  const z = PLANE.z + d.dz + dt * 1.2;
  const fall = dt < 0.9 ? 4.9 * dt * dt : 4.9 * 0.81 + 7 * (dt - 0.9);
  const y = Math.max(0, PLANE.y - 1 - fall);
  return { pos: [x, y, z] as V3, open: smooth(0.6, 1.4, dt), swing: Math.sin(dt * 1.7 + i) * 0.12 * smooth(0.6, 1.4, dt), color: d.col };
};

export const BaseSet: React.FC<{ t0: number; soldiersInTrench?: boolean }> = ({ t0, soldiersInTrench }) => {
  const frame = useCurrentFrame();
  const t = t0 + frame / 30;
  const scatter = useMemo(() => {
    const r = rng(77);
    const out: { kind: "tent" | "dug"; p: V3; ry: number }[] = [];
    let n = 0;
    while (out.length < 70 && n < 2000) {
      n++;
      const x = (r() - 0.5) * 700, z = -650 + r() * 800;
      if (Math.abs(x) < 30) continue;
      if (Math.hypot(x - 50, z + 20) < 90) continue; // keep the hero area clear
      out.push({ kind: r() < 0.5 ? "tent" : "dug", p: [x, baseGround(x, z), z], ry: r() * Math.PI });
    }
    return out;
  }, []);
  const psp = useMemo(() => pspTex([4, 140]), []);
  return (
    <group>
      <HeightMesh fn={baseGround} color={baseColor} size={[1500, 1500]} center={[0, -200]} segs={[90, 90]} />
      {/* the surrounding basin and hills, at 1 valley unit = 40 m, airstrip centre at the origin */}
      <Valley scale={40} pos={[60, -3, 130]} base={false} opts={{ floorNoise: 0 }} mist={[]} trees={4000} segs={150} />
      {/* airstrip: pierced steel planking */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -250]} receiveShadow>
        <planeGeometry args={[30, 1100]} />
        <meshStandardMaterial map={psp} roughness={0.9} />
      </mesh>
      <Wire a={[22, -220]} b={[22, 60]} />
      <Wire a={[-22, -220]} b={[-22, 60]} />
      {/* hero area, east of the strip */}
      <Dugout pos={[40, 0, 20]} rotY={0.2} seed={3} />
      <Dugout pos={[58, 0, -28]} rotY={-0.3} w={5} seed={5} />
      <Tent pos={[72, 0, 38]} rotY={0.1} />
      <Tent pos={[82, 0, 8]} rotY={0.4} s={0.9} />
      <Tent pos={[68, 0, -6]} rotY={-0.2} s={1.1} color="#6B6A4C" />
      <group position={[34, 0, -58]}>
        <Sandbags path={ring(0, 0, 4.2, 14, 2)} courses={4} seed={11} />
        <Howitzer pos={[0, 0, 0]} rotY={-2.2} elev={0.25} />
      </group>
      {/* trench line with parapets on both sides */}
      <Sandbags path={[[25, -88], [45, -84], [62, -93], [88, -80]]} courses={3} seed={21} />
      <Sandbags path={[[25, -90.8], [45, -86.8], [62, -95.8], [88, -82.8]]} courses={2} seed={22} />
      <mesh position={[56, 0.04, -88]} rotation={[-Math.PI / 2, 0, -0.1]}>
        <planeGeometry args={[64, 1.8]} />
        <meshStandardMaterial color="#4A3E2E" roughness={1} />
      </mesh>
      {[[46, 0, 24], [47, 0, 25.2], [45.6, 0, 26]].map((p, i) => (
        <Drum key={i} pos={p as V3} tip={i === 2} />
      ))}
      <Crate pos={[36, 0, 28]} rotY={0.3} />
      <Crate pos={[37.2, 0, 29.4]} rotY={-0.2} s={0.9} />
      {/* soldiers by the dugout (shot 2) */}
      <Soldier pos={[44, 0, 30]} rotY={2.6} look={0.55} seed={1} />
      <Soldier pos={[41.5, 0, 31.5]} rotY={2.9} look={0.5} arm={0.5} seed={2} />
      <Soldier pos={[38, 0, 26]} rotY={-2.4} look={0.2} crouch={0.6} seed={3} />
      {soldiersInTrench ? (
        <>
          <Soldier pos={[42.5, -0.05, -86.6]} rotY={2.3} look={0.85} seed={4} />
          <Soldier pos={[45, -0.05, -87.4]} rotY={2.9} look={0.7} arm={1.6} seed={5} />
        </>
      ) : null}
      {scatter.map((s, i) => (s.kind === "tent" ? <Tent key={i} pos={s.p} rotY={s.ry} s={0.9} /> : <Dugout key={i} pos={s.p} rotY={s.ry} seed={i + 30} />))}
      {/* the drop */}
      <C47 pos={[PLANE.x0 + PLANE.v * t, PLANE.y, PLANE.z]} bank={0.03} prop={t * 40} />
      {DROPS.map((_, i) => {
        const c = chuteAt(i, t);
        return c ? <Parachute key={i} pos={c.pos} open={c.open} swing={c.swing} color={c.color} /> : null;
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Artillery casemates dug into the eastern hills, looking down on the basin (which lies to +z).
const GUN_Y = 0.8;
export const hillH = (x: number, z: number) => {
  let y = 6 - 101 * smooth(-30, 170, z + Math.sin(x * 0.02) * 15) + (fbm(x * 0.04, z * 0.04, 2) - 0.5) * 6;
  y += (fbm(x * 0.15, z * 0.15, 8) - 0.5) * 1.2;
  // flatten the gun positions
  for (const [gx, gz] of [[0, 0], [-24, 9]]) {
    const k = 1 - smooth(5, 12, Math.hypot(x - gx, z - gz));
    y = y * (1 - k) + (GUN_Y + (gx === 0 ? 0 : -1.2)) * k;
  }
  return y;
};
const hillColor = (x: number, z: number, y: number, slope: number, r: () => number) => {
  const g = new THREE.Color(r() < 0.5 ? "#5F6B48" : "#6C7550");
  const dirt = new THREE.Color("#8A7352");
  const k = Math.max(1 - smooth(3, 9, Math.hypot(x, z)), 1 - smooth(3, 9, Math.hypot(x + 24, z - 9)));
  return g.lerp(dirt, Math.min(1, k * 0.8 + slope * 0.3)).multiplyScalar(0.9 + r() * 0.15);
};

const Casemate: React.FC<{ pos: V3; rotY?: number; fire: number; frame: number; seed?: number; crew?: boolean }> = ({ pos, rotY = 0, fire, frame, seed = 1, crew = true }) => {
  const df = frame - fire;
  const recoil = df < 0 ? 0 : df < 2 ? df / 2 : Math.exp(-(df - 2) / 12);
  const flash = df < 0 ? 0 : Math.exp(-df / 1.6);
  const r = rng(seed);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Howitzer pos={[0, 0, 1.6]} rotY={-Math.PI / 2} elev={0.1} recoil={recoil} />
      {/* log walls */}
      {[-2.4, 2.4].map((x) => (
        <group key={x}>
          {[0, 1, 2, 3].map((k) => (
            <Cyl key={k} r={0.18} h={5} pos={[x, 0.2 + k * 0.36, -1]} rot={[Math.PI / 2, 0, 0]} color={C.wood} />
          ))}
        </group>
      ))}
      {/* roof logs, earth, camouflage */}
      {Array.from({ length: 15 }).map((_, i) => (
        <Cyl key={i} r={0.17} h={5.6} pos={[0, 1.7, -3.3 + i * 0.34]} rot={[0, 0, Math.PI / 2]} color={C.wood} />
      ))}
      <mesh position={[0, 1.9, -1]} scale={[3.2, 0.75, 3.0]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#6F6446" flatShading roughness={1} />
      </mesh>
      {Array.from({ length: 9 }).map((_, i) => (
        <Bush key={i} pos={[(r() - 0.5) * 5.5, 2.2 + r() * 0.3, -1 + (r() - 0.5) * 4.5]} s={0.55 + r() * 0.4} seed={seed * 10 + i} />
      ))}
      <Bush pos={[-2.8, 0, 1.8]} s={1.2} seed={seed * 20} />
      {/* sandbags framing the embrasure */}
      <Sandbags path={[[-2.6, 1.7], [-0.9, 1.7]]} courses={4} seed={seed + 3} />
      <Sandbags path={[[0.9, 1.7], [2.6, 1.7]]} courses={4} seed={seed + 4} />
      {crew ? (
        <>
          <Soldier pos={[1.2, 0, -4.6]} rotY={0.2} kit="pavn" crouch={0.3} seed={seed + 8} />
          <Soldier pos={[-1.3, 0, -5.4]} rotY={-0.3} kit="pavn" arm={0.9} seed={seed + 9} />
        </>
      ) : null}
      <Flash pos={[0, 1.35, 5.0]} k={flash} />
      <SmokeBurst origin={[0, 1.2, 5.1]} dir={[0, 0.2, 1]} t={df / 30} seed={seed + 30} />
      <SmokeBurst origin={[0, 0.2, 3.5]} dir={[0, 0.35, 0.5]} t={df / 30} n={14} seed={seed + 40} color="#B8A27C" scale={0.8} />
    </group>
  );
};

export const GUN_FIRES = [52, 122];

export const GunSet: React.FC = () => {
  const frame = useCurrentFrame();
  const trees = useMemo(() => {
    const r = rng(5);
    const pts: { x: number; y: number; z: number; s: number }[] = [];
    while (pts.length < 900) {
      const x = (r() - 0.5) * 300, z = -100 + r() * 300;
      if (Math.hypot(x, z) < 14 || Math.hypot(x + 24, z - 9) < 13) continue;
      if (fbm(x * 0.05, z * 0.05, 9) < 0.45) continue;
      if (z > 4 && Math.abs(x) < 70 && r() < 0.85) continue; // keep the view down the slope open
      pts.push({ x, y: hillH(x, z) - 0.2, z, s: 4 + r() * 5 });
    }
    return pts;
  }, []);
  return (
    <group>
      <HeightMesh fn={hillH} color={hillColor} size={[320, 520]} center={[0, 160]} segs={[80, 130]} />
      <Trees points={trees} />
      {/* the basin below and beyond (1 valley unit = 30 m), seen from its eastern rim */}
      <Valley scale={30} pos={[0, -97, 560]} rotY={Math.PI / 2} opts={{ openEast: 4 }} mist={[0.8, 1.7]} mistOpacity={0.4} trees={3000} />
      <Casemate pos={[0, GUN_Y, 0]} fire={GUN_FIRES[0]} frame={frame} seed={1} />
      <Casemate pos={[-24, GUN_Y - 1.2, 9]} rotY={0.15} fire={GUN_FIRES[1]} frame={frame} seed={2} crew={false} />
      {/* communication trench behind the guns */}
      <Sandbags path={[[-4, -7], [-12, -6], [-20, 0], [-26, 3]]} courses={2} y={GUN_Y - 0.3} seed={50} color="#8E7D58" />
      <Box size={[0.5, 0.5, 0.5]} pos={[2.6, GUN_Y + 0.25, -5.5]} color="#5A5038" />
      <Box size={[0.5, 0.5, 0.5]} pos={[3.1, GUN_Y + 0.25, -4.9]} color="#5A5038" />
    </group>
  );
};

export const valleyAbove = (x: number, z: number, dy: number) => valleyH(x, z) + dy;
