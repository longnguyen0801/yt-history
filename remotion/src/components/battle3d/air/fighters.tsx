// Fighter aircraft and their weapons effects for b02 (Hà Nội, December 1972): MiG-21MF (VPAF), F-4D/E Phantom II (USAF),
// missiles (R-3S / AIM-9 / AIM-7) with persistent smoke trails, cannon bursts with tracers, afterburner plumes, wingtip vortices.
//
// Conventions (see flight.ts): metres, origin near the centre of gravity, nose +Z, up +Y, pilot's RIGHT wing along -X.
// Everything is procedural (lofted fuselages, NACA-section wings, shader panel lines / camouflage, decals drawn in code):
// nothing downloaded, nothing to license. Markings and colours live in FIGHTER_SPEC (one place, aligned with
// episodes/b02-hanoi-1972/visual-spec.md). Pilots are generic: helmet + visor + mask, no faces.
import React, { useMemo } from "react";
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { LAYER_FX, V3 } from "../Stage";
import { rng } from "../tex";
import { SpriteCloud, Particle } from "../sprites";
import { FlakBurst } from "../fx";
import { FlightPath, flightPose } from "./flight";
import { Streaks, Streak, Glows, Glow } from "./sky";

// =====================================================================================================================
// Spec: every colour and marking in one place
// =====================================================================================================================
export const FIGHTER_SPEC = {
  // red used on markings is MUTED (channel rule: saturated red only for ONE main thing per frame; visual-spec §0)
  mig21: {
    variant: "MiG-21MF",
    metal: "#B8BCC0", // natural metal (visual-spec §2.3)
    metalDark: "#90959A",
    green: { dark: "#3D4F33", light: "#5E7046" }, // optional field-applied green variant (§2.3, finish="green")
    cone: "#4A524E", // dark nose cone [CHƯA KIỂM CHỨNG] colour
    nozzle: "#4A4440",
    antiGlare: "#2A2C2A",
    // VPAF from 1965: red disc, yellow border, yellow star touching the disc edge, red bar with yellow border behind (~3:1); no fin flash
    // desaturated again (QA b02-p2-late #11, R4): the afterburner/tracers own the frame's red, the roundel reads as a marking only
    insignia: { red: "#6E5652", yellow: "#AFA27E" },
    wingRoundels: false, // wing positions [CHƯA KIỂM CHỨNG] (§2.4): fuselage only by default
    bort: "4719", // FICTIONAL 4-digit board number (never 5121; no kill stars)
    bortColor: "#3A2724", // dark red-brown (visual-spec 2.4: muted red or black)
    helmet: "#D8D6CC",
    suit: "#6A6A55",
  },
  f4: {
    variant: "F-4E",
    camo: { tan: "#8A6A4A", green: "#55683F", dark: "#3F4A36", under: "#D9DAD3" }, // SEA FS30219/34102/34079, belly FS36622 (§3.1)
    radome: "#3A3D38",
    nozzle: "#4F4842",
    insignia: { blue: "#2A3A5E", white: "#E6E5DE", red: "#9C3A30" },
    tailCode: "XV", // FICTIONAL tail code (§3.1: no real squadron codes)
    serial: "AF 68\n0471", // FICTIONAL serial
    stencil: "#1E1B18",
    helmet: "#E2E0D8",
    suit: "#5E6150",
  },
  // Soviet/Chinese tracer colour unverified (§5): warm orange-yellow, white core. US: orange-red, not saturated red.
  tracer: { soviet: "#FFB347", us: "#FF7A4A" },
  missileSmoke: "#E4E1DA",
  vortex: "#E8ECF0",
};

// =====================================================================================================================
// Small helpers
// =====================================================================================================================
const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const sstep = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Copy the build-time position into `apos` (pattern space for the skin shader; stays fixed when a part is hinged). */
const withApos = (g: THREE.BufferGeometry) => {
  g.setAttribute("apos", (g.attributes.position as THREE.BufferAttribute).clone());
  return g;
};

/** Make outward faces front-facing: probe one vertex; if its normal points to the centre, flip the winding. */
const orientOutward = (g: THREE.BufferGeometry, probe: number, centre: THREE.Vector3) => {
  g.computeVertexNormals();
  const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, probe);
  const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, probe);
  if (n.dot(p.sub(centre)) < 0) {
    const idx = g.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, a);
    }
    g.computeVertexNormals();
  }
  return g;
};

// ---------- lofted body (fuselage, pods, canopy) ----------
export type Sec = { z: number; w: number; ht: number; hb?: number; y?: number; n?: number; spine?: number; spineW?: number; keel?: number };
const KEYS: (keyof Sec)[] = ["w", "ht", "hb", "y", "n", "spine", "spineW", "keel"];
const DEF: Record<string, number> = { y: 0, n: 2, spine: 0, spineW: 0.25, keel: 0 };
/** Catmull-Rom through the stations (smooth, no beads at the stations). */
const secAt = (secs: Sec[], z: number): Required<Sec> => {
  // stations are ordered nose (high z) to tail (low z)
  let i = 0;
  while (i < secs.length - 2 && z < secs[i + 1].z) i++;
  const a = secs[i], b = secs[i + 1];
  const u = clamp((a.z - z) / (a.z - b.z), 0, 1);
  const p0 = secs[Math.max(0, i - 1)], p3 = secs[Math.min(secs.length - 1, i + 2)];
  const out: Record<string, number> = { z };
  for (const k of KEYS) {
    const g = (s: Sec) => (s[k] as number | undefined) ?? (k === "hb" ? s.ht : DEF[k as string]);
    const P0 = g(p0), P1 = g(a), P2 = g(b), P3 = g(p3);
    const u2 = u * u, u3 = u2 * u;
    let v = 0.5 * (2 * P1 + (-P0 + P2) * u + (2 * P0 - 5 * P1 + 4 * P2 - P3) * u2 + (-P0 + 3 * P1 - 3 * P2 + P3) * u3);
    // no overshoot below the neighbouring stations' range
    v = clamp(v, Math.min(P1, P2) - 0.04 * Math.abs(P2 - P1) - 1e-4, Math.max(P1, P2) + 0.04 * Math.abs(P2 - P1) + 1e-4);
    out[k as string] = v;
  }
  return out as Required<Sec>;
};
const secPoint = (s: Required<Sec>, th: number): [number, number] => {
  const c = Math.cos(th), sn = Math.sin(th), e = 2 / s.n;
  const x = s.w * Math.sign(c) * Math.pow(Math.abs(c), e);
  let y = (sn >= 0 ? s.ht : s.hb) * Math.sign(sn) * Math.pow(Math.abs(sn), e);
  if (sn > 0 && s.spine > 0) y += s.spine * Math.exp(-Math.pow(x / s.spineW, 2)) * Math.pow(sn, 0.6);
  if (sn < 0 && s.keel > 0) y -= s.keel * Math.exp(-Math.pow(x / s.spineW, 2)) * Math.pow(-sn, 0.6);
  return [x, y + s.y];
};

/** Loft a closed (or half, `top`) body through the stations. rings along z, seg around. */
const loft = (secs: Sec[], rings: number, seg: number, opts: { top?: boolean; x?: number } = {}) => {
  const z0 = secs[0].z, z1 = secs[secs.length - 1].z;
  const pos: number[] = [], idx: number[] = [];
  const cols = opts.top ? seg + 1 : seg;
  for (let i = 0; i <= rings; i++) {
    // cosine spacing: denser rings at both ends (nose, nozzle)
    const u = (1 - Math.cos((Math.PI * i) / rings)) / 2;
    const z = lerp(z0, z1, u);
    const s = secAt(secs, z);
    for (let j = 0; j < cols; j++) {
      const th = opts.top ? (Math.PI * j) / seg : (2 * Math.PI * j) / seg;
      const [x, y] = secPoint(s, th);
      pos.push(x + (opts.x ?? 0), y, z);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < (opts.top ? seg : seg); j++) {
      const j2 = opts.top ? j + 1 : (j + 1) % seg;
      const a = i * cols + j, b = i * cols + j2, c = (i + 1) * cols + j, d = (i + 1) * cols + j2;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const mid = Math.floor(rings / 2) * cols + Math.floor(cols / 4);
  const sm = secAt(secs, lerp(z0, z1, 0.5));
  orientOutward(g, mid, new THREE.Vector3(opts.x ?? 0, sm.y, new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, mid).z));
  return withApos(g);
};

/** Points of a section's top arc (for canopy frames). */
const arcPts = (s: Required<Sec>, n: number, x = 0, lift = 0) =>
  Array.from({ length: n + 1 }).map((_, j) => {
    const [px, py] = secPoint(s, (Math.PI * j) / n);
    return new THREE.Vector3(px + x, py + lift * Math.sin((Math.PI * j) / n), s.z);
  });

// ---------- wings, fins, tails (NACA 4-digit symmetric section) ----------
export type Planform = { rLE: V3; rChord: number; tLE: V3; tChord: number; t: number; tTip?: number; up: V3 };
const naca = (c: number) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1036 * c * c * c * c);
const wingPoint = (pf: Planform, s: number, c: number, side: number) => {
  const R = v3(pf.rLE), T = v3(pf.tLE), up = v3(pf.up).normalize();
  const chord = lerp(pf.rChord, pf.tChord, s);
  const tk = lerp(pf.t, pf.tTip ?? pf.t, s);
  const p = R.lerp(T, s);
  p.z -= chord * c;
  return p.addScaledVector(up, side * chord * tk * naca(c));
};
/** A piece of a lifting surface: span range [s0,s1], chord range [c0,c1] (0 = leading edge). Closed solid. */
const wingGeo = (pf: Planform, r: { s0?: number; s1?: number; c0?: number; c1?: number } = {}, ns = 14, nc = 18) => {
  const s0 = r.s0 ?? 0, s1 = r.s1 ?? 1, c0 = r.c0 ?? 0, c1 = r.c1 ?? 1;
  const ring: { c: number; side: number }[] = [];
  const cs = (i: number) => c0 + (c1 - c0) * ((1 - Math.cos((Math.PI * i) / nc)) / 2);
  for (let i = nc; i >= 0; i--) ring.push({ c: cs(i), side: 1 });
  for (let i = c0 === 0 ? 1 : 0; i <= nc; i++) ring.push({ c: cs(i), side: -1 });
  const R = ring.length;
  const pos: number[] = [], idx: number[] = [];
  for (let k = 0; k <= ns; k++) {
    const s = lerp(s0, s1, k / ns);
    for (const q of ring) {
      const p = wingPoint(pf, s, q.c, q.side);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let k = 0; k < ns; k++)
    for (let j = 0; j < R; j++) {
      const j2 = (j + 1) % R;
      const a = k * R + j, b = k * R + j2, c = (k + 1) * R + j, d = (k + 1) * R + j2;
      idx.push(a, b, c, b, d, c);
    }
  // end caps (fans)
  for (const k of [0, ns]) {
    const s = lerp(s0, s1, k / ns);
    const ctr = wingPoint(pf, s, (c0 + c1) / 2, 0);
    const ci = pos.length / 3;
    pos.push(ctr.x, ctr.y, ctr.z);
    for (let j = 0; j < R; j++) {
      const a = k * R + j, b = k * R + ((j + 1) % R);
      if (k === 0) idx.push(ci, b, a);
      else idx.push(ci, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // probe: upper surface, mid chord, mid span
  const kp = Math.floor(ns / 2) * R + Math.floor(nc / 2);
  const centre = wingPoint(pf, lerp(s0, s1, 0.5), lerp(c0, c1, 1 - (1 - Math.cos((Math.PI * Math.floor(nc / 2)) / nc)) / 2 / 1), 0);
  const pk = new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, kp);
  centre.z = pk.z;
  orientOutward(g, kp, centre);
  return withApos(g);
};
/** Hinge line of a control surface (at chord fraction c, mid thickness) between spans s0..s1. */
const hingeOf = (pf: Planform, s0: number, s1: number, c: number) => ({ a: wingPoint(pf, s0, c, 0), b: wingPoint(pf, s1, c, 0) });

// =====================================================================================================================
// Materials: skin shader (panel lines, per-panel tint, heat stain, SEA camouflage) injected into MeshStandardMaterial
// =====================================================================================================================
const SKIN_VERT_HEAD = /* glsl */ `
attribute vec3 apos;
varying vec3 vAP; varying vec3 vAN;
`;
const SKIN_FRAG_HEAD = /* glsl */ `
uniform vec3 uC0, uC1, uC2, uC3;
uniform float uMode, uProj, uVar, uLine, uHeatZ, uSeed, uYc;
uniform vec2 uPanel;
varying vec3 vAP; varying vec3 vAN;
float pRough = 0.0; float pMetal = 0.0;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm2(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn2(p); p = p * 2.03 + 11.7; a *= 0.5; } return s / 0.96875; }
vec3 skinPattern(vec3 base){
  vec3 N = normalize(vAN); vec3 P = vAP; vec3 A = abs(N);
  vec2 q; float face;
  if (uProj > 0.5) { q = vec2(atan(P.y - uYc, P.x) * 0.62, P.z); face = 3.0; }
  else if (A.y >= A.x && A.y >= A.z * 0.8) { q = P.xz; face = 0.0; }
  else if (A.x >= A.z) { q = P.yz; face = 1.0; }
  else { q = P.xy; face = 2.0; }
  vec2 cs = uPanel;
  vec2 g = q / cs;
  float colId = floor(g.x);
  g.y += h21(vec2(colId, 7.0 + face)) * 0.5;
  vec2 id = floor(g); vec2 f = fract(g);
  vec2 dm = min(f, 1.0 - f) * cs;
  float d = min(dm.x, dm.y);
  float fw = max(length(fwidth(q)), 1e-5);
  float line = 1.0 - smoothstep(uLine, uLine + fw * 1.3, d);
  line *= 1.0 - smoothstep(0.015, 0.05, fw);          // fade lines out when they get thinner than a pixel (no moire)
  float hc = h21(id + vec2(face * 17.0 + uSeed, uSeed));
  float big = fbm2(vec2(P.x + P.y * 0.7, P.z) * 0.45 + uSeed);
  vec3 c = base;
  if (uMode < 0.5) {            // natural metal
    c = uC0 * (1.0 + (hc - 0.5) * uVar);
    c = mix(c, uC1, smoothstep(0.7, 0.95, h21(id * 1.7 + 3.1)) * 0.3);   // a few duller replacement panels
    c *= 0.93 + big * 0.14;
    pRough = (hc - 0.5) * 0.18 + (big - 0.5) * 0.12;
    float heat = smoothstep(uHeatZ, uHeatZ - 2.2, P.z);
    c = mix(c, c * vec3(0.55, 0.5, 0.52), heat * 0.85);
    pRough += heat * 0.18; pMetal -= heat * 0.15;
    c *= 1.0 - line * 0.5;
    pRough += line * 0.25;
  } else if (uMode < 1.5) {     // SEA camouflage (tan / green / dark green over light grey)
    vec2 cq = (A.y > 0.55) ? P.xz : vec2(P.y * 1.3 + sign(P.x) * 5.0, P.z);
    // three colours in about equal shares: whichever of three noises is highest (soft sprayed edge)
    vec2 w = vec2(fbm2(cq * 0.11 + 7.0), fbm2(cq * 0.11 + 19.0)) * 2.0;
    float n1 = fbm2(cq * 0.26 + w + vec2(3.1, uSeed));
    float n2 = fbm2(cq * 0.26 + w + vec2(17.3, 5.0 + uSeed));
    float n3 = fbm2(cq * 0.26 + w + vec2(41.7, 9.0 + uSeed));
    float e = 0.012;
    c = uC0;
    c = mix(c, uC1, smoothstep(-e, e, n2 - max(n1, n3)));
    c = mix(c, uC2, smoothstep(-e, e, n3 - max(n1, n2)));
    float under = smoothstep(-0.12, -0.42, N.y);
    c = mix(c, uC3, under);
    c *= (1.0 + (hc - 0.5) * uVar) * (0.92 + big * 0.16);
    c = mix(c, c * vec3(0.8, 0.78, 0.74), smoothstep(uHeatZ, uHeatZ - 2.0, P.z) * 0.6);   // exhaust soot at the tail
    c *= 1.0 - line * 0.38;
    pRough = (hc - 0.5) * 0.1 + line * 0.1;
  } else {                      // plain paint (radome, anti-glare, pods)
    c = base * (1.0 + (hc - 0.5) * uVar * 0.5) * (0.95 + big * 0.1);
    c *= 1.0 - line * 0.3;
    pRough = (big - 0.5) * 0.1;
  }
  return c;
}
`;
type SkinOpts = { mode: "metal" | "camo" | "plain"; c0: string; c1?: string; c2?: string; c3?: string; panel?: [number, number]; variation?: number; line?: number; heatZ?: number; seed?: number; cyl?: boolean; yc?: number; rough?: number; metal?: number; env?: number };
const skinMat = (o: SkinOpts) => {
  const m = new THREE.MeshStandardMaterial({
    color: o.c0,
    roughness: o.rough ?? (o.mode === "metal" ? 0.34 : 0.62),
    metalness: o.metal ?? (o.mode === "metal" ? 0.82 : 0.05),
    envMapIntensity: o.env ?? 1,
  });
  const U = {
    uC0: { value: new THREE.Color(o.c0) },
    uC1: { value: new THREE.Color(o.c1 ?? o.c0) },
    uC2: { value: new THREE.Color(o.c2 ?? o.c0) },
    uC3: { value: new THREE.Color(o.c3 ?? o.c0) },
    uMode: { value: o.mode === "metal" ? 0 : o.mode === "camo" ? 1 : 2 },
    uProj: { value: o.cyl ? 1 : 0 },
    uVar: { value: o.variation ?? 0.06 },
    uLine: { value: o.line ?? 0.006 },
    uHeatZ: { value: o.heatZ ?? -99 },
    uSeed: { value: o.seed ?? 0 },
    uYc: { value: o.yc ?? 0 },
    uPanel: { value: new THREE.Vector2(...(o.panel ?? [0.85, 1.25])) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = SKIN_VERT_HEAD + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAP = apos; vAN = normal;");
    sh.fragmentShader = SKIN_FRAG_HEAD + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = skinPattern(diffuseColor.rgb);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + pRough, 0.04, 1.0);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = clamp(metalnessFactor + pMetal, 0.0, 1.0);");
  };
  m.customProgramCacheKey = () => "skin-v3";
  return m;
};
const glassMat = () =>
  new THREE.MeshPhysicalMaterial({ color: "#9FB0B8", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.28, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.03 });
const darkMat = (c = "#151617", r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.1, side: THREE.DoubleSide });

// =====================================================================================================================
// Decals drawn in code (insignia, numbers, tail codes)
// =====================================================================================================================
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};
const star = (g: CanvasRenderingContext2D, cx: number, cy: number, R: number, r: number, rot = -Math.PI / 2) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
};
/** Weathering on decals: faint speckle so they are not vector-flat. */
const wear = (g: CanvasRenderingContext2D, w: number, h: number, seed: number) => {
  const r = rng(seed);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.18})`;
    g.beginPath();
    g.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = "source-over";
};
export const vpafInsigniaTex = () =>
  canvasTex("vpaf", 768, 256, (g) => {
    const { red, yellow } = FIGHTER_SPEC.mig21.insignia;
    const cx = 384, cy = 128, R = 104;
    g.fillStyle = yellow;
    g.fillRect(14, cy - 42, 740, 84);
    g.fillStyle = red;
    g.fillRect(26, cy - 30, 716, 60);
    g.fillStyle = yellow;
    g.beginPath();
    g.arc(cx, cy, R + 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = red;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = yellow;
    star(g, cx, cy + 4, R * 0.99, R * 0.4);
    wear(g, 768, 256, 3);
  });
export const usInsigniaTex = () =>
  canvasTex("usaf", 512, 256, (g) => {
    const { blue, white, red } = FIGHTER_SPEC.f4.insignia;
    const cx = 200, cy = 128, R = 96;
    g.fillStyle = blue;
    g.fillRect(cx, cy - 52, 300, 104);
    g.fillRect(cx - 300 + 300 * 0, 0, 0, 0);
    g.beginPath();
    g.arc(cx, cy, R + 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = white;
    g.fillRect(cx + 40, cy - 42, 250, 84);
    g.fillStyle = red;
    g.fillRect(cx + 50, cy - 14, 232, 28);
    g.fillStyle = blue;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = white;
    star(g, cx, cy + 5, R * 0.95, R * 0.37);
    wear(g, 512, 256, 5);
  });
const textTex = (key: string, lines: string[], color: string, font: string, w = 512, h = 256) =>
  canvasTex(key, w, h, (g) => {
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lh = h / lines.length;
    lines.forEach((l, i) => {
      g.font = font;
      g.fillText(l, w / 2, lh * (i + 0.5));
    });
    wear(g, w, h, key.length * 7);
  });

type DecalDef = { tex: THREE.Texture; pos: V3; rot: V3; size: [number, number]; flipU?: boolean; depth?: number };
const makeDecal = (target: THREE.BufferGeometry, d: DecalDef) => {
  const m = new THREE.Mesh(target);
  m.updateMatrixWorld();
  const g = new DecalGeometry(m, v3(d.pos), new THREE.Euler(...d.rot), new THREE.Vector3(d.size[0] * (d.flipU ? -1 : 1), d.size[1], d.depth ?? 0.6));
  return g;
};
const decalMat = (tex: THREE.Texture, rough = 0.6) =>
  new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: rough, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false, alphaTest: 0.02 });

// =====================================================================================================================
// Shared visible parts
// =====================================================================================================================
/** Generic seated pilot: shoulders, helmet, dark visor, oxygen mask, headrest. No face. */
const Pilot: React.FC<{ pos: V3; helmet: string; suit: string; scale?: number }> = ({ pos, helmet, suit, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, -0.2, -0.02]} scale={[1.25, 0.75, 0.85]}>
      <sphereGeometry args={[0.2, 20, 14]} />
      <meshStandardMaterial color={suit} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <sphereGeometry args={[0.125, 24, 18]} />
      <meshStandardMaterial color={helmet} roughness={0.35} metalness={0.05} />
    </mesh>
    <mesh position={[0, 0.0, 0.035]} rotation={[0.25, 0, 0]}>
      <sphereGeometry args={[0.128, 24, 12, -Math.PI * 0.32 + Math.PI / 2, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.26]} />
      <meshStandardMaterial color="#121418" roughness={0.08} metalness={0.6} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -0.075, 0.1]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
      <cylinderGeometry args={[0.035, 0.05, 0.08, 14]} />
      <meshStandardMaterial color="#4A4C48" roughness={0.7} />
    </mesh>
    <mesh position={[0, -0.02, -0.2]}>
      <boxGeometry args={[0.3, 0.42, 0.1]} />
      <meshStandardMaterial color="#26282A" roughness={0.8} />
    </mesh>
  </group>
);

/** Afterburner plume at a nozzle exit (exhaust along -Z). k 0..1: 0 = off (dull red glow inside the nozzle only). */
const plumeVert = /* glsl */ `
varying float vL; varying float vNV; varying vec3 vP;
uniform float uLen;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vec3 vd = normalize(-mv.xyz);
  // soft volume: bright where the line of sight crosses the most plume (centre of the silhouette, or seen down the axis)
  float ax = abs(dot(normalize(normalMatrix * vec3(0.0, 0.0, 1.0)), vd));
  vNV = max(abs(dot(n, vd)), ax * 0.85);
  vL = clamp(-position.z / uLen, 0.0, 1.0);
  vP = position;
  gl_Position = projectionMatrix * mv;
}`;
const plumeFrag = /* glsl */ `
varying float vL; varying float vNV; varying vec3 vP;
uniform vec3 uA, uB; uniform float uK, uT, uSharp, uSeed;
float h(float x){ return fract(sin(x * 91.7 + uSeed) * 43758.5); }
void main(){
  float flick = 0.86 + 0.14 * sin(uT * 61.0 + vP.z * 3.0 + uSeed) * sin(uT * 23.0 + 1.3);
  float a = pow(vNV, uSharp) * (1.0 - smoothstep(0.25, 1.0, vL)) * smoothstep(0.0, 0.04, vL + 0.02) * uK * flick;
  vec3 c = mix(uA, uB, smoothstep(0.0, 0.7, vL));
  gl_FragColor = vec4(c * a, a);
}`;
const plumeMat = (a: string, b: string, k: number, len: number, sharp: number, t: number, intensity: number, seed: number) =>
  new THREE.ShaderMaterial({
    vertexShader: plumeVert,
    fragmentShader: plumeFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uA: { value: new THREE.Color(a).multiplyScalar(intensity) },
      uB: { value: new THREE.Color(b).multiplyScalar(intensity) },
      uK: { value: k },
      uT: { value: t },
      uLen: { value: len },
      uSharp: { value: sharp },
      uSeed: { value: seed },
    },
  });
const coneGeo = (r0: number, r1: number, len: number) => {
  // radius r0 at the nozzle (origin), r1 at the far end; the plume runs along -Z (rotateX(+90°) maps -y to -z)
  const g = new THREE.CylinderGeometry(r0, r1, len, 40, 24, true);
  g.translate(0, -len / 2, 0);
  g.rotateX(Math.PI / 2);
  return g;
};
export const Afterburner: React.FC<{ k: number; r: number; t: number; len?: number; seed?: number; light?: number; mil?: number }> = ({ k, r, t, len = 4.2, seed = 1, light = 1, mil = 0 }) => {
  const L = len * (0.55 + 0.45 * k);
  const geo = useMemo(
    () => ({
      outer: coneGeo(r * 1.0, r * 0.55, L),
      mid: coneGeo(r * 0.82, r * 0.25, L * 0.72),
      core: coneGeo(r * 0.7, r * 0.05, L * 0.42),
      dia: new THREE.SphereGeometry(1, 20, 12),
    }),
    [r, L],
  );
  const mats = useMemo(
    () => ({
      outer: plumeMat("#FFB36A", "#FF6A28", 0.55 * k, L, 1.6, t, 3.2, seed),
      mid: plumeMat("#FFE0B0", "#FF9A48", 0.75 * k, L * 0.72, 1.2, t, 4.5, seed + 1),
      core: plumeMat("#E8F0FF", "#FFD8A0", 0.9 * k, L * 0.42, 0.9, t, 7, seed + 2),
      dia: plumeMat("#FFE8C8", "#FFB870", 0.45 * k, 1, 2.2, t, 4, seed + 3),
    }),
    [k, L, t, seed],
  );
  // shock diamonds: bright knots that shrink along the plume
  const diamonds = [0.16, 0.31, 0.45, 0.58].map((u, i) => ({ z: -L * u, s: r * (0.3 - i * 0.05), k: 1 - i * 0.2 }));
  return (
    <group>
      {k > 0.01 ? (
        <group>
          <mesh geometry={geo.outer} material={mats.outer} layers={LAYER_FX} renderOrder={9} />
          <mesh geometry={geo.mid} material={mats.mid} layers={LAYER_FX} renderOrder={9} />
          <mesh geometry={geo.core} material={mats.core} layers={LAYER_FX} renderOrder={9} />
          {diamonds.map((d, i) => (
            <mesh key={i} geometry={geo.dia} material={mats.dia} position={[0, 0, d.z]} scale={[d.s, d.s, d.s * 2.6]} layers={LAYER_FX} renderOrder={10} />
          ))}
        </group>
      ) : null}
      {/* hot turbine face: always faintly red, white-orange in reheat */}
      <mesh position={[0, 0, 0.35]} layers={LAYER_FX}>
        <circleGeometry args={[r * 0.92, 32]} />
        <meshBasicMaterial color={new THREE.Color(k > 0.01 ? "#FFB070" : "#B4502A").multiplyScalar(k > 0.01 ? 1.2 + 1.3 * k : mil * 1.6)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {light > 0 && k > 0.01 ? <pointLight position={[0, 0, -4]} color="#FFA45A" intensity={35 * k * light} distance={7} decay={2} /> : null}
    </group>
  );
};

/** Navigation lights (pilot's left = red, right = green, white tail): off by default (blacked out in combat). */
const NavLight: React.FC<{ pos: V3; color: string; on: boolean }> = ({ pos, color, on }) => (
  <mesh position={pos}>
    <sphereGeometry args={[0.05, 12, 8]} />
    <meshStandardMaterial color={on ? color : "#3A3A3A"} emissive={color} emissiveIntensity={on ? 6 : 0} roughness={0.15} metalness={0.2} toneMapped={!on} />
  </mesh>
);

/** A control surface rotating about its hinge line; `te` = how far the trailing edge swings toward `teDir` (radians). */
const Hinged: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; a: THREE.Vector3; b: THREE.Vector3; te: number; teDir: V3 }> = ({ geo, mat, a, b, te, teDir }) => {
  const u = b.clone().sub(a).normalize();
  const disp = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 0, -1));
  const sgn = disp.dot(v3(teDir)) >= 0 ? 1 : -1;
  const q = new THREE.Quaternion().setFromAxisAngle(u, sgn * te);
  return (
    <group position={a} quaternion={q}>
      <mesh geometry={geo} material={mat} position={a.clone().negate()} castShadow receiveShadow />
    </group>
  );
};

export type Controls = { roll?: number; pitch?: number; yaw?: number }; // -1..1: roll right +, pitch up +, yaw right +
/** Control inputs that match a flight path at time t (roll rate → ailerons, g load → stabilator). */
export const controlsFromPath = (path: FlightPath, t: number, opts: { maxBank?: number; extraRoll?: (t: number) => number } = {}): Controls => {
  const dt = 0.1;
  const pa = flightPose(path, t - dt, { maxBank: opts.maxBank, extraRoll: opts.extraRoll?.(t - dt) });
  const pb = flightPose(path, t + dt, { maxBank: opts.maxBank, extraRoll: opts.extraRoll?.(t + dt) });
  const p = flightPose(path, t, { maxBank: opts.maxBank, extraRoll: opts.extraRoll?.(t) });
  const rollRate = -(pb.bank - pa.bank) / (2 * dt);
  const acc = pb.vel.clone().sub(pa.vel).divideScalar(2 * dt).add(new THREE.Vector3(0, 9.81, 0));
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.quat);
  const nz = acc.dot(up) / 9.81;
  return { roll: clamp(rollRate * 0.9, -1, 1), pitch: clamp((nz - 1) / 5, -0.3, 1), yaw: 0 };
};

export type FighterProps = {
  /** afterburner 0..1 */
  ab?: number;
  /** seconds (plume flicker) */
  t?: number;
  controls?: Controls;
  navLights?: boolean;
  pilots?: boolean;
  /** weapon stations already fired / empty (indices into *_STATIONS) */
  fired?: number[];
  /** external tanks */
  tanks?: boolean;
  detail?: "high" | "standard";
  seed?: number;
  /** condensation over the wings + root puffs during hard pulls, 0..1 (humid low air only; e.g. Maneuver.load(t, 4.5, 7)) */
  vapor?: number;
  /** vapor cone (shock collar) in a very fast pass, 0..1 */
  cone?: number;
  /** always-on airflow streaks from the wingtips (default ON in flight; set false on the ground / parked) */
  airflow?: boolean;
  /** true airspeed, m/s (streak length ∝ speed); default 230 */
  speed?: number;
  /** extra streak strength from g-load 0..1 (defaults to `vapor`) */
  g?: number;
  /** faint airflow shimmer along the canopy edges (optional) */
  shimmer?: boolean;
};

// =====================================================================================================================
// Missiles (shapes)
// =====================================================================================================================
export type MissileKind = "r3s" | "aim9" | "aim7" | "agm45";
const MISSILE_DIM: Record<MissileKind, { L: number; d: number; canard: number; tail: number; mid?: number; color: string; nose: "seeker" | "radome" }> = {
  r3s: { L: 2.84, d: 0.127, canard: 0.42, tail: 0.53, color: "#A4A8A7", nose: "seeker" },
  aim9: { L: 2.87, d: 0.127, canard: 0.45, tail: 0.56, color: "#E4E2DA", nose: "seeker" },
  aim7: { L: 3.66, d: 0.203, canard: 0, mid: 1.0, tail: 0.81, color: "#E6E4DC", nose: "radome" },
  // AGM-45 Shrike anti-radiation missile: 3.05 m, 203 mm, cruciform mid wings ~0.91 m span, tail fins
  agm45: { L: 3.05, d: 0.203, canard: 0, mid: 0.91, tail: 0.6, color: "#D8D6CE", nose: "radome" },
};
const finGeo = (span: number, root: number, tip: number, sweep: number, th = 0.008) => {
  // one fin plate in the y=0 plane pointing +x (span), chord along -z
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(span, -sweep);
  s.lineTo(span, -sweep - tip);
  s.lineTo(0, -root);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * 0.4, bevelSize: th * 0.4, bevelSegments: 1 });
  g.translate(0, 0, -th / 2);
  g.rotateX(Math.PI / 2); // shape y → -z ... (shape x stays x, shape y becomes -z after rotation? x-rot +90: y→z) handled by sign above
  return g;
};
const missileCache = new Map<MissileKind, { body: THREE.BufferGeometry; fins: THREE.BufferGeometry[]; band: THREE.BufferGeometry; nose: THREE.BufferGeometry }>();
const missileGeo = (kind: MissileKind) => {
  const hit = missileCache.get(kind);
  if (hit) return hit;
  const D = MISSILE_DIM[kind];
  const r = D.d / 2, L = D.L;
  const prof: [number, number][] =
    D.nose === "seeker"
      ? [[0, L / 2], [r * 0.75, L / 2 - 0.02], [r * 0.95, L / 2 - 0.09], [r, L / 2 - 0.16], [r, -L / 2 + 0.03], [r * 0.82, -L / 2], [0, -L / 2]]
      : [[0, L / 2], [r * 0.45, L / 2 - 0.12], [r * 0.85, L / 2 - 0.35], [r, L / 2 - 0.6], [r, -L / 2 + 0.03], [r * 0.85, -L / 2], [0, -L / 2]];
  const body = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 28);
  body.rotateX(Math.PI / 2); // lathe axis y → z (nose +z)
  const nose = new THREE.SphereGeometry(r * 0.78, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, 0, L / 2 - 0.1);
  const fins: THREE.BufferGeometry[] = [];
  const addCross = (span: number, root: number, tip: number, sweep: number, z: number) => {
    for (let k = 0; k < 4; k++) {
      const g = finGeo(span - r, root, tip, sweep);
      g.translate(r * 0.9, 0, z);
      g.rotateZ(Math.PI / 4 + (k * Math.PI) / 2);
      fins.push(g);
    }
  };
  if (D.canard > 0) addCross(D.canard / 2, 0.2, 0.02, 0.17, L / 2 - 0.25);
  if (D.mid) addCross(D.mid / 2, 0.75, 0.25, 0.45, 0.35);
  addCross(D.tail / 2, 0.32, 0.12, 0.18, -L / 2 + 0.36);
  const band = new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.06, 28, 1, true);
  band.rotateX(Math.PI / 2);
  const out = { body, fins, band, nose };
  missileCache.set(kind, out);
  return out;
};
export const MissileBody: React.FC<{ kind: MissileKind }> = ({ kind }) => {
  const G = missileGeo(kind);
  const D = MISSILE_DIM[kind];
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: D.color, roughness: 0.62, metalness: kind === "r3s" ? 0.3 : 0.05, envMapIntensity: 0.6 }), [D.color, kind]);
  const finMat = useMemo(() => new THREE.MeshStandardMaterial({ color: kind === "r3s" ? "#8E9291" : "#C9C7BF", roughness: 0.7, metalness: kind === "r3s" ? 0.3 : 0.05, envMapIntensity: 0.6 }), [kind]);
  return (
    <group>
      <mesh geometry={G.body} material={mat} castShadow />
      {D.nose === "seeker" ? (
        <mesh geometry={G.nose}>
          <meshStandardMaterial color="#3A444C" roughness={0.5} metalness={0} envMapIntensity={0.35} />
        </mesh>
      ) : null}
      {G.fins.map((g, i) => (
        <mesh key={i} geometry={g} material={finMat} castShadow />
      ))}
      {/* stencil bands: warhead (yellow), motor (brown) for US missiles; grey band for R-3S */}
      <mesh geometry={G.band} position={[0, 0, D.L * 0.18]}>
        <meshStandardMaterial color={kind === "r3s" ? "#7E8382" : "#C9A845"} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={G.band} position={[0, 0, -D.L * 0.12]}>
        <meshStandardMaterial color={kind === "r3s" ? "#7E8382" : "#6B5238"} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// =====================================================================================================================
// MiG-21MF
// =====================================================================================================================
/** Weapon stations (missile centre in aircraft frame). 0,1 = left inner/outer, 2,3 = right inner/outer. */
export const MIG21_STATIONS: { pos: V3; kind: MissileKind }[] = [
  { pos: [1.55, -0.47, -0.55], kind: "r3s" },
  { pos: [2.35, -0.5, -1.55], kind: "r3s" },
  { pos: [-1.55, -0.47, -0.55], kind: "r3s" },
  { pos: [-2.35, -0.5, -1.55], kind: "r3s" },
];
/** Ground level under the wheels with the gear down (aircraft frame): fin top 2.38 m, height 4.1 m (visual-spec §2.2). */
export const MIG21_GROUND_Y = -1.72;
/** Landing gear (down): main legs into the wing roots, nose leg under the intake. Struts, oleo, tyres, hubs, doors. */
const Wheel: React.FC<{ pos: V3; r: number; w: number }> = ({ pos, r, w }) => (
  <group position={pos} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow>
      <cylinderGeometry args={[r, r, w, 28, 1]} />
      <meshStandardMaterial color="#1B1C1D" roughness={0.9} />
    </mesh>
    <mesh>
      <torusGeometry args={[r * 0.93, w * 0.42, 10, 28]} />
      <meshStandardMaterial color="#1E1F20" roughness={0.88} />
    </mesh>
    {[1, -1].map((sd) => (
      <mesh key={sd} position={[0, (sd * w) / 2 + sd * 0.003, 0]}>
        <cylinderGeometry args={[r * 0.55, r * 0.55, 0.01, 24]} />
        <meshStandardMaterial color="#6E7478" roughness={0.45} metalness={0.7} />
      </mesh>
    ))}
  </group>
);
const Strut: React.FC<{ a: V3; b: V3; r: number }> = ({ a, b, r }) => {
  const A = v3(a), B = v3(b);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, A.distanceTo(B), 12]} />
      <meshStandardMaterial color="#8C9296" roughness={0.35} metalness={0.8} />
    </mesh>
  );
};
const MigGear: React.FC = () => {
  const g = MIG21_GROUND_Y;
  return (
    <group>
      {[1, -1].map((sd) => (
        <group key={sd}>
          <Wheel pos={[1.38 * sd, g + 0.4, -0.85]} r={0.4} w={0.2} />
          <Strut a={[1.22 * sd, -0.16, -0.55]} b={[1.26 * sd, g + 0.4, -0.85]} r={0.05} />
          <Strut a={[1.0 * sd, -0.25, -1.4]} b={[1.24 * sd, g + 0.55, -0.85]} r={0.03} />
          {/* main gear door on the leg */}
          <mesh position={[1.2 * sd, -0.95, -0.75]} rotation={[0, 0, sd * 0.06]} castShadow>
            <boxGeometry args={[0.02, 1.2, 0.6]} />
            <meshStandardMaterial color="#A9AEB1" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
      ))}
      <Wheel pos={[0, g + 0.25, 4.35]} r={0.25} w={0.18} />
      <Strut a={[0, -0.55, 4.5]} b={[0, g + 0.25, 4.35]} r={0.045} />
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[0.2 * sd, -0.82, 4.5]} rotation={[0, 0, sd * 0.25]}>
          <boxGeometry args={[0.02, 0.45, 0.9]} />
          <meshStandardMaterial color="#A9AEB1" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
};
/** GSh-23 muzzle (aircraft frame) and boresight. */
export const MIG21_GUN = { pos: [0, -0.86, 1.15] as V3, dir: [0, 0.02, 1] as V3 };
export const MIG21_NOZZLE = { pos: [0, 0.0, -6.95] as V3, r: 0.4 };
export const MIG21_TIPS: V3[] = [
  [3.57, -0.18, -3.25],
  [-3.57, -0.18, -3.25],
];

const MIG_FUS: Sec[] = [
  { z: 6.62, w: 0.45, ht: 0.45 },
  { z: 6.2, w: 0.5, ht: 0.5 },
  { z: 5.3, w: 0.57, ht: 0.57, hb: 0.58 },
  { z: 4.3, w: 0.61, ht: 0.6, hb: 0.63 },
  { z: 3.4, w: 0.63, ht: 0.62, hb: 0.64, spine: 0.05, spineW: 0.32 },
  { z: 2.4, w: 0.64, ht: 0.63, hb: 0.65, spine: 0.2, spineW: 0.32 },
  { z: 1.0, w: 0.65, ht: 0.63, hb: 0.66, spine: 0.23, spineW: 0.33 },
  { z: -1.2, w: 0.65, ht: 0.62, hb: 0.65, spine: 0.2, spineW: 0.3 },
  { z: -3.0, w: 0.62, ht: 0.6, hb: 0.62, spine: 0.13, spineW: 0.26 },
  { z: -4.6, w: 0.57, ht: 0.56, hb: 0.57, spine: 0.06, spineW: 0.22 },
  { z: -5.8, w: 0.52, ht: 0.52, hb: 0.52, spine: 0.02 },
  { z: -6.6, w: 0.48, ht: 0.48 },
];
const MIG_CANOPY: Sec[] = [
  { z: 4.62, w: 0.2, ht: 0.03, y: 0.5 },
  { z: 4.35, w: 0.33, ht: 0.22, y: 0.5 },
  { z: 3.9, w: 0.38, ht: 0.38, y: 0.5 },
  { z: 3.3, w: 0.39, ht: 0.42, y: 0.5 },
  { z: 2.75, w: 0.36, ht: 0.36, y: 0.5 },
  { z: 2.3, w: 0.3, ht: 0.27, y: 0.52 },
];
const migWing = (sgn: number): Planform => ({
  rLE: [0.55 * sgn, -0.08, 1.75],
  rChord: 4.8,
  tLE: [3.575 * sgn, -0.185, -2.92],
  tChord: 0.62,
  t: 0.05,
  tTip: 0.042,
  up: [0, 1, 0],
});
const migStab = (sgn: number): Planform => ({ rLE: [0.4 * sgn, -0.02, -4.05], rChord: 1.65, tLE: [1.6 * sgn, -0.06, -5.55], tChord: 0.42, t: 0.05, up: [0, 1, 0] });
const MIG_FIN: Planform = { rLE: [0, 0.62, -2.9], rChord: 3.4, tLE: [0, 2.38, -5.55], tChord: 0.95, t: 0.055, tTip: 0.05, up: [1, 0, 0] };
const MIG_VENTRAL: Planform = { rLE: [0, -0.5, -3.9], rChord: 1.8, tLE: [0, -1.02, -4.75], tChord: 0.85, t: 0.05, up: [1, 0, 0] };

type Built = Record<string, THREE.BufferGeometry> & { _h?: never };
const migCache = new Map<string, { g: Built; hinge: Record<string, { a: THREE.Vector3; b: THREE.Vector3 }> }>();
const buildMig = (detail: "high" | "standard") => {
  const hit = migCache.get(detail);
  if (hit) return hit;
  const hi = detail === "high";
  const R = hi ? 220 : 130, S = hi ? 72 : 48;
  const g: Built = {} as Built;
  const hinge: Record<string, { a: THREE.Vector3; b: THREE.Vector3 }> = {};
  g.fus = loft(MIG_FUS, R, S);
  g.canopy = loft(MIG_CANOPY, hi ? 48 : 28, hi ? 36 : 24, { top: true });
  g.tub = loft(
    [
      { z: 4.5, w: 0.26, ht: 0.05, y: 0.5 },
      { z: 3.6, w: 0.34, ht: 0.06, y: 0.52 },
      { z: 2.45, w: 0.27, ht: 0.05, y: 0.55 },
    ],
    20,
    20,
  );
  // intake: lip, shock cone, dark duct
  g.lip = new THREE.TorusGeometry(0.43, 0.028, 12, 64);
  g.lip.translate(0, 0, 6.62);
  withApos(g.lip);
  const cone = new THREE.LatheGeometry(
    [[0.0, 0.65], [0.06, 0.55], [0.15, 0.32], [0.24, 0.08], [0.29, -0.15], [0.31, -0.6], [0.0, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
  cone.rotateX(Math.PI / 2);
  cone.translate(0, 0, 6.6);
  g.cone = withApos(cone);
  const duct = new THREE.CylinderGeometry(0.43, 0.4, 1.4, 40, 1, true);
  duct.rotateX(Math.PI / 2);
  duct.translate(0, 0, 5.95);
  g.duct = duct;
  // nozzle: petals ring + inner dark tube
  const noz = new THREE.LatheGeometry(
    [[0.485, 0.0], [0.47, -0.2], [0.43, -0.42], [0.4, -0.44], [0.4, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)),
    48,
  );
  noz.rotateX(-Math.PI / 2);
  noz.translate(0, 0, -6.55);
  g.nozzle = withApos(noz);
  // brake-chute housing at the base of the fin
  g.chute = loft(
    [
      { z: -5.4, w: 0.05, ht: 0.05, y: 0.55 },
      { z: -5.8, w: 0.15, ht: 0.15, y: 0.58 },
      { z: -6.45, w: 0.17, ht: 0.17, y: 0.6 },
      { z: -6.62, w: 0.12, ht: 0.12, y: 0.6 },
    ],
    24,
    24,
  );
  // GSh-23 gondola under the centre fuselage
  g.gun = loft(
    [
      { z: 1.4, w: 0.04, ht: 0.04, y: -0.66 },
      { z: 1.1, w: 0.14, ht: 0.11, y: -0.72 },
      { z: -0.2, w: 0.16, ht: 0.12, y: -0.72 },
      { z: -1.4, w: 0.04, ht: 0.04, y: -0.66 },
    ],
    30,
    24,
  );
  g.barrel = new THREE.CylinderGeometry(0.025, 0.025, 0.4, 10);
  g.barrel.rotateX(Math.PI / 2);
  g.barrel.translate(0, -0.84, 1.0);
  // pitot boom (MF: on top of the nose, offset to starboard) with the yaw/pitch vanes
  g.pitot = new THREE.CylinderGeometry(0.018, 0.035, 1.55, 10);
  g.pitot.rotateX(Math.PI / 2);
  g.pitot.translate(-0.12, 0.47, 6.95);
  g.pitotBase = loft(
    [
      { z: 6.35, w: 0.01, ht: 0.01, y: 0.4, n: 2 },
      { z: 6.15, w: 0.06, ht: 0.08, y: 0.4 },
      { z: 5.6, w: 0.07, ht: 0.07, y: 0.38 },
      { z: 5.3, w: 0.02, ht: 0.02, y: 0.36 },
    ],
    16,
    16,
    { x: -0.12 },
  );
  // wings in pieces (aileron hinged), stabilators, fin with rudder, ventral fin
  for (const sgn of [1, -1]) {
    const k = sgn > 0 ? "L" : "R";
    const pf = migWing(sgn);
    const nsw = hi ? 16 : 10, ncw = hi ? 22 : 14;
    g["wingA" + k] = wingGeo(pf, { s0: 0, s1: 0.42 }, nsw, ncw);
    g["wingB" + k] = wingGeo(pf, { s0: 0.42, s1: 1, c0: 0, c1: 0.76 }, nsw, ncw);
    g["ail" + k] = wingGeo(pf, { s0: 0.42, s1: 0.9, c0: 0.76, c1: 1 }, 8, 8);
    g["wingD" + k] = wingGeo(pf, { s0: 0.9, s1: 1, c0: 0.76, c1: 1 }, 4, 8);
    hinge["ail" + k] = hingeOf(pf, 0.42, 0.9, 0.76);
    g["stab" + k] = wingGeo(migStab(sgn), {}, 10, 16);
    // wing fences
    for (const s of [0.38, 0.66]) {
      const a = wingPoint(pf, s, 0.04, 1), b = wingPoint(pf, s, 0.9, 1);
      const len = a.distanceTo(b);
      const f = new THREE.BoxGeometry(0.012, 0.075, len);
      f.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.03, (a.z + b.z) / 2);
      g["fence" + k + s] = withApos(f);
    }
    // pylons + launch rails
    for (const st of MIG21_STATIONS.filter((x) => Math.sign(x.pos[0]) === sgn)) {
      const p = st.pos;
      const py = new THREE.BoxGeometry(0.06, 0.2, 1.1);
      py.translate(p[0], p[1] + 0.27, p[2] + 0.35);
      g["pylon" + k + p[0]] = withApos(py);
      const rail = new THREE.BoxGeometry(0.09, 0.07, 1.8);
      rail.translate(p[0], p[1] + 0.12, p[2] + 0.1);
      g["rail" + k + p[0]] = withApos(rail);
    }
  }
  g.finA = wingGeo(MIG_FIN, { s0: 0, s1: 0.06 }, 3, 20);
  g.finB = wingGeo(MIG_FIN, { s0: 0.06, s1: 0.78, c0: 0, c1: 0.74 }, 12, 20);
  g.rudder = wingGeo(MIG_FIN, { s0: 0.06, s1: 0.78, c0: 0.74, c1: 1 }, 8, 8);
  g.finC = wingGeo(MIG_FIN, { s0: 0.78, s1: 1 }, 5, 20);
  hinge.rudder = hingeOf(MIG_FIN, 0.06, 0.78, 0.74);
  g.ventral = wingGeo(MIG_VENTRAL, {}, 6, 14);
  // fin-tip antenna fairing
  g.finTip = loft(
    [
      { z: -5.4, w: 0.01, ht: 0.01, y: 2.38 },
      { z: -5.6, w: 0.045, ht: 0.05, y: 2.38 },
      { z: -6.4, w: 0.04, ht: 0.04, y: 2.37 },
      { z: -6.6, w: 0.01, ht: 0.01, y: 2.36 },
    ],
    16,
    12,
  );
  // centreline drop tank (490 l)
  g.tank = loft(
    [
      { z: 1.75, w: 0.02, ht: 0.02, y: -1.07 },
      { z: 1.2, w: 0.24, ht: 0.24, y: -1.07 },
      { z: 0.2, w: 0.27, ht: 0.27, y: -1.07 },
      { z: -1.0, w: 0.25, ht: 0.25, y: -1.07 },
      { z: -1.9, w: 0.04, ht: 0.04, y: -1.07 },
    ],
    40,
    28,
  );
  g.tankPylon = withApos(new THREE.BoxGeometry(0.06, 0.25, 1.2).translate(0, -0.73, 0.1));
  const out = { g, hinge };
  migCache.set(detail, out);
  return out;
};

const migDecals = (() => {
  let c: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null = null;
  return (fus: THREE.BufferGeometry, wingL: THREE.BufferGeometry, wingR: THREE.BufferGeometry, finB: THREE.BufferGeometry) => {
    if (c) return c;
    const S = FIGHTER_SPEC.mig21;
    const ins = vpafInsigniaTex();
    const bort = textTex("bort" + S.bort, [S.bort], S.bortColor, "bold 150px Arial, Helvetica, sans-serif");
    const list: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    const add = (target: THREE.BufferGeometry, d: DecalDef) => list.push({ geo: makeDecal(target, d), mat: decalMat(d.tex) });
    // board number on both sides of the nose
    add(fus, { tex: bort, pos: [0.6, 0.12, 5.25], rot: [0, Math.PI / 2, 0], size: [0.8, 0.4] });
    add(fus, { tex: bort, pos: [-0.6, 0.12, 5.25], rot: [0, -Math.PI / 2, 0], size: [0.8, 0.4] });
    // roundels: rear fuselage sides
    void finB;
    add(fus, { tex: ins, pos: [0.6, 0.05, -3.9], rot: [0, Math.PI / 2, 0], size: [1.95, 0.65] });
    add(fus, { tex: ins, pos: [-0.6, 0.05, -3.9], rot: [0, -Math.PI / 2, 0], size: [1.95, 0.65] });
    c = list;
    if (!S.wingRoundels) return c;
    // wings, top and bottom
    add(wingL, { tex: ins, pos: [1.65, 0.0, -2.0], rot: [-Math.PI / 2, 0, Math.PI / 2], size: [1.8, 0.6] });
    add(wingR, { tex: ins, pos: [-1.65, 0.0, -2.0], rot: [-Math.PI / 2, 0, -Math.PI / 2], size: [1.8, 0.6] });
    add(wingL, { tex: ins, pos: [1.65, -0.15, -2.0], rot: [Math.PI / 2, 0, -Math.PI / 2], size: [1.5, 0.75] });
    add(wingR, { tex: ins, pos: [-1.65, -0.15, -2.0], rot: [Math.PI / 2, 0, Math.PI / 2], size: [1.8, 0.6] });
    c = list;
    return c;
  };
})();

/** MiG-21MF. Default load (visual-spec §2.5): 2 × R-3S on the INNER pylons (stations 0, 2); `outer` adds stations 1, 3.
 *  finish "metal" (most aircraft, 1972) or "green" (field-applied dark green with lighter patches on top). */
const MIG_VAPOR_WINGS = [migWing(1), migWing(-1)];
export const MiG21: React.FC<FighterProps & { finish?: "metal" | "green"; outer?: boolean; gear?: boolean }> = ({ ab = 0, t = 0, controls = {}, navLights = false, pilots = true, fired = [], tanks = false, detail = "high", seed = 1, finish = "metal", outer = false, gear = false, vapor = 0, cone = 0, airflow = true, speed = 230, g: gLoad, shimmer = false }) => {
  const S = FIGHTER_SPEC.mig21;
  const { g, hinge } = buildMig(detail);
  // metalness 0.68 (not 0.82): at dusk/night a mirror-like fuselage reflects only the dark sky and reads black
  const skin = (panel: [number, number], sd: number, heatZ: number, cyl = false) =>
    finish === "green"
      ? skinMat({ mode: "camo", c0: S.green.dark, c1: S.green.light, c2: S.green.dark, c3: S.green.dark, panel, seed: sd, cyl, heatZ, variation: 0.08 })
      : skinMat({ mode: "metal", c0: S.metal, c1: S.metalDark, cyl, panel, heatZ, seed: sd, metal: 0.6, rough: 0.36, env: 1.6 });
  const M = useMemo(
    () => ({
      fus: skin([0.62, 1.15], 1.3, -4.4, true),
      // (metal variation lowered after the first turntable: panels read as a checkerboard)
      wing: skin([0.75, 0.95], 4.1, -99),
      tail: skin([0.6, 0.8], 7.7, -6.3),
      cone: skinMat({ mode: "plain", c0: S.cone, rough: 0.5, metal: 0.1, panel: [9, 9] }),
      nozzle: skinMat({ mode: "metal", c0: S.nozzle, c1: "#3A3430", panel: [0.16, 9], rough: 0.5, metal: 0.7, cyl: true, heatZ: 99 }),
      glass: glassMat(),
      dark: darkMat("#0D0E0F", 0.95),
      tub: darkMat("#1D2022", 0.9),
      frame: new THREE.MeshStandardMaterial({ color: S.metalDark, roughness: 0.4, metalness: 0.75 }),
      tank: skinMat({ mode: "metal", c0: "#ABAFB0", c1: S.metalDark, panel: [3, 0.9], seed: 9.2, cyl: true, yc: -1.07 }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [S.metal, S.metalDark, S.cone, S.nozzle, finish],
  );
  const decals = useMemo(() => migDecals(g.fus, g.wingAL, g.wingAR, g.finB), [g]);
  const frames = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    for (const z of [4.32, 2.32]) {
      const s = secAt(MIG_CANOPY, z);
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts(s, 24, 0, 0.012)), 40, 0.028, 8, false));
    }
    // windscreen side posts
    for (const sx of [1, -1]) {
      const a = secAt(MIG_CANOPY, 4.6), b = secAt(MIG_CANOPY, 4.3);
      const pa = secPoint(a, sx > 0 ? 0.55 : Math.PI - 0.55), pb = secPoint(b, sx > 0 ? 0.6 : Math.PI - 0.6);
      out.push(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(pa[0], pa[1], 4.6), new THREE.Vector3(pb[0], pb[1], 4.3)), 2, 0.02, 6, false));
    }
    return out;
  }, []);
  const roll = clamp(controls.roll ?? 0, -1, 1), pitch = clamp(controls.pitch ?? 0, -1, 1), yaw = clamp(controls.yaw ?? 0, -1, 1);
  const AIL = 0.3, STAB = 0.28, RUD = 0.35;
  const sh = { castShadow: true, receiveShadow: true };
  return (
    <group>
      <mesh geometry={g.fus} material={M.fus} {...sh} />
      <mesh geometry={g.tub} material={M.tub} />
      <mesh geometry={g.canopy} material={M.glass} renderOrder={5} />
      {FTR_HIDE.has("frames") ? null : frames.map((f, i) => (
        <mesh key={i} geometry={f} material={M.frame} />
      ))}
      {pilots && !FTR_HIDE.has("pilot") ? <Pilot pos={[0, 0.72, 3.15]} helmet={S.helmet} suit={S.suit} /> : null}
      {/* coaming / gunsight block under the windscreen */}
      <mesh position={[0, 0.62, 4.05]} scale={[0.5, 0.1, 0.3]}>
        <sphereGeometry args={[0.5, 16, 10]} />
        <meshStandardMaterial color={S.antiGlare} roughness={0.8} />
      </mesh>
      {FTR_HIDE.has("lip") ? null : <mesh geometry={g.lip} material={M.fus} />}
      {FTR_HIDE.has("cone") ? null : <mesh geometry={g.cone} material={M.cone} {...sh} />}
      {FTR_HIDE.has("duct") ? null : <mesh geometry={g.duct} material={M.dark} />}
      <mesh geometry={g.nozzle} material={M.nozzle} />
      <mesh position={[0, 0, -6.7]}>
        <circleGeometry args={[0.41, 32]} />
        <meshStandardMaterial color="#0B0B0C" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.chute} material={M.fus} {...sh} />
      <mesh geometry={g.gun} material={M.fus} {...sh} />
      <mesh geometry={g.barrel} material={M.dark} />
      {FTR_HIDE.has("pitot") ? null : <mesh geometry={g.pitot} material={M.frame} />}
      <mesh geometry={g.pitotBase} material={M.fus} />
      {/* wings */}
      {(["L", "R"] as const).map((k) => {
        const sgn = k === "L" ? 1 : -1;
        const ail = (k === "L" ? -roll : roll) * AIL;
        const stabK = migStab(sgn);
        const pivot = wingPoint(stabK, 0, 0.45, 0);
        return (
          <group key={k}>
            <mesh geometry={g["wingA" + k]} material={M.wing} {...sh} />
            <mesh geometry={g["wingB" + k]} material={M.wing} {...sh} />
            <mesh geometry={g["wingD" + k]} material={M.wing} {...sh} />
            <Hinged geo={g["ail" + k]} mat={M.wing} a={hinge["ail" + k].a} b={hinge["ail" + k].b} te={ail} teDir={[0, 1, 0]} />
            {Object.keys(g)
              .filter((n) => n.startsWith("fence" + k) || n.startsWith("pylon" + k) || n.startsWith("rail" + k))
              .map((n) => (
                <mesh key={n} geometry={g[n]} material={M.wing} castShadow />
              ))}
            {/* all-moving stabilator about its pivot (spanwise axis) */}
            <group position={[0, pivot.y, pivot.z]} rotation={[pitch * STAB, 0, 0]}>
              <mesh geometry={g["stab" + k]} material={M.tail} position={[0, -pivot.y, -pivot.z]} {...sh} />
            </group>
          </group>
        );
      })}
      <mesh geometry={g.finA} material={M.tail} {...sh} />
      <mesh geometry={g.finB} material={M.tail} {...sh} />
      <mesh geometry={g.finC} material={M.tail} {...sh} />
      <mesh geometry={g.finTip} material={M.cone} />
      <Hinged geo={g.rudder} mat={M.tail} a={hinge.rudder.a} b={hinge.rudder.b} te={-yaw * RUD} teDir={[1, 0, 0]} />
      <mesh geometry={g.ventral} material={M.tail} {...sh} />
      {gear ? <MigGear /> : null}
      {tanks ? (
        <group>
          <mesh geometry={g.tank} material={M.tank} {...sh} />
          <mesh geometry={g.tankPylon} material={M.wing} />
        </group>
      ) : null}
      {FTR_HIDE.has("decals") ? null : decals.map((d, i) => (
        <mesh key={i} geometry={d.geo} material={d.mat} renderOrder={2} />
      ))}
      {FTR_HIDE.has("missiles") ? null : MIG21_STATIONS.map((st, i) =>
        fired.includes(i) || (!outer && (i === 1 || i === 3)) ? null : (
          <group key={i} position={st.pos}>
            <MissileBody kind={st.kind} />
          </group>
        ),
      )}
      <NavLight pos={[3.6, -0.16, -3.0]} color="#FF3A2A" on={navLights} />
      <NavLight pos={[-3.6, -0.16, -3.0]} color="#3AFF7A" on={navLights} />
      <NavLight pos={[0, 2.37, -6.65]} color="#FFFFFF" on={navLights} />
      <group position={MIG21_NOZZLE.pos}>
        <Afterburner k={ab} r={MIG21_NOZZLE.r} t={t} len={4.6} seed={seed} />
      </group>
      <WingVapor wings={MIG_VAPOR_WINGS} k={vapor} t={t} seed={seed} />
      <VaporCone z={1.9} r0={0.8} r1={2.9} len={3.0} k={cone} t={t} />
      {airflow && !gear ? <TipStreaks tips={MIG21_TIPS} t={t} speed={speed} g={gLoad ?? vapor} extra={shimmer ? [[0.36, 0.62, 4.4], [-0.36, 0.62, 4.4]] : []} /> : null}
    </group>
  );
};

// =====================================================================================================================
// F-4E Phantom II
// =====================================================================================================================
export const F4_STATIONS: { pos: V3; kind: MissileKind }[] = [
  // AIM-7 in the four semi-recessed fuselage wells
  { pos: [0.5, -0.83, 1.5], kind: "aim7" },
  { pos: [-0.5, -0.83, 1.5], kind: "aim7" },
  { pos: [0.55, -0.8, -3.2], kind: "aim7" },
  { pos: [-0.55, -0.8, -3.2], kind: "aim7" },
  // AIM-9 on the inboard pylons (LAU-7 rails each side)
  { pos: [2.28, -0.92, -0.9], kind: "aim9" },
  { pos: [1.72, -0.92, -0.9], kind: "aim9" },
  { pos: [-2.28, -0.92, -0.9], kind: "aim9" },
  { pos: [-1.72, -0.92, -0.9], kind: "aim9" },
];
export const F4_GUN = { pos: [0, -0.62, 8.95] as V3, dir: [0, 0, 1] as V3 };
export const F4_NOZZLES: { pos: V3; r: number }[] = [
  { pos: [0.52, -0.3, -7.75], r: 0.4 },
  { pos: [-0.52, -0.3, -7.75], r: 0.4 },
];
export const F4_TIPS: V3[] = [
  [5.85, 0.07, -4.4],
  [-5.85, 0.07, -4.4],
];

const F4_FUS: Sec[] = [
  { z: 9.55, w: 0.03, ht: 0.03, y: -0.05 },
  { z: 9.2, w: 0.2, ht: 0.2, y: -0.05 },
  { z: 8.4, w: 0.38, ht: 0.38, y: -0.03 },
  { z: 7.3, w: 0.5, ht: 0.5, hb: 0.52, y: 0, n: 2.1 },
  { z: 6.2, w: 0.58, ht: 0.56, hb: 0.62, y: 0.02, n: 2.4 },
  { z: 5.0, w: 0.64, ht: 0.56, hb: 0.68, y: 0.02, n: 2.7 },
  { z: 3.6, w: 0.68, ht: 0.55, hb: 0.73, n: 3.0, spine: 0.06, spineW: 0.4 },
  { z: 2.0, w: 0.72, ht: 0.52, hb: 0.76, n: 3.1, spine: 0.25, spineW: 0.42 },
  { z: 0.3, w: 1.0, ht: 0.48, hb: 0.8, n: 3.4, spine: 0.26, spineW: 0.42 },
  { z: -1.8, w: 1.28, ht: 0.46, hb: 0.8, n: 3.6, spine: 0.18, spineW: 0.42 },
  { z: -4.0, w: 1.22, ht: 0.44, hb: 0.76, n: 3.5, spine: 0.1, spineW: 0.4 },
  { z: -5.8, w: 1.02, ht: 0.42, hb: 0.7, n: 3.2, spine: 0.04 },
  { z: -7.0, w: 0.86, ht: 0.42, hb: 0.6, n: 3.0, y: 0.04 },
  { z: -7.7, w: 0.5, ht: 0.38, hb: 0.22, n: 2.6, y: 0.2 },
  { z: -8.7, w: 0.3, ht: 0.27, hb: 0.17, y: 0.3 },
  { z: -9.6, w: 0.08, ht: 0.07, y: 0.33 },
];
const F4_CANOPY: Sec[] = [
  { z: 6.2, w: 0.24, ht: 0.03, y: 0.44 },
  { z: 5.75, w: 0.42, ht: 0.3, y: 0.44 },
  { z: 5.05, w: 0.5, ht: 0.46, y: 0.44 },
  { z: 4.0, w: 0.52, ht: 0.52, y: 0.44 },
  { z: 3.0, w: 0.52, ht: 0.54, y: 0.44 },
  { z: 2.15, w: 0.47, ht: 0.46, y: 0.44 },
  { z: 1.7, w: 0.4, ht: 0.34, y: 0.45 },
];
const f4Intake = (): Sec[] => [
  { z: 3.55, w: 0.3, ht: 0.52, hb: 0.48, y: -0.08, n: 4.5 },
  { z: 2.6, w: 0.33, ht: 0.52, hb: 0.52, y: -0.1, n: 4.2 },
  { z: 1.0, w: 0.36, ht: 0.48, hb: 0.6, y: -0.1, n: 3.8 },
  { z: -0.6, w: 0.3, ht: 0.42, hb: 0.6, y: -0.08, n: 3.4 },
  { z: -1.8, w: 0.12, ht: 0.3, hb: 0.5, y: -0.05, n: 3 },
];
const F4_INTAKE_X = 0.98;
const f4WingIn = (sgn: number): Planform => ({ rLE: [0.95 * sgn, -0.35, 1.25], rChord: 5.55, tLE: [3.86 * sgn, -0.35, -1.7], tChord: 2.75, t: 0.064, tTip: 0.055, up: [0, 1, 0] });
const f4WingOut = (sgn: number): Planform => ({ rLE: [3.84 * sgn, -0.35, -1.45], rChord: 2.9, tLE: [5.85 * sgn, 0.07, -3.75], tChord: 1.2, t: 0.055, tTip: 0.05, up: [0, 1, 0] });
const f4Stab = (sgn: number): Planform => ({ rLE: [0.3 * sgn, 0.2, -6.75], rChord: 2.25, tLE: [2.75 * sgn, -0.84, -8.65], tChord: 0.85, t: 0.05, up: [0, 1, 0] });
const F4_FIN: Planform = { rLE: [0, 0.55, -4.6], rChord: 4.35, tLE: [0, 3.0, -7.75], tChord: 1.3, t: 0.05, up: [1, 0, 0] };

const f4Cache = new Map<string, { g: Built; hinge: Record<string, { a: THREE.Vector3; b: THREE.Vector3 }> }>();
const buildF4 = (detail: "high" | "standard") => {
  const hit = f4Cache.get(detail);
  if (hit) return hit;
  const hi = detail === "high";
  const R = hi ? 240 : 140, S = hi ? 72 : 48;
  const g: Built = {} as Built;
  const hinge: Record<string, { a: THREE.Vector3; b: THREE.Vector3 }> = {};
  g.fus = loft(F4_FUS, R, S);
  g.canopy = loft(F4_CANOPY, hi ? 56 : 30, hi ? 36 : 24, { top: true });
  g.tub = loft(
    [
      { z: 5.9, w: 0.3, ht: 0.05, y: 0.45 },
      { z: 4.0, w: 0.46, ht: 0.08, y: 0.47 },
      { z: 2.0, w: 0.4, ht: 0.06, y: 0.5 },
    ],
    20,
    20,
  );
  g.radome = loft(F4_FUS.slice(0, 5).map((s) => ({ ...s, w: s.w + 0.004, ht: s.ht + 0.004, hb: (s.hb ?? s.ht) + 0.004 })).map((s, i, a) => (i === a.length - 1 ? { ...s, z: 7.25 } : s)), 60, S);
  // gun fairing (F-4E: M61A1 under the nose)
  g.gun = loft(
    [
      { z: 9.0, w: 0.1, ht: 0.1, y: -0.6 },
      { z: 8.6, w: 0.16, ht: 0.15, y: -0.58 },
      { z: 7.0, w: 0.2, ht: 0.18, y: -0.5 },
      { z: 5.4, w: 0.2, ht: 0.16, y: -0.5 },
      { z: 4.6, w: 0.05, ht: 0.05, y: -0.5 },
    ],
    40,
    28,
  );
  for (const sgn of [1, -1]) {
    const k = sgn > 0 ? "L" : "R";
    g["intake" + k] = loft(f4Intake(), hi ? 70 : 40, hi ? 40 : 28, { x: F4_INTAKE_X * sgn });
    // dark intake mouth + splitter plate
    const mouth = new THREE.PlaneGeometry(0.5, 0.92);
    mouth.translate(F4_INTAKE_X * sgn, -0.1, 3.5);
    g["mouth" + k] = mouth;
    const sp = new THREE.BoxGeometry(0.03, 1.02, 2.0);
    sp.translate(0.66 * sgn, -0.1, 2.85);
    g["splitter" + k] = withApos(sp);
    const pfi = f4WingIn(sgn), pfo = f4WingOut(sgn);
    const nsw = hi ? 14 : 9, ncw = hi ? 22 : 14;
    g["wingA" + k] = wingGeo(pfi, { s0: 0, s1: 0.5 }, nsw, ncw);
    g["wingB" + k] = wingGeo(pfi, { s0: 0.5, s1: 1, c0: 0, c1: 0.78 }, nsw, ncw);
    g["ail" + k] = wingGeo(pfi, { s0: 0.5, s1: 1, c0: 0.78, c1: 1 }, 8, 8);
    hinge["ail" + k] = hingeOf(pfi, 0.5, 1, 0.78);
    g["outer" + k] = wingGeo(pfo, {}, nsw, ncw);
    g["stab" + k] = wingGeo(f4Stab(sgn), {}, 10, 16);
    // inboard pylon + two LAU-7 rails
    const py = new THREE.BoxGeometry(0.1, 0.32, 1.9);
    py.translate(2.0 * sgn, -0.55, -0.6);
    g["pylon" + k] = withApos(py);
    for (const dx of [0.28, -0.28]) {
      const r = new THREE.BoxGeometry(0.08, 0.08, 1.9);
      r.translate(2.0 * sgn + dx, -0.82, -0.75);
      g["rail" + k + dx] = withApos(r);
    }
    const adapter = new THREE.BoxGeometry(0.66, 0.06, 1.3);
    adapter.translate(2.0 * sgn, -0.74, -0.7);
    g["adapter" + k] = withApos(adapter);
    // 370-gal wing tank on the outboard pylon
    g["tank" + k] = loft(
      [
        { z: 1.6, w: 0.02, ht: 0.02, y: -1.0 },
        { z: 0.8, w: 0.27, ht: 0.27, y: -1.0 },
        { z: -1.2, w: 0.33, ht: 0.33, y: -1.0 },
        { z: -2.9, w: 0.26, ht: 0.26, y: -1.0 },
        { z: -3.6, w: 0.05, ht: 0.05, y: -1.0 },
      ].map((s) => ({ ...s })),
      40,
      28,
      { x: 3.45 * sgn },
    );
    const tp = new THREE.BoxGeometry(0.1, 0.42, 1.6);
    tp.translate(3.45 * sgn, -0.55, -0.9);
    g["tankPylon" + k] = withApos(tp);
  }
  g.finA = wingGeo(F4_FIN, { s0: 0, s1: 0.08 }, 3, 20);
  g.finB = wingGeo(F4_FIN, { s0: 0.08, s1: 0.75, c0: 0, c1: 0.76 }, 12, 20);
  g.rudder = wingGeo(F4_FIN, { s0: 0.08, s1: 0.75, c0: 0.76, c1: 1 }, 8, 8);
  g.finC = wingGeo(F4_FIN, { s0: 0.75, s1: 1 }, 5, 20);
  hinge.rudder = hingeOf(F4_FIN, 0.08, 0.75, 0.76);
  g.finCap = loft(
    [
      { z: -7.55, w: 0.02, ht: 0.02, y: 3.02 },
      { z: -7.85, w: 0.07, ht: 0.07, y: 3.02 },
      { z: -9.1, w: 0.06, ht: 0.06, y: 3.0 },
      { z: -9.25, w: 0.02, ht: 0.02, y: 3.0 },
    ],
    16,
    12,
  );
  for (const [i, n] of F4_NOZZLES.entries()) {
    const noz = new THREE.LatheGeometry(
      [[0.45, 0.85], [0.47, 0.3], [0.44, 0.0], [0.4, -0.04], [0.38, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)),
      48,
    );
    noz.rotateX(-Math.PI / 2);
    noz.translate(n.pos[0], n.pos[1], n.pos[2]);
    g["nozzle" + i] = withApos(noz);
  }
  const out = { g, hinge };
  f4Cache.set(detail, out);
  return out;
};

const f4Decals = (() => {
  let c: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null = null;
  return (g: Built) => {
    if (c) return c;
    const S = FIGHTER_SPEC.f4;
    const ins = usInsigniaTex();
    const code = textTex("tail" + S.tailCode, [S.tailCode], S.stencil, "bold 200px 'Arial Black', Arial, sans-serif");
    const serial = textTex("ser" + S.serial, S.serial.split("\n"), S.stencil, "bold 84px Arial, sans-serif");
    const usaf = textTex("usaf-t", ["U.S. AIR FORCE"], S.stencil, "bold 70px Arial, sans-serif", 1024, 128);
    const list: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    const add = (target: THREE.BufferGeometry, d: DecalDef) => list.push({ geo: makeDecal(target, d), mat: decalMat(d.tex, 0.7) });
    for (const sgn of [1, -1]) {
      const k = sgn > 0 ? "L" : "R";
      const rot: V3 = [0, (sgn * Math.PI) / 2, 0];
      add(g["intake" + k], { tex: ins, pos: [(F4_INTAKE_X + 0.3) * sgn, -0.05, 0.6], rot, size: [1.5, 0.75] });
      add(g.finB, { tex: code, pos: [0, 1.75, -6.6], rot, size: [1.5, 0.75], depth: 0.3 });
      add(g.finB, { tex: serial, pos: [0, 1.1, -6.3], rot, size: [0.9, 0.45], depth: 0.3 });
      add(g.fus, { tex: usaf, pos: [0.65 * sgn, 0.0, 6.4], rot, size: [1.3, 0.16] });
    }
    add(g.outerL, { tex: ins, pos: [4.6, 0.2, -2.9], rot: [-Math.PI / 2, 0, Math.PI / 2], size: [1.3, 0.65] });
    add(g.outerR, { tex: ins, pos: [-4.6, 0.0, -2.9], rot: [Math.PI / 2, 0, Math.PI / 2], size: [1.3, 0.65] });
    c = list;
    return c;
  };
})();

const F4_VAPOR_WINGS = [f4WingIn(1), f4WingIn(-1), f4WingOut(1), f4WingOut(-1)];
/** Wing-fold leading edges (dogtooth): the F-4 also sheds vortices here in hard pulls. */
export const F4_FOLDS: V3[] = [
  [3.86, -0.3, -1.5],
  [-3.86, -0.3, -1.5],
];
export const F4: React.FC<FighterProps & { gun?: boolean }> = ({ ab = 0, t = 0, controls = {}, navLights = false, pilots = true, fired = [], tanks = true, detail = "high", seed = 2, gun = true, vapor = 0, cone = 0, airflow = true, speed = 230, g: gLoad, shimmer = false }) => {
  const S = FIGHTER_SPEC.f4;
  const { g, hinge } = buildF4(detail);
  const camo = (seedK: number, panel: [number, number], cyl = false) =>
    skinMat({ mode: "camo", c0: S.camo.tan, c1: S.camo.green, c2: S.camo.dark, c3: S.camo.under, panel, seed: seedK, cyl, heatZ: -6.6, variation: 0.07, line: 0.005 });
  const M = useMemo(
    () => ({
      fus: camo(2.1, [0.7, 1.2], true),
      intake: camo(2.1, [0.6, 1.0]),
      wing: camo(2.1, [0.9, 1.1]),
      tail: camo(2.1, [0.7, 0.9]),
      radome: skinMat({ mode: "plain", c0: S.radome, rough: 0.55, panel: [9, 9] }),
      grey: skinMat({ mode: "plain", c0: S.camo.under, rough: 0.6, panel: [0.5, 0.8] }),
      nozzle: skinMat({ mode: "metal", c0: S.nozzle, c1: "#3A3430", panel: [0.14, 9], rough: 0.5, metal: 0.7 }),
      metal: new THREE.MeshStandardMaterial({ color: "#8E9192", roughness: 0.4, metalness: 0.8 }),
      glass: glassMat(),
      dark: darkMat("#0C0D0E", 0.95),
      tub: darkMat("#1D2022", 0.9),
      frame: new THREE.MeshStandardMaterial({ color: "#3E443A", roughness: 0.6, metalness: 0.2 }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [S.camo.tan, S.camo.green, S.camo.dark, S.camo.under],
  );
  const decals = useMemo(() => f4Decals(g), [g]);
  const frames = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    for (const z of [5.72, 4.05, 3.85, 2.18]) {
      const s = secAt(F4_CANOPY, z);
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts(s, 24, 0, 0.012)), 40, 0.032, 8, false));
    }
    return out;
  }, []);
  const roll = clamp(controls.roll ?? 0, -1, 1), pitch = clamp(controls.pitch ?? 0, -1, 1), yaw = clamp(controls.yaw ?? 0, -1, 1);
  const sh = { castShadow: true, receiveShadow: true };
  return (
    <group>
      <mesh geometry={g.fus} material={M.fus} {...sh} />
      <mesh geometry={g.radome} material={M.radome} />
      {gun ? <mesh geometry={g.gun} material={M.fus} {...sh} /> : null}
      {gun ? (
        <mesh position={[0, -0.6, 9.01]}>
          <circleGeometry args={[0.07, 16]} />
          <meshStandardMaterial color="#080808" />
        </mesh>
      ) : null}
      <mesh geometry={g.tub} material={M.tub} />
      <mesh geometry={g.canopy} material={M.glass} renderOrder={5} />
      {frames.map((f, i) => (
        <mesh key={i} geometry={f} material={M.frame} />
      ))}
      {pilots ? (
        <group>
          <Pilot pos={[0, 0.64, 4.55]} helmet={S.helmet} suit={S.suit} />
          <Pilot pos={[0, 0.7, 2.75]} helmet={S.helmet} suit={S.suit} />
        </group>
      ) : null}
      {(["L", "R"] as const).map((k) => {
        const sgn = k === "L" ? 1 : -1;
        const stabK = f4Stab(sgn);
        const pivot = wingPoint(stabK, 0, 0.4, 0);
        return (
          <group key={k}>
            <mesh geometry={g["intake" + k]} material={M.intake} {...sh} />
            <mesh geometry={g["mouth" + k]} material={M.dark} />
            <mesh geometry={g["splitter" + k]} material={M.intake} {...sh} />
            <mesh geometry={g["wingA" + k]} material={M.wing} {...sh} />
            <mesh geometry={g["wingB" + k]} material={M.wing} {...sh} />
            <Hinged geo={g["ail" + k]} mat={M.wing} a={hinge["ail" + k].a} b={hinge["ail" + k].b} te={(k === "L" ? -roll : roll) * 0.3} teDir={[0, 1, 0]} />
            <mesh geometry={g["outer" + k]} material={M.wing} {...sh} />
            <group position={[0, pivot.y, pivot.z]} rotation={[pitch * 0.25, 0, 0]}>
              <mesh geometry={g["stab" + k]} material={M.tail} position={[0, -pivot.y, -pivot.z]} {...sh} />
            </group>
            <mesh geometry={g["pylon" + k]} material={M.grey} castShadow />
            <mesh geometry={g["adapter" + k]} material={M.grey} castShadow />
            {[0.28, -0.28].map((dx) => (
              <mesh key={dx} geometry={g["rail" + k + dx]} material={M.grey} castShadow />
            ))}
            {tanks ? (
              <group>
                <mesh geometry={g["tank" + k]} material={M.grey} {...sh} />
                <mesh geometry={g["tankPylon" + k]} material={M.grey} castShadow />
              </group>
            ) : null}
          </group>
        );
      })}
      <mesh geometry={g.finA} material={M.tail} {...sh} />
      <mesh geometry={g.finB} material={M.tail} {...sh} />
      <mesh geometry={g.finC} material={M.tail} {...sh} />
      <mesh geometry={g.finCap} material={M.radome} />
      <Hinged geo={g.rudder} mat={M.tail} a={hinge.rudder.a} b={hinge.rudder.b} te={-yaw * 0.35} teDir={[1, 0, 0]} />
      {F4_NOZZLES.map((n, i) => (
        <group key={i}>
          <mesh geometry={g["nozzle" + i]} material={M.nozzle} />
          <mesh position={[n.pos[0], n.pos[1], n.pos[2] + 0.45]}>
            <circleGeometry args={[0.38, 32]} />
            <meshStandardMaterial color="#0B0B0C" side={THREE.DoubleSide} />
          </mesh>
          <group position={n.pos}>
            <Afterburner k={ab} r={n.r * 0.92} t={t} len={5.2} seed={seed + i * 3} light={i === 0 ? 1.4 : 0} />
          </group>
        </group>
      ))}
      {decals.map((d, i) => (
        <mesh key={i} geometry={d.geo} material={d.mat} renderOrder={2} />
      ))}
      {F4_STATIONS.map((st, i) =>
        fired.includes(i) ? null : (
          <group key={i} position={st.pos}>
            <MissileBody kind={st.kind} />
          </group>
        ),
      )}
      <WingVapor wings={F4_VAPOR_WINGS} k={vapor} t={t} seed={seed} />
      <VaporCone z={1.4} r0={1.35} r1={3.8} len={3.6} k={cone} t={t} />
      {airflow ? <TipStreaks tips={[...F4_TIPS, ...F4_FOLDS]} t={t} speed={speed} g={gLoad ?? vapor} extra={shimmer ? [[0.48, 0.5, 5.9], [-0.48, 0.5, 5.9]] : []} /> : null}
      <NavLight pos={[5.86, 0.08, -4.2]} color="#FF3A2A" on={navLights} />
      <NavLight pos={[-5.86, 0.08, -4.2]} color="#3AFF7A" on={navLights} />
      <NavLight pos={[0, 2.95, -9.2]} color="#FFFFFF" on={navLights} />
    </group>
  );
};

// =====================================================================================================================
// Trails: camera-facing ribbon (smoke, vortices, contrails), billboarding done in the vertex shader
// =====================================================================================================================
let noiseTexC: THREE.Texture | null = null;
const trailNoise = () => {
  if (noiseTexC) return noiseTexC;
  const N = 256, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  const r = rng(77);
  const lat = (n: number) => {
    const a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = r();
    return (x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const at = (i: number, j: number) => a[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
    };
  };
  const o = [lat(8), lat(16), lat(32), lat(64)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let s = 0, a = 0.5, nn = 0;
      o.forEach((f, k) => {
        const sc = [8, 16, 32, 64][k] / N;
        s += f(x * sc, y * sc) * a;
        nn += a;
        a *= 0.55;
      });
      const v = Math.max(0, Math.min(255, (s / nn) * 255));
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  noiseTexC = t;
  return t;
};
const ribbonVert = /* glsl */ `
attribute vec3 tdir; attribute float side; attribute float wid; attribute float alp; attribute vec3 col; attribute float uu;
varying float vA; varying vec3 vC; varying vec2 vUv; varying float vDist;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 t = normalize((modelViewMatrix * vec4(tdir, 0.0)).xyz + 1e-6);
  vec3 s = cross(t, normalize(mv.xyz));
  float sl = length(s);
  s = sl > 1e-4 ? s / sl : vec3(1.0, 0.0, 0.0);
  // when looking down the trail, widen a little so it never collapses to a hairline
  mv.xyz += s * side * wid * (1.0 + (1.0 - sl) * 0.6);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
  vA = alp; vC = col; vUv = vec2(uu, side * 0.5 + 0.5);
}`;
const ribbonFrag = /* glsl */ `
uniform sampler2D tex; uniform float additive, fogDensity, noiseK; uniform vec3 fogColor;
varying float vA; varying vec3 vC; varying vec2 vUv; varying float vDist;
void main(){
  float e = 1.0 - abs(vUv.y * 2.0 - 1.0);
  // far away the noise breaks the trail into dots: fade it to a smooth ribbon with distance
  float noiseK = noiseK * (1.0 - smoothstep(250.0, 900.0, vDist));
  float n = texture2D(tex, vec2(vUv.x, vUv.y * 0.35 + vUv.x * 0.13)).r;
  float n2 = texture2D(tex, vec2(vUv.x * 2.7 + 0.3, vUv.y * 0.8)).r;
  float edge = smoothstep(0.0, 0.75, e - (n2 - 0.5) * 0.5 * noiseK);
  float a = vA * edge * mix(1.0, smoothstep(0.2, 0.75, n) * 1.5, noiseK);
  // a trail passing right by the lens fades out (otherwise it reads as a thick beam: QA R6)
  a *= smoothstep(3.0, 14.0, vDist);
  if (a < 0.003) discard;
  vec3 c = vC * mix(1.0, 0.75 + n * 0.5, noiseK);
  float f = 1.0 - exp(-pow(vDist * fogDensity, 2.0));
  c = mix(c, fogColor, f * (1.0 - additive));
  a *= mix(1.0, 1.0 - f, additive);
  gl_FragColor = vec4(c * mix(1.0, a, additive), additive > 0.5 ? a : clamp(a, 0.0, 1.0));
}`;
export type RibbonPt = { p: THREE.Vector3; w: number; a: number; c: THREE.Color; u: number };
export const Ribbon: React.FC<{ pts: RibbonPt[]; max?: number; additive?: boolean; noise?: number; fog?: { color: string; density: number } }> = ({ pts, max = 256, additive = false, noise = 1, fog }) => {
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = max * 2;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("tdir", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("side", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("wid", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("alp", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("uu", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("col", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      vertexShader: ribbonVert,
      fragmentShader: ribbonFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { tex: { value: trailNoise() }, additive: { value: additive ? 1 : 0 }, fogDensity: { value: 0 }, fogColor: { value: new THREE.Color("#000") }, noiseK: { value: noise } },
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.layers.set(LAYER_FX);
    mesh.renderOrder = 6;
    return mesh;
  }, [max, additive, noise]);
  const g = obj.geometry;
  const A = g.attributes as Record<string, THREE.BufferAttribute>;
  const n = Math.min(max, pts.length);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const pa = pts[Math.max(0, i - 1)].p, pb = pts[Math.min(n - 1, i + 1)].p;
    const td = pb.clone().sub(pa);
    if (td.lengthSq() < 1e-10) td.set(0, 0, 1);
    for (const s of [0, 1]) {
      const k = i * 2 + s;
      A.position.setXYZ(k, p.p.x, p.p.y, p.p.z);
      A.tdir.setXYZ(k, td.x, td.y, td.z);
      A.side.setX(k, s ? 1 : -1);
      A.wid.setX(k, p.w);
      A.alp.setX(k, p.a);
      A.uu.setX(k, p.u);
      A.col.setXYZ(k, p.c.r, p.c.g, p.c.b);
    }
  }
  for (const key of Object.keys(A)) A[key].needsUpdate = true;
  g.setDrawRange(0, Math.max(0, n - 1) * 6);
  const mat = obj.material as THREE.ShaderMaterial;
  if (fog) {
    mat.uniforms.fogDensity.value = fog.density;
    (mat.uniforms.fogColor.value as THREE.Color).set(fog.color);
  }
  return <primitive object={obj} />;
};

/** Wingtip vortices / contrails: ribbons trailing from points on an aircraft flying `path`. strength(t) 0..1 (e.g. g-load). */
/** Always-on wingtip airflow streaks drawn in the AIRCRAFT frame (so every shot gets them without a path): thin soft
 *  ribbons straight aft of each tip, length ∝ airspeed, a faint baseline in all flight, stronger with g. In hard turns
 *  the world-space `Vortices` (curving with the flight path) add the long streams. Owner 3/12/2026: "always have wind streaks". */
export const TipStreaks: React.FC<{ tips: V3[]; t: number; speed?: number; g?: number; base?: number; extra?: V3[] }> = ({ tips, t, speed = 230, g = 0, base = 0.5, extra = [] }) => {
  const L = Math.max(4, speed * 0.06);
  const N = 18;
  const col = new THREE.Color(FIGHTER_SPEC.vortex);
  const k = clamp(base + (1 - base) * g * 0.9, 0, 1);
  const line = (p0: V3, len: number, w0: number, a0: number, j: number): RibbonPt[] =>
    Array.from({ length: N }).map((_, i) => {
      const u = i / (N - 1);
      return {
        p: new THREE.Vector3(p0[0] * (1 - 0.04 * u), p0[1] + 0.05 * u, p0[2] - len * u),
        w: w0 * (0.4 + 4 * Math.sqrt(u)),
        a: a0 * Math.pow(1 - u, 1.8) * sstep(0, 0.04, u),
        c: col,
        u: (t * speed - len * u) * 0.05 + j * 0.37, // texture flows aft at airspeed
      };
    });
  return (
    <group>
      {tips.map((tp, j) => (
        <Ribbon key={j} pts={line(tp, L * (0.7 + 0.8 * g), 0.03 + 0.03 * g, 0.55 * k, j)} max={N} noise={1} />
      ))}
      {extra.map((tp, j) => (
        <Ribbon key={"x" + j} pts={line(tp, L * 0.35, 0.02, 0.18 * k, j + 9)} max={N} noise={0.9} />
      ))}
    </group>
  );
};

/** Pose of an aircraft at time t (maneuvers.ts `Maneuver.pose`, or one built from a path with `poseFromPath`). */
export type PoseFn = (t: number) => { pos: THREE.Vector3; quat: THREE.Quaternion; vel?: THREE.Vector3 };
export const poseFromPath = (path: FlightPath, opts: { maxBank?: number; extraRoll?: (t: number) => number } = {}): PoseFn => (t) =>
  flightPose(path, t, { maxBank: opts.maxBank, extraRoll: opts.extraRoll?.(t) });

/** Wingtip vortex streams: long thin white ribbons from points on the airframe, only while pulling g
 *  (strength(t) 0..1, e.g. Maneuver.load). Pass `pose` (preferred) or `path` (+ maxBank/extraRoll). */
export const Vortices: React.FC<{
  path?: FlightPath;
  pose?: PoseFn;
  t: number;
  tips: V3[];
  strength: (t: number) => number;
  life?: number;
  width?: number;
  color?: string;
  alpha?: number;
  maxBank?: number;
  extraRoll?: (t: number) => number;
  spread?: number;
  samples?: number;
  /** floor intensity in flight (never drops to zero), default 0.35 */
  baseline?: number;
}> = ({ path, pose, t, tips, strength, life = 0.6, width = 0.1, color = FIGHTER_SPEC.vortex, alpha = 0.38, maxBank = 1.35, extraRoll, spread = 0.3, samples = 56, baseline = 0.35 }) => {
  // Physical look (QA 3, R6): the condensed core is thin and sharp at the tip, then corkscrews, widens, breaks up and
  // evaporates within ~0.3–0.6 s. In level flight only a short faint stub shows (baseline); under g the trail lengthens.
  const N = samples;
  const col = new THREE.Color(color);
  const at: PoseFn = pose ?? ((te) => flightPose(path!, te, { maxBank, extraRoll: extraRoll?.(te) }));
  const poses = Array.from({ length: N }).map((_, i) => {
    const age = ((N - 1 - i) / (N - 1)) * life;
    const te = t - age;
    return { age, te, ps: at(te), s: clamp(strength(te), 0, 1) };
  });
  const Xb = new THREE.Vector3(1, 0, 0), Yb = new THREE.Vector3(0, 1, 0);
  const ribbons = tips.map((tip, j) => {
    const spinDir = tip[0] >= 0 ? 1 : -1; // the two tips rotate in opposite senses
    return poses.map(({ age, te, ps, s }) => {
      const k = baseline + (1 - baseline) * s;
      // visible length: a short stub at baseline, the full life only under load
      const lifeEff = life * (0.18 + 0.82 * s);
      const fade = Math.pow(1 - sstep(0, 1, age / lifeEff), 1.6) * sstep(0, 0.02, age);
      // corkscrew around the trail axis, radius growing with age
      const ang = spinDir * (age * 14 + j * 1.3);
      const rad = 0.03 + 0.2 * Math.sqrt(age);
      const off = Xb.clone().multiplyScalar(Math.cos(ang) * rad).add(Yb.clone().multiplyScalar(Math.sin(ang) * rad));
      const p = v3(tip).add(off).applyQuaternion(ps.quat).add(ps.pos);
      const w = width * 0.3 + width * 3.5 * Math.sqrt(age / Math.max(lifeEff, 0.05)) + age * spread;
      return { p, w, a: alpha * k * fade, c: col, u: te * 3.2 + j * 0.37 } as RibbonPt;
    });
  });
  return (
    <group>
      {ribbons.map((pts, i) => (
        <Ribbon key={i} pts={pts} max={N} noise={0.75} />
      ))}
    </group>
  );
};

/** Engine exhaust trail behind the nozzles: faint heat haze / soot (the F-4's J79s left a dark smoke trail at
 *  military power; much less in reheat). k 0..1 overall strength. */
export const ExhaustTrail: React.FC<{ pose: PoseFn; t: number; nozzles: V3[]; k?: number; color?: string; life?: number; samples?: number }> = ({ pose, t, nozzles, k = 1, color = "#4A4642", life = 2.2, samples = 48 }) => {
  if (k <= 0.01) return null;
  const col = new THREE.Color(color);
  const poses = Array.from({ length: samples }).map((_, i) => {
    const age = ((samples - 1 - i) / (samples - 1)) * life;
    return { age, te: t - age, ps: pose(t - age) };
  });
  return (
    <group>
      {nozzles.map((nz, j) => (
        <Ribbon
          key={j}
          max={samples}
          noise={1}
          pts={poses.map(({ age, te, ps }) => ({
            p: v3(nz).add(new THREE.Vector3(0, 0, -1.5)).applyQuaternion(ps.quat).add(ps.pos).add(new THREE.Vector3(0, age * 0.6, 0)),
            w: 0.35 + age * 1.6,
            a: k * 0.32 * (1 - sstep(0.2, 1, age / life)) * sstep(0, 0.05, age),
            c: col,
            u: te * 2.3 + j * 0.37,
          }))}
        />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// Condensation: vapor sheet over the wing upper surface, puffs at the wing roots, vapor cone (dense humid air only)
const vaporVert = /* glsl */ `
attribute vec2 sc; varying vec2 vSC; varying float vDist;
void main(){ vSC = sc; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const vaporFrag = /* glsl */ `
uniform sampler2D tex; uniform float uK, uT; uniform vec3 uCol;
varying vec2 vSC;
void main(){
  float s = vSC.x, c = vSC.y;
  // a thin translucent sheet over the forward/middle upper surface: forms near the leading edge, thins aft, fine chordwise
  // striations that shimmer quickly (QA 3: not opaque blobs)
  float env = smoothstep(0.02, 0.12, c) * (1.0 - smoothstep(0.3, 0.7, c)) * smoothstep(0.02, 0.15, s) * (1.0 - smoothstep(0.55, 0.9, s));
  float str = texture2D(tex, vec2(s * 7.0, c * 0.25 - uT * 2.2)).r;      // streaks along the chord
  float fine = texture2D(tex, vec2(s * 14.0 + 0.3, c * 1.2 - uT * 6.5)).r; // fast shimmer
  float d = smoothstep(0.42, 0.78, str * 0.7 + fine * 0.45);
  float a = uK * env * d * 0.16;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uCol, a);
}`;
const vaporGeo = (pf: Planform, lift: number, ns = 16, nc = 14) => {
  const pos: number[] = [], sc: number[] = [], idx: number[] = [];
  const up = v3(pf.up).normalize();
  for (let i = 0; i <= ns; i++)
    for (let j = 0; j <= nc; j++) {
      const s = i / ns, c = j / nc;
      const p = wingPoint(pf, s, c, 1).addScaledVector(up, lift * (0.4 + Math.sin(Math.PI * c)));
      pos.push(p.x, p.y, p.z);
      sc.push(s, c);
    }
  for (let i = 0; i < ns; i++)
    for (let j = 0; j < nc; j++) {
      const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("sc", new THREE.Float32BufferAttribute(sc, 2));
  g.setIndex(idx);
  return g;
};
/** Vapor sheets on given wing planforms (aircraft frame). k 0..1 (≈ load above ~5 g in humid air). */
const WingVapor: React.FC<{ wings: Planform[]; k: number; t: number; color?: string; seed?: number }> = ({ wings, k, t, color = "#E8ECF2", seed = 0 }) => {
  const geos = useMemo(() => wings.flatMap((pf) => [vaporGeo(pf, 0.03), vaporGeo(pf, 0.08)]), [wings]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vaporVert,
        fragmentShader: vaporFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { tex: { value: trailNoise() }, uK: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) } },
      }),
    [color],
  );
  mat.uniforms.uK.value = k;
  mat.uniforms.uT.value = t + seed;
  if (k < 0.02) return null;
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} layers={LAYER_FX} renderOrder={7} />
      ))}
    </group>
  );
};
/** Short-lived condensation puffs at the wing roots / along the fuselage during hard pulls (aircraft frame). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const RootPuffs: React.FC<{ at: V3[]; k: number; t: number; len?: number }> = ({ at, k, t, len = 4 }) => {
  if (k < 0.05) return null;
  const items: Particle[] = [];
  const per = 7;
  at.forEach((a, j) => {
    for (let i = 0; i < per; i++) {
      const ph = (((t * 9 + i / per + j * 0.31) % 1) + 1) % 1; // each puff streams aft over ~0.11 s, then respawns
      const h = (Math.imul(Math.floor(t * 9 + i / per + j * 0.31) * 131 + i * 17 + j, 2654435761) >>> 0) / 4294967296;
      items.push({
        p: [a[0] * (1 + ph * 0.15), a[1] + ph * 0.12 + (h - 0.5) * 0.1, a[2] - ph * len],
        size: 0.25 + ph * 0.6,
        rot: h * 6,
        alpha: k * 0.25 * Math.sin(Math.PI * ph),
        variant: Math.floor(h * 4),
        col: new THREE.Color("#E6EAF0"),
      });
    }
  });
  return <SpriteCloud items={items} kind="smoke" max={at.length * per} selfLit />;
};
/** Vapor cone: a brief shock-collar of condensation around the fuselage in a very fast pass (transonic, humid). */
const coneVaporFrag = /* glsl */ `
uniform sampler2D tex; uniform float uK, uT; uniform vec3 uCol;
varying float vL; varying float vNV; varying vec3 vP;
void main(){
  float ang = atan(vP.y, vP.x);
  float n = texture2D(tex, vec2(ang * 0.5 + uT * 0.3, vL * 0.6 - uT * 3.0)).r;
  float a = uK * (1.0 - vNV * 0.6) * smoothstep(0.0, 0.25, vL) * (1.0 - smoothstep(0.55, 1.0, vL)) * smoothstep(0.3, 0.7, n);
  if (a < 0.004) discard;
  gl_FragColor = vec4(uCol, a);
}`;
const VaporCone: React.FC<{ z: number; r0: number; r1: number; len: number; k: number; t: number }> = ({ z, r0, r1, len, k, t }) => {
  const geo = useMemo(() => coneGeo(r0, r1, len), [r0, r1, len]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: plumeVert,
        fragmentShader: coneVaporFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { tex: { value: trailNoise() }, uK: { value: 0 }, uT: { value: 0 }, uLen: { value: len }, uCol: { value: new THREE.Color("#E9EDF2") } },
      }),
    [len],
  );
  mat.uniforms.uK.value = k;
  mat.uniforms.uT.value = t;
  if (k < 0.02) return null;
  return <mesh geometry={geo} material={mat} position={[0, 0, z]} layers={LAYER_FX} renderOrder={7} />;
};

// ---------------------------------------------------------------------------------------------------------------------
/** Speed cues around a moving camera: tiny cloud wisps / moisture streaks fixed in the air, drawn as motion-blurred
 *  streaks at the true relative velocity (camera velocity from `cam`), so a chase at 250+ m/s reads as fast.
 *  Deterministic: wisps live on a world grid hashed per cell, only cells near the camera are drawn. */
export const SpeedField: React.FC<{ cam: (t: number) => THREE.Vector3; t: number; cell?: number; radius?: number; density?: number; color?: string; alpha?: number; shutter?: number; puffs?: boolean }> = ({
  cam,
  t,
  cell = 45,
  radius = 220,
  density = 0.55,
  color = "#C9D2E0",
  alpha = 0.2,
  shutter = 1 / 90,
  puffs = false,
}) => {
  const c = cam(t);
  const v = c.clone().sub(cam(t - 1 / 60)).multiplyScalar(60);
  const R = Math.ceil(radius / cell);
  const ci = [Math.floor(c.x / cell), Math.floor(c.y / cell), Math.floor(c.z / cell)];
  const streaks: Streak[] = [];
  const wisps: Particle[] = [];
  const col = new THREE.Color(color);
  const hash = (x: number, y: number, z: number, k: number) => (Math.imul(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(k, 2654435761), 2246822519) >>> 0) / 4294967296;
  for (let i = -R; i <= R; i++)
    for (let j = -R; j <= R; j++)
      for (let k = -R; k <= R; k++) {
        const x = ci[0] + i, y = ci[1] + j, z = ci[2] + k;
        if (hash(x, y, z, 1) > density) continue;
        const p = new THREE.Vector3((x + hash(x, y, z, 2)) * cell, (y + hash(x, y, z, 3)) * cell, (z + hash(x, y, z, 4)) * cell);
        const d = p.distanceTo(c);
        if (d > radius || d < 3) continue;
        const fade = (1 - sstep(radius * 0.6, radius, d)) * sstep(3, 12, d);
        const tail = p.clone().addScaledVector(v, shutter); // the wisp smears along the camera's motion
        streaks.push({ a: tail.toArray() as V3, b: p.toArray() as V3, color: col, alpha: alpha * fade * (0.4 + hash(x, y, z, 9) * 0.9), width: 0.03 + hash(x, y, z, 10) * 0.05, minPx: 1 });
        if (puffs && hash(x, y, z, 5) < 0.18)
          wisps.push({ p: p.toArray() as V3, size: 6 + hash(x, y, z, 6) * 10, rot: hash(x, y, z, 7) * 6, alpha: 0.05 * fade, variant: Math.floor(hash(x, y, z, 8) * 4), col: col.clone() });
      }
  return (
    <group>
      <Streaks items={streaks} max={1200} />
      {wisps.length ? <SpriteCloud items={wisps} kind="smoke" max={240} selfLit /> : null}
    </group>
  );
};

// =====================================================================================================================
// Air-to-air missile: guidance simulation, motor, persistent drifting smoke trail, proximity burst
// =====================================================================================================================
export type MissileSim = { t0: number; dt: number; P: THREE.Vector3[]; V: THREE.Vector3[]; burst: number; burn: number; kind: MissileKind };
/**
 * Lead-pursuit missile flown at fixed steps from launch (deterministic). The aim point is the target plus `miss`
 * (world offset, metres): with a non-zero miss the warhead bursts beside the target (near miss, no hit drawn).
 */
export const simulateMissile = (o: {
  t0: number;
  pos: V3 | THREE.Vector3;
  vel: V3 | THREE.Vector3;
  target: FlightPath;
  kind?: MissileKind;
  miss?: V3;
  boost?: number;
  burn?: number;
  maxG?: number;
  tMax?: number;
  fuse?: number;
  drop?: number;
}): MissileSim => {
  const dt = 1 / 120;
  const kind = o.kind ?? "r3s";
  const burn = o.burn ?? 2.5, boost = o.boost ?? 190, maxG = o.maxG ?? 18, tMax = o.tMax ?? 9, fuse = o.fuse ?? 4;
  const p = o.pos instanceof THREE.Vector3 ? o.pos.clone() : v3(o.pos);
  const v = o.vel instanceof THREE.Vector3 ? o.vel.clone() : v3(o.vel);
  const miss = v3(o.miss ?? [0, 0, 0]);
  const P = [p.clone()], V = [v.clone()];
  let burst = o.t0 + tMax;
  const drop = o.drop ?? 0.25; // s of rail drop/ignition delay before guidance
  for (let k = 1; k * dt <= tMax; k++) {
    const tt = o.t0 + k * dt;
    const el = k * dt;
    const speed = v.length();
    const aim = o.target(tt).add(miss);
    const tgo = aim.distanceTo(p) / Math.max(150, speed - 150);
    const lead = o.target(tt + Math.min(3, tgo)).add(miss);
    const want = lead.sub(p).normalize();
    const dir = v.clone().normalize();
    if (el > drop) {
      const maxTurn = ((maxG * 9.81) / Math.max(speed, 50)) * dt;
      const ang = dir.angleTo(want);
      if (ang > 1e-6) {
        const axis = new THREE.Vector3().crossVectors(dir, want).normalize();
        dir.applyAxisAngle(axis, Math.min(ang, maxTurn));
      }
    }
    let sp = speed + (el < burn && el > 0.05 ? boost : 0) * dt - 0.00008 * speed * speed * dt;
    sp = Math.max(sp, 200);
    v.copy(dir.multiplyScalar(sp));
    if (el <= drop) v.y -= 9.81 * dt * 2;
    p.addScaledVector(v, dt);
    P.push(p.clone());
    V.push(v.clone());
    if (p.distanceTo(o.target(tt).add(miss)) < fuse && el > 0.8) {
      burst = tt;
      break;
    }
  }
  return { t0: o.t0, dt, P, V, burst, burn, kind };
};
const simAt = (s: MissileSim, t: number) => {
  const f = clamp((t - s.t0) / s.dt, 0, s.P.length - 1);
  const i = Math.min(s.P.length - 2, Math.floor(f)), u = f - i;
  return { p: s.P[i].clone().lerp(s.P[i + 1], u), v: s.V[i].clone().lerp(s.V[i + 1], u) };
};
export const missileAt = simAt;

/** The missile in flight + its smoke trail and burst. Draw it from launch on (hide the rail round with `fired`). */
export const AirMissile: React.FC<{ sim: MissileSim; t: number; wind?: V3; smoke?: string; life?: number; night?: boolean; fog?: { color: string; density: number } }> = ({
  sim,
  t,
  wind = [3, 0.4, 1.5],
  smoke = FIGHTER_SPEC.missileSmoke,
  life = 14,
  night = false,
  fog,
}) => {
  const W = v3(wind);
  const tEnd = Math.min(t, sim.burst);
  const el = t - sim.t0;
  if (el < 0) return null;
  const burning = el > 0.05 && tEnd - sim.t0 < sim.burn && t < sim.burst;
  // trail: emitted while the motor burns
  const step = 0.012;
  const pts: RibbonPt[] = [];
  const puffs: Particle[] = [];
  const smokeC = new THREE.Color(smoke);
  const hot = new THREE.Color("#FFB070").multiplyScalar(night ? 2.2 : 1.4);
  const r = rng(Math.floor(sim.t0 * 1000) + 5);
  const tStop = Math.min(tEnd, sim.t0 + sim.burn);
  const tBurnout = sim.t0 + sim.burn;
  let dist = 0;
  let prev: THREE.Vector3 | null = null;
  // the motor trail, then (after burnout) a faint thin residual trail so a side camera can still follow the missile
  for (let te = sim.t0 + 0.06; te <= tEnd; te += te < tStop ? step : step * 2) {
    const coast = te > tBurnout;
    const ck = coast ? 0.16 * Math.exp(-(te - tBurnout) * 0.8) + 0.05 : 1;
    const age = t - te;
    const { p } = simAt(sim, te);
    if (prev) dist += p.distanceTo(prev);
    prev = p.clone();
    const wob = new THREE.Vector3(Math.sin(te * 7.1) + Math.sin(te * 2.3), Math.sin(te * 5.3 + 1), Math.cos(te * 6.7)).multiplyScalar(0.35 * Math.sqrt(age));
    const q = p.clone().addScaledVector(W, age).add(wob);
    q.y += Math.min(age, 6) * 0.15; // warm smoke lifts a little
    const w = (0.25 + 1.7 * Math.sqrt(age) + age * 0.12) * (coast ? 0.45 : 1);
    const a = (1 - sstep(life * 0.35, life, age)) * 0.82 * sstep(0, 0.03, age + 0.01) * ck;
    const c = smokeC.clone().lerp(hot, clamp(1 - age / 0.05, 0, 1) * (burning ? 1 : 0)); // only the first few metres glow
    pts.push({ p: q, w, a, c, u: dist * 0.06 });
  }
  // puffs to break the outline (and to read when the trail is seen end-on)
  for (let te = sim.t0 + 0.1; te <= tStop; te += 0.07) {
    const age = t - te;
    const { p } = simAt(sim, te);
    const j = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.8 + Math.sqrt(age) * 1.2);
    puffs.push({
      p: [p.x + W.x * age + j.x, p.y + W.y * age + j.y + Math.min(age, 6) * 0.15, p.z + W.z * age + j.z],
      size: 0.8 + 2.4 * Math.sqrt(age),
      rot: r() * 6 + age * 0.1,
      alpha: (1 - sstep(life * 0.3, life, age)) * 0.5,
      variant: Math.floor(r() * 4),
      col: smokeC.clone().multiplyScalar(0.95 + r() * 0.15),
    });
  }
  const flying = t < sim.burst;
  const cur = simAt(sim, Math.min(t, sim.burst));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), cur.v.clone().normalize());
  const flick = 0.85 + 0.15 * Math.sin(t * 90) * Math.sin(t * 37 + 1);
  const bt = t - sim.burst;
  // after burnout: the body stays readable as a small lit point (cooling motor case, moonlit skin)
  const coastK = flying && !burning && el > sim.burn ? Math.max(0.35, Math.exp(-(el - sim.burn) * 0.6)) : 0;
  const bodyGlow: Glow[] = coastK > 0 ? [{ p: cur.p.toArray() as V3, size: 0.3, color: new THREE.Color("#FFD2A8"), intensity: 3 * coastK, minPx: 7, core: 0.5 }] : [];
  return (
    <group>
      {bodyGlow.length ? <Glows items={bodyGlow} max={1} /> : null}
      {pts.length > 1 ? <Ribbon pts={pts} max={260} fog={fog} /> : null}
      {puffs.length ? <SpriteCloud items={puffs} kind="smoke" max={64} /> : null}
      {flying ? (
        <group position={cur.p} quaternion={q}>
          <MissileBody kind={sim.kind} />
          {burning ? (
            <group position={[0, 0, -MISSILE_DIM[sim.kind].L / 2]}>
              <Afterburner k={0.9 * flick} r={0.075} t={t} len={1.4} light={0} />
              <pointLight color="#FFB070" intensity={night ? 400 : 140} distance={60} decay={2} position={[0, 0, -0.6]} />
            </group>
          ) : null}
        </group>
      ) : null}
      {burning && flying ? (
        <SpriteCloud
          items={[
            { p: cur.p.clone().addScaledVector(cur.v.clone().normalize(), -MISSILE_DIM[sim.kind].L / 2 - 0.5).toArray() as V3, size: 2.2 * flick, rot: t * 3, alpha: 0.9, variant: 1, col: new THREE.Color("#FFD9A0").multiplyScalar(4) },
          ]}
          kind="fire"
          max={1}
        />
      ) : null}
      {bt >= 0 ? (
        <group>
          <FlakBurst at={simAt(sim, sim.burst).p.toArray() as V3} t={bt} size={2.2} seed={7} color={night ? "#2A2622" : "#6A645C"} life={life} wind={wind} />
          {bt < 0.4 ? (
            <group>
              <pointLight position={simAt(sim, sim.burst).p} color="#FFC890" intensity={8000 * Math.exp(-bt * 12)} distance={200} decay={2} />
              <BurstSparks at={simAt(sim, sim.burst).p} t={bt} />
            </group>
          ) : null}
        </group>
      ) : null}
    </group>
  );
};
/** Hot fragments flung out by the warhead (short streaks). */
const BurstSparks: React.FC<{ at: THREE.Vector3; t: number }> = ({ at, t }) => {
  const dirs = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 26 }).map(() => {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      return { d: new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), s: 120 + r() * 200 };
    });
  }, []);
  const items: Particle[] = dirs.map((d, i) => ({
    p: at.clone().addScaledVector(d.d, d.s * t).toArray() as V3,
    size: 0.6,
    rot: i,
    alpha: Math.max(0, 1 - t / 0.4),
    variant: i % 4,
    col: new THREE.Color("#FFD8A0").multiplyScalar(5),
  }));
  return <SpriteCloud items={items} kind="fire" max={26} />;
};

// =====================================================================================================================
// Cannon burst: muzzle flash, gun smoke, tracer stream (rounds keep the shooter's velocity + muzzle velocity)
// =====================================================================================================================
export type Muzzle = (t: number) => { pos: THREE.Vector3; dir: THREE.Vector3; vel: THREE.Vector3 };
/** Muzzle of a gun fixed on an aircraft flying `path` (station in aircraft frame). */
export const muzzleOn = (path: FlightPath, gun: { pos: V3; dir: V3 }, opts: { maxBank?: number; extraRoll?: (t: number) => number } = {}): Muzzle => (t) => {
  const p = flightPose(path, t, { maxBank: opts.maxBank, extraRoll: opts.extraRoll?.(t) });
  return { pos: v3(gun.pos).applyQuaternion(p.quat).add(p.pos), dir: v3(gun.dir).normalize().applyQuaternion(p.quat), vel: p.vel };
};
/** Cannon tracers: each tracer round is a long thin streak (white-hot core + soft coloured glow, Streaks from sky.tsx,
 *  never thinner than ~1 px so distant rounds stay visible). Rounds keep the shooter's velocity + muzzle velocity. */
/** Muzzle of a gun fixed on an aircraft given by a pose function (e.g. Maneuver.pose). */
export const muzzleOnPose = (pose: PoseFn, gun: { pos: V3; dir: V3 }): Muzzle => (t) => {
  const p = pose(t);
  const vel = p.vel ?? pose(t + 0.01).pos.clone().sub(pose(t - 0.01).pos).multiplyScalar(50);
  return { pos: v3(gun.pos).applyQuaternion(p.quat).add(p.pos), dir: v3(gun.dir).normalize().applyQuaternion(p.quat), vel };
};
/** `glowW` glow width × core width (default 5), `core` core brightness (default 4.5), `segs` > 1 splits each tracer into
 *  segments that fade toward the tail (soft streak instead of a hard capsule), `nearFade` [m]: rounds closer than this to the
 *  camera (`camAt`, the shot's camera position at time t) fade out (long-lens shots from beside the guns: near rounds otherwise fill the frame as white bricks, QA b02-p2 #10). */
export const GunBurst: React.FC<{ muzzle: Muzzle; t: number; t0: number; t1: number; color: string; rate?: number; mv?: number; life?: number; streak?: number; width?: number; seed?: number; smoke?: boolean; glowW?: number; core?: number; segs?: number; nearFade?: number; camAt?: (t: number) => THREE.Vector3 }> = ({
  muzzle,
  t,
  t0,
  t1,
  color,
  rate = 14,
  mv = 715,
  life = 2.4,
  streak = 26,
  width = 0.035,
  seed = 3,
  smoke: smokeOn = true,
  glowW = 5,
  core = 4.5,
  segs = 1,
  nearFade = 0,
  camAt,
}) => {
  const camNow = camAt ? camAt(t) : null;
  const jit = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 400 }).map(() => [r() - 0.5, r() - 0.5]);
  }, [seed]);
  const G = 9.81;
  const glowC = new THREE.Color(color).multiplyScalar(2.2);
  const coreC = new THREE.Color(color).lerp(new THREE.Color("#FFFFFF"), 0.65).multiplyScalar(core);
  const streaks: Streak[] = [];
  const at = (m: ReturnType<Muzzle>, d: THREE.Vector3, age: number) => {
    const p = m.pos.clone().addScaledVector(m.vel, age).addScaledVector(d, (mv * (1 - Math.exp(-age * 0.25))) / 0.25);
    p.y -= 0.5 * G * age * age;
    return p;
  };
  for (let i = 0; ; i++) {
    const tf = t0 + i / rate;
    if (tf > Math.min(t, t1) || streaks.length >= 240 * Math.max(1, segs)) break;
    const age = t - tf;
    if (age > life) continue;
    const m = muzzle(tf);
    const disp = 0.004; // dispersion (rad)
    const d = m.dir.clone();
    const ax = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
    const ay = new THREE.Vector3().crossVectors(ax, d).normalize();
    const jj = jit[i % jit.length];
    d.addScaledVector(ax, jj[0] * disp).addScaledVector(ay, jj[1] * disp).normalize();
    const head = at(m, d, age);
    // tail = where the round was a short moment ago (streak length follows the real speed), clipped at the muzzle
    const back = Math.min(age, streak / (mv + m.vel.length()));
    const tail = at(m, d, age - back);
    let k = (1 - sstep(life * 0.7, life, age)) * sstep(0, 0.015, age);
    if (nearFade > 0 && camNow) k *= sstep(nearFade * 0.5, nearFade, head.distanceTo(camNow));
    if (k < 0.02) continue;
    if (segs <= 1) {
      streaks.push({ a: tail.toArray() as V3, b: head.toArray() as V3, color: glowC, alpha: 0.45 * k, width: width * glowW, minPx: 3 });
      streaks.push({ a: tail.toArray() as V3, b: head.toArray() as V3, color: coreC, alpha: k, width, minPx: 1.1 });
    } else {
      // head bright, tail fading to nothing: a soft streak with no hard end
      for (let s = 0; s < segs; s++) {
        const u0 = s / segs, u1 = (s + 1) / segs;
        const pa = tail.clone().lerp(head, u0), pb = tail.clone().lerp(head, u1);
        const ks = k * Math.pow(u1, 1.6);
        streaks.push({ a: pa.toArray() as V3, b: pb.toArray() as V3, color: glowC, alpha: 0.45 * ks, width: width * glowW, minPx: 2 });
        streaks.push({ a: pa.toArray() as V3, b: pb.toArray() as V3, color: coreC, alpha: ks, width, minPx: 1 });
      }
    }
  }
  // flash + smoke at the muzzle while firing
  const firing = t >= t0 && t <= t1;
  const fl: Particle[] = [];
  const smoke: Particle[] = [];
  const now = muzzle(clamp(t, t0, t1));
  if (firing) {
    const f = Math.floor(t * 30 * 2.3);
    const hk = ((Math.imul(f + seed, 2654435761) >>> 0) % 1000) / 1000;
    for (let k = 0; k < 3; k++)
      fl.push({
        p: now.pos.clone().addScaledVector(now.dir, 0.25 + k * 0.45).toArray() as V3,
        size: (0.9 - k * 0.22) * (0.7 + hk * 0.6),
        rot: hk * 6 + k,
        alpha: 0.95,
        variant: (f + k) % 4,
        col: new THREE.Color("#FFD9A0").multiplyScalar(5),
      });
  }
  for (let te = t0; smokeOn && te <= Math.min(t, t1); te += 0.06) {
    const age = t - te;
    if (age > 1.8) continue;
    const m = muzzle(te);
    smoke.push({
      p: m.pos.clone().addScaledVector(m.dir, 0.6).toArray() as V3,
      size: 0.6 + age * 2.2,
      rot: te * 13,
      alpha: (1 - age / 1.8) * 0.35,
      variant: Math.floor(te * 77) % 4,
      col: new THREE.Color("#8E8A82"),
    });
  }
  return (
    <group>
      {streaks.length ? <Streaks items={streaks} max={240 * Math.max(1, segs)} /> : null}
      {fl.length ? <SpriteCloud items={fl} kind="fire" max={3} /> : null}
      {smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={40} /> : null}
      {firing ? <pointLight position={now.pos} color="#FFC890" intensity={250} distance={30} decay={2} /> : null}
    </group>
  );
};

// =====================================================================================================================
// Placement helper
// =====================================================================================================================
/** Put an aircraft on a flight path at time t (pose from flight.ts). */
export const OnPath: React.FC<{ path: FlightPath; t: number; maxBank?: number; extraRoll?: (t: number) => number; children: React.ReactNode }> = ({ path, t, maxBank, extraRoll, children }) => {
  const p = flightPose(path, t, { maxBank, extraRoll: extraRoll?.(t) });
  return (
    <group position={p.pos} quaternion={p.quat}>
      {children}
    </group>
  );
};
/** Debug: part groups to hide (lab shot suffix ":hide=a,b"). */
export const FTR_HIDE = new Set<string>();

/** Shared airframe kit (lofts, NACA wings, skin shader, decals, pilots, afterburner) for other aircraft (air/support.tsx). */
export const AIRKIT = { loft, secAt, secPoint, arcPts, wingGeo, wingPoint, hingeOf, withApos, skinMat, glassMat, darkMat, canvasTex, textTex, usInsigniaTex, makeDecal, decalMat, Pilot, Hinged, NavLight, coneGeo, plumeVert, trailNoise };
export type { DecalDef };
