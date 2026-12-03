// SA-2 (S-75 Dvina) surface-to-air missile system for b02 (Hà Nội, December 1972): procedural models and launch effects.
// Our own design from published dimensions (visual-spec.md section SA-2 when it lands); no downloaded meshes.
// Units are metres. Missile convention (flight.ts): nose along +Z, up +Y; V750's origin is the booster/sustainer joint
// (≈ centre of gravity of the full stack). Every effect is deterministic from the time passed in (any frame renders alone).
// No people: the crews are not shown (no uniforms sourced yet). No casualties, no wreckage.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree, useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LAYER_FX, V3 } from "../Stage";
import { SpriteCloud, Particle, SpriteLightContext } from "../sprites";
import { FlakBurst } from "../fx";
import { rng, fbm, shade } from "../tex";
import { TexSet, useTexSet } from "../assets";
import { InstancedGlb } from "../dem";
import { useQuality } from "../quality";
import { AAAGun, aaaStreaks, Streaks } from "./sky";
import { Trooper } from "../troops";
import { Cord } from "../kit";

// ---------------------------------------------------------------------------------------------
// Spec: colours, dimensions, timings (keep in step with episodes/b02-hanoi-1972/visual-spec.md)

export const SAM_SPEC = {
  color: {
    missile: "#C9CCC6", // light grey body (visual-spec 4.1: colour unverified, safe option)
    booster: "#AEB1A6",
    missileDark: "#3B3D39", // rings, nozzles, raceways
    launcher: "#4D5537", // olive drab
    launcherDark: "#2F3428",
    steel: "#5A5C58",
    radar: "#52603F",
    antenna: "#7E8676",
    van: "#56603F",
    canvas: "#6B6748",
    tyre: "#1F1E1C",
    net: "#4C5732",
    netDry: "#7B6E48",
    earth: "#7A6548",
    clearing: "#6E6450",
    road: "#9C8768",
    boosterFlame: "#FFC37A",
    sustainerFlame: "#FFE4AE",
    flameCore: "#FFF6E2",
    dust: "#7C705F",
    boostSmoke: "#BDB8AE",
    trail: "#E6E2D8",
    burstSmoke: "#2C2824",
    burstFlash: "#FFE8BC",
    spark: "#FFC274",
    cityGlow: "#C9874A",
  },
  dims: {
    length: 10.7, // nose tip to booster nozzle (published ≈ 10.6 m)
    noseZ: 7.6,
    sustainerR: 0.25, // Ø 0.50 m
    boosterR: 0.327, // Ø 0.654 m
    boosterEnd: -3.0,
    wingSpan: 1.7,
    boosterFinSpan: 2.6,
    siteRadius: 75, // launcher ring around the radar
  },
  timing: {
    boost: 4.2, // booster burn (spec 4.1: ~4–5 s), then separation
    sustainerBurn: 20, // sustainer burn (spec 4.1: ~20–22 s), then it coasts unpowered
    sustainerLight: 0.25, // gap before the sustainer lights (visible gap in the trail)
    boostAccel: 110, // m/s²
    sustainAccel: 55,
    maxSpeed: 1050, // m/s
    rail: 5.6, // m of rail travel before the missile is free
  },
};
const C = SAM_SPEC.color;

// ---------------------------------------------------------------------------------------------
// Small helpers

const canvasCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat: [number, number] = [1, 1], srgb = true) => {
  const k = key + repeat.join("x");
  const hit = canvasCache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  let seed = 7;
  for (const ch of key) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  canvasCache.set(k, t);
  return t;
};

/** Painted-metal grime: light base with streaks and speckles (multiplied into the material colour). */
const grimeTex = (base = "#E8E8E4") =>
  canvasTex("grime" + base, 512, 512, (g, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const k = r();
      g.fillStyle = k < 0.5 ? `rgba(60,58,50,${0.05 * r()})` : `rgba(255,255,250,${0.06 * r()})`;
      g.fillRect(r() * 512, r() * 512, 2 + r() * 30, 1 + r() * 4);
    }
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(70,64,52,${0.04 + r() * 0.07})`;
      g.lineWidth = 1 + r() * 4;
      const x = r() * 512;
      g.beginPath();
      g.moveTo(x, r() * 200);
      g.lineTo(x + (r() - 0.5) * 12, 250 + r() * 260);
      g.stroke();
    }
  });

/** Vertical ribs of a corrugated van wall. */
const ribTex = () =>
  canvasTex("ribs", 256, 256, (g, r) => {
    g.fillStyle = "#E4E4DC";
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      const grd = g.createLinearGradient(x, 0, x + 16, 0);
      grd.addColorStop(0, "rgba(255,255,255,0.25)");
      grd.addColorStop(0.5, "rgba(40,40,30,0.18)");
      grd.addColorStop(1, "rgba(255,255,255,0.25)");
      g.fillStyle = grd;
      g.fillRect(x, 0, 16, 256);
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(60,50,40,${0.06 * r()})`;
      g.fillRect(r() * 256, r() * 256, 1 + r() * 8, 2 + r() * 20);
    }
  }, [3, 1]);

const paintMat = (color: string, o: { rough?: number; metal?: number; map?: THREE.Texture; side?: THREE.Side } = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0.15, map: o.map ?? grimeTex(), side: o.side ?? THREE.FrontSide });

/** Lathe around the Z axis: pts = [radius, z], listed from the tail (low z) to the nose. */
const latheZ = (pts: [number, number][], seg = 40) => {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-4), z)), seg);
  g.rotateX(Math.PI / 2);
  return g;
};

/** One fin: root chord along +Z (trailing edge at z=0), standing out along +Y from radius r0. Extruded, bevelled. */
const finGeo = (root: number, tip: number, span: number, sweep: number, th: number, r0: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(root, 0);
  s.lineTo(root - sweep, span);
  s.lineTo(root - sweep - tip, span);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * 0.45, bevelSize: th * 0.45, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, r0, -th / 2);
  g.rotateY(-Math.PI / 2); // shape x -> +Z, extrude axis -> -X
  return g;
};
/** Four copies of a geometry around Z (X configuration by default). */
const cross4 = (g: THREE.BufferGeometry, z: number, phase = Math.PI / 4) =>
  mergeGeometries([0, 1, 2, 3].map((k) => g.clone().rotateZ(phase + (k * Math.PI) / 2).translate(0, 0, z)))!;

const toNonIndexed = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const merge = (gs: THREE.BufferGeometry[]) => {
  const clean = gs.map((g) => {
    const n = toNonIndexed(g);
    for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") n.deleteAttribute(k);
    if (!n.attributes.uv) n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  return mergeGeometries(clean)!;
};
const boxG = (w: number, h: number, d: number, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
  return g.translate(p[0], p[1], p[2]);
};
const cylG = (r: number, h: number, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], seg = 16, r2?: number) => {
  const g = new THREE.CylinderGeometry(r2 ?? r, r, h, seg);
  g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
  return g.translate(p[0], p[1], p[2]);
};
/** Cylinder between two points. */
const rodG = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 10) => {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
};

/** Quaternion that turns +Z to `dir` keeping +Y as close to world up as possible. */
export const quatFromDir = (dir: THREE.Vector3, roll = 0) => {
  const up = Math.abs(dir.y) > 0.999 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), dir.clone().negate(), up);
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  return q;
};

// ---------------------------------------------------------------------------------------------
// V-750 missile

type MissileGeo = { body: THREE.BufferGeometry; boost: THREE.BufferGeometry; dark: THREE.BufferGeometry; boostDark: THREE.BufferGeometry; fins: THREE.BufferGeometry; boostFins: THREE.BufferGeometry };
let missileGeoCache: MissileGeo | null = null;
const missileGeo = (): MissileGeo => {
  if (missileGeoCache) return missileGeoCache;
  const R = SAM_SPEC.dims.sustainerR, RB = SAM_SPEC.dims.boosterR, NZ = SAM_SPEC.dims.noseZ;
  // sustainer: boat-tail, long cylinder, tangent ogive nose
  const prof: [number, number][] = [[0.2, 0.06], [0.235, 0.18], [R, 0.4]];
  const ogL = 1.9;
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, z = NZ - ogL + u * ogL;
    // tangent ogive radius
    const rho = (R * R + ogL * ogL) / (2 * R);
    const x = ogL * (1 - u);
    prof.push([Math.sqrt(Math.max(0, rho * rho - (ogL - x) * (ogL - x))) - (rho - R), z]);
  }
  prof[3][1] = NZ - ogL; // start of the ogive
  prof.push([0, NZ]);
  const sustainer = latheZ(prof, 48);
  // sustainer nozzle (shows after separation)
  const sNoz = latheZ([[0.13, -0.12], [0.16, 0.0], [0.19, 0.08]], 24);
  // fuze probe and nose antennas
  const probe = cylG(0.018, 0.35, [0, 0, NZ + 0.1], [Math.PI / 2, 0, 0], 8);
  const noseAnt = [0, 1, 2, 3].map((k) => {
    const a = (k * Math.PI) / 2;
    return cylG(0.012, 0.16, [Math.cos(a) * (R * 0.62 + 0.06), Math.sin(a) * (R * 0.62 + 0.06), NZ - 1.25], [0, 0, a - Math.PI / 2], 6);
  });
  // panel joints: thin dark rings at stations
  const rings = [0.42, 1.55, 3.7, 4.6, 5.45, NZ - 1.9].map((z) => {
    const t = new THREE.TorusGeometry(R + 0.004, 0.009, 6, 48);
    return t.translate(0, 0, z);
  });
  // cable raceways top and bottom (between the X-fins)
  const race = [0, Math.PI].map((a) => boxG(0.07, 0.05, 4.6, [0, 0, 0]).translate(0, R + 0.02, 2.95).rotateZ(a));
  // fairing boxes for the command receiver antennas near the wing roots
  const fair = [Math.PI / 2, -Math.PI / 2].map((a) => boxG(0.09, 0.06, 0.55, [0, R + 0.025, 4.2]).rotateZ(a));
  // canards (small, near the nose), main wings, rear control fins
  const canard = cross4(finGeo(0.42, 0.12, 0.22, 0.26, 0.018, R - 0.01), NZ - 2.35);
  const wing = cross4(finGeo(2.05, 0.42, 0.6, 1.45, 0.035, R - 0.01), 1.6);
  const ctrl = cross4(finGeo(0.78, 0.42, 0.42, 0.22, 0.03, R - 0.01), 0.42);
  // hinge pins for the control fins
  const hinge = [0, 1, 2, 3].map((k) => {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    return cylG(0.025, 0.06, [Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.85], [0, 0, a - Math.PI / 2], 8);
  });
  // booster with its interstage (goes with the booster at separation)
  const booster = latheZ([[0.24, SAM_SPEC.dims.boosterEnd + 0.02], [RB, SAM_SPEC.dims.boosterEnd + 0.12], [RB, -0.55], [0.3, -0.42], [0.27, -0.3], [R + 0.005, -0.02]], 48);
  const bNoz = latheZ([[0.3, SAM_SPEC.dims.boosterEnd - 0.18], [0.24, SAM_SPEC.dims.boosterEnd - 0.05], [0.2, SAM_SPEC.dims.boosterEnd + 0.04]], 32);
  bNoz.computeVertexNormals();
  const bRings = [-0.58, -1.3, -2.1, SAM_SPEC.dims.boosterEnd + 0.14].map((z) => new THREE.TorusGeometry(RB + 0.004, 0.011, 6, 48).translate(0, 0, z));
  // interstage struts (visible lattice)
  const struts = Array.from({ length: 8 }).map((_, k) => {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    return rodG(new THREE.Vector3(Math.cos(a) * 0.305, Math.sin(a) * 0.305, -0.43), new THREE.Vector3(Math.cos(a + 0.35) * (R + 0.015), Math.sin(a + 0.35) * (R + 0.015), -0.03), 0.014, 6);
  });
  const bFins = cross4(finGeo(1.45, 0.72, 0.98, 0.55, 0.045, RB - 0.01), SAM_SPEC.dims.boosterEnd + 0.12);
  // fin root fillets on the booster
  const bFillet = cross4(boxG(0.09, 0.05, 1.45, [0, RB + 0.01, 0.72]), SAM_SPEC.dims.boosterEnd + 0.12);
  missileGeoCache = {
    body: merge([sustainer, ...fair]),
    dark: merge([sNoz, probe, ...noseAnt, ...rings, ...race, ...hinge]),
    fins: merge([canard, wing, ctrl]),
    boost: merge([booster, bFillet]),
    boostDark: merge([bNoz, ...bRings, ...struts]),
    boostFins: bFins,
  };
  return missileGeoCache;
};

const useMissileMats = () =>
  useMemo(
    () => ({
      body: paintMat(C.missile, { rough: 0.5, metal: 0.25 }),
      booster: paintMat(C.booster, { rough: 0.55, metal: 0.2 }),
      dark: paintMat(C.missileDark, { rough: 0.8, metal: 0.3, side: THREE.DoubleSide }),
    }),
    [],
  );

/** V-750 missile. `stage`: "full" (booster attached), "sustainer" (after separation), "booster" (the spent booster alone). */
export const V750: React.FC<{ stage?: "full" | "sustainer" | "booster"; position?: V3 | THREE.Vector3; quaternion?: THREE.Quaternion; shadow?: boolean }> = ({
  stage = "full",
  position = [0, 0, 0],
  quaternion,
  shadow = true,
}) => {
  const g = missileGeo();
  const m = useMissileMats();
  const sus = stage !== "booster", boo = stage !== "sustainer";
  const pos = position instanceof THREE.Vector3 ? position : new THREE.Vector3(...position);
  return (
    <group position={pos} quaternion={quaternion}>
      {sus ? (
        <>
          <mesh geometry={g.body} material={m.body} castShadow={shadow} receiveShadow />
          <mesh geometry={g.fins} material={m.body} castShadow={shadow} />
          <mesh geometry={g.dark} material={m.dark} castShadow={shadow} />
        </>
      ) : null}
      {boo ? (
        <>
          <mesh geometry={g.boost} material={m.booster} castShadow={shadow} receiveShadow />
          <mesh geometry={g.boostFins} material={m.booster} castShadow={shadow} />
          <mesh geometry={g.boostDark} material={m.dark} castShadow={shadow} />
        </>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// SM-63 launcher (single rail on a turntable, cruciform base with levelling jacks)

const PIVOT = new THREE.Vector3(0, 2.55, -0.9); // elevation axis, in the turntable frame
const MISSILE_ON_BEAM = new THREE.Vector3(0, 0.72, 0.85); // missile joint, in the beam frame

/** Where the missile sits on a launcher: joint position and nose direction (world). */
export const samRailPose = (pos: V3, az: number, elev: number) => {
  const qAz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), az);
  const qEl = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -elev);
  const local = MISSILE_ON_BEAM.clone().applyQuaternion(qEl).add(PIVOT).applyQuaternion(qAz);
  const p = new THREE.Vector3(...pos).add(local);
  const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(qEl).applyQuaternion(qAz);
  return { pos: p, dir, quat: quatFromDir(dir) };
};

type LauncherGeo = { base: THREE.BufferGeometry; baseDark: THREE.BufferGeometry; turret: THREE.BufferGeometry; turretDark: THREE.BufferGeometry; beam: THREE.BufferGeometry; beamDark: THREE.BufferGeometry };
let launcherGeoCache: LauncherGeo | null = null;
const launcherGeo = (): LauncherGeo => {
  if (launcherGeoCache) return launcherGeoCache;
  const base: THREE.BufferGeometry[] = [], baseDark: THREE.BufferGeometry[] = [];
  // cruciform base: two box girders, tapered ends, jack legs with pads
  base.push(boxG(7.4, 0.42, 0.52, [0, 0.62, 0]), boxG(0.52, 0.42, 7.4, [0, 0.62, 0]));
  base.push(boxG(1.6, 0.3, 1.6, [0, 0.62, 0], [0, Math.PI / 4, 0]));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const x = Math.sin(a) * 3.55, z = Math.cos(a) * 3.55;
    baseDark.push(cylG(0.1, 0.75, [x, 0.38, z], [0, 0, 0], 10), cylG(0.36, 0.07, [x, 0.035, z], [0, 0, 0], 18), cylG(0.15, 0.35, [x, 0.72, z], [0, 0, 0], 10));
    // diagonal braces
    base.push(boxG(0.12, 0.12, 2.0, [Math.sin(a + Math.PI / 4) * 1.25, 0.62, Math.cos(a + Math.PI / 4) * 1.25], [0, a + Math.PI / 4, 0]));
  }
  // turntable ring
  base.push(cylG(1.32, 0.32, [0, 0.98, 0], [0, 0, 0], 40));
  baseDark.push(new THREE.TorusGeometry(1.34, 0.035, 6, 48).rotateX(Math.PI / 2).translate(0, 1.13, 0));
  // stowed transport axle stubs and the cable junction box
  baseDark.push(boxG(0.5, 0.45, 0.35, [1.05, 1.0, 1.05]), cylG(0.06, 0.9, [1.05, 0.6, 1.5], [Math.PI / 2.4, 0, 0], 8));
  // rotating part (turret): deck, two side brackets, cross tube, deflector plate behind
  const turret: THREE.BufferGeometry[] = [], turretDark: THREE.BufferGeometry[] = [];
  turret.push(cylG(1.18, 0.22, [0, 1.25, 0], [0, 0, 0], 40));
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape();
    s.moveTo(-1.5, 0);
    s.lineTo(1.25, 0);
    s.lineTo(0.2, 1.05);
    s.quadraticCurveTo(-0.55, 1.5, -1.25, 1.05);
    s.closePath();
    const plate = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
    plate.rotateY(-Math.PI / 2); // shape x -> +Z
    plate.translate(sx * 0.62 + 0.05, 1.33, -0.25);
    turret.push(plate);
    turretDark.push(cylG(0.2, 0.16, [sx * 0.62, PIVOT.y, PIVOT.z], [0, 0, Math.PI / 2], 20));
  }
  turretDark.push(cylG(0.09, 1.5, [0, PIVOT.y, PIVOT.z], [0, 0, Math.PI / 2], 14));
  turret.push(boxG(1.3, 0.3, 0.4, [0, 1.55, 0.6]));
  // blast deflector: sloped plate on two arms behind the turntable
  turret.push(boxG(2.4, 0.07, 1.9, [0, 1.1, -2.35], [-0.65, 0, 0]));
  turretDark.push(rodG(new THREE.Vector3(-0.9, 1.3, -1.1), new THREE.Vector3(-0.9, 1.15, -2.0), 0.05), rodG(new THREE.Vector3(0.9, 1.3, -1.1), new THREE.Vector3(0.9, 1.15, -2.0), 0.05));
  // operator's step and hand rail
  turretDark.push(boxG(0.5, 0.04, 0.3, [0.95, 1.45, 0.95]), rodG(new THREE.Vector3(1.1, 1.45, 1.05), new THREE.Vector3(1.1, 2.2, 0.85), 0.02, 6));
  // launch beam (in the beam frame: pivot at origin, beam along +Z)
  const beam: THREE.BufferGeometry[] = [], beamDark: THREE.BufferGeometry[] = [];
  const z0 = -1.9, z1 = 6.4, L = z1 - z0, zc = (z0 + z1) / 2;
  beam.push(boxG(0.44, 0.06, L, [0, 0.33, zc]), boxG(0.09, 0.5, L, [0, 0.06, zc]), boxG(0.38, 0.06, L - 0.6, [0, -0.2, zc - 0.3]));
  // stiffeners along the web
  for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.7) beam.push(boxG(0.36, 0.48, 0.04, [0, 0.07, z]));
  // guide rails and missile shoes saddles
  beamDark.push(boxG(0.05, 0.05, L - 0.2, [-0.12, 0.385, zc]), boxG(0.05, 0.05, L - 0.2, [0.12, 0.385, zc]));
  beamDark.push(boxG(0.36, 0.12, 0.22, [0, 0.44, MISSILE_ON_BEAM.z - 2.4]), boxG(0.3, 0.12, 0.22, [0, 0.44, MISSILE_ON_BEAM.z + 1.4]));
  // pivot lugs
  beam.push(boxG(1.1, 0.35, 0.5, [0, -0.05, 0]));
  // umbilical arm (cable to the missile)
  beamDark.push(rodG(new THREE.Vector3(0.25, 0.1, 0.4), new THREE.Vector3(0.32, 0.55, 1.4), 0.03, 6));
  launcherGeoCache = { base: merge(base), baseDark: merge(baseDark), turret: merge(turret), turretDark: merge(turretDark), beam: merge(beam), beamDark: merge(beamDark) };
  return launcherGeoCache;
};

/** SM-63 launcher. `az` (rad, 0 = +Z) turns the turret, `elev` (rad) raises the beam. `loaded` puts a V-750 on the rail. */
export const SM63Launcher: React.FC<{ pos: V3; az?: number; elev?: number; loaded?: boolean }> = ({ pos, az = 0, elev = 0.5, loaded = true }) => {
  const g = launcherGeo();
  const mats = useMemo(() => ({ paint: paintMat(C.launcher, { rough: 0.75 }), dark: paintMat(C.launcherDark, { rough: 0.85, metal: 0.3 }), steel: paintMat(C.steel, { rough: 0.45, metal: 0.6 }) }), []);
  // elevation ram: from the turntable front to the beam underside
  const ram = useMemo(() => {
    const a = new THREE.Vector3(0, 1.45, 1.05);
    const b = new THREE.Vector3(0, -0.22, 1.7).applyAxisAngle(new THREE.Vector3(1, 0, 0), -elev).add(PIVOT);
    const mid = a.clone().lerp(b, 0.55);
    return { outer: rodG(a, mid, 0.12, 14), inner: rodG(mid.clone().lerp(a, 0.05), b, 0.07, 12) };
  }, [elev]);
  return (
    <group position={pos}>
      <mesh geometry={g.base} material={mats.paint} castShadow receiveShadow />
      <mesh geometry={g.baseDark} material={mats.dark} castShadow receiveShadow />
      <group rotation={[0, az, 0]}>
        <mesh geometry={g.turret} material={mats.paint} castShadow receiveShadow />
        <mesh geometry={g.turretDark} material={mats.dark} castShadow />
        <mesh geometry={ram.outer} material={mats.dark} castShadow />
        <mesh geometry={ram.inner} material={mats.steel} castShadow />
        <group position={PIVOT} rotation={[-elev, 0, 0]}>
          <mesh geometry={g.beam} material={mats.paint} castShadow receiveShadow />
          <mesh geometry={g.beamDark} material={mats.dark} castShadow />
          {loaded ? <V750 position={MISSILE_ON_BEAM} /> : null}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Fan Song (SNR-75) guidance radar: antenna post on a trailer, two trough scanners, two dishes

/** Parabolic trough: aperture `a` wide, `d` deep, `len` long. Opening faces +Z, length along X (or Y if vertical). */
const troughGeo = (a: number, d: number, len: number, vertical: boolean) => {
  const k = d / ((a / 2) * (a / 2)), th = 0.045, N = 18;
  const s = new THREE.Shape();
  for (let i = 0; i <= N; i++) {
    const x = -a / 2 + (i / N) * a;
    if (i === 0) s.moveTo(x, k * x * x);
    else s.lineTo(x, k * x * x);
  }
  for (let i = N; i >= 0; i--) {
    const x = -a / 2 + (i / N) * a;
    s.lineTo(x, k * x * x - th);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, -d * 0.5, -len / 2);
  const m = new THREE.Matrix4();
  if (vertical) m.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
  else m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  g.applyMatrix4(m);
  return g;
};
const dishGeo = (R: number, f: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const r = (i / 12) * R;
    pts.push(new THREE.Vector2(Math.max(1e-4, r), (r * r) / (4 * f)));
  }
  const g = new THREE.LatheGeometry(pts, 36);
  g.rotateX(Math.PI / 2); // opening +Z
  return g;
};

/** SNR-75 "Fan Song" antenna trailer. `scan` turns the antenna head (rad), `tilt` raises the scanners. */
export const FanSong: React.FC<{ pos: V3; rotY?: number; scan?: number; tilt?: number }> = ({ pos, rotY = 0, scan = 0, tilt = 0.25 }) => {
  const mats = useMemo(
    () => ({
      paint: paintMat(C.radar, { rough: 0.75 }),
      ribs: paintMat(C.radar, { rough: 0.8, map: ribTex() }),
      dark: paintMat(C.launcherDark, { rough: 0.85, metal: 0.3 }),
      ant: paintMat(C.antenna, { rough: 0.55, metal: 0.4, side: THREE.DoubleSide }),
      tyre: new THREE.MeshStandardMaterial({ color: C.tyre, roughness: 0.95 }),
    }),
    [],
  );
  const G = useMemo(() => {
    const cab: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], tyres: THREE.BufferGeometry[] = [];
    cab.push(boxG(2.5, 2.15, 6.2, [0, 2.3, 0]));
    dark.push(boxG(2.3, 0.28, 6.6, [0, 1.08, 0]), boxG(0.25, 0.15, 2.2, [0, 1.0, 4.3])); // chassis and drawbar
    for (const z of [-1.9, -0.7]) for (const sx of [-1, 1]) {
      tyres.push(cylG(0.52, 0.32, [sx * 1.05, 0.52, z], [0, 0, Math.PI / 2], 24));
      dark.push(cylG(0.26, 0.34, [sx * 1.05, 0.52, z], [0, 0, Math.PI / 2], 12));
    }
    for (const [x, z] of [[-1.2, 2.7], [1.2, 2.7], [-1.2, -2.8], [1.2, -2.8]]) dark.push(cylG(0.08, 1.0, [x, 0.5, z], [0, 0, 0], 8), cylG(0.22, 0.05, [x, 0.03, z], [0, 0, 0], 12));
    // door, vents, steps
    dark.push(boxG(0.04, 1.7, 0.85, [1.26, 2.15, 1.6]), boxG(0.04, 0.4, 0.9, [-1.26, 3.0, -1.2]), boxG(0.04, 0.4, 0.9, [-1.26, 3.0, 0.4]), boxG(0.7, 0.05, 0.4, [1.5, 1.2, 1.6]));
    // pedestal on the roof
    cab.push(cylG(0.75, 0.45, [0, 3.6, -0.6], [0, 0, 0], 32));
    // head (rotating): rounded equipment cabin; the antenna group hangs in front of it
    const head: THREE.BufferGeometry[] = [], headDark: THREE.BufferGeometry[] = [], ant: THREE.BufferGeometry[] = [];
    head.push(new RoundedBoxGeometry(2.1, 1.5, 1.8, 3, 0.2).translate(0, 0.8, 0), new RoundedBoxGeometry(1.1, 0.45, 0.9, 2, 0.12).translate(0, 1.7, -0.35));
    headDark.push(cylG(0.62, 0.14, [0, 0.07, 0], [0, 0, 0], 32), new THREE.TorusGeometry(0.64, 0.04, 6, 32).rotateX(Math.PI / 2).translate(0, 0.14, 0));
    // louvres and a hatch on the cabin
    for (let i = 0; i < 5; i++) headDark.push(boxG(0.03, 0.05, 0.9, [-1.07, 0.5 + i * 0.12, -0.2]));
    headDark.push(boxG(0.7, 0.9, 0.03, [0.3, 0.8, -0.92]));
    // antenna group (tilted frame in front): horizontal trough across the top, vertical trough at the side,
    // two dishes below the horizontal trough
    const scan: THREE.BufferGeometry[] = [], scanDark: THREE.BufferGeometry[] = [];
    const HY = 1.15, VX = 2.35;
    scan.push(troughGeo(1.2, 0.5, 6.2, false).translate(-0.4, HY, 0.2));
    scan.push(troughGeo(1.15, 0.48, 3.3, true).translate(VX, -0.35, 0.2));
    for (const sx of [-1, 1]) scanDark.push(boxG(0.05, 1.22, 0.62, [-0.4 + sx * 3.1, HY, 0.08])); // end caps
    scanDark.push(boxG(1.18, 0.05, 0.6, [VX, -0.35 + 1.65, 0.08]), boxG(1.18, 0.05, 0.6, [VX, -0.35 - 1.65, 0.08]));
    // ribs on the backs
    for (let x = -3.2; x <= 2.4; x += 0.62) scanDark.push(boxG(0.05, 1.25, 0.08, [x, HY, -0.32]));
    for (let y = -1.9; y <= 1.3; y += 0.55) scanDark.push(boxG(1.2, 0.05, 0.08, [VX, y, -0.32]));
    scanDark.push(boxG(6.3, 0.1, 0.1, [-0.4, HY, -0.4]), boxG(0.1, 3.4, 0.1, [VX, -0.35, -0.4]));
    // feed waveguides along the focal lines, on struts
    scanDark.push(boxG(6.0, 0.07, 0.07, [-0.4, HY, 0.68]), boxG(0.07, 3.1, 0.07, [VX, -0.35, 0.66]));
    for (const x of [-3.0, -0.4, 2.2 - 0.4]) for (const sy of [-1, 1]) scanDark.push(rodG(new THREE.Vector3(x, HY + sy * 0.55, 0.05), new THREE.Vector3(x, HY + sy * 0.03, 0.66), 0.016, 5));
    for (const y of [-1.6, -0.35, 0.9]) for (const sx of [-1, 1]) scanDark.push(rodG(new THREE.Vector3(VX + sx * 0.53, y, 0.05), new THREE.Vector3(VX + sx * 0.03, y, 0.64), 0.016, 5));
    // horn feeds at the end of each waveguide
    scanDark.push(boxG(0.3, 0.22, 0.3, [-3.4, HY, 0.68]), boxG(0.22, 0.3, 0.3, [VX, 1.3, 0.66]));
    // frame tying the troughs to the head
    scanDark.push(rodG(new THREE.Vector3(-0.9, -0.6, -0.45), new THREE.Vector3(-0.9, HY - 0.1, -0.42), 0.06, 8), rodG(new THREE.Vector3(0.9, -0.6, -0.45), new THREE.Vector3(0.9, HY - 0.1, -0.42), 0.06, 8));
    scanDark.push(rodG(new THREE.Vector3(0.9, -0.4, -0.45), new THREE.Vector3(VX - 0.1, -0.4, -0.42), 0.06, 8), boxG(2.0, 0.14, 0.4, [0, -0.6, -0.3]));
    // two dishes under the horizontal trough
    for (const sx of [-1.55, -0.25]) {
      scan.push(dishGeo(0.55, 0.3).translate(sx, 0.0, -0.05));
      scanDark.push(rodG(new THREE.Vector3(sx, 0.0, 0.2), new THREE.Vector3(sx, 0.0, 0.62), 0.025, 6), boxG(0.12, 0.12, 0.14, [sx, 0.0, 0.66]));
      for (const a of [0, 2.1, 4.2]) scanDark.push(rodG(new THREE.Vector3(sx + Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.2), new THREE.Vector3(sx, 0.0, 0.62), 0.01, 4));
    }
    return {
      cab: merge(cab),
      dark: merge(dark),
      tyres: merge(tyres),
      head: merge(head),
      headDark: merge(headDark),
      ant: ant.length ? merge(ant) : null,
      scan: merge(scan),
      scanDark: merge(scanDark),
    };
  }, []);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={G.cab} material={mats.ribs} castShadow receiveShadow />
      <mesh geometry={G.dark} material={mats.dark} castShadow receiveShadow />
      <mesh geometry={G.tyres} material={mats.tyre} castShadow />
      <group position={[0, 3.82, -0.6]} rotation={[0, scan, 0]}>
        <mesh geometry={G.head} material={mats.paint} castShadow receiveShadow />
        <mesh geometry={G.headDark} material={mats.dark} castShadow />
        {G.ant ? <mesh geometry={G.ant} material={mats.ant} castShadow /> : null}
        <group position={[0, 1.1, 1.45]} rotation={[-tilt, 0, 0]}>
          <mesh geometry={G.scan} material={mats.ant} castShadow />
          <mesh geometry={G.scanDark} material={mats.dark} castShadow />
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Vehicles: generic 6x6 truck (cargo / generator / transloader with a missile), control van

export type SamTruckKind = "cargo" | "generator" | "transloader";
export const SamTruck: React.FC<{ pos: V3; rotY?: number; kind?: SamTruckKind }> = ({ pos, rotY = 0, kind = "cargo" }) => {
  const mats = useMemo(
    () => ({
      paint: paintMat(C.van, { rough: 0.75 }),
      dark: paintMat(C.launcherDark, { rough: 0.85, metal: 0.3 }),
      canvas: paintMat(C.canvas, { rough: 0.95, metal: 0 }),
      glass: new THREE.MeshStandardMaterial({ color: "#1C2228", roughness: 0.25, metalness: 0.4 }),
      tyre: new THREE.MeshStandardMaterial({ color: C.tyre, roughness: 0.95 }),
    }),
    [],
  );
  const G = useMemo(() => {
    const paint: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], tyre: THREE.BufferGeometry[] = [], canvas: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [];
    // cab + bonnet side profile (nose +Z), extruded across the width
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(2.4, 0);
    s.lineTo(2.45, 0.55);
    s.quadraticCurveTo(2.4, 0.85, 2.1, 0.95);
    s.lineTo(1.45, 1.0);
    s.lineTo(1.25, 1.75);
    s.lineTo(0.15, 1.8);
    s.lineTo(0, 1.7);
    s.closePath();
    const cab = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    cab.translate(0, 0, -1.1).rotateY(-Math.PI / 2).translate(0, 1.0, 1.4);
    paint.push(cab);
    glass.push(boxG(1.9, 0.55, 0.05, [0, 2.4, 2.75], [-0.27, 0, 0]), boxG(0.05, 0.45, 0.75, [1.13, 2.45, 2.0]), boxG(0.05, 0.45, 0.75, [-1.13, 2.45, 2.0]));
    dark.push(boxG(1.4, 0.5, 0.06, [0, 1.65, 3.88])); // grille
    for (const sx of [-1, 1]) {
      paint.push(boxG(0.45, 0.08, 1.1, [sx * 1.05, 1.62, 3.15], [0.18, 0, 0])); // front wings
      dark.push(cylG(0.11, 0.06, [sx * 0.6, 1.7, 3.9], [Math.PI / 2, 0, 0], 12)); // headlamps (off: blackout)
    }
    dark.push(boxG(1.0, 0.3, 7.4, [0, 0.95, 0.1])); // chassis
    for (const z of [2.9, -0.9, -2.3]) for (const sx of [-1, 1]) {
      tyre.push(cylG(0.54, 0.34, [sx * 0.98, 0.54, z], [0, 0, Math.PI / 2], 24));
      dark.push(cylG(0.25, 0.36, [sx * 0.98, 0.54, z], [0, 0, Math.PI / 2], 10));
    }
    dark.push(cylG(0.25, 0.9, [0, 1.25, 0.7], [0, 0, Math.PI / 2], 16)); // spare wheel behind the cab
    if (kind === "cargo") {
      paint.push(boxG(2.3, 0.5, 3.9, [0, 1.45, -1.55]));
      const hood = new THREE.CylinderGeometry(1.15, 1.15, 3.9, 20, 1, false, -Math.PI / 2, Math.PI);
      hood.rotateX(Math.PI / 2).translate(0, 1.95, -1.55);
      canvas.push(hood, boxG(2.3, 0.45, 3.9, [0, 1.95, -1.55]));
    } else if (kind === "generator") {
      paint.push(boxG(2.3, 1.7, 3.6, [0, 2.0, -1.5]));
      dark.push(boxG(2.32, 0.5, 1.2, [0, 2.2, -2.4]), cylG(0.07, 1.0, [0.8, 3.2, -0.3], [0, 0, 0], 8));
    } else {
      // tractor with fifth wheel; the semitrailer frame and cradle carry a V-750 (missile drawn separately)
      dark.push(boxG(1.2, 0.2, 1.3, [0, 1.25, -1.5]));
      dark.push(boxG(0.9, 0.25, 9.5, [0, 1.35, -6.0]), boxG(2.1, 0.12, 0.3, [0, 1.5, -2.4]), boxG(2.1, 0.12, 0.3, [0, 1.5, -8.5]));
      for (const z of [-8.9, -10.0]) for (const sx of [-1, 1]) {
        tyre.push(cylG(0.5, 0.32, [sx * 0.98, 0.5, z], [0, 0, Math.PI / 2], 24));
        dark.push(cylG(0.24, 0.34, [sx * 0.98, 0.5, z], [0, 0, Math.PI / 2], 10));
      }
    }
    return { paint: merge(paint), dark: merge(dark), tyre: merge(tyre), canvas: canvas.length ? merge(canvas) : null, glass: merge(glass) };
  }, [kind]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={G.paint} material={mats.paint} castShadow receiveShadow />
      <mesh geometry={G.dark} material={mats.dark} castShadow receiveShadow />
      <mesh geometry={G.tyre} material={mats.tyre} castShadow />
      <mesh geometry={G.glass} material={mats.glass} />
      {G.canvas ? <mesh geometry={G.canvas} material={mats.canvas} castShadow receiveShadow /> : null}
      {kind === "transloader" ? <V750 position={[0, 2.05, -5.6]} /> : null}
    </group>
  );
};

/** Two-axle control van (cabin trailer) with ribbed walls. */
export const SamVan: React.FC<{ pos: V3; rotY?: number; len?: number }> = ({ pos, rotY = 0, len = 6.5 }) => {
  const mats = useMemo(() => ({ ribs: paintMat(C.van, { rough: 0.8, map: ribTex() }), dark: paintMat(C.launcherDark, { rough: 0.85, metal: 0.3 }), tyre: new THREE.MeshStandardMaterial({ color: C.tyre, roughness: 0.95 }) }), []);
  const G = useMemo(() => {
    const dark: THREE.BufferGeometry[] = [], tyre: THREE.BufferGeometry[] = [];
    dark.push(boxG(2.1, 0.25, len + 0.3, [0, 1.0, 0]), boxG(0.2, 0.15, 2.0, [0, 0.95, len / 2 + 1.0]));
    for (const z of [len * 0.28, -len * 0.28]) for (const sx of [-1, 1]) {
      tyre.push(cylG(0.5, 0.3, [sx * 1.0, 0.5, z], [0, 0, Math.PI / 2], 22));
      dark.push(cylG(0.24, 0.32, [sx * 1.0, 0.5, z], [0, 0, Math.PI / 2], 10));
    }
    dark.push(boxG(0.04, 1.75, 0.85, [1.26, 2.1, len * 0.3]), boxG(0.7, 0.05, 0.45, [1.55, 1.15, len * 0.3]), boxG(0.4, 0.4, 0.3, [0, 3.5, -len * 0.3]));
    const cab = boxG(2.5, 2.2, len, [0, 2.25, 0]);
    return { cab, dark: merge(dark), tyre: merge(tyre) };
  }, [len]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh geometry={G.cab} material={mats.ribs} castShadow receiveShadow />
      <mesh geometry={G.dark} material={mats.dark} castShadow receiveShadow />
      <mesh geometry={G.tyre} material={mats.tyre} castShadow />
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Earthworks and camouflage

const netTex = () =>
  canvasTex("samnet", 512, 512, (g, r) => {
    g.clearRect(0, 0, 512, 512);
    // net mesh
    g.strokeStyle = "rgba(40,38,28,0.9)";
    g.lineWidth = 2;
    for (let i = -512; i < 1024; i += 22) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 512, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 512);
      g.lineTo(i + 512, 0);
      g.stroke();
    }
    // garnish: scraps of cloth and cut foliage
    const cols = ["#4C5732", "#5E6A3A", "#3E4A2A", "#7B6E48", "#6A5E3C", "#55603A"];
    for (let i = 0; i < 900; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.globalAlpha = 0.85 + r() * 0.15;
      g.save();
      g.translate(r() * 512, r() * 512);
      g.rotate(r() * Math.PI);
      g.beginPath();
      g.ellipse(0, 0, 5 + r() * 14, 2 + r() * 6, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  }, [3, 3]);

/** Camouflage net draped over poles. poles: local [x, z, height]. Rectangle w × d centred on pos, rotated rotY. */
export const CamoNet: React.FC<{ pos: V3; w: number; d: number; poles: [number, number, number][]; rotY?: number; sag?: number; seed?: number }> = ({ pos, w, d, poles, rotY = 0, sag = 0.35, seed = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 40, 40);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let h = 0.05;
      for (const [px, pz, ph] of poles) {
        const dd = Math.hypot(x - px, z - pz);
        h = Math.max(h, ph - dd * 0.55 - sag * Math.min(1, dd / 2));
      }
      // edges pegged to the ground, small wrinkles
      const edge = Math.min(1, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / 1.2);
      h = h * Math.max(0, edge) + (fbm(x * 0.6, z * 0.6, seed) - 0.5) * 0.25;
      p.setY(i, Math.max(0.05, h));
    }
    g.computeVertexNormals();
    return g;
  }, [w, d, poles, sag, seed]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: netTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, color: "#C8C8B8" }), []);
  return <mesh geometry={geo} material={mat} position={pos} rotation={[0, rotY, 0]} castShadow receiveShadow />;
};

const T = (k: string, res = "1k"): TexSet => ({ map: `battle3d/tex/${k}/diff_${res}.jpg`, normal: `battle3d/tex/${k}/nor_gl_${res}.jpg`, rough: `battle3d/tex/${k}/rough_${res}.jpg` });
const MUD = T("brown_mud_02", "2k");

/** Horseshoe earth revetment (berm) around a launcher or van. Gap of `gap` rad facing `openTo` (rad, 0 = +Z). */
export const Revetment: React.FC<{ pos: V3; inner?: number; height?: number; openTo?: number; gap?: number; seed?: number }> = ({ pos, inner = 7, height = 2.4, openTo = 0, gap = 0.9, seed = 1 }) => {
  const tex = useTexSet(MUD, 1);
  const geo = useMemo(() => {
    const H = height;
    const prof: [number, number][] = [
      [inner + 5.2, -0.05], [inner + 4.2, H * 0.35], [inner + 3.2, H * 0.82], [inner + 2.5, H], [inner + 1.7, H * 0.95], [inner + 0.9, H * 0.6], [inner + 0.2, H * 0.12], [inner, -0.05],
    ];
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 72, openTo + gap / 2, Math.PI * 2 - gap);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = fbm(x * 0.18 + pos[0] * 0.01, z * 0.18 + pos[2] * 0.01, seed, 3) - 0.5;
      const k = Math.max(0, y) / H;
      const rr = Math.hypot(x, z);
      const s = 1 + (n * 0.7) / rr;
      p.setXYZ(i, x * s, Math.max(-0.05, y * (1 + n * 0.5)) + n * 0.25 * k, z * s);
      uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 2);
    }
    // ends of the horseshoe slump down: taper the height near the gap
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)) - openTo;
      const da = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const k = Math.min(1, Math.max(0.15, (da - gap / 2) / 0.35));
      p.setY(i, p.getY(i) * (k * k * (3 - 2 * k)));
    }
    g.computeVertexNormals();
    return g;
  }, [inner, height, openTo, gap, seed, pos]);
  return (
    <mesh geometry={geo} position={pos} castShadow receiveShadow>
      <meshStandardMaterial map={tex.map} normalMap={tex.normal} roughnessMap={tex.rough} color="#B8A88E" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
};

// ---------------------------------------------------------------------------------------------
// Site layout and ground

export type SamLauncherSpot = { pos: V3; az: number; elev: number };
export type SamLayout = {
  radar: V3;
  radarRot: number;
  launchers: SamLauncherSpot[];
  vans: { pos: V3; rotY: number }[];
  trucks: { pos: V3; rotY: number; kind: SamTruckKind }[];
  /** road leaving the site: from the radar out to this point */
  exit: V3;
};

/** Six launchers in a ring (≈ 75 m) around the radar, all aimed at `az` (rad, 0 = +Z) raised to `elev`. */
export const samLayout = (o: { center?: V3; radius?: number; az?: number; elev?: number; turn?: number } = {}): SamLayout => {
  const c = o.center ?? [0, 0, 0], R = o.radius ?? SAM_SPEC.dims.siteRadius, az = o.az ?? 0, elev = o.elev ?? 0.5, turn = o.turn ?? 0.35;
  const launchers = Array.from({ length: 6 }).map((_, i) => {
    const a = turn + (i * Math.PI) / 3 + 0.12 * Math.sin(i * 3.1);
    // spec 4.2: a slightly irregular hexagon (sites were laid out unevenly after 1966)
    const rr = R * (1 + 0.12 * Math.sin(i * 2.3 + 0.7));
    return { pos: [c[0] + Math.sin(a) * rr, c[1], c[2] + Math.cos(a) * rr] as V3, az: az + 0.05 * Math.sin(i * 1.7), elev };
  });
  const at = (x: number, z: number): V3 => [c[0] + x, c[1], c[2] + z];
  return {
    radar: c,
    radarRot: az,
    launchers,
    vans: [
      { pos: at(-15, 6), rotY: 0.1 },
      { pos: at(-15, -5), rotY: 0.1 },
      { pos: at(-24, 0.5), rotY: 0.1 },
    ],
    trucks: [
      { pos: at(17, -8), rotY: 2.9, kind: "generator" },
      { pos: at(26, -2), rotY: 2.7, kind: "generator" },
      { pos: at(-8, -48), rotY: 0.45, kind: "transloader" },
      { pos: at(36, 26), rotY: -2.2, kind: "cargo" },
    ],
    exit: at(-40, -420),
  };
};

// Paddy layout shared by the painted texture, the raised dikes and the water mask (all relative to the radar).
type Field = { c: [number, number][]; kind: number; cx: number; cz: number };
type PaddyPlan = { fields: Field[]; dikes: { a: [number, number]; b: [number, number] }[] };
const planCache = new Map<string, PaddyPlan>();
const ROT = 0.12;
export const SAM_GROUND = { site: 0, paddy: -0.34, water: -0.24, dikeTop: 0.04, bankR: [118, 134] as [number, number], near: 560 };
const roadDist = (x: number, z: number, a: V3, b: V3) => {
  const abx = b[0] - a[0], abz = b[2] - a[2];
  const u = Math.max(0, Math.min(1, ((x - a[0]) * abx + (z - a[2]) * abz) / (abx * abx + abz * abz)));
  return Math.hypot(x - a[0] - abx * u, z - a[2] - abz * u);
};
const paddyPlan = (L: SamLayout, size: number, seed: number): PaddyPlan => {
  const key = `${seed}:${size}:${L.radar.join(",")}:${L.exit.join(",")}`;
  const hit = planCache.get(key);
  if (hit) return hit;
  const r = rng(seed * 5 + 77);
  const cr = Math.cos(ROT), sr = Math.sin(ROT);
  const W = (u: number, v: number): [number, number] => [L.radar[0] + u * cr - v * sr, L.radar[2] + u * sr + v * cr];
  const fields: Field[] = [], dikes: PaddyPlan["dikes"] = [];
  const half = size * 0.6;
  const near = SAM_GROUND.near;
  for (let v = -half; v < half; ) {
    const fh = 10 + r() * 34;
    const off = (r() - 0.5) * 40;
    const rowSk = (r() - 0.5) * 0.12; // each row runs at its own slight angle
    for (let u = -half + off; u < half; ) {
      const fw = 12 + r() * r() * 70 + r() * 14;
      const sk = (r() - 0.5) * 7 + rowSk * fw;
      const kind = Math.floor(r() * 9);
      const c: [number, number][] = [W(u, v), W(u + fw, v + sk), W(u + fw, v + fh + sk), W(u, v + fh)];
      const [cx, cz] = W(u + fw / 2, v + fh / 2);
      fields.push({ c, kind, cx, cz });
      // dikes along the bottom and left edges of this field, only near the site (where the camera can see them)
      for (const [a, b] of [[c[0], c[1]], [c[3], c[0]]] as [[number, number], [number, number]][]) {
        const mx = (a[0] + b[0]) / 2 - L.radar[0], mz = (a[1] + b[1]) / 2 - L.radar[2];
        const d = Math.hypot(mx, mz);
        if (d < SAM_GROUND.bankR[1] + 4 || d > near) continue;
        if (roadDist(a[0], a[1], L.radar, L.exit) < 5 || roadDist(b[0], b[1], L.radar, L.exit) < 5) continue;
        dikes.push({ a, b });
      }
      u += fw;
    }
    v += fh;
  }
  const plan = { fields, dikes };
  planCache.set(key, plan);
  return plan;
};
const FIELD_COLS = ["#5E5840", "#6A6246", "#525A36", "#4C5832", "#3E4A40", "#5E6242", "#36423E", "#6E654A", "#58663E"];
const isWet = (f: Field) => f.kind === 4 || f.kind === 6 || f.kind === 8 || f.kind === 1;

const paddyTex = (L: SamLayout, size: number, seed: number, mask = false) =>
  canvasTex(`paddy${mask ? "M" : ""}${seed}:${size}:${L.radar.join(",")}:${L.launchers.map((l) => l.pos.join(",")).join(";")}`, 2048, 2048, (g, r) => {
    const Wd = 2048, k = Wd / size;
    const X = (x: number) => (x - L.radar[0] + size / 2) * k, Z = (z: number) => (z - L.radar[2] + size / 2) * k;
    const plan = paddyPlan(L, size, seed);
    g.fillStyle = mask ? "#000" : "#565238";
    g.fillRect(0, 0, Wd, Wd);
    for (const f of plan.fields) {
      const d = Math.hypot(f.cx - L.radar[0], f.cz - L.radar[2]);
      if (mask && (!isWet(f) || d > SAM_GROUND.near - 20)) continue;
      g.fillStyle = mask ? "#fff" : FIELD_COLS[f.kind];
      g.beginPath();
      f.c.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.closePath();
      g.fill();
      if (!mask) {
        g.strokeStyle = "rgba(120,110,80,0.35)";
        g.lineWidth = 1;
        g.stroke();
      } else {
        g.strokeStyle = "#000"; // keep water off the dikes
        g.lineWidth = 1.6 * k;
        g.stroke();
      }
    }
    // the raised site: rough grass and scrub, NOT one bare disk; bare packed earth only on the aprons round each
    // revetment, the radar and the vans, and on the roads
    const R1 = SAM_GROUND.bankR[1];
    if (mask) {
      g.fillStyle = "#000";
      g.beginPath();
      g.arc(X(L.radar[0]), Z(L.radar[2]), (R1 + 3) * k, 0, Math.PI * 2);
      g.fill();
    } else {
      // irregular outline of the raised ground
      g.fillStyle = "#575A3E";
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2, rr = R1 * (0.94 + 0.08 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7));
        const px = X(L.radar[0] + Math.sin(a) * rr), pz = Z(L.radar[2] + Math.cos(a) * rr);
        if (i) g.lineTo(px, pz);
        else g.moveTo(px, pz);
      }
      g.fill();
      for (let i = 0; i < 220; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R1;
        g.fillStyle = r() < 0.5 ? `rgba(70,78,46,${0.25 + r() * 0.3})` : `rgba(96,90,62,${0.2 + r() * 0.25})`;
        g.beginPath();
        g.ellipse(X(L.radar[0] + Math.sin(a) * d), Z(L.radar[2] + Math.cos(a) * d), (3 + r() * 10) * k, (2 + r() * 6) * k, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      const apron = (x: number, z: number, rad: number) => {
        const ag = g.createRadialGradient(X(x), Z(z), rad * 0.3 * k, X(x), Z(z), rad * k);
        ag.addColorStop(0, C.clearing);
        ag.addColorStop(0.7, "rgba(110,100,80,0.7)");
        ag.addColorStop(1, "rgba(110,100,80,0)");
        g.fillStyle = ag;
        g.beginPath();
        g.arc(X(x), Z(z), rad * k, 0, Math.PI * 2);
        g.fill();
      };
      for (const l of L.launchers) apron(l.pos[0], l.pos[2], 17);
      apron(L.radar[0], L.radar[2], 22);
      apron(L.radar[0] - 18, L.radar[2], 16);
      apron(L.radar[0] + 22, L.radar[2] - 4, 14);
    }
    if (mask) {
      g.lineWidth = 10 * k;
      g.lineCap = "round";
      g.strokeStyle = "#000";
      g.beginPath();
      g.moveTo(X(L.radar[0]), Z(L.radar[2]));
      g.lineTo(X(L.exit[0]), Z(L.exit[2]));
      g.stroke();
      return;
    }
    const road = (a: V3, b: V3, w: number) => {
      g.strokeStyle = C.road;
      g.lineCap = "round";
      g.lineWidth = w * k;
      g.beginPath();
      g.moveTo(X(a[0]), Z(a[2]));
      const mx = (a[0] + b[0]) / 2 + (r() - 0.5) * 10, mz = (a[2] + b[2]) / 2 + (r() - 0.5) * 10;
      g.quadraticCurveTo(X(mx), Z(mz), X(b[0]), Z(b[2]));
      g.stroke();
      g.strokeStyle = "rgba(50,40,28,0.45)";
      g.lineWidth = 0.5 * k;
      for (const s of [-0.9, 0.9]) {
        g.beginPath();
        g.moveTo(X(a[0] + s), Z(a[2] + s));
        g.quadraticCurveTo(X(mx + s), Z(mz + s), X(b[0] + s), Z(b[2] + s));
        g.stroke();
      }
    };
    for (const l of L.launchers) road(L.radar, l.pos, 4);
    road(L.radar, L.exit, 5.5);
    for (const l of L.launchers) {
      const bx = l.pos[0] - Math.sin(l.az) * 9, bz = l.pos[2] - Math.cos(l.az) * 9;
      const sg = g.createRadialGradient(X(bx), Z(bz), 1, X(bx), Z(bz), 12 * k);
      sg.addColorStop(0, "rgba(30,26,20,0.6)");
      sg.addColorStop(1, "rgba(30,26,20,0)");
      g.fillStyle = sg;
      g.beginPath();
      g.arc(X(bx), Z(bz), 12 * k, 0, Math.PI * 2);
      g.fill();
    }
  }, [1, 1]);

/** Raised earth dikes between the paddies (instanced, one draw call). */
const Dikes: React.FC<{ layout: SamLayout; size: number; seed: number }> = ({ layout, size, seed }) => {
  const tex = useTexSet(MUD, 1);
  const mesh = useMemo(() => {
    const plan = paddyPlan(layout, size, seed);
    const s = new THREE.Shape();
    s.moveTo(-0.55, 0);
    s.quadraticCurveTo(-0.38, 0.9, 0, 1);
    s.quadraticCurveTo(0.38, 0.9, 0.55, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -0.5);
    const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, color: "#8E8A68", roughness: 1 });
    const im = new THREE.InstancedMesh(g, m, plan.dikes.length);
    const o = new THREE.Object3D();
    const r = rng(seed * 3 + 1);
    const h = SAM_GROUND.dikeTop - SAM_GROUND.paddy;
    plan.dikes.forEach((d, i) => {
      const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1];
      o.position.set((d.a[0] + d.b[0]) / 2, SAM_GROUND.paddy - 0.05, (d.a[1] + d.b[1]) / 2);
      o.rotation.set(0, Math.atan2(dx, dz), 0);
      o.scale.set(0.8 + r() * 0.5, h * (0.8 + r() * 0.4) + 0.05, Math.hypot(dx, dz) + 0.9);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, new THREE.Color().setHSL(0.16 + r() * 0.05, 0.25, 0.42 + r() * 0.15));
    });
    im.receiveShadow = true;
    im.castShadow = true;
    return im;
  }, [layout, size, seed, tex]);
  return <primitive object={mesh} />;
};

/** Ground height of the site model (raised site, low wet paddies, gentle rise far away). */
export const samGroundH = (L: SamLayout, x: number, z: number, seed = 1) => {
  const d = Math.hypot(x - L.radar[0], z - L.radar[2]);
  const bank = smooth01(SAM_GROUND.bankR[0], SAM_GROUND.bankR[1], d);
  const far = Math.min(1, Math.max(0, (d - 650) / 400));
  return L.radar[1] + SAM_GROUND.site * (1 - bank) + SAM_GROUND.paddy * bank + (fbm(x * 0.004, z * 0.004, seed) - 0.5) * 4 * far + (fbm(x * 0.05, z * 0.05, seed + 3) - 0.5) * 0.06 * (1 + far * 3);
};

/** Flat Red River delta country: a raised cleared site, paddies with real earth dikes and standing water (it reflects the
 *  launch flash), a tiled mud detail on top, village groves and bamboo clumps around. */
export const SamGround: React.FC<{ layout: SamLayout; size?: number; seed?: number; trees?: boolean }> = ({ layout, size = 3200, seed = 1, trees = true }) => {
  const q = useQuality();
  const detail = useTexSet(MUD, 1);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 320, 320);
    g.rotateX(-Math.PI / 2);
    g.translate(layout.radar[0], 0, layout.radar[2]);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, samGroundH(layout, p.getX(i), p.getZ(i), seed));
    g.computeVertexNormals();
    return g;
  }, [layout, size, seed]);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: paddyTex(layout, size, seed), roughness: 1, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tDet = { value: detail.map };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tDet;\nvarying vec3 vWP;")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
           vec3 dt = mix(texture2D(tDet, vWP.xz * 0.25).rgb, texture2D(tDet, vWP.xz * 0.043 + 0.3).rgb, 0.5);
           diffuseColor.rgb *= mix(vec3(1.0), dt * 2.4, 0.45);`,
        );
    };
    return m;
  }, [layout, size, seed, detail]);
  const water = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#1E262E", roughness: 0.88, metalness: 0.0, alphaMap: paddyTex(layout, size, seed, true), alphaTest: 0.5 });
    return m;
  }, [layout, size, seed]);
  // vegetation of the delta: kinds 0 bamboo, 1 broadleaf a, 2 broadleaf b, 3 banana, 4 bush
  const veg = useMemo(() => {
    const r = rng(seed * 11 + 2);
    const out: { x: number; y: number; z: number; s: number; k: number }[] = [];
    const H = (x: number, z: number) => samGroundH(layout, x, z, seed) - 0.05;
    const add = (x: number, z: number, k: number, s0: number, s1: number) => out.push({ x, y: H(x, z), z, s: s0 + r() * (s1 - s0), k });
    const pick = (w: number[]) => {
      let u = r() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w.length; i++) if ((u -= w[i]) <= 0) return i;
      return 0;
    };
    const R0 = SAM_GROUND.bankR[1] + 6;
    const clear = (x: number, z: number) => Math.hypot(x - layout.radar[0], z - layout.radar[2]) > R0 && roadDist(x, z, layout.radar, layout.exit) > 8;
    // 1. clumps along the dikes near the site (bamboo hedges, a banana or a broadleaf here and there)
    const plan = paddyPlan(layout, size, seed);
    const nd = Math.round(70 * q.trees);
    for (let i = 0; i < nd; i++) {
      const d = plan.dikes[Math.floor(r() * plan.dikes.length)];
      if (!d) break;
      const u0 = r(), m = 2 + Math.floor(r() * 5);
      for (let j = 0; j < m; j++) {
        const u = Math.min(1, Math.max(0, u0 + (j - m / 2) * 0.05));
        const x = d.a[0] + (d.b[0] - d.a[0]) * u + (r() - 0.5) * 1.5, z = d.a[1] + (d.b[1] - d.a[1]) * u + (r() - 0.5) * 1.5;
        if (clear(x, z)) add(x, z, pick([5, 1, 1, 2, 1]), 0.7, 1.3);
      }
    }
    // 2. village edges ringing the site at 300–700 m: long dense belts of bamboo with fruit trees inside
    for (let v = 0; v < Math.round(9 * q.trees + 2); v++) {
      const a = r() * Math.PI * 2, d = 300 + r() * 400;
      const cx = layout.radar[0] + Math.sin(a) * d, cz = layout.radar[2] + Math.cos(a) * d;
      const len = 60 + r() * 90, wid = 25 + r() * 30, ang = r() * Math.PI;
      const n = Math.round((40 + r() * 40) * q.trees + 10);
      for (let i = 0; i < n; i++) {
        const lu = (r() - 0.5) * len, lv = (r() - 0.5) * wid;
        const edge = Math.abs(lv) > wid * 0.3;
        const x = cx + Math.cos(ang) * lu - Math.sin(ang) * lv, z = cz + Math.sin(ang) * lu + Math.cos(ang) * lv;
        add(x, z, edge ? pick([6, 1, 1, 1, 1]) : pick([1, 3, 3, 3, 0]), 0.8, 1.5);
      }
    }
    // 3. distant villages (silhouettes on the horizon)
    for (let v = 0; v < 26; v++) {
      const a = r() * Math.PI * 2, d = 800 + r() * (size * 0.42 - 800);
      const cx = layout.radar[0] + Math.sin(a) * d, cz = layout.radar[2] + Math.cos(a) * d;
      const n = Math.round((25 + r() * 30) * Math.max(0.5, q.trees));
      for (let i = 0; i < n; i++) add(cx + (r() - 0.5) * 120, cz + (r() - 0.5) * 70, pick([4, 2, 2, 1, 0]), 1.0, 1.7);
    }
    // 3b. scrub and a few trees on the raised site between the revetments (kept off aprons and roads)
    for (let i = 0; i < 40 * q.trees; i++) {
      const a = r() * Math.PI * 2, d = 35 + r() * 80;
      const x = layout.radar[0] + Math.sin(a) * d, z = layout.radar[2] + Math.cos(a) * d;
      if (layout.launchers.some((l) => Math.hypot(x - l.pos[0], z - l.pos[2]) < 20) || layout.launchers.some((l) => roadDist(x, z, layout.radar, l.pos) < 6) || roadDist(x, z, layout.radar, layout.exit) < 8) continue;
      if (Math.hypot(x - layout.radar[0], z - layout.radar[2]) < 40) continue;
      add(x, z, pick([1, 1, 1, 1, 4]), 0.6, 1.1);
    }
    // 4. a few low shrubs on the bank of the raised site
    for (let i = 0; i < 26 * q.trees; i++) {
      const a = r() * Math.PI * 2, d = 122 + r() * 10;
      const x = layout.radar[0] + Math.sin(a) * d, z = layout.radar[2] + Math.cos(a) * d;
      if (roadDist(x, z, layout.radar, layout.exit) > 8) add(x, z, 4, 0.6, 1.0);
    }
    return out;
  }, [layout, size, seed, q.trees]);
  return (
    <group>
      <mesh geometry={geo} material={mat} receiveShadow />
      <mesh position={[layout.radar[0], layout.radar[1] + SAM_GROUND.water, layout.radar[2]]} rotation={[-Math.PI / 2, 0, 0]} material={water} receiveShadow>
        <planeGeometry args={[size, size]} />
      </mesh>
      <Dikes layout={layout} size={size} seed={seed} />
      <mesh position={[layout.radar[0], layout.radar[1] - 2.5, layout.radar[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size * 0.48, 60000, 64, 1]} />
        <meshStandardMaterial color="#3E3C2E" roughness={1} />
      </mesh>
      {trees ? (
        <>
          <InstancedGlb tint="#B4BCA0" file="battle3d/models/bamboo.glb" points={veg.filter((p) => p.k === 0)} seed={seed + 1} />
          <InstancedGlb tint="#B4BCA0" file="battle3d/models/tree_broadleaf_a.glb" points={veg.filter((p) => p.k === 1)} seed={seed + 2} />
          <InstancedGlb tint="#B4BCA0" file="battle3d/models/tree_broadleaf_b.glb" points={veg.filter((p) => p.k === 2)} seed={seed + 3} />
          <InstancedGlb tint="#B4BCA0" file="battle3d/models/banana.glb" points={veg.filter((p) => p.k === 3)} seed={seed + 4} />
          <InstancedGlb tint="#AEB69A" file="battle3d/models/bush.glb" points={veg.filter((p) => p.k === 4)} seed={seed + 5} />
        </>
      ) : null}
    </group>
  );
};

/** Whole site: radar in the middle, launchers in revetments, vans and trucks under nets. `empty`: launcher indexes with no
 *  missile on the rail (a `SamLaunch` draws that missile instead). */
export const SamSite: React.FC<{ layout: SamLayout; empty?: number[]; scan?: number; nets?: boolean }> = ({ layout, empty = [], scan, nets = true }) => {
  const L = layout;
  const openTo = (p: V3) => Math.atan2(L.radar[0] - p[0], L.radar[2] - p[2]);
  return (
    <group>
      <FanSong pos={L.radar} rotY={L.radarRot} scan={scan ?? 0} />
      <Revetment pos={L.radar} inner={8.5} height={2.0} openTo={-Math.PI / 2} gap={0.8} seed={9} />
      {L.launchers.map((l, i) => (
        <group key={i}>
          <SM63Launcher pos={l.pos} az={l.az} elev={l.elev} loaded={!empty.includes(i)} />
          <Revetment pos={l.pos} openTo={openTo(l.pos)} seed={i + 1} />
        </group>
      ))}
      {L.vans.map((v, i) => (
        <SamVan key={"v" + i} pos={v.pos} rotY={v.rotY} />
      ))}
      {L.trucks.map((t, i) => (
        <SamTruck key={"t" + i} pos={t.pos} rotY={t.rotY} kind={t.kind} />
      ))}
      {nets ? (
        <>
          <CamoNet pos={[L.radar[0] - 19, L.radar[1], L.radar[2] + 0.5]} w={16} d={22} rotY={0.1} poles={[[0, -6, 4.3], [0, 0, 4.6], [0, 6, 4.3], [-5, 0, 4.0]]} seed={3} />
          <CamoNet pos={[L.radar[0] + 21, L.radar[1], L.radar[2] - 5]} w={18} d={12} rotY={-0.25} poles={[[-4, 0, 3.8], [4, 0, 3.8]]} seed={5} />
          <CamoNet pos={[L.radar[0] + 36, L.radar[1], L.radar[2] + 26]} w={11} d={13} rotY={-2.2} poles={[[0, -2, 3.6], [0, 3, 3.6]]} seed={7} />
        </>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Missile flight: deterministic simulation (rail -> boost -> separation -> guided sustainer -> proximity burst)

export type SamTarget = V3 | ((t: number) => THREE.Vector3);
export type SamShotOpts = {
  /** launcher position, turret azimuth and rail elevation (as on SM63Launcher) */
  pos: V3;
  az: number;
  elev: number;
  /** target point, or target path as a function of seconds since ignition (keep it stable: useMemo/useCallback) */
  target: SamTarget;
  /** offset of the aim (burst) point from the target, metres (proximity burst beside, not on, the target) */
  miss?: V3;
  /** amplitude (rad) of the course-correction wobble after the guidance takes over */
  wobble?: number;
  /** seconds simulated at most */
  maxT?: number;
  /** false / "none": no burst (a missile that misses and flies on); true / "proximity": burst at the closest pass;
   *  "late": passes the target and bursts a moment later beyond it; "short": bursts while still closing, short of / ahead of
   *  the target (the target then flies past the smoke). Default true. */
  fuze?: boolean | SamFuze;
  /** aim offset in the TARGET's own frame [right, up, forward] (m), follows the target's heading; added to `miss` */
  missLocal?: V3;
  /** distance (m) from the target at which a "short" fuze fires (default 160) */
  shortDist?: number;
  seed?: number;
};
export type SamFuze = "proximity" | "late" | "short" | "none";
export type SamTraj = {
  dt: number;
  n: number;
  P: Float32Array;
  D: Float32Array;
  S: Float32Array;
  tSep: number;
  tSust: number;
  /** sustainer burnout */
  tBurn: number;
  /** detonation time (or maxT) */
  tEnd: number;
  burst: V3 | null;
  start: THREE.Vector3;
  dir0: THREE.Vector3;
  pos: (t: number) => THREE.Vector3;
  dir: (t: number) => THREE.Vector3;
  speed: (t: number) => number;
};

export const samTrajectory = (o: SamShotOpts): SamTraj => {
  const T = SAM_SPEC.timing;
  const dt = 1 / 60, maxT = o.maxT ?? 45;
  const rail = samRailPose(o.pos, o.az, o.elev);
  const tgt = typeof o.target === "function" ? o.target : () => new THREE.Vector3(...(o.target as V3));
  const miss = new THREE.Vector3(...(o.miss ?? [0, 0, 0]));
  const ml = new THREE.Vector3(...(o.missLocal ?? [0, 0, 0]));
  const fuze: SamFuze = o.fuze === false ? "none" : o.fuze === true || o.fuze === undefined ? "proximity" : o.fuze;
  // target frame from its velocity: forward, right (pilot's right = -X for +Z nose, flight.ts), up
  const tFrame = (t: number) => {
    const fwd = tgt(t + 0.25).sub(tgt(t - 0.25));
    if (fwd.lengthSq() < 1e-6) return { r: new THREE.Vector3(1, 0, 0), u: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, 1) };
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fwd).normalize().negate();
    const up = new THREE.Vector3().crossVectors(fwd, right).negate().normalize();
    return { r: right, u: up.y < 0 ? up.negate() : up, f: fwd };
  };
  const aim = (t: number) => {
    const p0 = tgt(t).add(miss);
    if (ml.lengthSq() === 0) return p0;
    const F = tFrame(t);
    return p0.addScaledVector(F.r, ml.x).addScaledVector(F.u, ml.y).addScaledVector(F.f, ml.z);
  };
  let passed = false, tPass = -1, prevT = Infinity;
  const tSep = T.boost, tSust = T.boost + T.sustainerLight, tBurn = tSust + T.sustainerBurn;
  const N = Math.ceil(maxT / dt) + 2;
  const P = new Float32Array(N * 3), D = new Float32Array(N * 3), S = new Float32Array(N);
  const p = rail.pos.clone(), d = rail.dir.clone();
  let v = 0, sRail = 0, prev = Infinity, n = 0, tEnd = maxT, burst: V3 | null = null;
  const wob = o.wobble ?? 0.05;
  const r = rng((o.seed ?? 1) * 97 + 3);
  const wobPhase = r() * Math.PI * 2;
  for (let i = 0; i < N; i++) {
    const t = i * dt;
    P.set([p.x, p.y, p.z], i * 3);
    D.set([d.x, d.y, d.z], i * 3);
    S[i] = v;
    n = i + 1;
    if (t >= maxT) break;
    const a = t < tSep ? T.boostAccel : t < tSust ? -8 : t > tBurn ? -12 : v < T.maxSpeed ? T.sustainAccel * (1 - v / (T.maxSpeed * 1.15)) : 0;
    v = Math.max(0, v + a * dt);
    if (sRail < T.rail) {
      sRail += v * dt;
    } else if (t < tSust + 0.35) {
      // ballistic: gravity bends the path a little (the booster is unguided)
      const vel = d.clone().multiplyScalar(Math.max(v, 30));
      vel.y -= 9.81 * dt;
      d.copy(vel.normalize());
    } else {
      const tg = t - tSust - 0.35;
      const now = aim(t);
      const dist = now.distanceTo(p);
      const dT = tgt(t).distanceTo(p); // distance to the target itself
      if (!passed) {
        // lead pursuit: steer at where the aim point will be when the missile gets there
        const tgo = dist / Math.max(v, 300);
        const pred = aim(t + tgo);
        const want = pred.sub(p).normalize();
        // radio-command corrections: a capture weave that dies down, then small continuous corrections (never a ruler line)
        const ax = new THREE.Vector3().crossVectors(want, new THREE.Vector3(0, 1, 0));
        if (ax.lengthSq() > 1e-6) {
          ax.normalize();
          const capture = wob * Math.exp(-tg / 1.8) * Math.sin(tg * 3.4 + wobPhase) * Math.min(1, tg * 2);
          const steady = (wob * 0.35 + 0.012) * (Math.sin(tg * 2.1 + wobPhase) * 0.6 + Math.sin(tg * 3.7 + wobPhase * 1.7) * 0.4) * Math.min(1, tg);
          // corrections fade in the last ~1.5 s (the missile is committed)
          const k = (capture + steady) * Math.min(1, dist / 1500);
          want.applyAxisAngle(ax, k);
          const ax2 = new THREE.Vector3().crossVectors(want, ax).normalize();
          want.applyAxisAngle(ax2, k * 0.7 * Math.cos(tg * 2.7 + wobPhase) + steady * 0.5 * Math.sin(tg * 1.6));
        }
        const rate = Math.min(0.28, 0.05 + tg * 0.12);
        const ang = Math.acos(Math.min(1, Math.max(-1, d.dot(want))));
        if (ang > 1e-5) {
          const step = Math.min(1, (rate * dt) / ang);
          d.lerp(want, step).normalize();
        }
        // closest approach to the aim point passed: from here on the missile cannot turn back
        if (dist > prev && dist < 600) {
          passed = true;
          tPass = t;
        }
      }
      if (fuze === "short" && !passed && dT < (o.shortDist ?? 160) && dT < prevT) {
        tEnd = t;
        burst = [p.x, p.y, p.z];
        break;
      }
      if (fuze === "proximity" && (dist < 4 || passed)) {
        tEnd = t;
        burst = [p.x, p.y, p.z];
        break;
      }
      if (fuze === "late" && passed && t - tPass > 0.22) {
        tEnd = t;
        burst = [p.x, p.y, p.z];
        break;
      }
      prev = dist;
      prevT = dT;
    }
    p.addScaledVector(d, v * dt);
  }
  const idx = (t: number) => {
    const f = Math.min(n - 1, Math.max(0, t / dt));
    const i = Math.min(n - 2, Math.floor(f));
    return { i: Math.max(0, i), u: Math.max(0, Math.min(1, f - Math.max(0, i))) };
  };
  const lerp3 = (A: Float32Array, t: number) => {
    const { i, u } = idx(t);
    const j = Math.min(n - 1, i + 1);
    return new THREE.Vector3(A[i * 3] + (A[j * 3] - A[i * 3]) * u, A[i * 3 + 1] + (A[j * 3 + 1] - A[i * 3 + 1]) * u, A[i * 3 + 2] + (A[j * 3 + 2] - A[i * 3 + 2]) * u);
  };
  return {
    dt,
    n,
    P,
    D,
    S,
    tSep,
    tSust,
    tBurn,
    tEnd,
    burst,
    start: rail.pos.clone(),
    dir0: rail.dir.clone(),
    pos: (t) => lerp3(P, Math.min(t, tEnd)),
    dir: (t) => lerp3(D, Math.min(t, tEnd)).normalize(),
    speed: (t) => {
      const { i } = idx(Math.min(t, tEnd));
      return S[i];
    },
  };
};

/**
 * Options for a believable miss / near miss, to spread into samTrajectory:
 *   samTrajectory({ pos, az, elev, ...samMiss(target, { passDist: 40, side: "right", fuze: "short" }) })
 * passDist: how far from the target the missile passes (tens of metres); side: which side of the target (its own frame);
 * fuze: "proximity" (bursts at the pass), "late" (overshoots, bursts beyond), "short" (bursts ahead / short of it, the
 * target flies past the cloud), "none" (flies on).
 */
export const samMiss = (
  target: SamTarget,
  o: { passDist?: number; side?: "left" | "right" | "above" | "below"; fuze?: SamFuze; ahead?: number; shortDist?: number; wobble?: number } = {},
): Pick<SamShotOpts, "target" | "missLocal" | "fuze" | "shortDist" | "wobble"> => {
  const d = o.passDist ?? 45;
  const side = o.side ?? "right";
  const v: V3 = side === "right" ? [d, d * 0.2, 0] : side === "left" ? [-d, d * 0.2, 0] : side === "above" ? [d * 0.25, d, 0] : [d * 0.25, -d, 0];
  v[2] = o.ahead ?? 0;
  return { target, missLocal: v, fuze: o.fuze ?? "short", shortDist: o.shortDist, wobble: o.wobble ?? 0.06 };
};

/** The spent booster after separation: drag-slowed ballistic fall, tumbling. τ = seconds since separation. */
export const boosterPose = (tr: SamTraj, tau: number, seed = 1) => {
  const p0 = tr.pos(tr.tSep), d0 = tr.dir(tr.tSep), v0 = tr.speed(tr.tSep) * 0.97;
  const k = 0.35;
  const e = (1 - Math.exp(-k * tau)) / k;
  // the booster's own centre is ~1.5 m behind the joint
  const pos = p0.clone().addScaledVector(d0, v0 * e - 0.6 * tau * tau).add(new THREE.Vector3(0, -0.5 * 9.81 * tau * tau, 0));
  const r = rng(seed * 31 + 7);
  const axis = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(d0).normalize();
  const ang = 2.4 * tau * Math.min(1, tau / 0.7);
  const q = quatFromDir(d0).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, ang));
  return { pos, quat: q };
};

// ---------------------------------------------------------------------------------------------
// Glow points: additive round glows with a minimum on-screen size (flames stay visible kilometres away)

const glowVert = /* glsl */ `
attribute vec3 iPos; attribute vec4 iCol; // rgb, size (m)
uniform float uH, uMinPx;
varying vec2 vUv; varying vec3 vCol;
void main(){
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float d = max(0.1, -mv.z);
  float px = 2.0 * d / (projectionMatrix[1][1] * uH);
  float s = max(iCol.a, uMinPx * px);
  float k = clamp(iCol.a / s, 0.25, 1.0);
  mv.xy += position.xy * s;
  gl_Position = projectionMatrix * mv;
  vUv = position.xy * 2.0;
  vCol = iCol.rgb * k;
}`;
const glowFrag = /* glsl */ `
varying vec2 vUv; varying vec3 vCol;
void main(){
  float r2 = dot(vUv, vUv);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 5.0) * (1.0 - r2);
  float core = exp(-r2 * 26.0);
  gl_FragColor = vec4(vCol * (a + core * 1.6), 1.0);
}`;
export type GlowItem = { p: V3 | THREE.Vector3; size: number; col: THREE.Color };
export const GlowPoints: React.FC<{ items: GlowItem[]; max?: number; minPx?: number }> = ({ items, max = 32, minPx = 3 }) => {
  const { size } = useThree();
  const obj = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    g.setAttribute("iPos", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iCol", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    const m = new THREE.ShaderMaterial({ vertexShader: glowVert, fragmentShader: glowFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 1080 }, uMinPx: { value: 3 } } });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.layers.set(LAYER_FX);
    mesh.renderOrder = 9;
    return mesh;
  }, [max]);
  const g = obj.geometry as THREE.InstancedBufferGeometry;
  const P = g.attributes.iPos as THREE.InstancedBufferAttribute, Cc = g.attributes.iCol as THREE.InstancedBufferAttribute;
  const n = Math.min(max, items.length);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    const p = it.p instanceof THREE.Vector3 ? it.p : new THREE.Vector3(...it.p);
    P.setXYZ(i, p.x, p.y, p.z);
    Cc.setXYZW(i, it.col.r, it.col.g, it.col.b, it.size);
  }
  g.instanceCount = n;
  P.needsUpdate = Cc.needsUpdate = true;
  const m = obj.material as THREE.ShaderMaterial;
  m.uniforms.uH.value = size.height;
  m.uniforms.uMinPx.value = minPx;
  return <primitive object={obj} />;
};

// ---------------------------------------------------------------------------------------------
// Smoke trail ribbon: a camera-facing strip through the flown path; each point keeps the age it was laid down at,
// widens, drifts with the wind and thins. Soft noisy edges in the shader. One draw call.

const trailVert = /* glsl */ `
attribute vec3 tang; attribute vec4 dat; // side, width, alpha, along (m)
attribute vec3 col;
uniform float uCeil;
varying vec2 vQ; varying float vA; varying vec3 vCol; varying float vDist;
void main(){
  vec3 toCam = normalize(cameraPosition - position);
  vec3 side = cross(tang, toCam);
  float sl = length(side);
  side = sl > 1e-4 ? side / sl : vec3(1.0, 0.0, 0.0);
  vec3 wp = position + side * dat.x * dat.y * 0.5;
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
  vQ = vec2(dat.x, dat.w);
  // seen end-on the strip thins out: fade it rather than show a sliver
  vA = dat.z * smoothstep(0.05, 0.3, sl) * (1.0 - smoothstep(uCeil, uCeil + 260.0, position.y));
  vCol = col;
}`;
const trailFrag = /* glsl */ `
uniform vec3 fogColor; uniform float fogDensity;
varying vec2 vQ; varying float vA; varying vec3 vCol; varying float vDist;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  float x = vQ.x;
  float al = mod(vQ.y, 4000.0);
  float n = n2(vec2(al * 0.06, x * 1.6 + 3.0)) * 0.55 + n2(vec2(al * 0.21, x * 3.3 + 7.0)) * 0.3 + n2(vec2(al * 0.7, x * 6.0)) * 0.15;
  float prof = 1.0 - x * x;
  float a = vA * smoothstep(0.0, 0.55, prof - (1.0 - n) * 0.5) * (0.65 + 0.5 * n);
  if (a < 0.004) discard;
  vec3 c = vCol * (0.78 + 0.4 * n) * (0.85 + 0.15 * (1.0 - abs(x)));
  float f = 1.0 - exp(-pow(vDist * fogDensity, 2.0));
  c = mix(c, fogColor, f);
  gl_FragColor = vec4(c, a);
}`;
export type TrailPt = { p: THREE.Vector3; t: THREE.Vector3; w: number; a: number; c: THREE.Color; along: number };
export const TrailRibbon: React.FC<{ pts: TrailPt[]; max: number; ceil: number }> = ({ pts, max, ceil }) => {
  const { scene } = useThree();
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3));
    g.setAttribute("tang", new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3));
    g.setAttribute("dat", new THREE.BufferAttribute(new Float32Array(max * 2 * 4), 4));
    g.setAttribute("col", new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3));
    const idx = new Uint32Array((max - 1) * 6);
    for (let i = 0; i < max - 1; i++) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: trailVert,
      fragmentShader: trailFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uCeil: { value: 1e9 }, fogColor: { value: new THREE.Color("#000") }, fogDensity: { value: 0 } },
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.layers.set(LAYER_FX);
    mesh.renderOrder = 6;
    return mesh;
  }, [max]);
  const g = obj.geometry;
  const Pa = g.attributes.position as THREE.BufferAttribute, Ta = g.attributes.tang as THREE.BufferAttribute, Da = g.attributes.dat as THREE.BufferAttribute, Ca = g.attributes.col as THREE.BufferAttribute;
  const n = Math.min(max, pts.length);
  for (let i = 0; i < n; i++) {
    const q = pts[i];
    for (let s = 0; s < 2; s++) {
      const j = i * 2 + s;
      Pa.setXYZ(j, q.p.x, q.p.y, q.p.z);
      Ta.setXYZ(j, q.t.x, q.t.y, q.t.z);
      Da.setXYZW(j, s ? 1 : -1, q.w, q.a, q.along);
      Ca.setXYZ(j, q.c.r, q.c.g, q.c.b);
    }
  }
  g.setDrawRange(0, Math.max(0, (n - 1) * 6));
  Pa.needsUpdate = Ta.needsUpdate = Da.needsUpdate = Ca.needsUpdate = true;
  const m = obj.material as THREE.ShaderMaterial;
  m.uniforms.uCeil.value = ceil;
  const fog = scene.fog as THREE.FogExp2 | null;
  if (fog && "density" in fog) {
    m.uniforms.fogDensity.value = fog.density;
    (m.uniforms.fogColor.value as THREE.Color).copy(fog.color);
  } else m.uniforms.fogDensity.value = 0;
  return n > 1 ? <primitive object={obj} /> : null;
};

// ---------------------------------------------------------------------------------------------
// Launch effects

function smooth01(a: number, b: number, x: number) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** Light output of the booster 0..1: ramps up over 0.15 s (no strobe), mild flicker, dies over 0.2 s at burnout. */
export const samBoostLevel = (t: number) => {
  const T = SAM_SPEC.timing.boost;
  if (t <= 0 || t >= T + 0.2) return 0;
  const up = smooth01(0, 0.15, t), out = 1 - smooth01(T - 0.05, T + 0.2, t);
  return up * out * (1 + 0.03 * Math.sin(t * 23) + 0.02 * Math.sin(t * 41.7));
};
export const samSustainLevel = (t: number, tr: SamTraj) => (t < tr.tSust || t > tr.tEnd ? 0 : smooth01(tr.tSust, tr.tSust + 0.2, t) * (1 - smooth01(tr.tBurn - 0.3, tr.tBurn, t)));

/**
 * One SA-2 launch, driven by t = seconds since ignition (t < 0: the missile waits on the rail).
 * Draws: the missile (sliding off the rail, boosting, separating, sustaining), flames and their light on the ground,
 * the dust cloud rolling out from the launcher, the booster falling away, the long smoke trail curving toward the
 * target, and (if `burst`) the proximity burst at the end. Use `traj` from samTrajectory (memoised) so other parts of the
 * scene can read where the missile is.
 */
export const SamLaunch: React.FC<{
  traj: SamTraj;
  t: number;
  /** ground height under the launcher */
  ground?: number;
  /** wind (m/s) that carries the trail and dust */
  wind?: V3;
  /** brightness of unlit smoke (scene light): white by day, dark slate at night */
  smokeLight?: string;
  /** smoke trail ignores (fades out) above this height: a cloud deck */
  ceiling?: number;
  /** light intensity scale of the flames */
  light?: number;
  /** draw the proximity burst at the end (default true) */
  burst?: boolean;
  /** how long the trail lingers (s) */
  linger?: number;
  seed?: number;
  /** width scale of the sustainer trail and its spread with age (default 1). Long-lens shots of a missile kilometres off
   *  use ~1.8 so the trail reads as soft, widening smoke, not a hard line (R6) */
  trailWidth?: number;
  /** minimum on-screen size (px) of the flame glows (default 4); far long-lens shots use more so the head never twinkles */
  glowMinPx?: number;
  /** draw the missile body (default true). Off for a missile kilometres from the lens: the sub-pixel lit body twinkles
   *  frame to frame on top of the glow (b02 samLaunch 12-frame check) */
  body?: boolean;
}> = ({ traj: tr, t, ground = 0, wind = [3, 0.2, 1.2], smokeLight, ceiling = 1e9, light = 1, burst = true, linger = 40, seed = 1, trailWidth = 1, glowMinPx = 4, body = true }) => {
  const ctxLight = useContext(SpriteLightContext);
  const amb = new THREE.Color(smokeLight ?? (ctxLight ? "#" + ctxLight.smoke.getHexString() : "#FFFFFF"));
  const W = new THREE.Vector3(...wind);
  const boost = samBoostLevel(t), sust = samSustainLevel(t, tr);
  const flying = t > 0 && t < tr.tEnd;
  const mPos = tr.pos(Math.max(0, t)), mDir = tr.dir(Math.max(0, t));
  const sep = t >= tr.tSep;
  const nozB = mPos.clone().addScaledVector(mDir, SAM_SPEC.dims.boosterEnd - 0.2);
  const nozS = mPos.clone().addScaledVector(mDir, -0.15);
  const warm = new THREE.Color(C.boosterFlame);

  // --- dust: thrown out radially from where the booster jet hits the ground, rolls and settles
  const P = useMemo(() => {
    const r = rng(seed * 41 + 11);
    const dust = Array.from({ length: 80 }).map(() => {
      const back = r() < 0.7;
      const a = back ? Math.PI + (r() - 0.5) * 2.2 : r() * Math.PI * 2;
      return { a, sp: 16 + r() * 30, delay: r() * r() * 1.3, s: 2 + r() * 2.5, rot: r() * 6, spin: (r() - 0.5) * 0.25, v: Math.floor(r() * 4), sh: 0.75 + r() * 0.4, up: 0.4 + r() * 1.2 };
    });
    // R5 (QA 2/12 "string of blue-grey spheres"): continuous sub-frame emission along the rail and first metres of climb,
    // many small puffs evenly spaced in emission time (jittered within their slot), so they merge into one column
    const NR = 56;
    const rail = Array.from({ length: NR }).map((_, i) => ({ u: (i + 0.5 + (r() - 0.5) * 0.7) / NR, off: [(r() - 0.5) * 1.4, (r() - 0.5) * 1.4, (r() - 0.5) * 1.4] as V3, s: 1.2 + r() * 1.6, rot: r() * 6, v: Math.floor(r() * 4), sh: 0.85 + r() * 0.3 }));
    return { dust, rail };
  }, [seed]);
  const smoke: Particle[] = [];
  const dustBase = new THREE.Color(C.dust);
  // ground point under the nozzle at ignition
  const d0h = new THREE.Vector3(tr.dir0.x, 0, tr.dir0.z).normalize();
  const g0 = tr.start.clone().addScaledVector(tr.dir0, SAM_SPEC.dims.boosterEnd).addScaledVector(d0h, -3);
  g0.y = ground;
  if (t > 0) {
    for (const d of P.dust) {
      const tau = t - d.delay;
      if (tau <= 0 || tau > 22) continue;
      const kk = 0.9;
      const reach = (d.sp / kk) * (1 - Math.exp(-kk * tau));
      const dirH = new THREE.Vector3(Math.sin(d.a), 0, Math.cos(d.a));
      // rotate the "back" fan into the launcher's frame
      const az = Math.atan2(tr.dir0.x, tr.dir0.z);
      dirH.applyAxisAngle(new THREE.Vector3(0, 1, 0), az);
      const p = g0.clone().addScaledVector(dirH, reach).addScaledVector(W, tau * 0.8);
      p.y = ground + d.up + tau * 0.55 + reach * 0.08;
      const size = d.s + 13 * (1 - Math.exp(-tau / 1.6)) + tau * 0.5;
      const alpha = Math.min(1, tau * 5) * Math.exp(-tau / 10) * 0.8;
      // lit by the booster while it is still low
      const hl = boost * Math.max(0, 1 - mPos.distanceTo(p) / 120) * light;
      const inner = (t > 0 ? smooth01(0, 0.12, t) * Math.exp(-Math.max(0, t - 0.12) / 0.9) * light : 0) * Math.exp(-p.distanceTo(g0) / 22);
      const col = dustBase.clone().multiplyScalar(d.sh).multiply(amb).add(warm.clone().multiplyScalar((hl * 1.1 + inner * 2.4) * d.sh));
      smoke.push({ p: [p.x, p.y, p.z], size, rot: d.rot + d.spin * tau, alpha, variant: d.v, col });
    }
    // thick exhaust cloud left along the rail and first metres of climb
    // the same ignition glow that lights the dust lights this column too (it was unlit slate in front of lit dust:
    // read as dark round holes in the cloud, QA 2/12); tone between the dust and the booster smoke
    const railBase = new THREE.Color(C.boostSmoke).lerp(dustBase, 0.5);
    const ignR = smooth01(0, 0.12, t) * Math.exp(-Math.max(0, t - 0.12) / 0.9) * light;
    for (const q of P.rail) {
      const te = 0.04 + q.u * 1.1; // emitted at (sub-frame, evenly spread)
      const tau = t - te;
      if (tau <= 0 || tau > 25) continue;
      const e = tr.pos(te).addScaledVector(tr.dir(te), SAM_SPEC.dims.boosterEnd - 1);
      const p = e.add(new THREE.Vector3(...q.off).multiplyScalar(1 + tau * 0.5)).addScaledVector(W, tau);
      p.y += tau * 0.6;
      const size = q.s + 6 * (1 - Math.exp(-tau / 1.8)) + tau * 0.3;
      const alpha = Math.min(1, tau * 6) * Math.exp(-tau / 12) * 0.5;
      const hl = boost * Math.max(0, 1 - mPos.distanceTo(p) / 90) * light;
      const inner = ignR * Math.exp(-p.distanceTo(g0) / 30);
      const col = railBase.clone().multiplyScalar(q.sh).multiply(amb).add(warm.clone().multiplyScalar((hl * 1.6 + inner * 2.4) * q.sh));
      smoke.push({ p: [p.x, p.y, p.z], size, rot: q.rot + tau * 0.05, alpha, variant: q.v, col });
    }
  }

  // --- trail ribbon
  const pts: TrailPt[] = [];
  const puffs: Particle[] = [];
  if (t > 0) {
    const step = 1 / 30;
    const r = rng(seed * 13 + 1);
    const tEnd = Math.min(t, tr.tEnd);
    let along = 0;
    let last: THREE.Vector3 | null = null;
    const trailCol = new THREE.Color(C.trail);
    const boostCol = new THREE.Color(C.boostSmoke);
    for (let te = 0.15, k = 0; te <= tEnd + 1e-6; te += step, k++) {
      const age = t - te;
      if (age > linger) {
        r();
        r();
        continue;
      }
      const inBoost = te < tr.tSep;
      const inGap = te >= tr.tSep && te < tr.tSust + 0.05;
      const base = tr.pos(te).addScaledVector(tr.dir(te), inBoost ? SAM_SPEC.dims.boosterEnd - 0.5 : -0.6);
      const j1 = r() - 0.5, j2 = r() - 0.5;
      // drift, slow rise, meander that grows with age
      const mea = new THREE.Vector3(Math.sin(te * 1.7 + seed) + j1 * 0.6, Math.sin(te * 1.3 + 2 + seed) * 0.6 + j2 * 0.4, Math.cos(te * 1.1 + seed)).multiplyScalar(Math.min(age, 12) * 0.35);
      const p = base.addScaledVector(W, age).add(mea);
      p.y += age * 0.25;
      const seg = last ? p.distanceTo(last) : 0;
      if (last) along += seg;
      last = p;
      const w = inBoost ? 1.8 + 7 * (1 - Math.exp(-age / 1.2)) + age * 0.35 : (1.4 + 4.5 * (1 - Math.exp(-age / 1.8)) + age * 0.32) * (trailWidth === 1 ? 1 : trailWidth * (0.7 + 0.3 * Math.min(1, age / 2)));
      let a = (inBoost ? 0.88 : 0.72) * Math.exp(-age / (linger * 0.45)) * smooth01(0, 0.05, age);
      if (inGap) a *= 0.08;
      if (te > tr.tBurn) a *= 1 - smooth01(tr.tBurn - 0.3, tr.tBurn + 0.2, te);
      if (te > tr.tEnd - 0.03) a *= 0.5;
      // the exhaust lights the fresh smoke: a hot core right behind the nozzle and a long, dim warm tail
      const lvl = (inBoost ? boost : sust) * light;
      const heat = (Math.exp(-age * 3.5) * 2.2 + Math.exp(-age * 0.8) * 0.35) * lvl;
      const c = (inBoost ? boostCol : trailCol).clone().multiply(amb).add(warm.clone().multiplyScalar(heat));
      pts.push({ p, t: tr.dir(te), w, a, c, along });
      // soft body for the ribbon: one puff every other sample, faint, so they overlap into a continuous volume (no beads)
      // only where the samples are close enough for the puffs to overlap (slow, low part of the climb): at speed the
      // samples are 15–30 m apart and puffs there read as a string of beads (b02 samLaunch 2/12), the ribbon alone stays
      if (k % 2 === 0 && age > 0.3 && seg * 2 < w * 1.3 * 0.7) puffs.push({ p: [p.x, p.y, p.z], size: w * 1.3, rot: te * 3, alpha: a * 0.14, variant: k % 4, col: c.clone().multiplyScalar(0.95) });
    }
  }

  // --- flames
  const glows: GlowItem[] = [];
  const flameF: Particle[] = [];
  if (boost > 0 && !sep) {
    const fc = new THREE.Color(C.boosterFlame), core = new THREE.Color(C.flameCore);
    glows.push({ p: nozB, size: 2.4, col: core.clone().multiplyScalar(5 * boost) });
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const p = nozB.clone().addScaledVector(mDir, -(0.6 + u * 11 * Math.min(1, t * 3)));
      glows.push({ p, size: 2.6 * (1 - u * 0.55), col: fc.clone().lerp(new THREE.Color("#E07A30"), u).multiplyScalar(3.2 * boost * (1 - u * 0.75)) });
      flameF.push({ p: [p.x, p.y, p.z], size: 2.2 * (1 - u * 0.4), rot: i * 1.7 + t * 9, alpha: boost * (1 - u) * 0.9, variant: i % 4, col: fc.clone().multiplyScalar(3) });
    }
  }
  if (sust > 0 && flying) {
    const fc = new THREE.Color(C.sustainerFlame);
    const flick = 1 + 0.04 * Math.sin(t * 29) + 0.03 * Math.sin(t * 47.3);
    glows.push({ p: nozS, size: 1.3, col: new THREE.Color(C.flameCore).multiplyScalar(5 * sust * flick) });
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      glows.push({ p: nozS.clone().addScaledVector(mDir, -(0.4 + u * 4.5)), size: 1.4 * (1 - u * 0.5), col: fc.clone().multiplyScalar(2.6 * sust * (1 - u * 0.7)) });
    }
  }
  // separation: a puff where the stages part
  const sepT = t - tr.tSep;
  if (sepT > 0 && sepT < 6) {
    const sp = tr.pos(tr.tSep).addScaledVector(W, sepT);
    smoke.push({ p: [sp.x, sp.y, sp.z], size: 3 + sepT * 2.5, rot: 1, alpha: Math.exp(-sepT / 2) * 0.6, variant: 2, col: new THREE.Color(C.boostSmoke).multiply(amb) });
  }

  // --- the missile itself
  let missile: React.ReactNode = null;
  if (t < tr.tEnd && body) {
    const q = quatFromDir(mDir);
    missile = <V750 stage={sep ? "sustainer" : "full"} position={mPos} quaternion={q} shadow={t < 2} />;
  }
  let booster: React.ReactNode = null;
  if (sep && sepT < 30) {
    const bp = boosterPose(tr, sepT, seed);
    if (bp.pos.y > ground + 1) booster = <V750 stage="booster" position={bp.pos} quaternion={bp.quat} shadow={false} />;
    // a little residual smoke behind the tumbling booster
    if (sepT < 2.5) smoke.push({ p: [bp.pos.x, bp.pos.y, bp.pos.z], size: 1.5 + sepT, rot: sepT, alpha: (1 - sepT / 2.5) * 0.4, variant: 1, col: new THREE.Color(C.boostSmoke).multiply(amb) });
  }

  const Lb = boost * light, Ls = sust * light * (flying ? 1 : 0);
  // the jet hitting the ground lights the dust from inside for about a second
  const ign = t > 0 ? smooth01(0, 0.12, t) * Math.exp(-Math.max(0, t - 0.12) / 0.9) * light : 0;
  return (
    <group>
      {missile}
      {booster}
      {ign > 0.01 ? <pointLight position={[g0.x, g0.y + 2.5, g0.z]} intensity={5000 * ign} distance={75} decay={2} color="#FFB868" /> : null}
      {Lb > 0.01 ? <pointLight position={nozB.clone().addScaledVector(mDir, -3)} intensity={11000 * Lb} distance={300} decay={2} color={C.boosterFlame} /> : null}
      {Ls > 0.01 ? <pointLight position={nozS.clone().addScaledVector(mDir, -1.5)} intensity={6000 * Ls} distance={200} decay={2} color={C.sustainerFlame} /> : null}
      <TrailRibbon pts={pts} max={Math.ceil((linger + 1) * 30) + 8} ceil={ceiling} />
      {puffs.length ? <SpriteCloud items={puffs} kind="smoke" max={700} selfLit /> : null}
      {smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={160} selfLit /> : null}
      {flameF.length ? <SpriteCloud items={flameF} kind="fire" max={10} /> : null}
      {glows.length ? <GlowPoints items={glows} max={16} minPx={glowMinPx} /> : null}
      {burst && tr.burst && t >= tr.tEnd ? <SamBurst at={tr.burst} t={t - tr.tEnd} seed={seed} wind={wind} smokeLight={amb.getStyle()} light={light} speed={tr.S[tr.n - 1]} dir={[tr.D[(tr.n - 1) * 3], tr.D[(tr.n - 1) * 3 + 1], tr.D[(tr.n - 1) * 3 + 2]]} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Proximity burst

/**
 * SA-2 warhead burst at `at` (beside / ahead of the target, never on it). t = seconds since the burst; `dir` = the missile's
 * flight direction at the burst (fragments spray in a cone along it, carried forward by the missile's speed).
 * 1. flash: white-orange, rises over 0.12 s (flash safety), decays in ~0.35 s, lights the surroundings;
 * 2. fireball: short-lived, expands to ~20 m and cools from white to dull orange within ~0.9 s;
 * 3. fragments: a forward cone of fast sparks, each fading in a few tenths of a second;
 * 4. smoke: a dark grey-black cloud made of soft growing puffs that STAYS where it burst (world space), billows out,
 *    drifts slowly with the wind and thins over ~35 s; a short smoky smear continues along the missile's direction;
 * (No shock ring: a visible shell read as a grey disc in the 12-frame check.)
 */
export const SamBurst: React.FC<{ at: V3; t: number; dir?: V3; size?: number; seed?: number; wind?: V3; smokeLight?: string; light?: number; speed?: number }> = ({
  at,
  t,
  dir = [0, 1, 0],
  size = 1,
  seed = 1,
  wind = [3, 0.2, 1.2],
  smokeLight,
  light = 1,
  speed = 700,
}) => {
  const ctxLight = useContext(SpriteLightContext);
  const amb = new THREE.Color(smokeLight ?? (ctxLight ? "#" + ctxLight.smoke.getHexString() : "#FFFFFF"));
  const P = useMemo(() => {
    const r = rng(seed * 59 + 17);
    const ax = new THREE.Vector3(...dir).normalize();
    const u = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const w = new THREE.Vector3().crossVectors(ax, u);
    // fragments: a cone around the flight direction (half-angle up to ~50°), the missile's own speed carries them forward
    const sparks = Array.from({ length: 160 }).map(() => {
      const a = r() * Math.PI * 2, c = Math.pow(r(), 0.7) * 0.85;
      const d = ax.clone().multiplyScalar(Math.cos(c)).addScaledVector(u, Math.sin(c) * Math.cos(a)).addScaledVector(w, Math.sin(c) * Math.sin(a)).normalize();
      return { d, sp: (350 + r() * 450) * size, life: 0.12 + r() * 0.3, len: 5 + r() * 10 };
    });
    // smoke: a main cloud and a smear along the flight direction (the burst moves on a few metres while it forms)
    const puff = Array.from({ length: 44 }).map((_, i) => {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      const smear = i >= 30;
      const off = smear ? ax.clone().multiplyScalar((6 + r() * 26) * size) : new THREE.Vector3();
      return {
        d: new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b) * 0.7, Math.sin(b) * Math.sin(a)),
        off,
        k: i < 4 ? 0.1 : 0.3 + r() * 0.8,
        s: (smear ? 0.5 : 0.75) + r() * 0.55,
        rot: r() * 6,
        spin: (r() - 0.5) * 0.12,
        v: Math.floor(r() * 4),
        sh: 0.75 + r() * 0.45,
        delay: smear ? 0.02 + r() * 0.08 : r() * 0.05,
      };
    });
    const fire = Array.from({ length: 12 }).map(() => ({ d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), k: 0.2 + r() * 0.8, rot: r() * 6, v: Math.floor(r() * 4) }));
    return { sparks, puff, fire, ax };
  }, [seed, size, dir]);
  const sparkMesh = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 5);
    g.rotateX(Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.spark).multiplyScalar(6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const im = new THREE.InstancedMesh(g, m, 160);
    im.frustumCulled = false;
    im.layers.set(LAYER_FX);
    im.renderOrder = 9;
    return im;
  }, []);
  if (t < 0) return null;
  const A = new THREE.Vector3(...at);
  const W = new THREE.Vector3(...wind);
  const flash = smooth01(0, 0.12, t) * Math.exp(-Math.max(0, t - 0.12) * 6);
  const fireK = smooth01(0, 0.1, t) * (1 - smooth01(0.2, 0.6, t));
  // sparks
  const o = new THREE.Object3D();
  let live = 0;
  P.sparks.forEach((s, i) => {
    const on = t < s.life;
    const k = on ? Math.pow(1 - t / s.life, 2) : 0;
    const dist = s.sp * t * (1 - 0.3 * t) + speed * 0.5 * t;
    o.position.copy(A).addScaledVector(s.d, dist);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.d);
    o.scale.set(0.14 * size, 0.14 * size, on ? s.len * Math.min(1, t * 25) : 0.0001);
    o.updateMatrix();
    sparkMesh.setMatrixAt(i, o.matrix);
    sparkMesh.setColorAt(i, new THREE.Color(k, k * 0.88, k * 0.7));
    if (on) live++;
  });
  sparkMesh.instanceMatrix.needsUpdate = true;
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  // fireball (additive fire sprites)
  const fireItems: Particle[] = fireK > 0.01
    ? P.fire.map((f) => {
        const u = Math.min(1, t / 0.5);
        const col = new THREE.Color("#FFE6B8").lerp(new THREE.Color("#D8642A"), Math.min(1, u * 1.6)).multiplyScalar(3.2 * fireK);
        const rad = size * 9 * f.k * (1 - Math.exp(-t * 8));
        return { p: [A.x + f.d.x * rad, A.y + f.d.y * rad, A.z + f.d.z * rad], size: size * (4 + 12 * (1 - Math.exp(-t * 6))), rot: f.rot + t * 2, alpha: fireK * 0.8, variant: f.v, col };
      })
    : [];
  // smoke: world space, billows, slow drift, long life
  const life = 36;
  const smoke: Particle[] = [];
  if (t < life)
    for (const p of P.puff) {
      const tt = t - p.delay;
      if (tt <= 0) continue;
      const grow = 1 - Math.exp(-tt * 3.2);
      const rad = size * 18 * p.k * grow + tt * 0.5 * size;
      const fade = Math.min(1, tt * 7) * (1 - smooth01(12, life, tt));
      const hot = Math.exp(-tt * 3) * light; // lit from inside by the fireball at first
      // dark grey-black, but with enough moonlit grey that it reads against a night sky (not a black hole, not "dirt")
      const c = new THREE.Color(C.burstSmoke).lerp(new THREE.Color("#6E6C6A"), 0.45).multiplyScalar(p.sh * 1.2).multiply(amb).add(new THREE.Color("#E8904A").multiplyScalar(hot * 1.2));
      smoke.push({
        p: [A.x + p.off.x + p.d.x * rad + W.x * tt, A.y + p.off.y + p.d.y * rad + W.y * tt - tt * 0.15, A.z + p.off.z + p.d.z * rad + W.z * tt],
        size: size * p.s * (7 + 28 * (1 - Math.exp(-tt * 1.2)) + tt * 0.8),
        rot: p.rot + p.spin * tt,
        alpha: fade * 0.92,
        variant: p.v,
        col: c,
      });
    }
  const glows: GlowItem[] = [];
  if (flash > 0.01) glows.push({ p: A, size: 30 * size, col: new THREE.Color(C.burstFlash).multiplyScalar(6 * flash) });
  return (
    <group>
      {smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={44} selfLit /> : null}
      {fireItems.length ? <SpriteCloud items={fireItems} kind="fire" max={12} /> : null}
      {live > 0 ? <primitive object={sparkMesh} /> : null}
      {glows.length ? <GlowPoints items={glows} max={2} minPx={6} /> : null}
      {flash + fireK > 0.01 ? <pointLight position={A} intensity={(2.5e6 * flash + 5e5 * fireK) * light * size} distance={0} decay={2} color={C.burstFlash} /> : null}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Anti-aircraft artillery bursts (57 mm / 100 mm): FlakBurst puffs with a short glow that stays visible far away

export const AAABurst: React.FC<{ at: V3; t: number; caliber?: 57 | 100; seed?: number; wind?: V3; night?: boolean }> = ({ at, t, caliber = 57, seed = 1, wind = [3, 0.2, 1.2], night }) => {
  const ctxLight = useContext(SpriteLightContext);
  const isNight = night ?? !!ctxLight;
  const P = useMemo(() => {
    const r = rng(seed * 13 + 5);
    return Array.from({ length: 12 }).map((_, i) => {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      return { d: [Math.sin(b) * Math.cos(a), Math.cos(b) * 0.7, Math.sin(b) * Math.sin(a)] as V3, k: i === 0 ? 0 : 0.4 + r() * 0.8, s: 0.8 + r() * 0.6, rot: r() * 6, v: Math.floor(r() * 4), sh: 0.85 + r() * 0.3 };
    });
  }, [seed]);
  if (t < 0) return null;
  const big = caliber === 100;
  const size = big ? 3.2 : 1.6;
  // flash: rises over 0.12 s (flash safety), then a quick decay
  const core = smooth01(0, 0.12, t) * Math.exp(-Math.max(0, t - 0.12) * 9);
  if (!isNight)
    return (
      <group>
        <FlakBurst at={at} t={t} size={size} seed={seed} wind={wind} color={big ? "#2E2B28" : "#3A3632"} life={big ? 16 : 11} />
        {core > 0.01 ? <GlowPoints items={[{ p: at, size: size * 5, col: new THREE.Color("#FFD9A0").multiplyScalar(4 * core) }]} max={1} minPx={4} /> : null}
      </group>
    );
  // night: a light-grey puff (reads against the dark sky and does not look like dirt on moonlit cloud), warm for an instant
  const life = big ? 14 : 9;
  if (t > life) return null;
  const grow = 1 - Math.exp(-t * 6);
  const fade = smooth01(0, 0.12, t) * (1 - smooth01(life * 0.35, life, t));
  const grey = new THREE.Color(big ? "#8C8A86" : "#9A9894"), warm = new THREE.Color("#FFC890");
  const items: Particle[] = P.map((p) => {
    const rad = size * 2.4 * p.k * grow + t * 0.08 * size;
    return {
      p: [at[0] + p.d[0] * rad + wind[0] * t, at[1] + p.d[1] * rad + wind[1] * t, at[2] + p.d[2] * rad + wind[2] * t],
      size: size * p.s * (1.4 + 3 * (1 - Math.exp(-t * 2.5)) + t * 0.12),
      rot: p.rot + t * 0.05,
      alpha: fade * 0.7,
      variant: p.v,
      col: grey.clone().multiplyScalar(p.sh * 0.55).add(warm.clone().multiplyScalar(core * 1.5)),
    };
  });
  return (
    <group>
      <SpriteCloud items={items} kind="smoke" max={12} selfLit />
      {core > 0.01 ? <GlowPoints items={[{ p: at, size: size * 5, col: new THREE.Color("#FFD9A0").multiplyScalar(4 * core) }]} max={1} minPx={4} /> : null}
    </group>
  );
};

/** A barrage: bursts scattered in a box at a steady rate (deterministic). box = [x0, x1, y0, y1, z0, z1]. */
export const FlakBarrage: React.FC<{ t: number; box: [number, number, number, number, number, number]; rate?: number; caliber?: 57 | 100; seed?: number; wind?: V3; t0?: number; night?: boolean }> = ({
  t,
  box,
  rate = 3,
  caliber = 57,
  seed = 1,
  wind,
  t0 = -12,
  night,
}) => {
  const life = caliber === 100 ? 16 : 11;
  const bursts = useMemo(() => {
    const r = rng(seed * 71 + 5);
    const out: { at: V3; tb: number }[] = [];
    for (let tb = t0; tb < 60; tb += (1 / rate) * (0.4 + r() * 1.2)) out.push({ tb, at: [box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4])] });
    return out;
  }, [box, rate, seed, t0]);
  return (
    <group>
      {bursts.map((b, i) => (t - b.tb >= 0 && t - b.tb < life ? <AAABurst key={i} at={b.at} t={t - b.tb} caliber={caliber} seed={seed * 100 + i} wind={wind} night={night} /> : null))}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Atmosphere helpers for the lab shots (the sky builder owns the real sky): horizon glow and a cloud deck

const glowTex = () =>
  canvasTex("samglow2", 512, 512, (g) => {
    const grd = g.createRadialGradient(256, 256, 2, 256, 256, 250);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.3, "rgba(255,255,255,0.5)");
    grd.addColorStop(0.7, "rgba(255,255,255,0.1)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
  }, [1, 1], false);

/** A broad warm glow sitting on the horizon (a city's fires and lights reflected in haze), `dist` m away toward `az`. */
export const SamHorizonGlow: React.FC<{ center: V3; az: number; dist?: number; width?: number; height?: number; color?: string; strength?: number }> = ({
  center,
  az,
  dist = 9000,
  width = 9000,
  height = 1600,
  color = C.cityGlow,
  strength = 0.9,
}) => {
  const p: V3 = [center[0] + Math.sin(az) * dist, center[1], center[2] + Math.cos(az) * dist];
  return (
    <mesh position={p} rotation={[0, az + Math.PI, 0]} layers={LAYER_FX} renderOrder={-5}>
      <planeGeometry args={[width, height * 2]} />
      <meshBasicMaterial map={glowTex()} color={new THREE.Color(color).multiplyScalar(strength)} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
};

/** A broken cloud deck of big soft puffs at height y (light from below: `under` colour). */
export const SamCloudDeck: React.FC<{ center: V3; y: number; size?: number; n?: number; seed?: number; color?: string; under?: string; t?: number; puff?: number; alpha?: number }> = ({
  center,
  y,
  size = 9000,
  n = 16,
  seed = 1,
  color = "#1C2230",
  under = "#5A4636",
  t = 0,
  puff = 900,
  alpha = 0.85,
}) => {
  const items = useMemo(() => {
    const r = rng(seed * 19 + 3);
    const out: { x: number; z: number; dy: number; s: number; rot: number; v: number; sh: number }[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (r() < 0.12) continue;
        out.push({ x: center[0] + ((i + r()) / n - 0.5) * size, z: center[2] + ((j + r()) / n - 0.5) * size, dy: (r() - 0.5) * 120, s: puff * (0.7 + r() * 0.8), rot: r() * 6, v: Math.floor(r() * 4), sh: 0.75 + r() * 0.5 });
      }
    return out;
  }, [center, size, n, seed, puff]);
  const base = new THREE.Color(color), lit = new THREE.Color(under);
  const P: Particle[] = items.map((c) => {
    const dd = Math.hypot(c.x - center[0], c.z - center[2]) / (size * 0.5);
    return { p: [c.x + t * 4, y + c.dy, c.z + t * 1.5], size: c.s, rot: c.rot, alpha: alpha * (1 - smooth01(0.7, 1, dd)), variant: c.v, col: base.clone().lerp(lit, 0.35 * c.sh).multiplyScalar(c.sh) };
  });
  return <SpriteCloud items={P} kind="smoke" max={items.length} selfLit />;
};

/** Small helper for scenes: darker version of a spec colour. */
export const samShade = (k: keyof typeof C, f: number) => "#" + shade(C[k], f).getHexString();

// ---------------------------------------------------------------------------------------------
// Inside the Fan Song control van at night: guidance consoles, a green phosphor scope with jamming and three target
// dots, generic operator silhouettes seen from behind (no faces, no insignia). Origin: van floor centre; the console
// wall is at +X, the operators face +X. Only ONE strong red element (the warning lamp); everything else amber/green.

const scopeVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const scopeFrag = /* glsl */ `
varying vec2 vUv;
uniform float uTime, uK, uJam, uFrame; uniform vec3 uDots[3];
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// smooth value noise (no hard cell edges, so a macro lens never shows square pixels)
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  // graticule (anti-aliased by the screen-space derivative, so it stays a fine line at any lens)
  vec2 gq = abs(fract(p * 2.5 + 0.5) - 0.5) / 2.5;
  vec2 gw = max(fwidth(p) * 0.9, vec2(0.004));
  float grid = max(1.0 - smoothstep(0.0, gw.x, gq.x), 1.0 - smoothstep(0.0, gw.y, gq.y)) * 0.1;
  // receiver noise "grass": a per-pixel grain (screen space: never magnified) over a fine smooth speckle on the face
  float fr = uFrame * 0.731;
  float px = h(gl_FragCoord.xy + vec2(fr * 17.0, fr * 29.0));
  // speckle cell size follows the screen footprint (~2 px whatever the lens), so the macro shows grain, not blocks
  float cell = clamp(0.45 / max(fwidth(p.x), 1e-5), 60.0, 3000.0);
  float sp = vn(p * cell + vec2(fr * 13.1, fr * 7.7));
  float grass = pow(px, 6.0) * 0.35 + pow(sp, 4.0) * 0.4;
  // barrage-jamming strobes: soft vertical bands of streaky noise that drift slowly (streaks interpolated, no blocks)
  float jam = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float cx = sin(uTime * 0.23 + fi * 2.1) * 0.55;
    float w = 0.05 + 0.03 * sin(uTime * 0.5 + fi * 1.7);
    float streak = vn(vec2(p.y * 140.0, uFrame * 3.1 + fi * 13.0)) * 0.7 + 0.3 * h(gl_FragCoord.yy * vec2(1.0, 0.37) + fr + fi);
    jam += exp(-pow((p.x - cx) / w, 2.0)) * (0.35 + 0.65 * streak);
  }
  jam *= uJam;
  // three separate small returns: a tight bright core, a slightly wider (along-range) smear, a faint short halo
  float dots = 0.0;
  for (int i = 0; i < 3; i++) {
    vec2 d = p - uDots[i].xy;
    d.x *= 0.75;
    float q = dot(d, d);
    dots += exp(-q * 5200.0) * 1.3 + exp(-q * 1500.0) * 0.32 + exp(-q * 380.0) * 0.05;
  }
  vec3 green = vec3(0.32, 1.0, 0.52);
  vec3 col = vec3(0.006, 0.022, 0.012) + green * (grid + grass * 0.45 + jam * 0.55) + mix(green, vec3(0.75, 1.0, 0.8), 0.4) * dots * 1.5;
  col *= 1.0 - smoothstep(0.86, 1.0, r) * 0.7;
  gl_FragColor = vec4(col * uK, 1.0);
}`;

/** Round phosphor scope face (radius r), facing +Z of its group. `dots`: three target positions in -1..1. */
export const RadarScope: React.FC<{ r?: number; t: number; dots: [number, number][]; jam?: number; k?: number }> = ({ r = 0.17, t, dots, jam = 0.8, k = 1 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: scopeVert,
        fragmentShader: scopeFrag,
        uniforms: { uTime: { value: 0 }, uK: { value: 1 }, uJam: { value: 0.8 }, uFrame: { value: 0 }, uDots: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } },
      }),
    [],
  );
  mat.uniforms.uTime.value = t;
  mat.uniforms.uFrame.value = Math.floor(t * 30);
  mat.uniforms.uK.value = k;
  mat.uniforms.uJam.value = jam;
  (mat.uniforms.uDots.value as THREE.Vector3[]).forEach((v, i) => v.set(dots[i]?.[0] ?? 9, dots[i]?.[1] ?? 9, 0));
  return (
    <group>
      <mesh material={mat} layers={LAYER_FX}>
        <circleGeometry args={[r, 48]} />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <torusGeometry args={[r * 1.04, r * 0.07, 8, 48]} />
        <meshStandardMaterial color="#1C1E1C" roughness={0.6} metalness={0.4} />
      </mesh>
    </group>
  );
};

const Anchor = React.forwardRef<THREE.Group, { pos: V3 }>(({ pos }, ref) => <group ref={ref} position={pos} />);
Anchor.displayName = "SamAnchor";
/** plain period uniform, no badges (generic figures) */
const OPS_DRESS = { jacket: "#4A5034", trousers: "#3E4030", collar: true };
const OP_Z = [-1.35, 0];
const OP_X = 0.16;
const WHEEL_X = 0.36, WHEEL_Y = 0.88, WHEEL_R = 0.085;
/** the operators track by hand: each wheel turns a little back and forth (rad) */
const wheelAngle = (t: number, i: number) => 0.22 * Math.sin(t * 0.55 + i * 1.9) + 0.08 * Math.sin(t * 1.3 + i);
/** grip point on top of the rim (palm resting on it, fingers wrapped over), following the wheel's turn */
const gripPt = (c: V3, a: number): V3 => [c[0] - 0.035, c[1] + Math.cos(a) * (WHEEL_R + 0.012), c[2] - Math.sin(a) * (WHEEL_R + 0.012)];

/**
 * 1972 air-defence crew look for the shared Trooper (whose "pavn" dress is the 1954 field kit): after the figure is dressed,
 * repaint arms/torso as a plain olive long-sleeve shirt down to the wrist, the feet as dark canvas shoes, and hide the field
 * gear (webbing straps, pouches, canteen, rubber-tyre sandals). Purely local to the figures inside this group.
 */
const CREW_SHIRT = new THREE.Color("#2E3628"), CREW_SHOE = new THREE.Color("#262019"), CREW_TROUSER = new THREE.Color("#3E4030");
const GEAR_COLS = ["#4A3F2C", "#5B5A44", "#1C1B19"].flatMap((h) => [0.8, 0.9, 1, 1.1, 1.15, 1.2].map((k) => shade(h, k)));
const CrewDress: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = React.useRef<THREE.Group>(null);
  useFrame(() => {
    const root = ref.current;
    if (!root) return;
    // R1: the operators' hands GRIP the wheel rims: curl every finger (thumb less) from the bind pose, after the Trooper
    // pose has placed the palms on the rim anchors (this runs later in the frame)
    root.traverse((o) => {
      const w = o.userData.work as { curl?: { bone: THREE.Object3D; axis: THREE.Vector3; k: number; finger: string; bind: THREE.Quaternion; last: THREE.Quaternion }[] } | undefined;
      if (!w?.curl) return;
      let p = o.parent, op = false;
      while (p) {
        if (p.name === "samOperator") {
          op = true;
          break;
        }
        p = p.parent;
      }
      if (!op) return;
      for (const c of w.curl) {
        const a = (c.finger === "thumb" ? 0.55 : 0.9) * c.k * 1.9;
        c.bone.quaternion.copy(c.bind).multiply(new THREE.Quaternion().setFromAxisAngle(c.axis, a));
        c.last.copy(c.bone.quaternion);
      }
    });
    root.traverse((m) => {
      const sm = m as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh && sm.geometry.attributes.color && sm.geometry.attributes.skinIndex && sm.geometry.userData.crewDressed !== sm.geometry.uuid) {
        const g = sm.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, col = g.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < si.count; i++) {
          let best = 0, bi = 0, fore = 0;
          for (let k = 0; k < 4; k++) {
            if (sw.getComponent(i, k) > best) (best = sw.getComponent(i, k)), (bi = si.getComponent(i, k));
            if (/^lowerarm/.test(sm.skeleton.bones[si.getComponent(i, k)]?.name ?? "")) fore += sw.getComponent(i, k);
          }
          const name = sm.skeleton.bones[bi]?.name ?? "";
          // long sleeves down to the wrist: anything still partly on the forearm bone is sleeve, the hand stays skin
          if (/^(upperarm|lowerarm|clavicle|spine)/.test(name) || (/^hand_/.test(name) && fore > 0.12)) col.setXYZ(i, CREW_SHIRT.r, CREW_SHIRT.g, CREW_SHIRT.b);
          else if (/^(foot|ball)/.test(name)) col.setXYZ(i, CREW_SHOE.r, CREW_SHOE.g, CREW_SHOE.b);
          else if (/^(thigh|calf|pelvis)/.test(name)) col.setXYZ(i, CREW_TROUSER.r, CREW_TROUSER.g, CREW_TROUSER.b);
        }
        col.needsUpdate = true;
        sm.geometry.userData.crewDressed = sm.geometry.uuid;
        return;
      }
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh || sm.isSkinnedMesh || !mesh.visible) return;
      // only gear hung on the body bones (not the handset in the hand)
      let p: THREE.Object3D | null = mesh.parent, onBody = false;
      while (p && p !== root) {
        if (/^(spine|pelvis|foot|ball|calf|thigh)/.test(p.name)) onBody = true;
        if (/^(hand|index|middle|thumb|ring|pinky)/.test(p.name)) {
          onBody = false;
          break;
        }
        p = p.parent;
      }
      if (!onBody) return;
      const mc = (mesh.material as THREE.MeshStandardMaterial).color;
      if (!mc) return;
      if (mesh.geometry.type === "TorusGeometry") return; // keep the trouser belt and the shirt collar
      const gp = (mesh.geometry as THREE.BoxGeometry).parameters as { width?: number; depth?: number; radiusTop?: number } | undefined;
      // webbing strap pieces (3 cm x 8 mm boxes), belt pouches, canteen, sandal parts
      if (gp && ((gp.width === 0.03 && gp.depth === 0.008) || (gp.width === 0.075 && gp.depth === 0.04) || gp.radiusTop === 0.045)) {
        mesh.visible = false;
        return;
      }
      if (/^(foot|ball)/.test(mesh.parent?.name ?? "")) {
        mesh.visible = false;
        return;
      }
      if (GEAR_COLS.some((c) => Math.abs(c.r - mc.r) + Math.abs(c.g - mc.g) + Math.abs(c.b - mc.b) < 0.03)) mesh.visible = false;
    });
  }, 0.9);
  return <group ref={ref}>{children}</group>;
};

export const RadarCabin: React.FC<{ t: number; dots?: (t: number) => [number, number][]; crew?: boolean }> = ({ t, dots, crew = true }) => {
  const hand = [React.useRef<THREE.Group>(null), React.useRef<THREE.Group>(null), React.useRef<THREE.Group>(null), React.useRef<THREE.Group>(null)];
  const handset = React.useRef<THREE.Object3D | null>(null);
  const phoneBox = React.useRef<THREE.Group>(null);
  const ribs = useMemo(() => paintMat("#3C463A", { rough: 0.85, map: ribTex() }), []);
  const mats = useMemo(
    () => ({
      panel: paintMat("#465046", { rough: 0.7, metal: 0.2 }),
      dark: paintMat("#1E221E", { rough: 0.8, metal: 0.3 }),
      floor: paintMat("#2A2824", { rough: 0.95, metal: 0 }),
      person: new THREE.MeshStandardMaterial({ color: "#2A2C28", roughness: 0.9 }),
      gear: new THREE.MeshStandardMaterial({ color: "#121312", roughness: 0.6 }),
      amber: new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFB05A").multiplyScalar(2.2), toneMapped: false }),
      amberDim: new THREE.MeshBasicMaterial({ color: new THREE.Color("#C88A48").multiplyScalar(0.9), toneMapped: false }),
      red: new THREE.MeshBasicMaterial({ color: new THREE.Color("#B3261E").multiplyScalar(3.2), toneMapped: false }),
      meter: new THREE.MeshBasicMaterial({ color: new THREE.Color("#C8B890").multiplyScalar(0.12), toneMapped: false }),
    }),
    [],
  );
  const G = useMemo(() => {
    const W = 2.3, H = 2.0, L = 5.6;
    const shell = merge([boxG(W, 0.04, L, [0, H, 0]), boxG(0.04, H, L, [-W / 2, H / 2, 0]), boxG(0.04, H, L, [W / 2, H / 2, 0]), boxG(W, H, 0.04, [0, H / 2, L / 2]), boxG(W, H, 0.04, [0, H / 2, -L / 2])]);
    const panel: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], amber: THREE.BufferGeometry[] = [], amberDim: THREE.BufferGeometry[] = [], meter: THREE.BufferGeometry[] = [];
    // three console bays along the +X wall with a desk
    const bays = [-1.35, 0, 1.35];
    const r = rng(41);
    for (const z of bays) {
      panel.push(new RoundedBoxGeometry(0.5, 1.75, 1.25, 2, 0.03).translate(W / 2 - 0.27, 0.95, z));
      dark.push(boxG(0.02, 1.4, 1.1, [W / 2 - 0.53, 1.05, z]));
      // knobs and switches
      for (let i = 0; i < 14; i++) {
        const y = 0.85 + Math.floor(i / 7) * 0.12 + (z === 0 ? 0 : 0.3), zz = z - 0.42 + (i % 7) * 0.14;
        dark.push(cylG(0.018, 0.03, [W / 2 - 0.55, y, zz], [0, 0, Math.PI / 2], 10));
      }
      for (let i = 0; i < 4; i++) meter.push(boxG(0.01, 0.07, 0.1, [W / 2 - 0.545, 1.62, z - 0.36 + i * 0.24]));
      for (let i = 0; i < 6; i++) (r() < 0.5 ? amber : amberDim).push(new THREE.SphereGeometry(0.012, 8, 6).translate(W / 2 - 0.55, 1.5, z - 0.4 + i * 0.16));
    }
    panel.push(boxG(0.45, 0.04, 4.2, [W / 2 - 0.72, 0.74, 0]));
    // cable trays and conduits on the ceiling, a dim blackout lamp
    dark.push(boxG(0.3, 0.06, L - 0.2, [0.3, H - 0.1, 0]), cylG(0.03, L - 0.3, [-0.6, H - 0.08, 0], [Math.PI / 2, 0, 0], 8), cylG(0.02, L - 0.3, [-0.7, H - 0.08, 0], [Math.PI / 2, 0, 0], 8));
    dark.push(boxG(0.06, 1.8, 0.8, [-W / 2 + 0.04, 0.95, -2.3])); // door
    // equipment racks on the back wall (-X)
    panel.push(new RoundedBoxGeometry(0.45, 1.6, 1.6, 2, 0.03).translate(-W / 2 + 0.24, 0.82, 1.4));
    // operators' handwheels (manual tracking) standing on the desk, and their stools
    const wheels: THREE.BufferGeometry[] = [];
    for (const z of OP_Z)
      for (const k of [-1, 1]) {
        const c = new THREE.Vector3(WHEEL_X, WHEEL_Y, z + k * 0.19);
        wheels.push(cylG(0.02, 0.2, [c.x + 0.1, c.y, c.z], [0, 0, Math.PI / 2], 8), boxG(0.12, 0.16, 0.1, [c.x + 0.2, 0.82, c.z]));
        dark.push(cylG(0.012, 0.06, [c.x - 0.02, c.y + 0.06, c.z + 0.05], [0, 0, Math.PI / 2], 6));
      }
    for (const z of OP_Z) dark.push(cylG(0.19, 0.04, [OP_X - 0.06, 0.41, z], [0, 0, 0], 20), cylG(0.03, 0.4, [OP_X - 0.06, 0.2, z], [0, 0, 0], 8), cylG(0.2, 0.02, [OP_X - 0.06, 0.01, z], [0, 0, 0], 20));
    dark.push(boxG(0.12, 0.26, 0.2, [-W / 2 + 0.1, 1.2, -0.95])); // field telephone on the back wall
    // one handwheel (rim, three spokes, crank knob) about its own centre; it turns about X
    const o0 = new THREE.Vector3();
    const wheel = merge([
      new THREE.TorusGeometry(WHEEL_R, 0.012, 8, 32).rotateY(Math.PI / 2),
      ...[0, 1, 2].map((sp) => rodG(o0, new THREE.Vector3(0, Math.cos((sp / 3) * Math.PI * 2) * WHEEL_R, Math.sin((sp / 3) * Math.PI * 2) * WHEEL_R), 0.007, 5)),
      cylG(0.022, 0.03, [0, 0, 0], [0, 0, Math.PI / 2], 12),
      cylG(0.012, 0.06, [-0.03, -WHEEL_R * 0.7, WHEEL_R * 0.7], [0, 0, Math.PI / 2], 6),
    ]);
    return { wheel, wheels: merge(wheels), shell, panel: merge(panel), dark: merge(dark), amber: merge(amber), amberDim: merge(amberDim), meter: merge(meter), W, H };
  }, []);
  const d = dots ? dots(t) : ([[-0.2 + t * 0.008, 0.25 - t * 0.01], [-0.1 + t * 0.008, 0.2 - t * 0.01], [0.02 + t * 0.008, 0.27 - t * 0.01]] as [number, number][]);
  const x = G.W / 2 - 0.56;
  return (
    <group>
      <mesh geometry={G.shell} material={ribs} receiveShadow />
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow>
        <planeGeometry args={[2.3, 5.6]} />
      </mesh>
      <mesh geometry={G.panel} material={mats.panel} castShadow receiveShadow />
      <mesh geometry={G.dark} material={mats.dark} castShadow />
      <mesh geometry={G.amber} material={mats.amber} />
      <mesh geometry={G.amberDim} material={mats.amberDim} />
      <mesh geometry={G.meter} material={mats.meter} />
      {/* main scope (centre bay) and two smaller ones */}
      <group position={[x, 1.22, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <RadarScope r={0.19} t={t} dots={d} />
      </group>
      {[-1.35, 1.35].map((z, i) => (
        <group key={z} position={[x, 1.05, z]} rotation={[0, -Math.PI / 2, 0]}>
          <RadarScope r={0.11} t={t + i * 7} dots={d.map(([a, b]) => [a * 0.6 + 0.1, b * 1.4 - 0.1] as [number, number])} jam={1} k={0.8} />
        </group>
      ))}
      {/* the one red element: a warning lamp above the centre bay */}
      <mesh position={[x - 0.01, 1.78, 0.45]} material={mats.red}>
        <sphereGeometry args={[0.028, 14, 10]} />
      </mesh>
      <mesh geometry={G.wheels} material={mats.gear} castShadow />
      {OP_Z.flatMap((z, i) =>
        [-1, 1].map((k) => (
          <mesh key={`w${i}${k}`} geometry={G.wheel} material={mats.gear} position={[WHEEL_X, WHEEL_Y, z + k * 0.19]} rotation={[wheelAngle(t, i * 2 + (k + 1) / 2), 0, 0]} castShadow />
        )),
      )}
      {/* crew: two operators seated at the scopes, hands on the handwheels, leaning in; the commander behind on the phone */}
      {OP_Z.flatMap((z, i) => [
        <Anchor key={"l" + i} ref={hand[i * 2]} pos={gripPt([WHEEL_X, WHEEL_Y, z + 0.19], wheelAngle(t, i * 2 + 1))} />,
        <Anchor key={"r" + i} ref={hand[i * 2 + 1]} pos={gripPt([WHEEL_X, WHEEL_Y, z - 0.19], wheelAngle(t, i * 2))} />,
      ])}
      <Anchor ref={phoneBox} pos={[-G.W / 2 + 0.17, 1.12, -0.95]} />
      <CrewDress>
      {crew
        ? OP_Z.map((z, i) => (
            <group key={"op" + i} name="samOperator">
            <Trooper
              side="pavn"
              dressOpts={OPS_DRESS}
              pos={[OP_X, 0, z]}
              rotY={Math.PI / 2}
              clip="Sitting_Idle_Loop"
              t={t * 0.5 + i * 1.3}
              seed={21 + i * 4}
              hat={false}
              kit={false}
              pose="table"
              reach={{ l: hand[i * 2], r: hand[i * 2 + 1] }}
              lean={0.26 + 0.03 * Math.sin(t * 0.4 + i)}
              look={[x, 1.2, z]}
              lookK={0.75}
            />
            </group>
          ))
        : null}
      {crew ? (
        <>
          <Trooper
            side="pavn"
            dressOpts={OPS_DRESS}
            pos={[-0.72, 0, -0.6]}
            rotY={Math.PI / 2 - 0.45}
            clip="Idle_Loop"
            t={t * 0.6 + 0.4}
            seed={33}
            hat={false}
            kit={false}
            pose="phone"
            holds="receiver"
            holdRef={handset}
            look={[x, 1.22, 0]}
            lookK={0.6}
            lean={0.18}
          />
          <Cord from={phoneBox} to={handset} toOffset={[0, -0.09, 0]} sag={0.3} />
        </>
      ) : null}
      </CrewDress>
      {/* light: green from the scopes, warm from the lamps, a weak blackout lamp overhead */}
      <pointLight position={[x - 0.08, 1.22, 0]} intensity={1.8} distance={5} decay={2} color="#6CFF96" />
      <pointLight position={[x - 0.08, 1.15, -1.35]} intensity={1.6} distance={5} decay={2} color="#6CFF96" />
      <pointLight position={[x - 0.2, 1.55, 0]} intensity={0.9} distance={4} decay={2} color="#FFB060" />
      <pointLight position={[x - 0.2, 1.55, -1.35]} intensity={0.6} distance={4} decay={2} color="#FFB060" />
      <pointLight position={[-0.6, 1.85, -2.2]} intensity={0.9} distance={6} decay={2} color="#D8B888" />
      <pointLight position={[-0.4, 1.85, 1.6]} intensity={0.7} distance={6} decay={2} color="#D8B888" />
    </group>
  );
};

/** Dense low-level anti-aircraft fire: many guns scattered over an area (rooftops, paddies) firing tracer streams up
 *  in bursts. Positions are deterministic from `seed`; uses the sky builder's tracer streaks (orange-yellow, spec 5).
 *  area = [x0, x1, z0, z1] at ground height y; aim = mean azimuth (deg, from north clockwise) and elevation (deg). */
export const samAAAGuns = (o: { area: [number, number, number, number]; y?: number; n?: number; aimAz?: number; aimEl?: number; spread?: number; seed?: number }): AAAGun[] => {
  const r = rng((o.seed ?? 1) * 23 + 9);
  return Array.from({ length: o.n ?? 24 }).map((_, i) => ({
    at: [o.area[0] + r() * (o.area[1] - o.area[0]), (o.y ?? 0) + r() * 12, o.area[2] + r() * (o.area[3] - o.area[2])] as V3,
    az: (o.aimAz ?? 0) + (r() - 0.5) * (o.spread ?? 70),
    el: (o.aimEl ?? 55) + (r() - 0.5) * 25,
    v0: 880 + r() * 120,
    rate: 2 + r() * 2,
    burst: 1.5 + r() * 2,
    pause: 1.5 + r() * 3,
    burn: 4 + r() * 2,
    color: "#FFB347",
    seed: i + 1,
    sweep: 6 + r() * 8,
  }));
};
export const AAATracerStreams: React.FC<{ guns: AAAGun[]; t: number; brightness?: number; width?: number; tail?: number; max?: number }> = ({ guns, t, brightness = 5, width = 0.45, tail = 0.16, max = 1024 }) => (
  <Streaks items={aaaStreaks(guns, t, { brightness, width, tail, minPx: 1.4 })} max={max} />
);
