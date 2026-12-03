// Boeing B-52 Stratofortress, procedural (no downloaded meshes), for b02 (Hà Nội, December 1972, Linebacker II).
// Conventions (flight.ts): metres, nose +Z, up +Y, pilot's right wing along -X, origin near the wing root.
// Variant "D" (tall fin, manned tail turret, "Big Belly" external racks, black sides/undersides)
// and "G" (short fin, remote tail guns, white undersides).
// Real scale: D 47.7 m long, G 49.1 m; span 56.4 m. Shapes are a documentary approximation, "not to scale" in detail.
//
// Everything a visual spec may change (colours, demarcation, bomb loads, lights) lives in B52_SPEC.
import React, { useCallback, useMemo } from "react";
import { Trooper, DressOpts, attachWorld, hang, ikArm, orientHand, curlFingers, boneLocal, turnHead, holdHue } from "../troops";
import { civLook, civDress, clothFront } from "../civilians";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LAYER_FX, V3 } from "../Stage";
import { Particle, SpriteCloud } from "../sprites";
import { fbm, rng, shade } from "../tex";
import { FlightPath, flightPose } from "./flight";
import { Contrail, ContrailProps, Glow, Glows, Streak, Streaks } from "./sky";
import { Vortices } from "./fighters";

export type B52Variant = "D" | "G";

// ------------------------------------------------------------------------------------------------
// Spec: adjust here when episodes/b02-hanoi-1972/visual-spec.md lands.
export const B52_SPEC = {
  colors: {
    // visual-spec.md §1.3: SAC Bomber Tan FS 34201, SAC Bomber Green FS 34159, Dark Green FS 34079 (approximate hex)
    tan: "#A08262",
    green: "#6B7A4E",
    darkGreen: "#3F4A36",
    // undersides: D gloss black FS 17038 on belly AND high on the sides + most of the fin; G light grey/ivory
    // (G paint in Dec 1972 unverified: spec's safe option, default shots use D)
    black: "#141414",
    white: "#CDCBC2",
    metal: "#55534E",
    exhaust: "#2C2A27",
    intake: "#2A2B2A",
    glass: "#141A22",
    bayInterior: "#4E5246",
    bomb: "#4B5134",
    bombBand: "#B89A3A",
    rack: "#3A3C36",
  },
  scheme: {
    // demarc: where camo stops on the fuselage side, as a fraction of the half height above (+) / below (-) the centre
    D: { under: "black" as const, demarc: 0.5, finCamo: false, podDemarc: 0.25, roughUnder: 0.36 },
    G: { under: "white" as const, demarc: -0.55, finCamo: true, podDemarc: -0.5, roughUnder: 0.55 },
  },
  finish: { roughCamo: 0.8, panelLines: 0.5, fade: 0.32, grime: 0.4, bump: 0.7 },
  // Mk 82 loads (Linebacker II): D "Big Belly" 84 internal + 24 on the wing racks; G 27 internal
  load: { D: { internal: 84, external: 24 }, G: { internal: 27, external: 0 } },
  lights: { port: "#FF3018", starboard: "#30FF70", tail: "#FFFFFF", beacon: "#FF3420", gain: 7 },
  engineGlow: "#FF8840",
  // contrails: ON for every flying B-52, one fixed look so continuity holds between shots (soft, CLAUDE.md R6)
  trails: { opacity: 0.15, life: 70, w0: 1.6, spread: 3.6, onset: 1.4, dt: 0.25, wind: [6, 0, 2], color: "#E6EAF2", tipOpacity: 0.14, tipLife: 0.7, tipW0: 0.25, tipSpread: 0.8 },
  // cockpit: window frames, DIM instrument glow behind the glass (emissive strength; visible at night only).
  // QA 2/12 (item 4): an orange interior + strong warm point light read as "the bomber is already burning". Dials stay a
  // low amber, the flood that falls on the crew is a faint cool green-grey; the helmets read by moonlight + that flood.
  cockpit: { frame: "#1E2023", glowColor: "#D8A860", glow: 0.02, interior: "#26292B", panel: 0.35, light: 0.55, flood: "#9FC4A8",
    suit: "#4B4E3C", helmet: "#A9AAA4", visor: "#101318", mask: "#3A3C3A", seat: "#2A2B2C" },
  dims: {
    D: { finH: 8.9, finRootLE: -14.6, finRootC: 10.4, finTipC: 2.9, finSweep: 40, tankL: 11.0, tankR: 0.62, tankS: 24.0 },
    G: { finH: 6.6, finRootLE: -15.6, finRootC: 9.6, finTipC: 4.4, finSweep: 37, tankL: 6.6, tankR: 0.46, tankS: 25.0 },
  },
};

// ------------------------------------------------------------------------------------------------
// layout (shared by geometry, exhaust points, bombs)
const WING = { s0: 0.9, s1: 27.9, leRoot: 4.2, sweep: Math.tan((36 * Math.PI) / 180), cRoot: 11.0, cTip: 3.4, tcRoot: 0.135, tcTip: 0.085, y: 0.95 };
const wu = (s: number) => Math.min(1, Math.max(0, (s - WING.s0) / (WING.s1 - WING.s0)));
const wingLE = (s: number) => WING.leRoot - (s - WING.s0) * WING.sweep;
const wingChord = (s: number) => {
  const u = wu(s);
  return WING.cRoot + (WING.cTip - WING.cRoot) * u + 0.9 * Math.pow(Math.max(0, 1 - u / 0.14), 2);
};
const wingTC = (s: number) => WING.tcRoot + (WING.tcTip - WING.tcRoot) * wu(s);
const wingY = (s: number, flex: number) => WING.y + flex * Math.pow(wu(s), 1.8);
const halfThick = (s: number, xc: number) => naca(xc) * wingTC(s) * wingChord(s);
const POD_S = [19.6, 10.2]; // outboard, inboard (span stations)
const POD = { len: 6.6, r: 0.62, dx: 0.6, ahead: 3.1, drop: 1.2 };
const podCentre = (s: number, flex: number): V3 => {
  const front = wingLE(s) + POD.ahead;
  const y = wingY(s, flex) - halfThick(s, 0.3) - POD.drop - POD.r;
  return [s, y, front - POD.len / 2];
};
const BAY = { z0: 0.9, z1: -7.1, halfW: 0.95 };
const RACK_S = 6.1; // D wing racks (span)

/** NACA 4-digit half thickness for t = 1 (multiply by t * chord). */
function naca(x: number) {
  const xc = Math.min(1, Math.max(0, x));
  return 5 * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1036 * xc * xc * xc * xc);
}

/** Engine exhaust exit points (aircraft frame), 8 engines ordered from the left (+X) wingtip to the right (-X) wingtip. */
export const b52EngineExits = (flex = 1.6): V3[] => {
  const out: V3[] = [];
  for (const sgn of [1, -1]) {
    const pods = sgn > 0 ? POD_S : [...POD_S].reverse();
    for (const s of pods) {
      const c = podCentre(s, flex);
      const pair = sgn > 0 ? [POD.dx, -POD.dx] : [POD.dx, -POD.dx];
      for (const dx of pair) out.push([sgn * s + dx, c[1], c[2] - POD.len / 2 - 0.15]);
    }
  }
  return out;
};
/** One exit per twin pod (for contrails: the two engines' trails merge within metres). */
export const b52PodExits = (flex = 1.6): V3[] => {
  const e = b52EngineExits(flex);
  return [0, 2, 4, 6].map((i) => [(e[i][0] + e[i + 1][0]) / 2, e[i][1], e[i][2]] as V3);
};

// ------------------------------------------------------------------------------------------------
// small utilities
const mono = (xs: number[], ys: number[]) => {
  const n = xs.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * d[i];
      m[i + 1] = k * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

type Arr = { pos: number[]; uv: number[]; top: number[]; idx: number[] };
const newArr = (): Arr => ({ pos: [], uv: [], top: [], idx: [] });
const toGeo = (a: Arr, idx?: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(a.uv, 2));
  g.setAttribute("aTop", new THREE.Float32BufferAttribute(a.top, 1));
  g.setIndex(idx ?? a.idx);
  g.computeVertexNormals();
  return g;
};
const flipWinding = (g: THREE.BufferGeometry) => {
  const ix = g.index!.array as Uint16Array | Uint32Array;
  for (let i = 0; i < ix.length; i += 3) {
    const t = ix[i + 1];
    ix[i + 1] = ix[i + 2];
    ix[i + 2] = t;
  }
  g.index!.needsUpdate = true;
  g.computeVertexNormals();
  return g;
};
const mirrorX = (g0: THREE.BufferGeometry) => {
  const g = g0.clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  return flipWinding(g);
};
/** Lathe around +Z (profile: [radius, z]), with uv (around, z/len) and aTop from the normal. */
const latheZ = (prof: [number, number][], seg: number, len: number, demarc: number | null) => {
  const g = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2); // lathe axis +Y -> +Z
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getZ(i) / len);
  g.computeVertexNormals();
  const n = g.attributes.normal, top = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) top[i] = demarc === null ? 0 : clamp01(0.5 + (n.getY(i) - demarc) * 3);
  g.setAttribute("aTop", new THREE.BufferAttribute(top, 1));
  return g;
};
const setTop = (g: THREE.BufferGeometry, v: number) => {
  g.setAttribute("aTop", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
};
const std = (g: THREE.BufferGeometry) => {
  // keep only the attributes we merge
  const o = g.index ? g : g;
  for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv", "aTop", "color"].includes(k)) o.deleteAttribute(k);
  return o;
};

// ------------------------------------------------------------------------------------------------
// fuselage loft: superellipse sections, monotone-cubic interpolated along Z
// [z, half width, height above centre, depth below centre, centre y, superellipse exponent]
const FUS: [number, number, number, number, number, number][] = [
  [22.6, 0.03, 0.03, 0.03, -0.62, 2.0],
  [22.35, 0.4, 0.34, 0.42, -0.62, 2.0],
  [21.7, 0.78, 0.66, 0.84, -0.58, 2.05],
  [20.7, 1.1, 0.96, 1.26, -0.5, 2.15],
  [19.5, 1.33, 1.3, 1.62, -0.36, 2.3],
  [18.1, 1.47, 1.68, 1.88, -0.2, 2.45],
  [16.6, 1.52, 1.88, 2.04, -0.08, 2.6],
  [14.5, 1.52, 1.92, 2.12, -0.03, 2.7],
  [5.0, 1.52, 1.92, 2.15, 0, 2.75],
  [-6.0, 1.5, 1.9, 2.1, 0.02, 2.75],
  [-12.0, 1.36, 1.78, 1.8, 0.12, 2.6],
  [-17.0, 1.1, 1.55, 1.3, 0.28, 2.5],
  [-21.0, 0.82, 1.22, 0.86, 0.42, 2.4],
  [-24.0, 0.58, 0.9, 0.55, 0.5, 2.2],
  [-25.3, 0.44, 0.66, 0.44, 0.52, 2.1],
  [-25.6, 0.3, 0.44, 0.3, 0.52, 2.0],
  [-25.68, 0.02, 0.02, 0.02, 0.52, 2.0],
];
const FZN = 22.6, FZT = -25.68, FL = FZN - FZT;
type Sec = { w: number; ht: number; hb: number; yc: number; n: number };
const fusSec = (() => {
  const zs = FUS.map((r) => r[0]).reverse();
  const f = (k: number) => mono(zs, FUS.map((r) => r[k]).reverse());
  const W = f(1), HT = f(2), HB = f(3), YC = f(4), N = f(5);
  return (z: number): Sec => ({ w: W(z), ht: HT(z), hb: HB(z), yc: YC(z), n: N(z) });
})();
const ringPt = (s: Sec, th: number, grow = 0): [number, number] => {
  const c = Math.cos(th), sn = Math.sin(th), e = 2 / s.n;
  const x = (s.w + grow) * Math.sign(c) * Math.pow(Math.abs(c), e);
  const y = s.yc + ((sn >= 0 ? s.ht : s.hb) + grow) * Math.sign(sn) * Math.pow(Math.abs(sn), e);
  return [x, y];
};
/** OPTIONAL export (Part 3 R18): aircraft-frame positions of the upper and lower rotating beacons (same as navLights). */
export const b52Beacons = (): V3[] => [[0, fusSec(6).yc + fusSec(6).ht + 0.12, 6], [0, fusSec(2).yc - fusSec(2).hb - 0.12, 9.5]];
/** Fuselage bottom height at z (for bombs, belly details). */
export const b52BellyY = (z: number) => {
  const s = fusSec(z);
  return s.yc - s.hb;
};

function buildFuselage(v: B52Variant) {
  const sch = B52_SPEC.scheme[v];
  const R = 220, S = 80, a = newArr();
  const bodyIdx: number[] = [], doorL: number[] = [], doorR: number[] = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R;
    const z = FZN - FL * (0.5 - 0.5 * Math.cos(Math.PI * t));
    const s = fusSec(z);
    const thr = sch.demarc + 0.07 * Math.sin(z * 0.42) + 0.045 * Math.sin(z * 1.27 + 1.3);
    for (let j = 0; j <= S; j++) {
      const th = (2 * Math.PI * j) / S;
      const [x, y] = ringPt(s, th);
      a.pos.push(x, y, z);
      a.uv.push((FZN - z) / FL, j / S);
      const rel = y >= s.yc ? (y - s.yc) / s.ht : (y - s.yc) / s.hb;
      a.top.push(clamp01(0.5 + (rel - thr) * 3.5));
    }
  }
  const P = a.pos;
  for (let i = 0; i < R; i++)
    for (let j = 0; j < S; j++) {
      const A = i * (S + 1) + j, B = A + S + 1, C = B + 1, D = A + 1;
      const cx = (P[A * 3] + P[C * 3]) / 2, cy = (P[A * 3 + 1] + P[C * 3 + 1]) / 2, cz = (P[A * 3 + 2] + P[C * 3 + 2]) / 2;
      const sc = fusSec(cz);
      const tri = [A, B, D, B, C, D];
      const thc = ((j + 0.5) / S) * 2 * Math.PI;
      if (cz < GLZ.z0 - 0.05 && cz > GLZ.z1 + 0.05 && thc > GLZ.ta + 0.03 && thc < GLZ.tb - 0.03) continue; // cockpit window band
      if (cz < BAY.z0 && cz > BAY.z1 && Math.abs(cx) < BAY.halfW && cy < sc.yc - sc.hb * 0.5) (cx > 0 ? doorL : doorR).push(...tri);
      else bodyIdx.push(...tri);
    }
  const full = toGeo(a, [...bodyIdx, ...doorL, ...doorR]);
  // share attributes; index subsets
  const sub = (ix: number[]) => {
    const g = new THREE.BufferGeometry();
    for (const k of ["position", "normal", "uv", "aTop"]) g.setAttribute(k, full.attributes[k]);
    g.setIndex(ix);
    return g;
  };
  // hinge lines: outermost door vertex on each side
  const hinge = (ix: number[], sgn: number) => {
    let bx = 0, by = 0;
    for (const k of ix) if (P[k * 3] * sgn > bx * sgn) {
      bx = P[k * 3];
      by = P[k * 3 + 1];
    }
    return [bx, by] as [number, number];
  };
  return { body: sub(bodyIdx), doorL: sub(doorL), doorR: sub(doorR), hingeL: hinge(doorL, 1), hingeR: hinge(doorR, -1) };
}

/** Cockpit glazing: a patch of the fuselage surface, `grow` m proud of it; panes / frames cut by alpha textures. */
const GLZ = { z0: 19.85, z1: 17.0, ta: 0.1 * Math.PI, tb: 0.9 * Math.PI };
/** `demarc` given: aTop follows the fuselage paint split (for the painted skin patch around the panes). */
function buildGlazing(grow = 0.018, demarc?: number) {
  const NZ = 40, NT = 60, { z0, z1, ta, tb } = GLZ;
  const a = newArr();
  for (let i = 0; i <= NZ; i++) {
    const z = z0 + (z1 - z0) * (i / NZ);
    const s = fusSec(z);
    for (let j = 0; j <= NT; j++) {
      const th = ta + (tb - ta) * (j / NT);
      const [x, y] = ringPt(s, th, grow);
      a.pos.push(x, y, z);
      a.uv.push(j / NT, (z - z1) / (z0 - z1));
      if (demarc === undefined) a.top.push(0);
      else {
        const thr = demarc + 0.07 * Math.sin(z * 0.42) + 0.045 * Math.sin(z * 1.27 + 1.3);
        const rel = y >= s.yc ? (y - s.yc) / s.ht : (y - s.yc) / s.hb;
        a.top.push(clamp01(0.5 + (rel - thr) * 3.5));
      }
    }
  }
  for (let i = 0; i < NZ; i++)
    for (let j = 0; j < NT; j++) {
      const A = i * (NT + 1) + j, B = A + NT + 1, C = B + 1, D = A + 1;
      a.idx.push(A, B, D, B, C, D);
    }
  return toGeo(a);
}

/** Cockpit interior: dark inner shell (back faces of a slightly smaller loft), front/rear bulkheads, floor,
 *  instrument panel with a glare shield. Seen only through the panes. */
function buildCockpitInterior() {
  const shell = newArr();
  const zA = 20.3, zB = 16.4, NZ = 24, NT = 48;
  for (let i = 0; i <= NZ; i++) {
    const z = zA + (zB - zA) * (i / NZ);
    const s = fusSec(z);
    for (let j = 0; j <= NT; j++) {
      const th = (2 * Math.PI * j) / NT;
      const [x, y] = ringPt(s, th, -0.04);
      shell.pos.push(x, y, z);
      shell.uv.push(j / NT, i / NZ);
      shell.top.push(0);
    }
  }
  for (let i = 0; i < NZ; i++)
    for (let j = 0; j < NT; j++) {
      const A = i * (NT + 1) + j, B = A + NT + 1, C = B + 1, D = A + 1;
      shell.idx.push(A, B, D, B, C, D);
    }
  const shellOnly = toGeo(shell);
  const parts: THREE.BufferGeometry[] = [];
  for (const z of [zA, zB]) {
    const s = fusSec(z), sh = new THREE.Shape();
    for (let j = 0; j <= 40; j++) {
      const [x, y] = ringPt(s, (2 * Math.PI * j) / 40, -0.05);
      if (j === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    }
    const g = new THREE.ShapeGeometry(sh);
    g.translate(0, 0, z);
    parts.push(setTop(g, 0));
  }
  const floor = new THREE.BoxGeometry(1.8, 0.06, 2.2);
  floor.translate(0, 0.28, 17.6);
  parts.push(setTop(floor, 0));
  for (const p of parts) for (const k of Object.keys(p.attributes)) if (!["position", "normal", "uv", "aTop"].includes(k)) p.deleteAttribute(k);
  const shellG = mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  // instrument panel (lower, sloped) + glare shield above it
  const panel = new THREE.BoxGeometry(1.4, 0.36, 0.06);
  panel.rotateX(-0.35);
  panel.translate(0, 0.55, 18.98);
  const shield = new THREE.BoxGeometry(1.4, 0.04, 0.22);
  shield.translate(0, 0.76, 18.98);
  return { shell: shellOnly, caps: shellG, panel, shield };
}

/** Two seated generic pilots (no faces: helmets, dark visors, oxygen masks, flight suits), aircraft frame. */
function buildPilots() {
  const suit: THREE.BufferGeometry[] = [], helm: THREE.BufferGeometry[] = [], visor: THREE.BufferGeometry[] = [], mask: THREE.BufferGeometry[] = [], seat: THREE.BufferGeometry[] = [];
  const clean = (g: THREE.BufferGeometry) => {
    const n = g.toNonIndexed();
    for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal") n.deleteAttribute(k);
    return n;
  };
  for (const x of [0.46, -0.46]) {
    const z = 18.45;
    // ejection seat back + headrest
    const sb = new THREE.BoxGeometry(0.56, 0.95, 0.12);
    sb.translate(x, 0.78, z - 0.26);
    seat.push(clean(sb));
    const hr = new THREE.BoxGeometry(0.34, 0.26, 0.14);
    hr.translate(x, 1.2, z - 0.28);
    seat.push(clean(hr));
    // torso, shoulders, upper arms reaching to the yoke
    const torso = new THREE.CapsuleGeometry(0.2, 0.38, 6, 14);
    torso.scale(1.15, 1, 0.8);
    torso.translate(x, 0.68, z - 0.06);
    suit.push(clean(torso));
    for (const sx of [-1, 1]) {
      const arm = new THREE.CapsuleGeometry(0.055, 0.34, 4, 10);
      arm.rotateX(0.95);
      arm.translate(x + sx * 0.24, 0.72, z + 0.12);
      suit.push(clean(arm));
    }
    const neck = new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10);
    neck.translate(x, 0.98, z - 0.03);
    suit.push(clean(neck));
    // helmet (slightly elongated sphere), visor (front half, dark), oxygen mask (cone + hose)
    const h = new THREE.SphereGeometry(0.15, 20, 14);
    h.scale(0.95, 1.0, 1.08);
    h.translate(x, 1.12, z - 0.02);
    helm.push(clean(h));
    const vs = new THREE.SphereGeometry(0.153, 20, 10, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.28);
    vs.scale(0.95, 1.0, 1.08);
    vs.translate(x, 1.12, z - 0.02);
    visor.push(clean(vs));
    const m = new THREE.ConeGeometry(0.06, 0.11, 12);
    m.rotateX(Math.PI / 2);
    m.translate(x, 1.03, z + 0.15);
    mask.push(clean(m));
    const hose = new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8);
    hose.rotateX(0.5);
    hose.translate(x + 0.04, 0.9, z + 0.12);
    mask.push(clean(hose));
  }
  const M = (a: THREE.BufferGeometry[]) => mergeGeometries(a)!;
  return { suit: M(suit), helm: M(helm), visor: M(visor), mask: M(mask), seat: M(seat) };
}

// ------------------------------------------------------------------------------------------------
// lifting surfaces (wing, stabiliser, fin, pylons): NACA sections lofted along the span, rounded tip
type SurfOpts = {
  s0: number;
  s1: number;
  le: (s: number) => number;
  chord: (s: number) => number;
  tc: (s: number) => number;
  off: (s: number) => number;
  camber?: number;
  N?: number;
  K?: number;
  vertical?: boolean;
  x0?: number;
  top?: (upper: boolean) => number;
  tip?: boolean;
};
function surf(o: SurfOpts) {
  const K = o.K ?? 44, N = o.N ?? 36, a = newArr();
  const st: { s: number; k: number }[] = [];
  for (let i = 0; i <= N; i++) st.push({ s: o.s0 + (o.s1 - o.s0) * (i / N), k: 1 });
  if (o.tip !== false) {
    const tipR = halfT(o, o.s1);
    for (let m = 1; m <= 4; m++) {
      const al = (m / 4) * (Math.PI / 2);
      st.push({ s: o.s1 + tipR * Math.sin(al), k: Math.max(0.02, Math.cos(al)) });
    }
  }
  for (const { s, k } of st) {
    const sc = Math.min(s, o.s1);
    const c = o.chord(sc), le = o.le(sc), off = o.off(sc), tc = o.tc(sc);
    for (let q = 0; q <= K; q++) {
      const upper = q <= K / 2;
      const xc = upper ? 0.5 * (1 + Math.cos((Math.PI * q) / (K / 2))) : 0.5 * (1 - Math.cos((Math.PI * (q - K / 2)) / (K / 2)));
      let th = naca(xc) * tc * c * k * (upper ? 1 : -1);
      th += (o.camber ?? 0) * c * 4 * xc * (1 - xc) * k;
      const z = le - xc * c;
      if (o.vertical) a.pos.push((o.x0 ?? 0) + th, off + s, z);
      else a.pos.push(s, off + th, z);
      a.uv.push(xc, (sc - o.s0) / (o.s1 - o.s0));
      a.top.push(o.top ? o.top(upper) : upper ? 1 : 0);
    }
  }
  for (let i = 0; i < st.length - 1; i++)
    for (let q = 0; q < K; q++) {
      const A = i * (K + 1) + q, B = A + K + 1, C = B + 1, D = A + 1;
      a.idx.push(A, B, D, B, C, D);
    }
  const g = toGeo(a);
  // orientation check: the upper surface at mid chord must face +Y (horizontal) or +X (vertical)
  const iMid = Math.floor(N / 2) * (K + 1) + Math.floor(K / 4);
  const nrm = g.attributes.normal;
  const comp = o.vertical ? nrm.getX(iMid) : nrm.getY(iMid);
  if (comp < 0) flipWinding(g);
  return g;
}
const halfT = (o: SurfOpts, s: number) => naca(0.3) * o.tc(s) * o.chord(s);

// ------------------------------------------------------------------------------------------------
// textures drawn in code: camouflage (planar, aircraft frame) and per-part detail maps
// detail map channels: R = panel lines (1 = clean, dark = recessed line; also the bump map), G = faded paint, B = grime
const texCache = new Map<string, THREE.Texture>();
const canvas = (w: number, h: number, bg: string) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  return { c, g };
};
const combine = (key: string, w: number, h: number, lines: HTMLCanvasElement, fade: HTMLCanvasElement, grime: HTMLCanvasElement) => {
  const { c, g } = canvas(w, h, "#000");
  const out = g.getImageData(0, 0, w, h);
  const L = lines.getContext("2d")!.getImageData(0, 0, w, h).data;
  const F = fade.getContext("2d")!.getImageData(0, 0, w, h).data;
  const G = grime.getContext("2d")!.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) {
    out.data[i * 4] = L[i * 4];
    out.data[i * 4 + 1] = F[i * 4];
    out.data[i * 4 + 2] = G[i * 4];
    out.data[i * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  texCache.set(key, t);
  return t;
};
const blotches = (g: CanvasRenderingContext2D, r: () => number, n: number, w: number, h: number, rMin: number, rMax: number, a: number, yBias?: (y: number) => number) => {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rr = rMin + r() * (rMax - rMin);
    const k = yBias ? yBias(y / h) : 1;
    if (r() > k) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(255,255,255,${a * (0.4 + r() * 0.6)})`);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, rr * (1 + r()), rr * (0.4 + r() * 0.5), 0, 0, Math.PI * 2);
    g.fill();
  }
};
const streaks = (g: CanvasRenderingContext2D, r: () => number, n: number, x0: number, x1: number, y0: number, y1: number, len: [number, number], a: number, w = 2) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = len[0] + r() * (len[1] - len[0]);
    const gr = g.createLinearGradient(x, y, x + l, y);
    gr.addColorStop(0, `rgba(255,255,255,${a * (0.3 + r() * 0.7)})`);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, l, w * (0.5 + r()));
  }
};

/** Fuselage detail: u = fraction from nose (canvas x), v = angle / 2π (canvas y flipped). */
const fusDetail = () => {
  const hit = texCache.get("fus");
  if (hit) return hit;
  const W = 4096, H = 1024, r = rng(5252);
  const X = (fromNose: number) => (fromNose / FL) * W;
  const Y = (th: number) => (1 - th / (2 * Math.PI)) * H;
  const zf = (z: number) => FZN - z;
  const L = canvas(W, H, "#fff");
  const g = L.g;
  const line = (x0: number, y0: number, x1: number, y1: number, a: number, w = 2) => {
    g.strokeStyle = `rgba(0,0,0,${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  // frames and stringers
  for (let d = 2.0, k = 0; d < FL - 0.5; d += 0.75, k++) {
    line(X(d), 0, X(d), H, k % 4 === 0 ? 0.55 : 0.16, k % 4 === 0 ? 2.4 : 1.4);
    if (k % 4 === 0) for (let y = 0; y < H; y += 9) {
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(X(d) - 5, y, 2, 2);
      g.fillRect(X(d) + 4, y, 2, 2);
    }
  }
  for (let k = 0; k < 24; k++) line(0, (k / 24) * H, W, (k / 24) * H, k % 3 === 0 ? 0.42 : 0.12, k % 3 === 0 ? 2 : 1.2);
  // access panels
  for (let i = 0; i < 220; i++) {
    const x = X(2 + r() * (FL - 6)), y = r() * H, w = 18 + r() * 70, h = 14 + r() * 40;
    g.strokeStyle = `rgba(0,0,0,${0.3 + r() * 0.3})`;
    g.lineWidth = 1.6;
    g.strokeRect(x, y, w, h);
    if (r() < 0.4) {
      g.fillStyle = "rgba(0,0,0,0.3)";
      for (const [cx, cy] of [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]]) g.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
  }
  // bomb bay doors (bottom) and the four main-gear bays, crew hatch, refuelling slipway, nose radome seam
  const bottom = 1.5 * Math.PI, dBay = 0.6;
  g.strokeStyle = "rgba(0,0,0,0.85)";
  g.lineWidth = 3;
  g.strokeRect(X(zf(BAY.z0)), Y(bottom + dBay), X(zf(BAY.z1)) - X(zf(BAY.z0)), Y(bottom - dBay) - Y(bottom + dBay));
  line(X(zf(BAY.z0)), Y(bottom), X(zf(BAY.z1)), Y(bottom), 0.85, 3);
  for (const [za, zb] of [[11.6, 6.4], [-8.2, -13.0]])
    for (const side of [-1, 1]) {
      const t0 = bottom + side * 0.08, t1 = bottom + side * 0.78;
      g.strokeStyle = "rgba(0,0,0,0.8)";
      g.lineWidth = 2.6;
      g.strokeRect(X(zf(za)), Math.min(Y(t0), Y(t1)), X(zf(zb)) - X(zf(za)), Math.abs(Y(t1) - Y(t0)));
    }
  g.strokeRect(X(zf(18.9)), Y(bottom + 0.22), X(zf(17.6)) - X(zf(18.9)), Y(bottom - 0.22) - Y(bottom + 0.22));
  g.strokeRect(X(zf(16.6)), Y(Math.PI / 2 + 0.1), X(zf(14.4)) - X(zf(16.6)), Y(Math.PI / 2 - 0.1) - Y(Math.PI / 2 + 0.1));
  line(X(zf(21.3)), 0, X(zf(21.3)), H, 0.7, 2.5);
  // faded paint: blotches, stronger on the upper surfaces (sun), streaks along the flow
  const F = canvas(W, H, "#000");
  blotches(F.g, r, 900, W, H, 20, 120, 0.35, (v) => 0.3 + 0.7 * Math.max(0, Math.sin((1 - v) * 2 * Math.PI)));
  streaks(F.g, r, 700, 0, W, 0, H, [60, 400], 0.25, 3);
  // grime: streaks trailing aft of panels, heavier on the belly
  const G = canvas(W, H, "#000");
  streaks(G.g, r, 900, X(3), W, 0, H, [40, 260], 0.3, 2);
  streaks(G.g, r, 500, X(3), W, Y(bottom + 1.0), Y(bottom - 1.0), [80, 500], 0.4, 3);
  blotches(G.g, r, 160, W, H, 10, 60, 0.3);
  return combine("fus", W, H, L.c, F.c, G.c);
};

/** Wing / tail / pylon detail: u = chord fraction (canvas x), v = span fraction (canvas y flipped). */
const wingDetail = () => {
  const hit = texCache.get("wing");
  if (hit) return hit;
  const W = 2048, H = 2048, r = rng(77);
  const X = (xc: number) => xc * W, Y = (v: number) => (1 - v) * H;
  const L = canvas(W, H, "#fff");
  const g = L.g;
  const line = (x0: number, y0: number, x1: number, y1: number, a: number, w = 2) => {
    g.strokeStyle = `rgba(0,0,0,${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  for (let v = 0; v < 1; v += 0.018) line(X(0.08), Y(v), X(0.74), Y(v), 0.14, 1.4); // ribs
  for (const xc of [0.08, 0.22, 0.4, 0.58]) line(X(xc), 0, X(xc), H, 0.35, 2);
  line(X(0.74), 0, X(0.74), H, 0.8, 3.5); // control-surface hinge line
  for (const v of [0.04, 0.2, 0.36, 0.52, 0.64, 0.78, 0.9]) line(X(0.74), Y(v), X(1), Y(v), 0.8, 3);
  for (let i = 0; i < 7; i++) {
    const v0 = 0.3 + i * 0.065;
    g.strokeStyle = "rgba(0,0,0,0.6)";
    g.lineWidth = 2.4;
    g.strokeRect(X(0.6), Y(v0 + 0.058), X(0.73) - X(0.6), Y(v0) - Y(v0 + 0.058)); // spoilers
  }
  for (let i = 0; i < 45; i++) {
    g.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.25})`;
    g.lineWidth = 1.5;
    g.strokeRect(X(0.1 + r() * 0.55), r() * H, 20 + r() * 60, 16 + r() * 40);
  }
  const F = canvas(W, H, "#000");
  blotches(F.g, r, 700, W, H, 30, 160, 0.35);
  // streaks along the chord (flow direction = +u)
  streaks(F.g, r, 500, 0, W, 0, H, [100, 600], 0.25, 4);
  const G = canvas(W, H, "#000");
  streaks(G.g, r, 700, X(0.2), W, 0, H, [60, 400], 0.28, 3);
  // exhaust soot behind the pods (span fractions of the pod stations)
  for (const s of POD_S) {
    const v = wu(s);
    streaks(G.g, r, 260, X(0.35), X(0.9), Y(v + 0.045), Y(v - 0.045), [200, 900], 0.55, 5);
  }
  return combine("wing", W, H, L.c, F.c, G.c);
};

/** Pod / tank detail: u = around (canvas x), v = along (0 = rear, canvas y flipped). */
const podDetail = () => {
  const hit = texCache.get("pod");
  if (hit) return hit;
  const W = 1024, H = 512, r = rng(31);
  const L = canvas(W, H, "#fff");
  const g = L.g;
  for (const v of [0.12, 0.28, 0.52, 0.74, 0.86]) {
    g.strokeStyle = "rgba(0,0,0,0.6)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, (1 - v) * H);
    g.lineTo(W, (1 - v) * H);
    g.stroke();
  }
  for (const u of [0.0, 0.25, 0.5, 0.75]) {
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(u * W, (1 - 0.86) * H);
    g.lineTo(u * W, (1 - 0.28) * H);
    g.stroke();
  }
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 1.4;
    g.strokeRect(r() * W, (0.15 + r() * 0.6) * H, 14 + r() * 40, 10 + r() * 30);
  }
  const F = canvas(W, H, "#000");
  blotches(F.g, r, 260, W, H, 14, 70, 0.35);
  const G = canvas(W, H, "#000");
  // soot towards the nozzle (canvas bottom = rear)
  const gr = G.g.createLinearGradient(0, H, 0, H * 0.55);
  gr.addColorStop(0, "rgba(255,255,255,0.85)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  G.g.fillStyle = gr;
  G.g.fillRect(0, 0, W, H);
  return combine("pod", W, H, L.c, F.c, G.c);
};

/** SEA camouflage, planar over the airframe (x -30..30, z -28..28 m); vertical faces use (z, y).
 *  Irregular blotches: three domain-warped noise fields compete (argmax), so every point gets one colour with a short
 *  (~3 cm) soft edge, like the hand-sprayed SEA pattern. Each seed gives a different aircraft's pattern. */
const camoTex = (seed = 1) => {
  const key = "camo" + seed;
  const hit = texCache.get(key);
  if (hit) return hit;
  const N = 1024;
  const { c, g } = canvas(N, N, "#000");
  const img = g.getImageData(0, 0, N, N);
  const C = B52_SPEC.colors;
  const cols = [C.tan, C.green, C.darkGreen].map((h) => new THREE.Color(h).convertLinearToSRGB());
  const sd = seed * 97;
  const px = 60 / N;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const wx = (x / N) * 60 - 30, wz = (y / N) * 56 - 28;
      // domain warp: lumpy, elongated blotches rather than smooth waves
      const qx = wx + 5.5 * (fbm(wx / 9, wz / 9, sd + 1, 3) - 0.5) + 1.4 * (fbm(wx / 2.2, wz / 2.2, sd + 2, 2) - 0.5);
      const qz = wz + 5.5 * (fbm(wx / 9 + 17, wz / 9 - 5, sd + 3, 3) - 0.5) + 1.4 * (fbm(wx / 2.2 + 9, wz / 2.2, sd + 4, 2) - 0.5);
      const f = [fbm(qx / 5.2, qz / 6.5, sd + 5, 4) + 0.03, fbm(qx / 5.0 + 31, qz / 6.0, sd + 6, 4), fbm(qx / 5.6 - 13, qz / 6.2 + 7, sd + 7, 4) - 0.01];
      // soft-max with a sharpness that gives ~2-3 px edges
      const k = 420;
      const m = Math.max(f[0], f[1], f[2]);
      const w = f.map((v) => Math.exp((v - m) * k));
      const ws = w[0] + w[1] + w[2];
      const i = ((N - 1 - y) * N + x) * 4;
      let r = 0, gg = 0, bb = 0;
      for (let q = 0; q < 3; q++) {
        r += cols[q].r * w[q];
        gg += cols[q].g * w[q];
        bb += cols[q].b * w[q];
      }
      // slight overspray mottling inside each colour
      const mot = 0.96 + 0.08 * fbm(wx / 0.6, wz / 0.6, sd + 9, 2);
      img.data[i] = Math.min(255, (r / ws) * 255 * mot);
      img.data[i + 1] = Math.min(255, (gg / ws) * 255 * mot);
      img.data[i + 2] = Math.min(255, (bb / ws) * 255 * mot);
      img.data[i + 3] = 255;
    }
  void px;
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};

/** Cockpit windows. u = across from +X side over the roof to -X side, v = 1 at the front of the patch.
 *  Returns the pane mask (white = glass), the frame mask (raised strips around and between panes) and the warm
 *  instrument-glow mask (lower part of each pane, seen through the glass at night). */
type Pane = [number, number, number, number];
const PANES: Pane[] = (() => {
  const out: Pane[] = [];
  const fr = 0.007;
  // windscreen: 6 panes across the front
  for (let k = 0; k < 6; k++) out.push([0.3 + (k * 0.4) / 6 + fr, 0.3 + ((k + 1) * 0.4) / 6 - fr, 0.64, 0.97]);
  // eyebrow row above the windscreen
  for (let k = 0; k < 4; k++) out.push([0.36 + k * 0.07 + fr, 0.36 + (k + 1) * 0.07 - fr, 0.47, 0.63]);
  // side windows, pilot (+X side, small u) and co-pilot, continuing the windscreen band
  for (const [a, b] of [[0.12, 0.3], [0.7, 0.88]]) {
    const n = 3;
    for (let k = 0; k < n; k++) {
      const u0 = a + ((b - a) * k) / n + fr, u1 = a + ((b - a) * (k + 1)) / n - fr;
      // the side band tapers aft (sloping sill)
      // one straight sill per side (QA 2/12: the stepped sill read as a broken cage)
      out.push([u0, u1, 0.56, 0.9]);
    }
  }
  return out;
})();
const glazingTex = () => {
  const hit = texCache.get("glaze");
  if (hit) return hit;
  const W = 1024, H = 512;
  const mk = () => canvas(W, H, "#000");
  const P = mk(), F = mk(), G = mk();
  const R = (g: CanvasRenderingContext2D, u0: number, u1: number, v0: number, v1: number, rad: number) => {
    const x = u0 * W, y = (1 - v1) * H, w = (u1 - u0) * W, h = (v1 - v0) * H;
    g.beginPath();
    g.roundRect(x, y, w, h, rad);
  };
  // frame (QA 2/12 item 4: stroke rings floating 3 cm proud read as a broken cage): the frame is the whole window band
  // (each pane grown by its post half-width + a 5 px sill) minus the panes, i.e. solid posts between adjacent panes.
  const FR = 0.0095, FV = 0.012;
  F.g.fillStyle = "#fff";
  for (const [u0, u1, v0, v1] of PANES) {
    R(F.g, u0 - FR, u1 + FR, v0 - FV, v1 + FV, 3);
    F.g.fill();
  }
  F.g.fillStyle = "#000";
  for (const [u0, u1, v0, v1] of PANES) {
    R(F.g, u0, u1, v0, v1, 5);
    F.g.fill();
  }
  for (const [u0, u1, v0, v1] of PANES) {
    P.g.fillStyle = "#fff";
    R(P.g, u0, u1, v0, v1, 5);
    P.g.fill();
    const gr = G.g.createLinearGradient(0, (1 - v0) * H, 0, (1 - v1) * H);
    gr.addColorStop(0, "rgba(255,255,255,0.9)");
    gr.addColorStop(0.55, "rgba(255,255,255,0.25)");
    gr.addColorStop(1, "rgba(255,255,255,0.05)");
    G.g.fillStyle = gr;
    R(G.g, u0, u1, v0, v1, 6);
    G.g.fill();
  }
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const K = mk();
  K.g.fillStyle = "#fff";
  K.g.fillRect(0, 0, W, H);
  K.g.fillStyle = "#000";
  for (const [u0, u1, v0, v1] of PANES) {
    R(K.g, u0 - 0.006, u1 + 0.006, v0 - 0.008, v1 + 0.008, 3); // skin stops under the frame (no camo slivers between panes)
    K.g.fill();
  }
  const out = { mask: tex(P.c), frame: tex(F.c), glow: tex(G.c), skin: tex(K.c) };
  texCache.set("glazeK", out.skin);
  texCache.set("glaze", out.mask);
  texCache.set("glazeF", out.frame);
  texCache.set("glazeG", out.glow);
  return out.mask;
};
const glazingFrameTex = () => (glazingTex(), texCache.get("glazeF")!);
const glazingGlowTex = () => (glazingTex(), texCache.get("glazeG")!);
const glazingSkinTex = () => (glazingTex(), texCache.get("glazeK")!);
let flatDet: THREE.Texture | null = null;
const flatDetail = () => {
  if (flatDet) return flatDet;
  const { c } = canvas(4, 4, "rgb(255,0,0)");
  flatDet = new THREE.CanvasTexture(c);
  flatDet.colorSpace = THREE.NoColorSpace;
  return flatDet;
};

/** Instrument panel: rows of small warm dials (emissive mask). */
const instrumentTex = () => {
  const hit = texCache.get("instr");
  if (hit) return hit;
  const W = 256, H = 64, r = rng(404);
  const { c, g } = canvas(W, H, "#000");
  for (let k = 0; k < 90; k++) {
    const x = 6 + r() * (W - 12), y = 6 + r() * (H - 12), rr = 0.8 + r() * 1.8;
    g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.65})`;
    g.beginPath();
    g.arc(x, y, rr, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  texCache.set("instr", t);
  return t;
};

/** Equirect night-sky environment for reflections in the glass (gradient, horizon band, moon glint). */
const reflEnv = () => {
  const hit = texCache.get("env");
  if (hit) return hit;
  const W = 512, H = 256;
  const { c, g } = canvas(W, H, "#000");
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#22324C");
  gr.addColorStop(0.42, "#5A6C8C");
  gr.addColorStop(0.5, "#9AA8C0");
  gr.addColorStop(0.56, "#3A4458");
  gr.addColorStop(1, "#141820");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  const mg = g.createRadialGradient(W * 0.3, H * 0.22, 0, W * 0.3, H * 0.22, 40);
  mg.addColorStop(0, "rgba(255,250,235,1)");
  mg.addColorStop(0.15, "rgba(230,235,255,0.6)");
  mg.addColorStop(1, "rgba(200,210,240,0)");
  g.fillStyle = mg;
  g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set("env", t);
  return t;
};

// ------------------------------------------------------------------------------------------------
// materials
const paintMat = (det: THREE.Texture, v: B52Variant, seed = 1) => {
  const sch = B52_SPEC.scheme[v], fin = B52_SPEC.finish;
  const under = new THREE.Color(sch.under === "black" ? B52_SPEC.colors.black : B52_SPEC.colors.white);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, bumpMap: det, bumpScale: fin.bump });
  const uni = {
    uCamo: { value: camoTex(seed) },
    uDet: { value: det },
    uUnder: { value: under },
    uLine: { value: fin.panelLines },
    uFade: { value: fin.fade },
    uGrime: { value: fin.grime },
    uRT: { value: fin.roughCamo },
    uRU: { value: sch.roughUnder },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aTop;\nvarying float vTop;\nvarying vec3 vMP;\nvarying vec3 vMN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTop = aTop; vMP = position; vMN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D uCamo; uniform sampler2D uDet; uniform vec3 uUnder; uniform float uLine; uniform float uFade; uniform float uGrime; uniform float uRT; uniform float uRU;
varying float vTop; varying vec3 vMP; varying vec3 vMN;
float gTop; vec4 gDet;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
gTop = smoothstep(0.47, 0.53, vTop);
vec3 mnB = normalize(vMN);
vec2 cuv = abs(mnB.x) > 0.72 ? vec2((vMP.z + 28.0) / 56.0, (vMP.y + 28.0) / 56.0) : vec2((vMP.x + 30.0) / 60.0, (vMP.z + 28.0) / 56.0);
vec3 camo = texture2D(uCamo, cuv).rgb;
gDet = texture2D(uDet, vBumpMapUv);
vec3 baseC = mix(uUnder, camo, gTop);
baseC = mix(baseC, baseC * 0.8 + vec3(0.035, 0.036, 0.04), gDet.g * uFade);
baseC *= mix(1.0, gDet.r, uLine);
baseC *= 1.0 - gDet.b * uGrime;
diffuseColor.rgb *= baseC;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(mix(uRU, uRT, gTop) + gDet.g * 0.2 + gDet.b * 0.15, 0.05, 1.0);`,
      );
  };
  m.customProgramCacheKey = () => "b52paint";
  return m;
};

// ------------------------------------------------------------------------------------------------
// Mk 82 (500 lb low-drag bomb with conical fin): 2.21 m, 27.3 cm diameter. Nose +Z, origin at the middle.
let bombGeo: THREE.BufferGeometry | null = null;
export const mk82Geometry = () => {
  if (bombGeo) return bombGeo;
  const R = 0.1365, Lb = 2.21;
  const prof: [number, number][] = [
    [0.0, 0.32], [0.075, 0.33], [0.095, 0.5], [0.122, 0.66], [R, 0.78], [R, 1.62], [0.128, 1.78], [0.11, 1.92], [0.085, 2.04], [0.05, 2.14], [0.018, 2.2], [0.0, 2.21],
  ];
  const body = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 20);
  body.rotateX(Math.PI / 2);
  const parts: THREE.BufferGeometry[] = [body.toNonIndexed()];
  // conical fin: 4 fins and the cone ring
  for (let k = 0; k < 4; k++) {
    const f = new THREE.BoxGeometry(0.012, 0.2, 0.46);
    f.translate(0, 0.13, 0.42);
    f.rotateZ((k * Math.PI) / 2 + Math.PI / 4);
    parts.push(f.toNonIndexed());
  }
  const ring = new THREE.CylinderGeometry(0.2, 0.15, 0.22, 20, 1, true);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0, 0.3);
  parts.push(ring.toNonIndexed());
  for (const p of parts) {
    for (const k of Object.keys(p.attributes)) if (k !== "position" && k !== "normal") p.deleteAttribute(k);
  }
  const g = mergeGeometries(parts)!;
  g.translate(0, 0, -Lb / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const olive = new THREE.Color(B52_SPEC.colors.bomb), band = new THREE.Color(B52_SPEC.colors.bombBand);
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + Lb / 2;
    const c = z > 1.66 && z < 1.74 ? band : olive;
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  bombGeo = g;
  return g;
};
let bombMatC: THREE.MeshStandardMaterial | null = null;
const bombMat = () => (bombMatC ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }));

// bomb slots (aircraft frame)
const internalSlots = (() => {
  const out: V3[] = [];
  const zs = [BAY.z0 - 1.45, BAY.z0 - 4.0, BAY.z0 - 6.55];
  // bottom layer first (released first)
  for (const y of [-1.72, -1.34, -0.96])
    for (const z of zs) for (const x of [-0.66, -0.22, 0.22, 0.66]) out.push([x, y, z]);
  return out;
})();
const externalSlots = (flex: number) => {
  const out: V3[] = [];
  const yW = wingY(RACK_S, flex) - halfThick(RACK_S, 0.35) - 0.55;
  const z0 = wingLE(RACK_S) - 0.9;
  for (let k = 0; k < 4; k++)
    for (const [dx, dy] of [[0, -0.32], [-0.17, 0], [0.17, 0]])
      for (const sgn of [1, -1]) out.push([sgn * RACK_S + dx, yW + dy, z0 - k * 2.35]);
  // order: alternate sides, bottom of each group first, front to back
  return out;
};

// ------------------------------------------------------------------------------------------------
// geometry set per variant/flex (shared across instances)
type Part = { geo: THREE.BufferGeometry; mat: THREE.Material; shadow?: boolean; fx?: boolean };
type B52Parts = {
  parts: Part[];
  doorL: THREE.BufferGeometry;
  doorR: THREE.BufferGeometry;
  hingeL: [number, number];
  hingeR: [number, number];
  fusMat: THREE.Material;
  glow: { pos: V3; r: number }[];
  lights: { pos: V3; color: string; beacon?: boolean }[];
};
const partsCache = new Map<string, B52Parts>();
const buildParts = (v: B52Variant, flex: number, rack: boolean, seed = 1): B52Parts => {
  const key = v + flex.toFixed(2) + rack + seed;
  const hit = partsCache.get(key);
  if (hit) return hit;
  const sch = B52_SPEC.scheme[v], dim = B52_SPEC.dims[v], C = B52_SPEC.colors;
  const matFus = paintMat(fusDetail(), v, seed), matWing = paintMat(wingDetail(), v, seed), matPod = paintMat(podDetail(), v, seed);
  const dark = new THREE.MeshStandardMaterial({ color: C.intake, roughness: 0.6, metalness: 0.4 });
  const exhaustM = new THREE.MeshStandardMaterial({ color: C.exhaust, roughness: 0.5, metalness: 0.6 });
  // glass: dark, sharp reflections of the sky/moon (environment map), faint warm instrument glow from inside
  // the glass is see-through: reflections on top, the lit cockpit and crew behind it
  const glass = new THREE.MeshStandardMaterial({
    color: C.glass, roughness: 0.05, metalness: 0.6, alphaMap: glazingTex(), alphaTest: 0.5, envMap: reflEnv(), envMapIntensity: 1.0,
    transparent: true, opacity: 0.3, depthWrite: false,
    emissive: new THREE.Color(B52_SPEC.cockpit.glowColor), emissiveMap: glazingGlowTex(), emissiveIntensity: B52_SPEC.cockpit.glow * 0.3,
  });
  // painted skin between the panes (the fuselage itself is cut open behind the window band)
  const skinM = paintMat(flatDetail(), v, seed);
  skinM.alphaMap = glazingSkinTex();
  skinM.alphaTest = 0.5;
  const inner = buildCockpitInterior();
  // shell: back faces only (from outside we look through its near wall and see its far wall)
  const innerM = new THREE.MeshStandardMaterial({ color: B52_SPEC.cockpit.interior, roughness: 0.85, side: THREE.BackSide });
  const capM = new THREE.MeshStandardMaterial({ color: B52_SPEC.cockpit.interior, roughness: 0.85, side: THREE.DoubleSide });
  const panelM = new THREE.MeshStandardMaterial({ color: "#1C1D1E", roughness: 0.6, emissive: new THREE.Color(B52_SPEC.cockpit.glowColor), emissiveMap: instrumentTex(), emissiveIntensity: B52_SPEC.cockpit.panel });
  const frameM = new THREE.MeshStandardMaterial({ color: B52_SPEC.cockpit.frame, roughness: 0.75, metalness: 0, alphaMap: glazingFrameTex(), alphaTest: 0.5 }); // matte dark (a shiny frame caught the moon as pale bars)
  const bayM = new THREE.MeshStandardMaterial({ color: C.bayInterior, roughness: 0.8, side: THREE.BackSide });
  const rackM = new THREE.MeshStandardMaterial({ color: C.rack, roughness: 0.6, metalness: 0.3 });
  const parts: Part[] = [];

  // fuselage
  const fus = buildFuselage(v);
  parts.push({ geo: fus.body, mat: matFus, shadow: true });
  parts.push({ geo: buildGlazing(0.004, sch.demarc), mat: skinM, shadow: true });
  parts.push({ geo: inner.shell, mat: innerM });
  parts.push({ geo: inner.caps, mat: capM });
  parts.push({ geo: inner.panel, mat: panelM });
  parts.push({ geo: inner.shield, mat: capM });
  parts.push({ geo: buildGlazing(0.012), mat: glass });
  parts.push({ geo: buildGlazing(0.009), mat: frameM }); // flush with the skin (was 0.03: rings floated off the surface)

  // wings, stabiliser, fin, pylons
  const wingR = surf({ s0: WING.s0, s1: WING.s1, le: wingLE, chord: wingChord, tc: wingTC, off: (s) => wingY(s, flex), camber: 0.012, N: 48, K: 52 });
  const surfaces: THREE.BufferGeometry[] = [wingR, mirrorX(wingR)];
  const stab = surf({ s0: 0.3, s1: 7.55, le: (s) => -18.1 - (s - 0.3) * Math.tan((36 * Math.PI) / 180), chord: (s) => 5.2 + (2.0 - 5.2) * ((s - 0.3) / 7.25), tc: () => 0.1, off: (s) => 0.62 + s * 0.01, N: 20, K: 36 });
  surfaces.push(stab, mirrorX(stab));
  const finTop = sch.finCamo ? undefined : () => 0;
  const fin = surf({
    s0: 0, s1: dim.finH, vertical: true, x0: 0,
    le: (s) => dim.finRootLE - s * Math.tan((dim.finSweep * Math.PI) / 180),
    chord: (s) => dim.finRootC + (dim.finTipC - dim.finRootC) * (s / dim.finH),
    tc: () => 0.095, off: () => 0.95, N: 26, K: 40, top: finTop,
  });
  // the fin is "upper" on +X: both sides should take the same paint
  if (sch.finCamo) setTop(fin, 1);
  surfaces.push(fin);
  // dorsal fillet in front of the fin
  const fillet = surf({ s0: 0, s1: 0.9, vertical: true, le: (s) => dim.finRootLE + 3.2 - s * 3.4, chord: (s) => 4.0 - s * 2.5, tc: () => 0.12, off: () => 1.25, N: 6, K: 24, tip: false, top: sch.finCamo ? () => 1 : () => 0 });
  if (sch.finCamo) setTop(fillet, 1);
  surfaces.push(fillet);
  // engine pylons
  for (const s of POD_S) {
    const c = podCentre(s, flex);
    const yb = c[1] + POD.r * 0.7, yt = wingY(s, flex) - halfThick(s, 0.3) * 0.5;
    const front = c[2] + POD.len / 2 - 0.9;
    const le0 = wingLE(s) - 0.4;
    const py = surf({ s0: 0, s1: yt - yb, vertical: true, x0: s, le: (h) => front + (le0 - front) * (h / (yt - yb)), chord: () => 5.4, tc: () => 0.2, off: () => yb, N: 4, K: 28, tip: false, top: () => 0.5 + sch.podDemarc * -0.5 });
    setTop(py, sch.under === "black" ? 0 : 1);
    surfaces.push(py, mirrorX(py));
  }
  parts.push({ geo: mergeGeometries(surfaces.map(std))!, mat: matWing, shadow: true });

  // engine pods: twin nacelles, intake lips, ducts, fan faces, nozzles
  const pods: THREE.BufferGeometry[] = [], ducts: THREE.BufferGeometry[] = [], noz: THREE.BufferGeometry[] = [];
  const Lp = POD.len, R = POD.r;
  const skinProf: [number, number][] = [
    [0.4, Lp - 0.12], [0.5, Lp - 0.01], [0.55, Lp], [0.59, Lp - 0.08], [0.615, Lp - 0.4], [R, Lp - 1.4], [R, Lp - 3.6], [0.6, 2.2], [0.54, 1.2], [0.47, 0.45], [0.43, 0.06], [0.4, 0.0],
  ];
  const ductProf: [number, number][] = [[0.3, Lp - 1.0], [0.42, Lp - 0.55], [0.44, Lp - 0.15], [0.41, Lp - 0.1]];
  const nozProf: [number, number][] = [[0.38, 0.02], [0.37, 0.6], [0.3, 0.9]];
  for (const s of POD_S)
    for (const sgn of [1, -1])
      for (const dx of [POD.dx, -POD.dx]) {
        const c = podCentre(s, flex);
        const x = sgn * s + dx, y = c[1], z0 = c[2] - Lp / 2;
        const sk = latheZ(skinProf, 40, Lp, sch.podDemarc);
        sk.translate(x, y, z0);
        pods.push(sk);
        const du = latheZ(ductProf, 28, Lp, null);
        du.translate(x, y, z0);
        ducts.push(du);
        const fan = new THREE.CircleGeometry(0.33, 28);
        fan.translate(x, y, z0 + Lp - 1.0);
        ducts.push(setTop(fan, 0));
        const sp = new THREE.ConeGeometry(0.14, 0.32, 18);
        sp.rotateX(Math.PI / 2);
        sp.translate(x, y, z0 + Lp - 0.84);
        ducts.push(setTop(sp, 0));
        const nz = latheZ(nozProf, 28, Lp, null);
        nz.translate(x, y, z0);
        noz.push(nz);
        const cone = new THREE.ConeGeometry(0.2, 0.7, 20);
        cone.rotateX(-Math.PI / 2);
        cone.translate(x, y, z0 + 0.25);
        noz.push(setTop(cone, 0));
      }
  // external tanks and outrigger-gear fairings
  for (const sgn of [1, -1]) {
    const s = dim.tankS;
    const yw = wingY(s, flex) - halfThick(s, 0.35);
    const Lt = dim.tankL, Rt = dim.tankR;
    const tk: [number, number][] = [[0, 0], [Rt * 0.35, 0.25], [Rt * 0.8, Lt * 0.12], [Rt, Lt * 0.3], [Rt, Lt * 0.62], [Rt * 0.82, Lt * 0.84], [Rt * 0.45, Lt * 0.96], [0, Lt]];
    const tank = latheZ(tk, 32, Lt, sch.podDemarc);
    const zt = wingLE(s) - wingChord(s) * 0.45 - Lt * 0.45;
    tank.translate(sgn * s, yw - Rt - 0.45, zt);
    pods.push(tank);
    const og: [number, number][] = [[0, 0], [0.32, 0.5], [0.38, 1.6], [0.32, 2.6], [0, 3.2]];
    const s2 = s - 2.1;
    const out = latheZ(og, 20, 3.2, sch.podDemarc);
    out.scale(1, 0.8, 1);
    out.translate(sgn * s2, wingY(s2, flex) - halfThick(s2, 0.4) - 0.1, wingLE(s2) - wingChord(s2) * 0.25 - 2.2);
    pods.push(out);
    // tank pylon
    const tp = new THREE.BoxGeometry(0.16, 0.55, Lt * 0.4);
    tp.translate(sgn * s, yw - 0.25, zt + Lt * 0.5);
    pods.push(setTop(std(tp), sch.under === "black" ? 0 : 1));
  }
  parts.push({ geo: mergeGeometries(pods.map(std))!, mat: matPod, shadow: true });
  parts.push({ geo: mergeGeometries(ducts.map(std))!, mat: dark });
  parts.push({ geo: mergeGeometries(noz.map(std))!, mat: exhaustM });

  // bomb bay interior (seen when the doors open)
  const bay = new THREE.BoxGeometry(BAY.halfW * 2, 1.9, BAY.z0 - BAY.z1);
  bay.translate(0, -1.15, (BAY.z0 + BAY.z1) / 2);
  parts.push({ geo: bay, mat: bayM });
  // bay racks: three longitudinal beams
  const rk: THREE.BufferGeometry[] = [];
  for (const x of [-0.44, 0, 0.44]) {
    const b = new THREE.BoxGeometry(0.08, 1.5, BAY.z0 - BAY.z1 - 0.3);
    b.translate(x, -0.95, (BAY.z0 + BAY.z1) / 2);
    rk.push(b.toNonIndexed());
  }
  // D wing racks for the external Mk 82s
  if (rack && B52_SPEC.load[v].external > 0)
    for (const sgn of [1, -1]) {
      const yW = wingY(RACK_S, flex) - halfThick(RACK_S, 0.35);
      const z0 = wingLE(RACK_S) - 0.9;
      const pyl = new THREE.BoxGeometry(0.22, 0.5, 9.4);
      pyl.translate(sgn * RACK_S, yW - 0.2, z0 - 3.5);
      rk.push(pyl.toNonIndexed());
      const beam = new THREE.BoxGeometry(0.42, 0.14, 9.0);
      beam.translate(sgn * RACK_S, yW - 0.47, z0 - 3.5);
      rk.push(beam.toNonIndexed());
    }
  for (const p of rk) for (const k of Object.keys(p.attributes)) if (k !== "position" && k !== "normal") p.deleteAttribute(k);
  parts.push({ geo: mergeGeometries(rk)!, mat: rackM, shadow: true });

  // tail: D manned turret (gunner's glazing, 4 x .50 guns, radar dome); G remote turret (larger radome, guns)
  const tail: THREE.BufferGeometry[] = [], tailGlass: THREE.BufferGeometry[] = [];
  const ty = 0.52, tz = -25.6;
  const mount = new THREE.SphereGeometry(0.42, 24, 16);
  mount.scale(1, 0.9, 1.2);
  mount.translate(0, ty - 0.05, tz - 0.1);
  tail.push(mount.toNonIndexed());
  for (const [gx, gy] of [[-0.11, 0.07], [0.11, 0.07], [-0.11, -0.13], [0.11, -0.13]]) {
    const b = new THREE.CylinderGeometry(0.03, 0.035, 1.5, 10);
    b.rotateX(Math.PI / 2);
    b.translate(gx, ty - 0.1 + gy, tz - 0.9);
    tail.push(b.toNonIndexed());
  }
  const rad = new THREE.SphereGeometry(v === "D" ? 0.3 : 0.48, 24, 16);
  rad.scale(1, 0.85, 1.1);
  rad.translate(0, ty + (v === "D" ? 0.58 : 0.55), tz - (v === "D" ? 0.1 : 0.25));
  tail.push(rad.toNonIndexed());
  if (v === "D") {
    const gl = new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    gl.scale(0.85, 0.7, 1.3);
    gl.translate(0, ty + 0.2, tz + 0.45);
    tailGlass.push(gl.toNonIndexed());
  }
  for (const p of [...tail, ...tailGlass]) for (const k of Object.keys(p.attributes)) if (k !== "position" && k !== "normal") p.deleteAttribute(k);
  parts.push({ geo: mergeGeometries(tail)!, mat: new THREE.MeshStandardMaterial({ color: v === "D" ? C.black : "#2E302C", roughness: 0.45, metalness: 0.4 }), shadow: true });
  if (tailGlass.length) parts.push({ geo: mergeGeometries(tailGlass)!, mat: new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.05, metalness: 0.85 }) });

  // small details: blade antennas, astrodome, ECM blisters
  const det: THREE.BufferGeometry[] = [];
  for (const [z, top] of [[10, true], [-2, true], [-9, true], [12, false], [-12, false], [3.5, false]] as [number, boolean][]) {
    const s = fusSec(z);
    const b = new THREE.BoxGeometry(0.04, 0.45, 0.5);
    b.translate(0, top ? s.yc + s.ht + 0.2 : s.yc - s.hb - 0.2, z);
    det.push(b.toNonIndexed());
  }
  for (const sgn of [1, -1]) {
    const s = fusSec(-21);
    const bl = new THREE.SphereGeometry(0.28, 16, 10);
    bl.scale(0.5, 0.8, 2.2);
    bl.translate(sgn * (s.w + 0.02), s.yc - 0.2, -21);
    det.push(bl.toNonIndexed());
  }
  for (const p of det) for (const k of Object.keys(p.attributes)) if (k !== "position" && k !== "normal") p.deleteAttribute(k);
  parts.push({ geo: mergeGeometries(det)!, mat: new THREE.MeshStandardMaterial({ color: v === "D" ? "#141518" : "#3C3F37", roughness: 0.5 }) });
  const astro = new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  astro.translate(0, fusSec(16.9).yc + fusSec(16.9).ht - 0.02, 16.9);
  parts.push({ geo: astro, mat: glass });

  // engine glow discs (inside each nozzle) and lights
  const glow = b52EngineExits(flex).map((p) => ({ pos: [p[0], p[1], p[2] + 0.35] as V3, r: 0.33 }));
  const tipL = WING.s1 + 0.2, tipR = -tipL;
  const lights = [
    { pos: [tipL, wingY(WING.s1, flex), wingLE(WING.s1) - wingChord(WING.s1) * 0.4] as V3, color: B52_SPEC.lights.port },
    { pos: [tipR, wingY(WING.s1, flex), wingLE(WING.s1) - wingChord(WING.s1) * 0.4] as V3, color: B52_SPEC.lights.starboard },
    { pos: [0, 0.95 + dim.finH + 0.05, dim.finRootLE - dim.finH * Math.tan((dim.finSweep * Math.PI) / 180) - dim.finTipC * 0.9] as V3, color: B52_SPEC.lights.tail },
    { pos: [0, fusSec(6).yc + fusSec(6).ht + 0.12, 6] as V3, color: B52_SPEC.lights.beacon, beacon: true },
    { pos: [0, fusSec(2).yc - fusSec(2).hb - 0.12, 9.5] as V3, color: B52_SPEC.lights.beacon, beacon: true },
  ];
  const out: B52Parts = { parts, doorL: fus.doorL, doorR: fus.doorR, hingeL: fus.hingeL, hingeR: fus.hingeR, fusMat: matFus, glow, lights };
  partsCache.set(key, out);
  return out;
};

// ------------------------------------------------------------------------------------------------
// bombs: release schedule and ballistics (linear-drag model: terminal velocity ~300 m/s, so a stick trails back and down)
export type BombRelease = { t0: number; count: number; interval: number };
const BOMB_K = 9.81 / 300;
type Release = { tr: number; slot: V3; ext: boolean };
const schedule = (v: B52Variant, rel: BombRelease, rack: boolean, flex: number): Release[] => {
  const ext = rack ? externalSlots(flex).slice(0, B52_SPEC.load[v].external) : [];
  const out: Release[] = [];
  for (let i = 0; i < rel.count; i++) {
    const tr = rel.t0 + i * rel.interval;
    if (i < ext.length) out.push({ tr, slot: ext[i], ext: true });
    else {
      const j = i - ext.length;
      const sl = internalSlots[j % 12]; // bottom layer positions: bombs drop out of the open bay
      out.push({ tr, slot: [sl[0], b52BellyY(sl[2]) - 0.25, sl[2]], ext: false });
    }
  }
  return out;
};
const bombState = (p0: THREE.Vector3, v0: THREE.Vector3, a: number) => {
  const vt = new THREE.Vector3(0, -9.81 / BOMB_K, 0);
  const e = Math.exp(-BOMB_K * a);
  const pos = p0.clone().addScaledVector(vt, a).add(v0.clone().sub(vt).multiplyScalar((1 - e) / BOMB_K));
  const vel = vt.clone().add(v0.clone().sub(vt).multiplyScalar(e));
  return { pos, vel };
};

// ------------------------------------------------------------------------------------------------
export type B52Damage = { fire: number; engine: number; seed?: number; light?: number; /** fuel-vapour streak from the wing, default on */ vapour?: boolean };
/** Trailing edge of the wing a few metres outboard of a damaged engine (fuel venting from the punctured tank). */
const vapourPt = (engineX: number, flex: number): V3 => {
  const sg = Math.sign(engineX) || 1, sp = Math.min(WING.s1 - 2, Math.abs(engineX) + 3.5);
  return [sg * sp, wingY(sp, flex) - 0.1, wingLE(sp) - wingChord(sp) * 0.95];
};
export type B52Props = {
  variant?: B52Variant;
  /** flight path + time (s): the aircraft is placed with flightPose; bombs, fire and smoke are simulated along it */
  path?: FlightPath;
  t?: number;
  /** static placement when no path is given */
  position?: V3;
  rotation?: V3;
  quaternion?: THREE.Quaternion;
  poseOpts?: { maxBank?: number; bankGain?: number; extraRoll?: number };
  /** wing flex: tip rise in metres (in flight ~1.6 default, on the ground about -1.5) */
  flex?: number;
  /** bomb-bay doors 0 closed .. 1 open (default: opens automatically 1.5 s before bombRelease.t0) */
  bombBay?: number;
  bombRelease?: BombRelease;
  /** show the D's external wing racks (Big Belly), default true for D */
  externalRack?: boolean;
  navLights?: boolean;
  /** warm glow inside the nozzles 0..1 */
  engineGlow?: number;
  damage?: B52Damage;
  /** multiply smoke colours (night: dim, e.g. 0.35) */
  smokeLight?: number;
  shadows?: boolean;
  /** camouflage pattern seed (every aircraft's SEA pattern differed) */
  camoSeed?: number;
  /** two seated generic pilots in the cockpit (no faces), default true */
  crew?: boolean;
  /** flex the wings up with the load factor in banked turns (default true when on a path) */
  flexAuto?: boolean;
  /** engine contrails + wingtip streaks: ON by default whenever the aircraft flies a path; false only on the ground.
   *  An object overrides individual Contrail settings (avoid: breaks continuity between shots). */
  contrails?: boolean | Partial<ContrailProps>;
};

const Q_Z = new THREE.Vector3(0, 0, 1);
const tmpM = new THREE.Matrix4();

/** Instanced Mk 82s held in the aircraft (bay layers and wing racks), hidden as they are released. */
const HeldBombs: React.FC<{ v: B52Variant; flex: number; rack: boolean; rel?: BombRelease; t: number }> = ({ v, flex, rack, rel, t }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(mk82Geometry(), bombMat(), 36 + 24);
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  const ext = rack ? externalSlots(flex).slice(0, B52_SPEC.load[v].external) : [];
  const nInt = B52_SPEC.load[v].internal;
  const released = rel ? Math.max(0, Math.min(rel.count, Math.floor((t - rel.t0) / rel.interval) + 1)) : 0;
  const relExt = Math.min(ext.length, released), relInt = Math.max(0, released - ext.length);
  let n = 0;
  ext.forEach((s, i) => {
    if (i < relExt) return;
    mesh.setMatrixAt(n++, tmpM.makeTranslation(s[0], s[1], s[2]));
  });
  const shown = Math.ceil((internalSlots.length * Math.max(0, nInt - relInt)) / nInt);
  const slots = internalSlots.slice(internalSlots.length - shown);
  for (const s of slots) mesh.setMatrixAt(n++, tmpM.makeTranslation(s[0], s[1], s[2]));
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Released bombs, world space. */
const FallingBombs: React.FC<{ path: FlightPath; t: number; list: Release[]; poseOpts?: B52Props["poseOpts"]; life?: number }> = ({ path, t, list, poseOpts, life = 45 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(mk82Geometry(), bombMat(), 128);
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  let n = 0;
  const q = new THREE.Quaternion(), w = new THREE.Quaternion(), ax = new THREE.Vector3();
  for (const r of list) {
    const a = t - r.tr;
    if (a < 0 || a > life || n >= 128) continue;
    const pose = flightPose(path, r.tr, poseOpts);
    const p0 = new THREE.Vector3(...r.slot).applyQuaternion(pose.quat).add(pose.pos);
    const v0 = pose.vel.clone().add(new THREE.Vector3(0, -2.5, 0).applyQuaternion(pose.quat));
    const { pos, vel } = bombState(p0, v0, a);
    q.setFromUnitVectors(Q_Z, vel.clone().normalize());
    // small pitch oscillation right after release, damped
    ax.set(1, 0, 0).applyQuaternion(q);
    w.setFromAxisAngle(ax, 0.14 * Math.exp(-a * 1.6) * Math.sin(a * 8 + r.tr));
    q.premultiply(w);
    tmpM.compose(pos, q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(n++, tmpM);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const hash01 = (id: number, k: number) => {
  let h = Math.imul(id ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(k + 0x9e37, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) % 100000) / 100000;
};

/** Fire and smoke trailing from a hit engine, world space (deterministic emission on a fixed time grid). */
export const B52FireTrail: React.FC<{ path: FlightPath; t: number; local: V3; fire: number; seed?: number; poseOpts?: B52Props["poseOpts"]; smokeLight?: number; light?: number; t0?: number; wind?: V3; vapour?: V3 | null; /** draw the built-in smoke plume (default true); false when a shot supplies its own continuous plume */ smoke?: boolean }> = ({
  path, t, local, fire, seed = 1, poseOpts, smokeLight = 1, light = 1, t0 = -1e9, wind = [3, 0, 1.2], vapour = null, smoke = true,
}) => {
  if (fire <= 0) return null;
  const fireItems: Particle[] = [], smokeItems: Particle[] = [];
  const LF = 0.22 + 0.33 * fire, NF = 90, dF = LF / NF;
  const loc = new THREE.Vector3(...local);
  const emit = (te: number, jit: number, id: number, tau: number, a: number) => {
    const pose = flightPose(path, te, poseOpts);
    const j = new THREE.Vector3((hash01(id, 1) - 0.5) * jit, (hash01(id, 2) - 0.5) * jit, (hash01(id, 3) - 0.5) * jit);
    const p = loc.clone().add(j).applyQuaternion(pose.quat).add(pose.pos);
    // smoke/flame leaves with the aircraft's speed and stops in the air within tau seconds
    p.addScaledVector(pose.vel, tau * (1 - Math.exp(-a / tau)));
    return p;
  };
  // whole-flame flicker: several incommensurate frequencies, ±25 % (a fire breathing, never a strobe)
  const flame = 1 + 0.12 * Math.sin(t * 11 + seed) + 0.08 * Math.sin(t * 23.3 + seed * 2) + 0.05 * Math.sin(t * 37.1);
  const baseF = Math.floor(t / dF);
  const hot = new THREE.Color("#FFD27A"), mid = new THREE.Color("#F07A26"), cool = new THREE.Color("#A8341A");
  for (let k = 0; k < NF; k++) {
    const id = baseF - k, te = id * dF, a = t - te;
    if (a < 0 || a > LF || te < t0) continue;
    const u = a / LF;
    const p = emit(te, 0.6, id + seed * 7919, 0.25, a);
    const sp = new THREE.Vector3(hash01(id, 4) - 0.5, hash01(id, 5) - 0.35, hash01(id, 6) - 0.5).multiplyScalar(4.5 * a);
    p.add(sp);
    const col = u < 0.35 ? hot.clone().lerp(mid, u / 0.35) : mid.clone().lerp(cool, (u - 0.35) / 0.65);
    fireItems.push({
      p: [p.x, p.y, p.z],
      size: (1.2 + 6.5 * Math.pow(u, 0.6)) * (0.55 + 0.45 * fire) * (1 + 0.22 * Math.sin(t * 19 + id * 1.7)),
      rot: hash01(id, 7) * 6.28 + a * 2,
      alpha: Math.min(1, u * 14) * Math.pow(1 - u, 1.6) * Math.min(1, fire * 1.4) * 0.8 * (0.85 + 0.15 * Math.sin(t * 27 + id)),
      variant: Math.floor(hash01(id, 8) * 4),
      col: col.multiplyScalar((2.3 - 1.2 * u) * flame),
    });
  }
  // dense dark smoke: starts where the flame thins out, billows wider, greys (moonlit) as it ages
  // two emission tiers on fixed time grids: dense near the aircraft (where the plume is narrow), sparser far behind
  const LS = 24, NEAR = 3.2;
  const tiers: { d: number; a0: number; a1: number; off: number }[] = [
    // spacing at aircraft speed: ~2 m, ~7 m, ~16 m, always well under the puff size so the plume never beads
    { d: 0.009, a0: 0.12, a1: NEAR, off: 0 },
    { d: 0.03, a0: NEAR, a1: 10, off: 500000 },
    { d: 0.07, a0: 10, a1: LS, off: 900000 },
  ];
  const NS = tiers.reduce((n, tr) => n + Math.ceil((tr.a1 - tr.a0) / tr.d) + 2, 0);
  for (const tr of tiers) {
  const dS = tr.d;
  const baseS = Math.floor(t / dS);
  // darker than the moonlit cloud deck so the plume reads as a silhouette at night
  const sootA = new THREE.Color("#0A0908"), sootB = new THREE.Color("#16171A"), sootC = new THREE.Color("#2C2E34");
  for (let k = 0; k * dS <= tr.a1 + dS; k++) {
    const id = baseS - k + tr.off, te = (baseS - k) * dS, a = t - te;
    if (a < tr.a0 || a > tr.a1 || te < t0) continue;
    const u = a / LS;
    const p = emit(te, 1.5, id * 3 + seed * 104729, 0.3, a);
    const sp = new THREE.Vector3(hash01(id, 9) - 0.5, hash01(id, 10) - 0.5, hash01(id, 11) - 0.5).multiplyScalar(6 * Math.sqrt(a));
    // slow turbulent roll of the plume
    sp.add(new THREE.Vector3(Math.sin(te * 1.7 + id) * 0.8, Math.cos(te * 1.3 + id * 0.7) * 0.8, 0).multiplyScalar(Math.sqrt(a)));
    p.add(sp).add(new THREE.Vector3(wind[0] * a, wind[1] * a + 0.6 * a, wind[2] * a));
    const sz = (4.5 + 6.5 * Math.pow(a, 0.7)) * (0.6 + 0.5 * fire) * (0.85 + 0.3 * hash01(id, 15));
    const near = Math.exp(-a * 3.2);
    const col = (u < 0.15 ? sootA.clone().lerp(sootB, u / 0.15) : sootB.clone().lerp(sootC, Math.min(1, (u - 0.15) / 0.6))).multiplyScalar(smokeLight * (0.8 + 0.4 * hash01(id, 14)));
    col.lerp(new THREE.Color("#B85C28"), Math.min(1, near * 0.75 * fire * flame));
    smokeItems.push({
      p: [p.x, p.y, p.z],
      size: sz,
      rot: hash01(id, 12) * 6.28 + a * 0.15,
      // overlapping puffs: each is faint and gets fainter as it grows (soft billows, not beads)
      alpha: Math.min(1, (a - 0.12) * 5) * Math.pow(1 - u, 1.1) * Math.min(1, fire * 1.6) * 0.55 * Math.pow(5 / sz, 0.35),
      variant: Math.floor(hash01(id, 13) * 4),
      col,
    });
  }
  }
  const now = flightPose(path, t, poseOpts);
  const lp = loc.clone().add(new THREE.Vector3(0, 0.4, -2)).applyQuaternion(now.quat).add(now.pos);
  const flick = 1 + 0.08 * Math.sin(t * 17 + seed) + 0.05 * Math.sin(t * 31.3 + seed * 2);
  return (
    <group>
      {smoke ? <SpriteCloud items={smokeItems} kind="smoke" max={NS + 8} selfLit /> : null}
      {vapour ? (
        <Contrail path={path} t={t} offsets={[vapour]} from={t0} life={7} w0={0.4} spread={1.1} onset={0.05} dt={0.05} opacity={0.18 * Math.min(1, fire * 1.5)} color="#C9CDD4" wind={wind} seed={seed + 3} />
      ) : null}
      <SpriteCloud items={fireItems} kind="fire" max={NF} />
      <pointLight position={lp} intensity={2600 * fire * light * flick * flame} distance={0} decay={2} color="#FF9040" />
    </group>
  );
};

let pilotsC: ReturnType<typeof buildPilots> | null = null;
let crewMats: Record<string, THREE.Material> | null = null;
/** Pilots + warm instrument light (only noticeable at night; the cockpit light is weak). */
const Crew: React.FC = () => {
  const g = (pilotsC ??= buildPilots());
  const ck = B52_SPEC.cockpit;
  const m = (crewMats ??= {
    suit: new THREE.MeshStandardMaterial({ color: ck.suit, roughness: 0.85 }),
    helm: new THREE.MeshStandardMaterial({ color: ck.helmet, roughness: 0.4 }),
    visor: new THREE.MeshStandardMaterial({ color: ck.visor, roughness: 0.08, metalness: 0.7, envMap: reflEnv(), envMapIntensity: 0.8 }),
    mask: new THREE.MeshStandardMaterial({ color: ck.mask, roughness: 0.7 }),
    seat: new THREE.MeshStandardMaterial({ color: ck.seat, roughness: 0.8 }),
  });
  return (
    <group>
      <mesh geometry={g.suit} material={m.suit} />
      <mesh geometry={g.helm} material={m.helm} />
      <mesh geometry={g.visor} material={m.visor} />
      <mesh geometry={g.mask} material={m.mask} />
      <mesh geometry={g.seat} material={m.seat} />
      {/* faint flood from the panel up onto the helmets (cool, low: instrument light, not fire) */}
      <pointLight position={[0, 0.75, 18.9]} intensity={ck.light} distance={2.4} decay={2} color={ck.flood} />
    </group>
  );
};

/** A Boeing B-52 (D or G). Place on a FlightPath (recommended) or statically. */
export const B52: React.FC<B52Props> = (p) => {
  const v = p.variant ?? "D";
  const t = p.t ?? 0;
  const pose = p.path ? flightPose(p.path, t, p.poseOpts) : null;
  // wings flex further up with load factor in turns (n = 1/cos bank), quantised to 0.1 m to share geometry
  const flex0 = p.flex ?? 1.6;
  const nLoad = pose && p.flexAuto !== false ? 1 / Math.cos(Math.min(1.2, Math.abs(pose.bank))) : 1;
  const flex = Math.round(flex0 * (1 + 0.6 * (nLoad - 1)) * 10) / 10;
  const rack = p.externalRack ?? v === "D";
  const P = buildParts(v, flex, rack, p.camoSeed ?? 1);
  const pos = pose ? pose.pos : new THREE.Vector3(...(p.position ?? [0, 0, 0]));
  const quat = pose ? pose.quat : p.quaternion ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rotation ?? [0, 0, 0])));
  const rel = p.bombRelease;
  const bay = p.bombBay ?? (rel ? clamp01((t - (rel.t0 - 1.5)) / 1.2) * (t < rel.t0 + rel.count * rel.interval + 3 ? 1 : clamp01(1 - (t - (rel.t0 + rel.count * rel.interval + 3)) / 1.5)) : 0);
  const doorA = THREE.MathUtils.smootherstep(bay, 0, 1) * 1.45;
  const list = useMemo(() => (rel ? schedule(v, rel, rack, flex) : []), [v, rel, rack, flex]);
  const sh = p.shadows ?? true;
  const glowK = p.engineGlow ?? 0;
  const glowCol = useMemo(() => new THREE.Color(B52_SPEC.engineGlow), []);
  const exits = useMemo(() => b52EngineExits(flex), [flex]);
  const dmg = p.damage;
  const beacon = (k: number) => Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.1 + k)), 6);
  return (
    <>
      <group position={pos} quaternion={quat}>
        {P.parts.map((pt, i) => (
          <mesh key={i} geometry={pt.geo} material={pt.mat} castShadow={sh && pt.shadow} receiveShadow={sh} />
        ))}
        {/* bomb-bay doors, hinged at their outer edges */}
        <group position={[P.hingeL[0], P.hingeL[1], 0]} rotation={[0, 0, doorA]}>
          <mesh geometry={P.doorL} material={P.fusMat} position={[-P.hingeL[0], -P.hingeL[1], 0]} castShadow={sh} receiveShadow={sh} />
        </group>
        <group position={[P.hingeR[0], P.hingeR[1], 0]} rotation={[0, 0, -doorA]}>
          <mesh geometry={P.doorR} material={P.fusMat} position={[-P.hingeR[0], -P.hingeR[1], 0]} castShadow={sh} receiveShadow={sh} />
        </group>
        <HeldBombs v={v} flex={flex} rack={rack} rel={rel} t={t} />
        {p.crew !== false ? <Crew /> : null}
        {glowK > 0
          ? P.glow.map((g, i) => (
              <mesh key={"g" + i} position={g.pos} layers={LAYER_FX}>
                <circleGeometry args={[g.r, 20]} />
                <meshBasicMaterial color={glowCol.clone().multiplyScalar(0.6 + 2.6 * glowK)} toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
            ))
          : null}
        {p.navLights
          ? P.lights.map((l, i) => {
              const k = l.beacon ? beacon(i) : 1;
              if (k < 0.02) return null;
              return (
                <mesh key={"l" + i} position={l.pos} layers={LAYER_FX}>
                  <sphereGeometry args={[l.beacon ? 0.16 : 0.13, 12, 8]} />
                  <meshBasicMaterial color={new THREE.Color(l.color).multiplyScalar(B52_SPEC.lights.gain * k)} toneMapped={false} />
                </mesh>
              );
            })
          : null}
      </group>
      {p.path && p.contrails !== false ? <B52Trails path={p.path} t={t} flex={flex0} over={typeof p.contrails === "object" ? p.contrails : undefined} /> : null}
      {p.path && list.length ? <FallingBombs path={p.path} t={t} list={list} poseOpts={p.poseOpts} /> : null}
      {p.path && dmg && dmg.fire > 0 ? (
        <B52FireTrail path={p.path} t={t} local={[exits[Math.max(0, Math.min(7, dmg.engine))][0], exits[Math.max(0, Math.min(7, dmg.engine))][1] + 0.2, exits[Math.max(0, Math.min(7, dmg.engine))][2] + 1.8]} fire={dmg.fire} seed={dmg.seed} poseOpts={p.poseOpts} smokeLight={p.smokeLight} light={dmg.light} vapour={dmg.vapour === false ? null : vapourPt(exits[Math.max(0, Math.min(7, dmg.engine))][0], flex)} />
      ) : null}
    </>
  );
};

// ------------------------------------------------------------------------------------------------
// tail guns: four .50 cal (12.7 mm) M3 in the tail turret, tracer bursts (world space)
const TAIL = { y: 0.52, z: -25.6 };
/** Muzzle points (aircraft frame) of the four tail guns. D: manned turret; G: remote turret (same muzzle layout here). */
export const b52TailGuns = (): V3[] =>
  ([[-0.11, 0.07], [0.11, 0.07], [-0.11, -0.13], [0.11, -0.13]] as [number, number][]).map(([gx, gy]) => [gx, TAIL.y - 0.1 + gy, TAIL.z - 1.65] as V3);
export type Burst = [number, number]; // [start s, duration s]
/** Tracer bursts fired rearward from the tail guns. `aim(t)` gives the barrel direction in the aircraft frame
 *  (default straight back, slightly up). Rounds leave at 870 m/s relative to the gun, slow with drag, drop with gravity.
 *  Drawn rounds: `perSec` tracers per gun per second (the real rate was ~20 rounds/s per gun with 1 in 5 tracers;
 *  we show more for legibility). No target, no hits drawn. */
export const TailGunFire: React.FC<{ path: FlightPath; t: number; bursts: Burst[]; aim?: (t: number) => V3; perSec?: number; life?: number; poseOpts?: B52Props["poseOpts"]; light?: number }> = ({
  path, t, bursts, aim = () => [0, 0.08, -1], perSec = 9, life = 2.2, poseOpts, light = 1,
}) => {
  const guns = useMemo(() => b52TailGuns(), []);
  const streaks: Streak[] = [], glows: Glow[] = [];
  const V = 870, K = 0.35, dt = 1 / perSec;
  const hotC = new THREE.Color("#FFC27A").multiplyScalar(7);
  const st = (p0: THREE.Vector3, v0: THREE.Vector3, a: number) => {
    const e = (1 - Math.exp(-K * a)) / K;
    return p0.clone().addScaledVector(v0, e).add(new THREE.Vector3(0, -4.9 * a * a, 0));
  };
  let firing = 0;
  for (const [b0, bd] of bursts) {
    if (t >= b0 && t <= b0 + bd) firing = 1;
    for (let gi = 0; gi < guns.length; gi++) {
      const off = (gi / guns.length) * dt;
      for (let te = b0 + off; te <= Math.min(t, b0 + bd); te += dt) {
        const a = t - te;
        if (a > life) continue;
        const pose = flightPose(path, te, poseOpts);
        const p0 = new THREE.Vector3(...guns[gi]).applyQuaternion(pose.quat).add(pose.pos);
        const d = new THREE.Vector3(...aim(te)).normalize();
        // small dispersion per round
        d.x += (hash01(Math.round(te * 1000) + gi, 21) - 0.5) * 0.008;
        d.y += (hash01(Math.round(te * 1000) + gi, 22) - 0.5) * 0.008;
        const v0 = d.normalize().applyQuaternion(pose.quat).multiplyScalar(V).add(pose.vel);
        const pA = st(p0, v0, Math.max(0, a - 0.022)), pB = st(p0, v0, a);
        const fade = 1 - THREE.MathUtils.smoothstep(a, life * 0.7, life);
        streaks.push({ a: [pA.x, pA.y, pA.z], b: [pB.x, pB.y, pB.z], color: hotC, alpha: fade, width: 0.07, minPx: 1.6 });
      }
    }
  }
  const now = flightPose(path, t, poseOpts);
  if (firing)
    guns.forEach((g, gi) => {
      const p = new THREE.Vector3(...g).add(new THREE.Vector3(0, 0, -0.25)).applyQuaternion(now.quat).add(now.pos);
      const fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 61 + gi * 1.9));
      glows.push({ p: [p.x, p.y, p.z], size: 0.28 * fl, color: new THREE.Color("#FFB060"), intensity: 3.5 * fl, core: 0.6 });
    });
  const lp = new THREE.Vector3(0, TAIL.y + 0.3, TAIL.z - 1.2).applyQuaternion(now.quat).add(now.pos);
  return (
    <group>
      <Streaks items={streaks} max={600} />
      {glows.length ? <Glows items={glows} max={8} /> : null}
      {firing ? <pointLight position={lp} intensity={60 * light * (0.8 + 0.2 * Math.sin(t * 53))} distance={0} decay={2} color="#FFB060" /> : null}
    </group>
  );
};

// ------------------------------------------------------------------------------------------------
// contrails: the sky builder's Contrail (air/sky.tsx: soft, widening, noisy, moonlit) from the four pod exits
/** DEPRECATED (kept for import stability): contrails are now drawn by every flying <B52> itself, with one fixed
 *  intensity (B52_SPEC.trails) so they never come and go between shots (owner, demo v3). Renders nothing. */
export const B52Contrails: React.FC<Omit<ContrailProps, "offsets" | "path" | "t"> & { path: FlightPath; t: number; flex?: number; poseOpts?: B52Props["poseOpts"] }> = () => null;

/** Engine contrails (all 8 exits) + faint wingtip vortex streaks, sky.tsx Contrail, fixed intensity. */
const B52Trails: React.FC<{ path: FlightPath; t: number; flex: number; over?: Partial<ContrailProps> }> = ({ path, t, flex, over }) => {
  const T = B52_SPEC.trails;
  const eng = useMemo(() => b52EngineExits(flex), [flex]);
  const tips = useMemo<V3[]>(() => [1, -1].map((sg) => [sg * (WING.s1 + 0.3), wingY(WING.s1, flex), wingLE(WING.s1) - wingChord(WING.s1)] as V3), [flex]);
  return (
    <>
      <Contrail path={path} t={t} offsets={eng} life={T.life} w0={T.w0} spread={T.spread} onset={T.onset} dt={T.dt} opacity={T.opacity} wind={T.wind as V3} color={T.color} {...over} />
      {/* wingtip vortices: the fighters' tapered, corkscrewing, fast-fading streak (no constant-width line, R6);
          a faint stub in level flight, longer in turns (load factor) */}
      <Vortices path={path} t={t} tips={tips} strength={(te) => {
        const b = Math.abs(flightPose(path, te).bank);
        return Math.min(1, Math.max(0, (1 / Math.cos(Math.min(1.2, b)) - 1) * 2.5));
      }} life={T.tipLife} width={T.tipW0} alpha={T.tipOpacity} spread={T.tipSpread} baseline={0.12} samples={40} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------
// chaff: glittering cloud released behind the aircraft (aluminium strips catching the moon), world space
const chaffVert = /* glsl */ `
attribute float aPh; attribute float aB; uniform float uT; uniform float uSize; uniform float uStrand;
varying float vB; varying float vRot;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // a strip glints only while it faces the moon as it tumbles: slow, smooth on/off (1-3 s period), and only ~1/3 of the
  // strips glint at all, so the cloud sparkles without strobing (flash safety)
  float ph = aPh * 6.2832 + uT * (2.0 + aPh * 2.4);
  float tw = pow(max(0.0, sin(ph)), 10.0) * step(0.66, fract(aPh * 7.31));
  vB = aB * ((uStrand > 0.0 ? 0.2 : 0.16) + tw * 4.0);
  vRot = aPh * 31.4 + uT * (0.4 + aPh * 0.9);
  float ps = clamp(uSize / -mv.z, 1.4, 3.5) * (1.0 + tw * 0.8);
  // strand mode: a short thin tumbling strip (point sprite drawn as a rotated line), longer while it glints
  gl_PointSize = uStrand > 0.0 ? max(ps, clamp(uStrand * uSize / -mv.z, 3.0, uStrand)) * (1.0 + tw * 0.6) : ps;
}`;
const chaffFrag = /* glsl */ `
uniform vec3 uCol; uniform float uStrand; varying float vB; varying float vRot;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  if (uStrand > 0.0) {
    vec2 d = vec2(cos(vRot), sin(vRot));
    float along = dot(q, d), across = dot(q, vec2(-d.y, d.x));
    float m = (1.0 - smoothstep(0.32, 0.5, abs(along))) * exp(-across * across * 900.0);
    if (m < 0.02) discard;
    gl_FragColor = vec4(uCol * vB * m * 1.6, 1.0);
    return;
  }
  float d = length(q);
  if (d > 0.5) discard;
  gl_FragColor = vec4(uCol * vB * (1.0 - d * 1.6), 1.0);
}`;
export const ChaffCloud: React.FC<{ path: FlightPath; t: number; t0: number; dur?: number; count?: number; local?: V3; seed?: number; color?: string; size?: number; poseOpts?: B52Props["poseOpts"]; /** optional world wind drift (m/s), default none (old behaviour) */ wind?: V3; /** optional starting radius of a bundle (m), default 2 (old); larger = no bright point at the dispenser */ r0?: number; /** optional (Part 3 QA2): max strip length in px; > 0 draws each strip as a thin tumbling line instead of a dot (default 0 = old dots) */ strand?: number }> = ({
  path, t, t0, dur = 3, count = 3000, local = [0, 0.2, -20], seed = 1, color = "#C9D6EE", size = 2600, poseOpts, wind, r0 = 2, strand = 0,
}) => {
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const r = rng(seed * 131 + 7);
    const ph = new Float32Array(count), b = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      ph[i] = r();
      b[i] = 0.5 + r();
    }
    g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
    g.setAttribute("aB", new THREE.BufferAttribute(b, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: chaffVert,
      fragmentShader: chaffFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uSize: { value: size }, uCol: { value: new THREE.Color(color) }, uStrand: { value: 0 } },
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    pts.layers.set(LAYER_FX);
    return pts;
  }, [count, seed, color, size]);
  const P = obj.geometry.attributes.position as THREE.BufferAttribute;
  let n = 0;
  // bundles: 12 per second, each blooming into a cloud of strips
  const bundles = Math.max(1, Math.round(dur * 12)), per = Math.floor(count / bundles);
  for (let bi = 0; bi < bundles; bi++) {
    const tr = t0 + (bi / bundles) * dur, a = t - tr;
    if (a < 0) continue;
    const pose = flightPose(path, tr, poseOpts);
    const c = new THREE.Vector3(...local).applyQuaternion(pose.quat).add(pose.pos);
    c.addScaledVector(pose.vel, 0.12 * (1 - Math.exp(-a / 0.12)));
    const rad = r0 + 22 * Math.sqrt(Math.min(a, 30) / 4);
    if (wind) c.add(new THREE.Vector3(wind[0] * a, wind[1] * a, wind[2] * a));
    for (let k = 0; k < per; k++) {
      const id = bi * per + k;
      const u = hash01(id, seed), w = hash01(id, seed + 1) * 2 - 1, th = hash01(id, seed + 2) * Math.PI * 2;
      const rr = rad * Math.cbrt(u), sq = Math.sqrt(1 - w * w);
      P.setXYZ(n++, c.x + rr * sq * Math.cos(th) * 1.3, c.y + rr * w * 0.6 - a * (0.6 + hash01(id, seed + 3) * 1.2), c.z + rr * sq * Math.sin(th));
    }
  }
  obj.geometry.setDrawRange(0, n);
  P.needsUpdate = true;
  (obj.material as THREE.ShaderMaterial).uniforms.uT.value = t;
  (obj.material as THREE.ShaderMaterial).uniforms.uStrand.value = strand;
  return <primitive object={obj} />;
};

// ------------------------------------------------------------------------------------------------
// three-ship cell
export type CellOpts = { trail?: number; step?: number; lateral?: number; n?: number };
/** Paths for a 3-ship cell: staggered triangle, ~1 mile apart and ~500 ft stepped up (visual-spec.md §1.5).
 *  Ship i>0 sits `trail` m behind the lead and alternately `lateral` m to the left (#2) / right (#3), `step`*i m higher.
 *  Defaults give an equilateral triangle of 1 mile sides. Shrink trail/lateral for framing ("not to scale"). */
export const cellPaths = (path: FlightPath, o: CellOpts = {}): FlightPath[] => {
  const mile = 1609;
  const trail = o.trail ?? mile * 0.866, step = o.step ?? 152, lat = o.lateral ?? mile * 0.5, n = o.n ?? 3;
  const v0 = path(1).clone().sub(path(0));
  const speed = Math.max(1, v0.length());
  // pilot's left = +X for a +Z nose: left = up x fwd
  const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), v0.clone().normalize()).normalize();
  void left;
  return Array.from({ length: n }).map((_, i) => {
    const dt = i === 0 ? 0 : (Math.ceil(i / 2) * trail) / speed;
    const side = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
    const latI = side * Math.ceil(i / 2) * lat;
    return (tt: number) => {
      // lateral offset follows the leader's heading at that point of the track, so turns keep the triangle
      const a = path(tt - dt - 0.5), b = path(tt - dt + 0.5);
      const f = b.clone().sub(a).setY(0);
      const l = f.lengthSq() > 1e-6 ? new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), f.normalize()).normalize() : new THREE.Vector3(1, 0, 0);
      return path(tt - dt).add(new THREE.Vector3(0, i * step, 0)).addScaledVector(l, latI);
    };
  });
};

/** Post-target turn (PTT): after bombs away each B-52 rolled into a steep (~45°) turn away from the target.
 *  Flies `path` until `tTurn`, then a level constant-rate turn (radius v²/(g·tan bank)) through `angle` degrees,
 *  then straight. Bank comes out of flightPose's coordinated-turn rule (keep maxBank ≥ the bank asked for). */
export const postTargetTurn = (path: FlightPath, tTurn: number, o: { bankDeg?: number; dir?: "left" | "right"; angle?: number; climb?: number; rollTime?: number } = {}): FlightPath => {
  const bank = THREE.MathUtils.degToRad(o.bankDeg ?? 45), ang = THREE.MathUtils.degToRad(o.angle ?? 120);
  const p0 = path(tTurn), v = path(tTurn + 0.05).sub(path(tTurn - 0.05)).divideScalar(0.1);
  const vy = v.y + (o.climb ?? 0), h = new THREE.Vector3(v.x, 0, v.z);
  const sp = h.length(), f = h.clone().normalize();
  const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), f).normalize();
  const sg = (o.dir ?? "right") === "left" ? 1 : -1;
  const R = (sp * sp) / (9.81 * Math.tan(bank)), w = sp / R;
  // turn rate ramps in and out over the roll time (~15°/s roll), holds in between; total heading change = angle
  const Tr = o.rollTime ?? 3, Th = Math.max(0, ang / w - Tr), Tt = Th + 2 * Tr;
  const rate = (s: number) => w * (s < Tr ? THREE.MathUtils.smootherstep(s, 0, Tr) : s < Tr + Th ? 1 : 1 - THREE.MathUtils.smootherstep(s, Tr + Th, Tt));
  // integrate once, sample every 0.25 s, then a uniform Catmull-Rom through equal time steps = smooth position AND bank
  const DT = 0.01, KS = 0.25, pts: THREE.Vector3[] = [];
  let th = 0, x = 0, z = 0, acc = 0;
  pts.push(new THREE.Vector3(0, 0, 0));
  for (let s = 0; s < Tt + 2 * KS; s += DT) {
    const r = rate(s + DT / 2);
    const thm = th + (r * DT) / 2;
    x += Math.sin(thm) * sp * DT; // lateral (towards the turn)
    z += Math.cos(thm) * sp * DT; // along the entry heading
    th += r * DT;
    acc += DT;
    if (acc >= KS - 1e-9) {
      acc -= KS;
      pts.push(new THREE.Vector3(x, 0, z));
    }
  }
  const thEnd = th, nSeg = pts.length - 1, Tc = nSeg * KS;
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const toWorld = (q: THREE.Vector3, s: number) => p0.clone().addScaledVector(f, q.z).addScaledVector(left, sg * q.x).add(new THREE.Vector3(0, vy * s, 0));
  return (tt: number) => {
    if (tt <= tTurn) return path(tt);
    const s = tt - tTurn;
    if (s <= Tc) return toWorld(curve.getPoint(s / Tc), s);
    const e = pts[nSeg], fd = new THREE.Vector3(Math.sin(thEnd), 0, Math.cos(thEnd));
    return toWorld(e.clone().addScaledVector(fd, sp * (s - Tc)), s);
  };
};

export const B52Cell: React.FC<
  Omit<B52Props, "path" | "position" | "rotation" | "quaternion"> & CellOpts & { path: FlightPath }
> = ({ path, trail, step, lateral, n, ...rest }) => {
  const paths = useMemo(() => cellPaths(path, { trail, step, lateral, n }), [path, trail, step, lateral, n]);
  // contrails come from each B52 (on by default, fixed intensity)
  return (
    <>
      {paths.map((pp, i) => (
        <B52 key={i} {...rest} path={pp} camoSeed={(rest.camoSeed ?? 1) + i * 7} />
      ))}
    </>
  );
};

// ================================================================================================
// B-52 flight deck (pilot + co-pilot), seen from inside at night. Generic: layout and kit are plain and unsourced in
// detail (1972 USAF sage flight suit, hard helmet with visor down, oxygen mask, parachute harness). Local frame: floor
// y = 0 between the seats, +Z forward, pilot (left seat) at +X. Place it at the world origin and move the OUTSIDE (see
// LabB52 cockpit shots); `cockpitShake(t)` gives the airframe's turbulence so the camera can ride with it.
export const COCKPIT = {
  seatX: 0.52,
  seatZ: -0.12,
  seatY: 0.43,
  suit: "#3E4535",
  boots: "#1C1B19",
  glove: "#141312", // near-black leather (3/12 aircrew QA: a warm dark grey read as skin under strong light)
  harness: "#4A4838",
  helmet: "#40483A", // olive / grey-green, matte (darker: the shell is the brightest surface on the deck)
  visor: "#0C0F14",
  mask: "#4E5248",
  shell: "#2B3234", // painted metal: cool dark grey with a grey-green cast (3/12 QA r4: never brown/wood)
  panel: "#18191A", // flat black panels
  quilt: "#4C5256", // grey quilted insulation blankets (side walls, aft bulkhead)
  glow: "#FFB46A",
  glowK: 1.0,
  /** yoke hub (per seat x = ±seatX) on its floor column, horn half-spacing (QA r2 rebuild 3/12) */
  yoke: { y: 0.74, z: 0.42, horn: 0.155 },
  /** throttle quadrant top (lever pivots) */
  throttle: { y: 0.74, z: 0.36 },
};

/** (3/12 cockpit QA r4: "the cabin reads warm brown like wood") painted-metal cabin surfaces: cool dark grey with a slight
 *  sheen, riveted panel seams (triplanar on the mesh's own coordinates, metres) and, where `quilt` says so, grey quilted
 *  insulation blankets (padded diamonds, stitched); hue held (holdHue) so the amber instrument flood or a warm key can
 *  only brighten it, never turn it brown. quilt: 0 none, 1 everywhere, 2 = cabin side walls between the console top and
 *  the window sill (shell frame: |x| > 0.9 W, y 0.7..1.12, aft of the windscreen). Relief fades out under ~2 px. */
const metalMat = (color: string, o: { rough?: number; metal?: number; panel?: [number, number]; quilt?: 0 | 1 | 2; quiltColor?: string; env?: number; side?: THREE.Side } = {}) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.35, envMap: reflEnv(), envMapIntensity: o.env ?? 0.35, side: o.side ?? THREE.FrontSide });
  const [pw, ph] = o.panel ?? [0.42, 0.3];
  const qc = new THREE.Color(o.quiltColor ?? "#50565A");
  m.onBeforeCompile = (sh) => {
    sh.uniforms.mpQC = { value: qc };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMP;\nvarying vec3 vMN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMP = position;\nvMN = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform vec3 mpQC;
varying vec3 vMP;
varying vec3 vMN;
// one plane: seam lines on a ${pw} x ${ph} m grid (groove + dark line), rivet rows 2 cm either side of each seam
void mpPlane(vec2 uv, out float h, out float dark) {
  vec2 g = uv / vec2(${pw.toFixed(3)}, ${ph.toFixed(3)});
  vec2 f = abs(fract(g + 0.5) - 0.5) * vec2(${pw.toFixed(3)}, ${ph.toFixed(3)}); // m from the nearest seam (x, y)
  float sd = min(f.x, f.y);
  float seam = 1.0 - smoothstep(0.0012, 0.0028, sd);
  // rivets: along each seam, 2 cm off it, every 3.5 cm
  vec2 rv = vec2(abs(f.x - 0.02), abs(f.y - 0.02));
  float ra = length(vec2(rv.x, (fract(uv.y / 0.035) - 0.5) * 0.035));
  float rb = length(vec2(rv.y, (fract(uv.x / 0.035) - 0.5) * 0.035));
  float riv = 1.0 - smoothstep(0.0018, 0.0032, min(ra, rb));
  h = -0.0008 * seam + 0.0012 * riv * (1.0 - smoothstep(0.0, 0.003, min(ra, rb)));
  dark = 0.45 * seam - 0.12 * riv;
}
// quilted blanket: padded diamonds 9 cm, stitched (depressed, darker) along the diagonals
void mpQuilt(vec2 uv, out float h, out float dark) {
  vec2 d = vec2(uv.x + uv.y, uv.x - uv.y) / 0.09;
  vec2 f = abs(fract(d) - 0.5); // 0.5 at a stitch line, 0 at a pad centre
  float e = max(f.x, f.y);
  h = 0.006 * cos(3.14159 * f.x) * cos(3.14159 * f.y);
  dark = 0.25 * smoothstep(0.42, 0.5, e);
}
void mpRelief(out float H, out float D, out float Q) {
  vec3 w = pow(abs(normalize(vMN)), vec3(4.0));
  w /= (w.x + w.y + w.z + 1e-5);
  float hx, dx, hy, dy, hz, dz;
  mpPlane(vMP.zy, hx, dx); mpPlane(vMP.xz, hy, dy); mpPlane(vMP.xy, hz, dz);
  H = w.x * hx + w.y * hy + w.z * hz;
  D = w.x * dx + w.y * dy + w.z * dz;
  Q = ${o.quilt === 1 ? "1.0" : o.quilt === 2 ? "smoothstep(0.98, 1.04, abs(vMP.x)) * smoothstep(0.68, 0.72, vMP.y) * (1.0 - smoothstep(1.09, 1.12, vMP.y)) * (1.0 - smoothstep(0.0, 0.1, vMP.z))" : "0.0"};
  if (Q > 0.0) {
    float qh, qd;
    mpQuilt(w.x > 0.5 ? vMP.zy : w.z > 0.5 ? vMP.xy : vMP.xz, qh, qd);
    H = mix(H, qh, Q);
    D = mix(D, qd, Q);
  }
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{ float mH, mD, mQ; mpRelief(mH, mD, mQ); diffuseColor.rgb = mix(diffuseColor.rgb, mpQC, mQ) * (1.0 - mD); }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
{ float mH, mD, mQ; mpRelief(mH, mD, mQ); roughnessFactor = mix(roughnessFactor, 0.95, mQ); }`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
{ float mH, mD, mQ; mpRelief(mH, mD, mQ); metalnessFactor = mix(metalnessFactor, 0.0, mQ); }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
{
  float mH, mD, mQ; mpRelief(mH, mD, mQ);
  vec3 cpx = dFdx(-vViewPosition), cpy = dFdy(-vViewPosition);
  vec3 cR1 = cross(cpy, normal), cR2 = cross(normal, cpx);
  float cDet = dot(cpx, cR1) * faceDirection;
  vec3 cGrad = sign(cDet) * (dFdx(mH) * cR1 + dFdy(mH) * cR2);
  float cK = 1.0 - smoothstep(0.004, 0.014, length(cpx) + length(cpy));
  normal = normalize(abs(cDet) * normal - cGrad * cK);
}`,
      );
  };
  m.customProgramCacheKey = () => `b52metal-${pw}-${ph}-${o.quilt ?? 0}`;
  return holdHue(m);
};

/** Small airframe motion in light turbulence: rotation (rad) + vertical offset (m); several incommensurate sines. */
export const cockpitShake = (t: number, k = 1) => {
  const pitch = k * (0.0035 * Math.sin(t * 1.3) + 0.002 * Math.sin(t * 3.7 + 1) + 0.0012 * Math.sin(t * 7.9 + 2));
  const roll = k * (0.005 * Math.sin(t * 0.9 + 0.5) + 0.0025 * Math.sin(t * 2.9 + 3) + 0.001 * Math.sin(t * 8.3));
  const yaw = k * 0.0015 * Math.sin(t * 1.7 + 4);
  const dy = k * (0.012 * Math.sin(t * 2.3) + 0.006 * Math.sin(t * 5.1 + 1));
  return { quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll)), dy };
};

const gaugeTexC = new Map<number, THREE.Texture>();
/** One instrument face (white ticks, numerals as short bars, needle) on black: used as emissive map, tinted dim amber.
 *  Four variants (needle angle, tick count) so neighbouring dials are not copies. */
const gaugeTex = (v: number) => {
  const k = ((v % 4) + 4) % 4;
  if (gaugeTexC.has(k)) return gaugeTexC.get(k)!;
  const N = 128, r = rng(77 + k * 13);
  const { c, g } = canvas(N, N, "#000");
  g.strokeStyle = "#fff";
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(N / 2, N / 2, N * 0.45, 0, Math.PI * 2);
  g.stroke();
  const ticks = [24, 30, 20, 36][k];
  for (let i = 0; i <= ticks; i++) {
    const a = (i / ticks) * Math.PI * 1.6 - Math.PI * 1.3;
    const r0 = N * (i % 5 === 0 ? 0.3 : 0.36), r1 = N * 0.42;
    g.lineWidth = i % 5 === 0 ? 3 : 1.4;
    g.beginPath();
    g.moveTo(N / 2 + Math.cos(a) * r0, N / 2 + Math.sin(a) * r0);
    g.lineTo(N / 2 + Math.cos(a) * r1, N / 2 + Math.sin(a) * r1);
    g.stroke();
  }
  const na = -Math.PI * 1.1 + r() * Math.PI * 1.2;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(N / 2 - Math.cos(na) * N * 0.08, N / 2 - Math.sin(na) * N * 0.08);
  g.lineTo(N / 2 + Math.cos(na) * N * 0.36, N / 2 + Math.sin(na) * N * 0.36);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  gaugeTexC.set(k, t);
  return t;
};

/** Instrument layout on the main panel (panel-local x, y; +y up, x to the PILOT's side = +X): per seat the flight
 *  instruments in two rows of three, a row of small dials under them; in the centre the engine stack: 8 columns (one per
 *  engine) x 4 rows. A clean grid: nothing overlaps (QA r2: "overlapping gauges"). */
const GAUGES: { x: number; y: number; r: number; v: number }[] = (() => {
  const out: { x: number; y: number; r: number; v: number }[] = [];
  for (const cx of [0.5, -0.5]) {
    for (const [row, y] of [[0, 0.12], [1, 0.0]] as const) for (let col = -1; col <= 1; col++) out.push({ x: cx + col * 0.125, y, r: 0.047, v: row * 3 + col + 1 });
    for (let col = 0; col < 4; col++) out.push({ x: cx - 0.15 + col * 0.1, y: -0.12, r: 0.03, v: col });
  }
  for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) out.push({ x: -0.19 + col * 0.054, y: 0.13 - row * 0.075, r: 0.022, v: row + col });
  return out;
})();

const Anchor = React.forwardRef<THREE.Group, { pos: V3 }>(({ pos }, ref) => <group ref={ref} position={pos} />);
Anchor.displayName = "B52CockpitAnchor";

/** lower edge of the helmet shell (polar angle from the crown) at azimuth phi (three.js sphere convention, front = +Z at
 *  phi = PI/2): the brow line across the face opening, dropping down the cheeks to cover the ears, lowest at the back
 *  where the shell comes down over the nape (HGU-2/P-type: back edge lower than the front) */
const helmetEdge = (phi: number) => {
  const d = Math.abs(Math.atan2(Math.sin(phi - Math.PI / 2), Math.cos(phi - Math.PI / 2))); // 0 front .. PI back
  const sm = (a: number, b: number, x: number) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  return Math.PI * (0.4 + 0.3 * sm(0.9, 1.3, d) + 0.12 * sm(1.7, 2.7, d));
};
/** the shell point at (phi, theta): sphere R scaled by S, flaring out below the equator so the skirt stands off the neck */
const helmetPt = (R: number, S: V3, phi: number, th: number) => {
  const r = R * (1 + 0.32 * Math.max(0, th - Math.PI * 0.5));
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(th) * r * S[0], Math.cos(th) * r * S[1], Math.sin(phi) * Math.sin(th) * r * S[2]);
};
/** 1970s-style hard flight helmet, HGU-2/P type (generic): one shell open at the face whose back comes down over the
 *  nape, the whole edge with a rolled rubber trim, centre seam, visor housing over the brow, dark visor down, domed ear-cup
 *  bulges, chin strap; oxygen mask on bayonet straps with a corrugated hose down to the chest. Head-centred frame.
 *  Matte shell (QA r2: glossy helmets clipped to "white lumps" under the shot's brightness lift); (3/12 aircrew QA) not a
 *  plain dome, and the shell rough enough to keep its olive under strong light. */
const buildHelmet = (kc: KitColors = {}) => {
  const g = new THREE.Group();
  const HC = kc.helmet ?? COCKPIT.helmet;
  const mH = new THREE.MeshStandardMaterial({ color: HC, roughness: 0.86, side: THREE.DoubleSide });
  const mH2 = new THREE.MeshStandardMaterial({ color: shade(HC, kc.helmet ? 0.8 : 0.62).getStyle(), roughness: 0.88 });
  const mT = new THREE.MeshStandardMaterial({ color: "#121211", roughness: 0.9 }); // rubber edge trim
  // (3/12 helmet QA r4: a light-grey shell read as a plain dome from 3/4 rear) dark fittings so the shape reads by
  // CONTRAST, not only by shading: seam line, visor-housing lips, ear-cup rings, bayonet receivers, straps, hose ends
  const mD = new THREE.MeshStandardMaterial({ color: "#1A1A19", roughness: 0.8 });
  const mV = new THREE.MeshStandardMaterial({ color: kc.visor ?? COCKPIT.visor, roughness: 0.28, metalness: 0.35, envMap: reflEnv(), envMapIntensity: 0.6 });
  const mM = new THREE.MeshStandardMaterial({ color: COCKPIT.mask, roughness: 0.7 });
  const mS = new THREE.MeshStandardMaterial({ color: "#1E1E1C", roughness: 0.85 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], sc: V3 = [1, 1, 1]) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    o.rotation.set(...r);
    o.scale.set(...sc);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const R = 0.138, S: V3 = [0.96, 1, 1.1];
  {
    // shell: per azimuth column from the crown down to its own edge (no ragged steps), edge rolled with a rubber trim
    const NU = 72, NV = 22, pos: number[] = [], idx: number[] = [], edge: THREE.Vector3[] = [];
    for (let i = 0; i <= NU; i++) {
      const phi = (i / NU) * Math.PI * 2, te = helmetEdge(phi);
      for (let j = 0; j <= NV; j++) {
        const p = helmetPt(R, S, phi, (j / NV) * te);
        pos.push(p.x, p.y, p.z);
        if (j === NV && i < NU) edge.push(p);
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j, b = a + NV + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    sg.setIndex(idx);
    sg.computeVertexNormals();
    add(sg, mH);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 144, 0.0105, 8, true), mT);
    // nape: a padded liner band just inside the back of the shell (seen under the rolled edge from behind)
    const ln: V3[] = [];
    for (let k = 0; k <= 16; k++) {
      const phi = -Math.PI / 2 + ((k - 8) / 8) * 1.3, p = helmetPt(R * 0.93, S, phi, helmetEdge(phi) - 0.06);
      ln.push([p.x, p.y, p.z]);
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ln.map((v) => new THREE.Vector3(...v))), 32, 0.012, 6, false), mT);
  }
  // centre seam over the crown, front to the back edge: a raised ridge with a dark seam line along it
  const seam = new THREE.TorusGeometry(R + 0.002, 0.0055, 6, 48, Math.PI * 0.92);
  seam.rotateZ(Math.PI * 0.04);
  seam.rotateY(Math.PI / 2);
  add(seam, mH, [0, 0.0, 0], [0, 0, 0], S);
  const seamL = new THREE.TorusGeometry(R + 0.0075, 0.0017, 4, 48, Math.PI * 0.92);
  seamL.rotateZ(Math.PI * 0.04);
  seamL.rotateY(Math.PI / 2);
  add(seamL, mD, [0, 0.0, 0], [0, 0, 0], S);
  // visor housing: a raised band across the brow running back along both sides (seen from 3/4 rear), dark lips top and
  // bottom, a dark side knob at each end and the visor tab in front
  const VA = 2.7;
  const vh = new THREE.TorusGeometry(0.128, 0.022, 10, 48, VA);
  vh.rotateX(Math.PI / 2);
  vh.rotateY(VA / 2 - Math.PI / 2);
  add(vh, mH2, [0, 0.058, 0], [-0.1, 0, 0], [S[0], 0.8, S[2]]);
  for (const [dy, rr] of [[0.016, 0.148], [-0.017, 0.149]] as const) {
    const lip = new THREE.TorusGeometry(rr, 0.0035, 5, 48, VA);
    lip.rotateX(Math.PI / 2);
    lip.rotateY(VA / 2 - Math.PI / 2);
    add(lip, mD, [0, 0.058 + dy, 0], [-0.1, 0, 0], [S[0], 1, S[2]]);
  }
  for (const sx of [1, -1]) {
    const a = Math.PI / 2 + sx * (VA / 2 - 0.08);
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), mD, [Math.cos(a) * 0.15 * S[0] * sx * sx, 0.052, Math.sin(a) * 0.15 * S[2] - 0.004], [0, -(a - Math.PI / 2), Math.PI / 2]);
  }
  add(new THREE.BoxGeometry(0.03, 0.012, 0.012), mD, [0, 0.048, 0.168], [-0.2, 0, 0]);
  add(new THREE.SphereGeometry(R + 0.006, 32, 10, Math.PI / 2 - 0.9, 1.8, Math.PI * 0.36, Math.PI * 0.24), mV, [0, 0, 0], [0, 0, 0], S);
  // ear-cup bulges: domed covers standing out of the shell over each ear, with a seam ring
  for (const sx of [1, -1]) {
    const ex = helmetPt(R, S, sx > 0 ? Math.PI : 0, Math.PI * 0.62).x;
    add(new THREE.SphereGeometry(0.05, 22, 12), mH, [ex + sx * 0.004, -0.04, -0.008], [0, 0, 0], [0.42, 1.05, 0.95]);
    add(new THREE.TorusGeometry(0.049, 0.0068, 6, 26), mD, [ex + sx * 0.006, -0.04, -0.008], [0, Math.PI / 2, 0], [1.05, 1, 0.95]);
    // oxygen-mask bayonet receiver ahead of the ear cup (where the mask strap clips in)
    add(new THREE.BoxGeometry(0.014, 0.034, 0.022), mD, [ex + sx * 0.002, -0.06, 0.075], [0.3, 0, 0]);
  }
  const cs = new THREE.TorusGeometry(0.11, 0.0078, 6, 24, Math.PI);
  cs.rotateZ(Math.PI);
  add(cs, mS, [0, -0.035, 0.02], [-0.45, 0, 0]);
  const prof: [number, number][] = [[0.05, 0], [0.053, 0.018], [0.047, 0.045], [0.032, 0.068], [0.013, 0.078], [0, 0.079]];
  const cup = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 24);
  cup.rotateX(Math.PI / 2);
  add(cup, mM, [0, -0.07, 0.06], [-0.2, 0, 0], [0.82, 0.95, 0.85]);
  for (const sx of [1, -1]) {
    const st = add(new THREE.BoxGeometry(0.014, 0.012, 0.11), mD, [sx * 0.075, -0.055, 0.075], [0.15, -sx * 0.75, 0]);
    st.castShadow = false;
  }
  // corrugated hose: rings along the curve
  const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.12, 0.11), new THREE.Vector3(0.02, -0.19, 0.13), new THREE.Vector3(0.05, -0.28, 0.12), new THREE.Vector3(0.07, -0.38, 0.1)]);
  add(new THREE.TubeGeometry(hc, 24, 0.011, 8, false), mM);
  // dark connector collars where the hose leaves the mask and at its chest end
  for (const u of [0.02, 0.98]) {
    const p = hc.getPointAt(u), tg = hc.getTangentAt(u);
    const c = add(new THREE.CylinderGeometry(0.016, 0.016, 0.024, 12), mD, [p.x, p.y, p.z]);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
  }
  for (let i = 1; i < 14; i++) {
    const p = hc.getPointAt(i / 14), tg = hc.getTangentAt(i / 14);
    const ring = add(new THREE.TorusGeometry(0.0125, 0.0028, 4, 12), mM, [p.x, p.y, p.z]);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg);
    ring.castShadow = false;
  }
  return g;
};

/** optional sourced crew colours (Part 3 R18: HGU-2A/P white shell, grey-green visor, sage suit); default = olive kit */
export type KitColors = { suit?: string; helmet?: string; visor?: string };

/** a flat strap laid on the cloth front through `pts` (bind pose), one piece per spine bone at its height */
const harnessStrap = (o: THREE.Object3D, pts: THREE.Vector3[], w: number, color: string) => {
  const boneAt = (y: number) => (y < 1.0 ? "pelvis" : y < 1.12 ? "spine_01" : y < 1.25 ? "spine_02" : "spine_03");
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len + 0.004, 0.008), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    m.castShadow = true;
    const Y = b.clone().sub(a).normalize(), Z = new THREE.Vector3(0, 0, 1).addScaledVector(Y, -Y.z).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    attachWorld(o, boneAt((a.y + b.y) / 2), m);
  }
};
/** the crew's dress (shared aircrew garment kit, civilians.tsx): one-piece flying suit with sleeves to the wrist, flying
 *  gloves, boots; then helmet + mask + hose and a parachute harness laid on the suit. Never a bone repaint (QA r2). */
const crewDress = (seed: number, kc: KitColors): DressOpts => {
  const L = { ...civLook("aircrew", seed, "bare"), gloves: COCKPIT.glove };
  if (kc.suit) (L.jacket = kc.suit), (L.trousers = kc.suit);
  else (L.jacket = shade(COCKPIT.suit, 0.95 + (seed % 3) * 0.04).getStyle()), (L.trousers = L.jacket);
  return civDress(L, seed, (o) => {
    hang(o, "Head", buildHelmet(kc), [0, 0.115, 0.012]);
    const lift = 0.005;
    const strapPts = (x0: number, x1: number) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const y = 1.46 - k * 0.055, x = x0 + (x1 - x0) * (k / 8);
        pts.push(new THREE.Vector3(x, y, (clothFront(o, x, y) ?? 0.12) + lift));
      }
      return pts;
    };
    harnessStrap(o, strapPts(0.1, 0.075), 0.04, COCKPIT.harness);
    harnessStrap(o, strapPts(-0.1, -0.075), 0.04, COCKPIT.harness);
    const cy = 1.27, cpts: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) {
      const x = -0.1 + (k / 6) * 0.2;
      cpts.push(new THREE.Vector3(x, cy, (clothFront(o, x, cy) ?? 0.12) + lift + 0.004));
    }
    harnessStrap(o, cpts, 0.035, shade(COCKPIT.harness, 0.9).getStyle());
  });
};

/** fist round a grip: shaft direction D, palm facing P, fingers along F (all character-space unit vectors); the IK puts
 *  the wrist behind the fist so the closed fingers wrap the shaft (R1: hands ON the controls, never holding air) */
const gripAt = (o: THREE.Object3D, s: "l" | "r", H: THREE.Vector3, D: THREE.Vector3, P: THREE.Vector3, pole: THREE.Vector3) => {
  const Pp = P.clone().addScaledVector(D, -P.dot(D)).normalize();
  const F = new THREE.Vector3().crossVectors(D, Pp).normalize();
  if (F.z < 0) F.negate(); // fingers forward round the grip
  const wrist = H.clone().addScaledVector(F, -0.07).addScaledVector(Pp, -0.03);
  ikArm(o, s, wrist.toArray() as V3, pole.toArray() as V3, 0);
  orientHand(o, s, F, Pp);
  curlFingers(o, s, 0.95);
};

// ---------- the shell: one continuous surface with the panes cut out (frames flush with the glass) ----------
/** cross-section of the cabin: half-width scale s(y) (1 = full width at the sill); the front is an ellipse of half-axes
 *  DECK.W·s across and DECK.B·s forward round (0, DECK.cz); aft of cz the sides run straight back to DECK.back */
const DECK = { W: 1.12, B: 1.0, cz: 0.12, back: -1.4, roof: 1.86 };
const PROF: [number, number][] = [[0, 1], [1.12, 1], [1.18, 0.97], [1.5, 0.8], [1.56, 0.76], [1.7, 0.62], [1.86, 0.42]];
const sAt = (y: number) => {
  for (let i = 0; i + 1 < PROF.length; i++) if (y <= PROF[i + 1][0]) return PROF[i][1] + ((PROF[i + 1][1] - PROF[i][1]) * (y - PROF[i][0])) / (PROF[i + 1][0] - PROF[i][0]);
  return PROF[PROF.length - 1][1];
};
type Hole = { u0: number; u1: number; y0: number; y1: number };
/** panes: front u = angle (rad, + = pilot's side); sides u = z (m). Mullions are the gaps between holes. */
const FRONT_HOLES: Hole[] = [
  ...Array.from({ length: 6 }, (_, k) => ({ u0: -0.84 + k * 0.28 + 0.022, u1: -0.84 + (k + 1) * 0.28 - 0.022, y0: 1.19, y1: 1.48 })),
  ...Array.from({ length: 4 }, (_, k) => ({ u0: -0.56 + k * 0.28 + 0.03, u1: -0.56 + (k + 1) * 0.28 - 0.03, y0: 1.58, y1: 1.68 })),
  { u0: 0.92, u1: 1.36, y0: 1.2, y1: 1.46 },
  { u0: -1.36, u1: -0.92, y0: 1.2, y1: 1.46 },
];
const SIDE_HOLES: Hole[] = [{ u0: -0.42, u1: -0.06, y0: 1.2, y1: 1.44 }];
const inHole = (hs: Hole[], u: number, y: number, m = 0) => hs.some((h) => u > h.u0 - m && u < h.u1 + m && y > h.y0 - m && y < h.y1 + m);
/** builds shell / frame-rim / glass geometries from a (u, y) grid; quads in holes -> glass, a 2 cm rim round each hole
 *  -> frame colour (still the same surface: flush), the rest -> shell. Normals face the cabin. */
const buildShell = (cutaway: boolean) => {
  const P = (part: "front" | "side", sg: number, u: number, y: number) => {
    const s = sAt(y);
    if (part === "front") return new THREE.Vector3(DECK.W * s * Math.sin(u), y, DECK.cz + DECK.B * s * Math.cos(u));
    return new THREE.Vector3(sg * DECK.W * s, y, u);
  };
  const acc = { shell: [] as number[], frame: [] as number[], glass: [] as number[] };
  const quad = (key: "shell" | "frame" | "glass", a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, flip: boolean) => {
    const tri = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    for (const v of tri) acc[key].push(v.x, v.y, v.z);
  };
  const dy = 0.01, NY = Math.round(DECK.roof / dy);
  // front arc
  const NU = 140, U0 = -Math.PI / 2, U1 = Math.PI / 2;
  for (let i = 0; i < NU; i++) {
    const ua = U0 + ((U1 - U0) * i) / NU, ub = U0 + ((U1 - U0) * (i + 1)) / NU, um = (ua + ub) / 2;
    if (cutaway && um > 0.75) continue;
    for (let j = 0; j < NY; j++) {
      const ya = j * dy, yb = ya + dy, ym = ya + dy / 2;
      const key = inHole(FRONT_HOLES, um, ym) ? "glass" : inHole(FRONT_HOLES, um, ym, 0.022) ? "frame" : "shell";
      quad(key, P("front", 1, ua, ya), P("front", 1, ub, ya), P("front", 1, ub, yb), P("front", 1, ua, yb), true);
    }
  }
  // straight sides
  for (const sg of cutaway ? [-1] : [1, -1]) {
    const NZ = 80;
    for (let i = 0; i < NZ; i++) {
      const za = DECK.back + ((DECK.cz - DECK.back) * i) / NZ, zb = DECK.back + ((DECK.cz - DECK.back) * (i + 1)) / NZ, zm = (za + zb) / 2;
      for (let j = 0; j < NY; j++) {
        const ya = j * dy, yb = ya + dy, ym = ya + dy / 2;
        const key = inHole(SIDE_HOLES, zm, ym) ? "glass" : inHole(SIDE_HOLES, zm, ym, 0.02) ? "frame" : "shell";
        quad(key, P("side", sg, za, ya), P("side", sg, zb, ya), P("side", sg, zb, yb), P("side", sg, za, yb), sg > 0);
      }
    }
  }
  const geo = (a: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    g.computeVertexNormals();
    return g;
  };
  return { shell: geo(acc.shell), frame: geo(acc.frame), glass: geo(acc.glass) };
};

/** a tube swept along `curve` with a radius that varies along it (r(u), u 0..1), capped at both ends */
const sweep = (curve: THREE.Curve<THREE.Vector3>, r: (u: number) => number, seg = 40, rad = 14) => {
  const fr = curve.computeFrenetFrames(seg, false);
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPointAt(u), R = r(u);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2;
      const n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(p.x + n.x * R, p.y + n.y * R, p.z + n.z * R);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
    const A = i * (rad + 1) + j, B = A + rad + 1;
    idx.push(A, A + 1, B, B, A + 1, B + 1); // outward (T x dP/da points out)
  }
  // end caps (fans to the end centres)
  for (const [i, flip] of [[0, true], [seg, false]] as const) {
    const c = curve.getPointAt(i / seg), ci = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    for (let j = 0; j < rad; j++) {
      const A = i * (rad + 1) + j;
      if (flip) idx.push(ci, A + 1, A);
      else idx.push(ci, A, A + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
type YokeMats = { col: THREE.Material; yoke: THREE.Material; grip: THREE.Material; plate: THREE.Material; boot: THREE.Material; btn: THREE.Material; btn2: THREE.Material };
/** B-52 control wheel ("ram's horn" yoke) on a boxy column rising from a rubber boot in the floor. Local frame = hub;
 *  horns up at x = ±horn. (3/12 cockpit QA r4: "a bent iron bar") hub housing with a face plate (trim switch, buttons),
 *  thick moulded rubber grips with finger ridges and a thumb button on each, flat arms out to the grips. Generic. */
const Yoke: React.FC<{ m: YokeMats; sh: object }> = ({ m, sh }) => {
  const H = COCKPIT.yoke.horn;
  const geo = useMemo(() => {
    // arm: from the hub side out and up to the grip foot (a flattened, slightly thicker bar)
    const arm = (sx: number) => sweep(new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.045, -0.005, 0), new THREE.Vector3(sx * (H - 0.05), -0.022, 0.006), new THREE.Vector3(sx * (H - 0.008), 0.0, 0.002), new THREE.Vector3(sx * (H + 0.004), 0.04, -0.005)]), (u) => 0.016 - 0.002 * u, 24, 12);
    // grip: thick moulded rubber, swelling in the palm, 4 finger ridges on the front (toward the panel), cap on top
    const gripR = (u: number) => 0.021 + 0.004 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + (u > 0.15 && u < 0.8 ? 0.0022 * Math.max(0, Math.sin(u * Math.PI * 7.5)) : 0) + (u > 0.93 ? (-0.01 * (u - 0.93)) / 0.07 : 0);
    const grip = (sx: number) => sweep(new THREE.CatmullRomCurve3([new THREE.Vector3(sx * (H + 0.004), 0.035, -0.004), new THREE.Vector3(sx * (H + 0.008), 0.09, -0.012), new THREE.Vector3(sx * (H - 0.002), 0.15, -0.02)]), gripR, 48, 16);
    // boot: corrugated rubber gaiter round the column foot
    const bp: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const y = (i / 16) * 0.16;
      bp.push(new THREE.Vector2(0.075 - 0.035 * (i / 16) + (i % 2 ? 0.008 : 0), y));
    }
    return { al: arm(1), ar: arm(-1), gl: grip(1), gr: grip(-1), boot: new THREE.LatheGeometry(bp, 20), hub: new RoundedBoxGeometry(0.11, 0.075, 0.075, 3, 0.012), col: new RoundedBoxGeometry(0.07, 0.8, 0.055, 2, 0.01) };
  }, [H]);
  return (
    <group>
      {/* column: a boxy column from the hub forward-down to the floor, rubber boot where it enters the floor */}
      <mesh geometry={geo.col} position={[0, -0.36, 0.1]} rotation={[-0.27, 0, 0]} material={m.col} {...sh} />
      <mesh geometry={geo.boot} position={[0, -0.74, 0.205]} rotation={[-0.27, 0, 0]} material={m.boot} {...sh} />
      {/* hub housing, face plate toward the pilot with a trim rocker and two buttons */}
      <mesh geometry={geo.hub} material={m.yoke} {...sh} />
      <mesh position={[0, 0.004, -0.039]} material={m.plate} {...sh}>
        <boxGeometry args={[0.092, 0.058, 0.004]} />
      </mesh>
      <mesh position={[0, 0.012, -0.044]} material={m.btn} {...sh}>
        <boxGeometry args={[0.014, 0.026, 0.008]} />
      </mesh>
      {[-0.028, 0.028].map((x) => (
        <mesh key={x} position={[x, -0.01, -0.043]} rotation={[Math.PI / 2, 0, 0]} material={m.btn} {...sh}>
          <cylinderGeometry args={[0.007, 0.007, 0.008, 12]} />
        </mesh>
      ))}
      <mesh geometry={geo.al} material={m.yoke} {...sh} />
      <mesh geometry={geo.ar} material={m.yoke} {...sh} />
      <mesh geometry={geo.gl} material={m.grip} {...sh} />
      <mesh geometry={geo.gr} material={m.grip} {...sh} />
      {/* thumb buttons on the grip tops */}
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * (H - 0.004), 0.152, -0.021]} material={m.btn2} {...sh}>
          <cylinderGeometry args={[0.008, 0.009, 0.01, 12]} />
        </mesh>
      ))}
    </group>
  );
};
/** grip centre on a horn (hub frame), sx = +1 pilot-side horn */
const hornGrip = (sx: number): V3 => [sx * (COCKPIT.yoke.horn + 0.006), 0.092, -0.012];

/** The flight deck with two generic pilots (aircrew garment kit, gloved fists IK'd round the yoke horns / throttles). */
export const B52Cockpit: React.FC<{ t: number; crew?: boolean; shake?: number; glow?: number; cutaway?: boolean; anchors?: Partial<Record<"pL" | "pR" | "cL" | "cR", V3>>; look?: { p?: V3; c?: V3 }; kitColors?: KitColors; children?: React.ReactNode }> = ({ t, crew = true, shake = 1, glow = 1, cutaway = false, anchors = {}, look, kitColors, children }) => {
  const C = COCKPIT;
  const s = cockpitShake(t, shake);
  const mats = useMemo(() => {
    const m = (c: string, r = 0.8, mt = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    // (3/12 cockpit QA r4) every cabin surface holds its own cool hue (holdHue): the amber flood brightens, never browns
    const mh = (c: string, r = 0.8, mt = 0.1) => holdHue(m(c, r, mt));
    const shell = metalMat(C.shell, { rough: 0.55, metal: 0.3, quilt: 2, quiltColor: C.quilt, side: THREE.DoubleSide });
    const frame = metalMat("#1C2022", { rough: 0.5, metal: 0.4, panel: [0.12, 0.12], side: THREE.DoubleSide });
    return {
      shell,
      frame,
      bulkhead: metalMat(C.quilt, { rough: 0.9, metal: 0, quilt: 1, quiltColor: C.quilt }),
      panel: metalMat(C.panel, { rough: 0.62, metal: 0.25, panel: [0.24, 0.16], env: 0.25 }),
      shield: mh("#141516", 0.95, 0),
      seat: mh("#2D3133", 0.6, 0.35),
      cush: mh("#3A3F3B", 0.95),
      metal: mh("#3A3D40", 0.45, 0.55),
      col: metalMat("#25292B", { rough: 0.5, metal: 0.4, panel: [0.5, 0.2] }),
      boot: mh("#141414", 0.95, 0),
      yoke: mh("#1D1F20", 0.42, 0.45),
      grip: mh("#121211", 0.97, 0),
      plate: mh("#3C4042", 0.5, 0.3),
      btn: mh("#0E0E0E", 0.6, 0),
      btn2: mh("#5E6164", 0.4, 0.6),
      knob: m("#0C0C0C", 0.9, 0),
      glass: new THREE.MeshStandardMaterial({ color: "#0A0E14", roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, envMap: reflEnv(), envMapIntensity: 0.5 }),
      gauges: [0, 1, 2, 3].map((v) => new THREE.MeshStandardMaterial({ color: "#0B0B0B", roughness: 0.3, emissive: new THREE.Color(C.glow), emissiveMap: gaugeTex(v), emissiveIntensity: C.glowK * glow })),
      bezel: m("#202020", 0.45, 0.5),
      switch: m("#5A5C5E", 0.5, 0.6),
    };
  }, [C, glow]);
  const shellGeo = useMemo(() => buildShell(cutaway), [cutaway]);
  const geo = useMemo(
    () => ({
      gauge: new THREE.CircleGeometry(1, 28),
      bezel: new THREE.TorusGeometry(1, 0.14, 6, 28),
      seatBack: ROUND(0.5, 0.78, 0.12, 0.04),
      seatPan: ROUND(0.48, 0.1, 0.46, 0.04),
      seatSide: ROUND(0.05, 0.3, 0.46, 0.02),
      head: ROUND(0.3, 0.24, 0.12, 0.05),
      bucket: ROUND(0.44, 0.34, 0.42, 0.03),
      lever: ROUND(0.014, 0.16, 0.02, 0.005),
    }),
    [],
  );
  const { yoke, throttle } = C;
  const pL = React.useRef<THREE.Group>(null), pR = React.useRef<THREE.Group>(null), cL = React.useRef<THREE.Group>(null), cR = React.useRef<THREE.Group>(null);
  const lookP = React.useRef<THREE.Group>(null), lookC = React.useRef<THREE.Group>(null);
  const PANEL_Z = 0.8, PANEL_Y = 0.84, tilt = -0.22, PW = 1.9;
  // throttle quadrant: 8 levers in slots on the pedestal top; the co-pilot's left hand on the T-handles of 5-8
  const levers = Array.from({ length: 8 }).map((_, i) => ({ x: -0.125 + i * 0.0357, a: -0.32 + 0.025 * Math.sin(i * 1.7) }));
  const sh = { castShadow: true, receiveShadow: true };
  // default grips: pilot both fists on his horns, co-pilot left on the throttle handles, right on his own right horn
  const hub = (sg: number): V3 => [sg * C.seatX, yoke.y, yoke.z];
  const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const knobY = throttle.y + 0.12;
  const A = {
    pL: anchors.pL ?? add(hub(1), hornGrip(1)),
    pR: anchors.pR ?? add(hub(1), hornGrip(-1)),
    cL: anchors.cL ?? ([-0.0, knobY + 0.012, throttle.z - 0.04] as V3),
    cR: anchors.cR ?? add(hub(-1), hornGrip(-1)),
  };
  // which grip type each anchor is (a custom anchor from a shot = a fist round a horizontal handle, like the throttles)
  const vertical = { pL: !anchors.pL, pR: !anchors.pR, cL: false, cR: !anchors.cR };
  const posePilot = (refs: { l: React.RefObject<THREE.Group | null>; r: React.RefObject<THREE.Group | null> }, kinds: { l: boolean; r: boolean }, lookRef: React.RefObject<THREE.Group | null>, hasLook: boolean) => (o: THREE.Object3D) => {
    o.updateWorldMatrix(true, true);
    for (const sd of ["l", "r"] as const) {
      const a = refs[sd].current;
      if (!a) continue;
      const H = o.worldToLocal(a.getWorldPosition(new THREE.Vector3()));
      const sx = sd === "l" ? 1 : -1;
      const sho = boneLocal(o, `upperarm_${sd}`);
      const pole = sho.clone().add(new THREE.Vector3(sx * 0.35, -0.45, -0.15));
      if (kinds[sd]) gripAt(o, sd, H, new THREE.Vector3(0.0, 1, -0.12).normalize(), new THREE.Vector3(-sx, 0, 0), pole); // vertical horn, palm inward
      else gripAt(o, sd, H, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0.15).normalize(), pole); // T-handle from above
      o.updateWorldMatrix(true, true);
    }
    if (hasLook && lookRef.current) turnHead(o, lookRef.current.getWorldPosition(new THREE.Vector3()).toArray() as V3, 0.6);
  };
  const poseP = useCallback(posePilot({ l: pL, r: pR }, { l: vertical.pL, r: vertical.pR }, lookP, !!look?.p), [vertical.pL, vertical.pR, look?.p]); // eslint-disable-line react-hooks/exhaustive-deps
  const poseC = useCallback(posePilot({ l: cL, r: cR }, { l: vertical.cL, r: vertical.cR }, lookC, !!look?.c), [vertical.cR, look?.c]); // eslint-disable-line react-hooks/exhaustive-deps
  const kcKey = JSON.stringify(kitColors ?? {});
  const dressP = useMemo(() => crewDress(4, kitColors ?? {}), [kcKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const dressC = useMemo(() => crewDress(9, kitColors ?? {}), [kcKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const shieldDepth = DECK.cz + DECK.B * sAt(1.12) - (PANEL_Z - 0.06);
  return (
    <group position={[0, s.dy, 0]} quaternion={s.quat}>
      {/* shell: floor, roof, back wall; the windowed walls are ONE surface with the panes cut out (flush frames) */}
      <mesh position={[0, -0.03, (DECK.back + DECK.cz + DECK.B) / 2]} material={mats.shell} {...sh}>
        <boxGeometry args={[DECK.W * 2, 0.06, DECK.cz + DECK.B - DECK.back]} />
      </mesh>
      <mesh position={[0, DECK.roof + 0.02, (DECK.back + DECK.cz) / 2]} material={mats.shell} {...sh}>
        <boxGeometry args={[DECK.W * 2 * sAt(DECK.roof) + 0.02, 0.04, DECK.cz - DECK.back]} />
      </mesh>
      <mesh position={[0, DECK.roof + 0.02, DECK.cz]} scale={[DECK.W * sAt(DECK.roof) + 0.01, 1, DECK.B * sAt(DECK.roof) + 0.01]} material={mats.shell} {...sh}>
        <cylinderGeometry args={[1, 1, 0.04, 40]} />
      </mesh>
      <mesh position={[0, DECK.roof / 2, DECK.back]} material={mats.bulkhead} {...sh}>
        <boxGeometry args={[DECK.W * 2, DECK.roof, 0.06]} />
      </mesh>
      <mesh geometry={shellGeo.shell} material={mats.shell} {...sh} />
      <mesh geometry={shellGeo.frame} material={mats.frame} {...sh} />
      <mesh geometry={shellGeo.glass} material={mats.glass} />
      {/* side consoles along the walls */}
      {(cutaway ? [-1] : [1, -1]).map((sg) => (
        <mesh key={sg} position={[sg * (DECK.W - 0.17), 0.64, -0.2]} material={mats.panel} {...sh}>
          <boxGeometry args={[0.26, 0.08, 1.2]} />
        </mesh>
      ))}
      {/* glare shield: a hood from the panel top forward to the windscreen sill, padded lip at the crew side */}
      <mesh position={[0, PANEL_Y + 0.25, PANEL_Z - 0.06 + shieldDepth / 2]} material={mats.shield} {...sh}>
        <boxGeometry args={[PW, 0.04, shieldDepth]} />
      </mesh>
      <mesh position={[0, PANEL_Y + 0.235, PANEL_Z - 0.07]} rotation={[0, 0, Math.PI / 2]} material={mats.cush} {...sh}>
        <cylinderGeometry args={[0.03, 0.03, PW, 14]} />
      </mesh>
      {/* main instrument panel: recessed dials in bezels, toggles under the engine stack */}
      <group position={[0, PANEL_Y, PANEL_Z]} rotation={[tilt, Math.PI, 0]}>
        <mesh material={mats.panel} position={[0, 0.02, 0.022]} {...sh}>
          <boxGeometry args={[PW, 0.46, 0.04]} />
        </mesh>
        {GAUGES.map((gg, i) => (
          <group key={i} position={[gg.x, gg.y, 0.043]}>
            <mesh geometry={geo.gauge} material={mats.gauges[gg.v % 4]} scale={[gg.r, gg.r, 1]} rotation={[0, 0, (i * 1.37) % 6.28]} />
            <mesh geometry={geo.bezel} material={mats.bezel} scale={[gg.r * 1.06, gg.r * 1.06, gg.r * 0.8]} position={[0, 0, 0.003]} />
          </group>
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
          <mesh key={i} position={[-0.2 + i * 0.044, -0.18, 0.055]} rotation={[0.5, 0, 0]} material={mats.switch}>
            <cylinderGeometry args={[0.004, 0.004, 0.03, 6]} />
          </mesh>
        ))}
      </group>
      {/* pedestal between the seats and the throttle quadrant (8 engines: 8 levers in slots, T-handles) */}
      <mesh position={[0, 0.36, 0.42]} material={mats.panel} {...sh}>
        <boxGeometry args={[0.36, 0.72, 0.66]} />
      </mesh>
      <mesh position={[0, throttle.y - 0.035, throttle.z]} rotation={[0.18, 0, 0]} material={mats.panel} {...sh}>
        <boxGeometry args={[0.34, 0.04, 0.36]} />
      </mesh>
      {levers.map((l, i) => (
        <group key={i} position={[l.x, throttle.y, throttle.z]}>
          <mesh position={[0, -0.012, 0]} rotation={[0.18, 0, 0]} material={mats.knob}>
            <boxGeometry args={[0.012, 0.006, 0.22]} />
          </mesh>
          <group rotation={[l.a, 0, 0]}>
            <mesh geometry={geo.lever} position={[0, 0.07, 0]} material={mats.metal} {...sh} />
            <mesh position={[0, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.knob} {...sh}>
              <cylinderGeometry args={[0.012, 0.012, 0.034, 12]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* yokes on floor columns, rudder pedals */}
      {[1, -1].map((sg) => (
        <group key={sg}>
          <group position={hub(sg)}>
            <Yoke m={mats as unknown as YokeMats} sh={sh} />
          </group>
          {[1, -1].map((h) => (
            <mesh key={h} position={[sg * C.seatX + h * 0.11, 0.1, 0.66]} rotation={[-0.5, 0, 0]} material={mats.metal} {...sh}>
              <boxGeometry args={[0.08, 0.2, 0.03]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* overhead panel */}
      <mesh position={[0, DECK.roof - 0.05, 0.25]} material={mats.panel} {...sh}>
        <boxGeometry args={[0.6, 0.06, 0.6]} />
      </mesh>
      {/* ejection seats */}
      {[1, -1].map((sg) => (
        <group key={sg} position={[sg * C.seatX, 0, C.seatZ]}>
          <mesh geometry={geo.bucket} position={[0, 0.2, 0.04]} material={mats.seat} {...sh} />
          <mesh geometry={geo.seatPan} position={[0, C.seatY - 0.05, 0.05]} material={mats.cush} {...sh} />
          <mesh geometry={geo.seatBack} position={[0, 0.86, -0.27]} rotation={[-0.12, 0, 0]} material={mats.cush} {...sh} />
          <mesh geometry={geo.head} position={[0, 1.38, -0.33]} rotation={[-0.12, 0, 0]} material={mats.seat} {...sh} />
          {[1, -1].map((h) => (
            <group key={h}>
              <mesh geometry={geo.seatSide} position={[h * 0.27, C.seatY + 0.06, 0.04]} material={mats.seat} {...sh} />
              <mesh position={[h * 0.27, 0.86, -0.3]} rotation={[-0.12, 0, 0]} material={mats.seat} {...sh}>
                <boxGeometry args={[0.04, 0.8, 0.1]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <Anchor ref={pL} pos={A.pL} />
      <Anchor ref={pR} pos={A.pR} />
      <Anchor ref={cL} pos={A.cL} />
      <Anchor ref={cR} pos={A.cR} />
      {look?.p ? <Anchor ref={lookP} pos={look.p} /> : null}
      {look?.c ? <Anchor ref={lookC} pos={look.c} /> : null}
      {children}
      {crew ? (
        <>
          <Trooper side="pavn" seed={4} pos={[C.seatX, 0, C.seatZ + 0.13]} rotY={0} clip="Sitting_Idle_Loop" t={t * 0.6} hat={false} kit={false} dressOpts={dressP} customPose={poseP} />
          <Trooper side="pavn" seed={9} pos={[-C.seatX, 0, C.seatZ + 0.13]} rotY={0} clip="Sitting_Idle_Loop" t={t * 0.6 + 1.3} hat={false} kit={false} dressOpts={dressC} customPose={poseC} />
        </>
      ) : null}
      {/* dim instrument flood under the glare shield (no red: R4) */}
      {[1, -1].map((sg) => (
        <pointLight key={sg} position={[sg * 0.5, 1.02, 0.6]} intensity={0.9 * glow} distance={1.6} decay={2} color={C.glow} />
      ))}
    </group>
  );
};
const ROUND = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r);
