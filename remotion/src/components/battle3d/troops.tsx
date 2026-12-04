// Generic, faceless soldiers and porters built on the CC0 Quaternius "Universal Animation Library" mannequin
// (see assets.csv). Uniform colours are applied in code; helmets / hats / packs are hung on the bones here.
// Never a real person: no faces, no names, no insignia.
import React, { useCallback } from "react";
import * as THREE from "three";
import { buildWeapon, weaponAnchor, WeaponKind } from "./weapons";
import { Model } from "./assets";
import { upgradeFace, setEyesShut } from "./faces";
import { V3 } from "./Stage";
import { rng, shade, lizardTex } from "./tex";

export const MANNEQUIN = "battle3d/models/char_ual_mannequin.glb";
/** continuous-skin body on the same skeleton (Quaternius Universal Base Characters, CC0); null = use the mannequin */
export const BASE_BODY: string | null = "battle3d/models/char_base_male.glb";

export type Side = "french" | "pavn" | "porter";
const SKIN = ["#A77E5C", "#9A7352", "#B38966", "#8E6849"];

const mat = (c: string, rough = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });

/** Hang an object on a bone so that, in the bind pose, it sits at `offset` (world metres) from the bone, upright. */
export const hang = (root: THREE.Object3D, boneName: string, obj: THREE.Object3D, offset: V3) => {
  root.updateMatrixWorld(true);
  const bone = root.getObjectByName(boneName);
  if (!bone) return;
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  bone.matrixWorld.decompose(wp, wq, ws);
  const holder = new THREE.Group();
  holder.quaternion.copy(wq).invert();
  holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
  holder.position.copy(new THREE.Vector3(...offset).applyQuaternion(wq.clone().invert()).divide(ws));
  holder.add(obj);
  bone.add(holder);
};

/** (3/12/2026, Part 3 QA: sage flight suits went white, black gloves went skin-tone under hemi 3–4 x lift 1.4) a matte
 *  material that keeps its own hue under strong light: the lit colour is pulled towards the albedo's hue at the same
 *  luminance (a blue sky fill or warm panel glow no longer re-tints it), and the light it reflects is rolled off softly
 *  once it passes ~1.5x a normal key (at most ~3x its albedo), so dark cloth and leather never wash out to white or tan.
 *  Scene-linear, before the Stage grade; under normal light (up to ~1.5x) nothing changes. */
export const HUE_HOLD_GLSL = `{
  vec3 hhW = vec3(0.2126, 0.7152, 0.0722);
  float hhA = max(dot(diffuseColor.rgb, hhW), 1e-4);
  float hhL = dot(outgoingLight, hhW);
  outgoingLight = max(mix(outgoingLight, diffuseColor.rgb * (hhL / hhA), 0.7), 0.0);
  float hhX = hhL / (hhA * 2.5);
  float hhY = hhX < 0.5 ? hhX : 0.5 + 0.5 * (1.0 - exp(-(hhX - 0.5) / 0.5));
  outgoingLight *= hhY / max(hhX, 1e-5);
}
#include <opaque_fragment>`;
/** (3/12/2026, suit QA r4) cloth creases + painted pockets, from the bind-pose position vBpos and weights vFold (see
 *  Garment.folds / Garment.pockets). clothH() = height (m) of the cloth relief; clothTone() = colour multiplier. */
const CLOTH_FOLD_GLSL = `
uniform vec4 pkR[4];
uniform vec4 pkZ[4];
uniform int pkN;
uniform vec3 pkZipC;
varying vec3 vBpos;
varying vec4 vFold;
float cfCrease(float u, float lam) { return abs(sin(3.14159265 * u / lam)); } // 0 in the sharp valley, 1 on the round ridge
float cfSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// cloth relief (m) and how deep in a crease we are (0..1), plus pocket paint (tone multiplier, zip mask)
void clothRelief(out float H, out float crease, out float tone, out float zip) {
  vec3 p = vBpos;
  float wob = sin(p.x * 47.0 + p.z * 31.0) * 0.5 + sin(p.x * 83.0 - p.y * 13.0) * 0.3;
  H = 0.0; crease = 0.0; tone = 1.0; zip = 0.0;
  // concertina: a few soft horizontal rings, wavy and of uneven strength (back of the knee, above the boots)
  if (vFold.x > 0.01) {
    float u = p.y + 0.01 * wob + 0.006 * sin(p.x * 90.0);
    float c = cfCrease(u, 0.042);
    float a = vFold.x * clamp(0.35 + 0.65 * sin(p.x * 23.0 + floor(u / 0.042) * 2.1), 0.0, 1.0);
    H += a * 0.003 * c; crease = max(crease, a * (1.0 - c));
  }
  // seat: two or three loose sag folds hanging under the seat, curving down to the crotch
  if (vFold.y > 0.01) {
    float u = p.y - 3.2 * p.x * p.x + 0.008 * wob;
    float c = cfCrease(u, 0.065);
    float a = vFold.y * clamp(0.3 + 0.7 * sin(p.x * 17.0 + floor(u / 0.065) * 1.7 + 0.8), 0.0, 1.0);
    H += a * 0.0045 * c; crease = max(crease, a * (1.0 - c));
  }
  // crotch / inner thigh: V folds pulling down from the crotch
  if (vFold.z > 0.01) {
    float u = p.y - 0.9 * abs(p.x) + 0.006 * wob;
    float c = cfCrease(u, 0.055);
    float a = vFold.z * clamp(0.3 + 0.7 * sin(p.y * 41.0 + 1.3), 0.0, 1.0);
    H += a * 0.004 * c; crease = max(crease, a * (1.0 - c));
  }
  if (vFold.w > 0.2) {
    for (int i = 0; i < 4; i++) {
      if (i >= pkN) break;
      vec4 r = pkR[i];
      if (sign(p.x) != sign(r.x)) continue;
      vec2 d = abs(p.xy - r.xy) - 0.5 * r.zw; // signed box distance
      float sd = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      if (sd > 0.01) continue;
      float g = smoothstep(0.2, 0.5, vFold.w);
      float inside = 1.0 - smoothstep(-0.0015, 0.0015, sd);
      float edge = 1.0 - smoothstep(0.0012, 0.0035, abs(sd + 0.004)); // stitch line 4 mm inside the edge
      H += g * (0.0025 * inside * smoothstep(0.0, -0.01, sd) - 0.0012 * edge);
      tone *= 1.0 - g * (0.07 * inside + 0.3 * edge);
      float zd = cfSeg(p.xy, pkZ[i].xy, pkZ[i].zw);
      float zt = 1.0 - smoothstep(0.0028, 0.0045, zd);
      float pull = 1.0 - smoothstep(0.004, 0.006, length(p.xy - pkZ[i].xy - vec2(0.0, -0.008)));
      zip = max(zip, g * max(zt, pull));
      H += g * 0.0012 * max(zt, pull);
    }
  }
  float cr = crease * crease;
  tone *= 1.0 - 0.16 * cr;
}
`;
const CLOTH_FOLD_COLOR = `
{ float cH, cC, cT, cZ; clothRelief(cH, cC, cT, cZ); diffuseColor.rgb = mix(diffuseColor.rgb * cT, pkZipC, cZ); }`;
const CLOTH_FOLD_NORMAL = `
{
  float cH, cC, cT, cZ; clothRelief(cH, cC, cT, cZ);
  vec3 cpx = dFdx(-vViewPosition), cpy = dFdy(-vViewPosition);
  vec3 cR1 = cross(cpy, normal), cR2 = cross(normal, cpx);
  float cDet = dot(cpx, cR1) * faceDirection;
  vec3 cGrad = sign(cDet) * (dFdx(cH) * cR1 + dFdy(cH) * cR2);
  // fade the relief where a crease is under ~2 px (no shimmer in wide shots)
  float cPix = length(cpx) + length(cpy);
  float cK = 1.0 - smoothstep(0.006, 0.02, cPix);
  normal = normalize(abs(cDet) * normal - cGrad * cK);
}`;
/** make a standard material hold its hue under strong light (see HUE_HOLD_GLSL); chains any existing onBeforeCompile */
export const holdHue = <M extends THREE.Material>(m: M): M => {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", HUE_HOLD_GLSL);
  };
  m.customProgramCacheKey = () => key() + "|hold";
  return m;
};

// ---------- uniforms: rigid cloth pieces fitted bone-to-bone in the bind pose, so they follow every animation ----------
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const cm = (c: string, rough = 0.95) => {
  const k = c + rough;
  if (!matCache.has(k)) matCache.set(k, mat(c, rough));
  return matCache.get(k)!;
};
export const wpos = (root: THREE.Object3D, name: string) => {
  const b = root.getObjectByName(name);
  return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld) : null;
};
/** parent `obj` (built in world metres, bind pose) to a bone without moving it */
export const attachWorld = (root: THREE.Object3D, boneName: string, obj: THREE.Object3D) => {
  const bone = root.getObjectByName(boneName);
  if (!bone) return;
  obj.updateMatrix();
  const m = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(obj.matrix);
  const holder = new THREE.Group();
  m.decompose(holder.position, holder.quaternion, holder.scale);
  holder.add(obj);
  obj.position.set(0, 0, 0);
  obj.quaternion.identity();
  obj.scale.set(1, 1, 1);
  bone.add(holder);
};
type Seg = { bone: string; to: string; r: number; color: string; from?: number; till?: number; sx?: number; sz?: number; rough?: number; camo?: boolean };
let camoMat: THREE.MeshStandardMaterial | null = null;
const camoMaterial = () => {
  if (!camoMat) {
    const t = lizardTex().clone();
    t.needsUpdate = true;
    t.repeat.set(1.6, 1.6);
    t.rotation = Math.PI / 2;
    camoMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }
  return camoMat;
};
/** capsule (or flattened capsule) along bone -> child, between fractions from..till of the segment */
const segment = (root: THREE.Object3D, s: Seg) => {
  const a = wpos(root, s.bone), b = wpos(root, s.to);
  if (!a || !b) return;
  const dir = b.clone().sub(a);
  const p0 = a.clone().addScaledVector(dir, s.from ?? 0), p1 = a.clone().addScaledVector(dir, s.till ?? 1);
  const len = Math.max(0.01, p0.distanceTo(p1));
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(s.r, len, 6, 14), s.camo ? camoMaterial() : cm(s.color, s.rough));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.scale.set(s.sx ?? 1, 1, s.sz ?? 1);
  // orient: capsule axis = segment; keep its local x roughly along world x (sideways), z = front
  const up = p1.clone().sub(p0).normalize();
  const side = new THREE.Vector3(1, 0, 0).sub(up.clone().multiplyScalar(up.x)).normalize();
  const front = new THREE.Vector3().crossVectors(side, up).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, front));
  g.position.copy(p0).add(p1).multiplyScalar(0.5);
  g.add(mesh);
  attachWorld(root, s.bone, g);
};
export const piece = (root: THREE.Object3D, bone: string, geo: THREE.BufferGeometry, color: string, at: THREE.Vector3, rot: [number, number, number] = [0, 0, 0], rough = 0.95) => {
  const m = new THREE.Mesh(geo, cm(color, rough));
  m.castShadow = true;
  m.position.copy(at);
  m.rotation.set(...rot);
  attachWorld(root, bone, m);
};

const UNIFORM: Record<Side, { jacket: string; trousers: string; boots: string; belt: string; sleeve: number; trouserTill: number; boot: "boot" | "sandal" }> = {
  french: { jacket: "#56593F", trousers: "#4F5239", boots: "#2B241C", belt: "#3A3224", sleeve: 0.92, trouserTill: 0.92, boot: "boot" },
  pavn: { jacket: "#8A8658", trousers: "#5E5B3C", boots: "#1C1B19", belt: "#4A3F2C", sleeve: 0.9, trouserTill: 0.97, boot: "sandal" },
  porter: { jacket: "#5E4330", trousers: "#1F1D1B", boots: "#25221E", belt: "#5A4A32", sleeve: 0.5, trouserTill: 0.55, boot: "sandal" },
};

/**
 * The free base body is a "superhero" build. Bring it to an ordinary build in the bind pose (the skeleton is untouched, so
 * every clip still fits): thinner chest and back, narrower deltoids, slimmer upper arms and neck.
 * Each vertex moves towards its bones' axis, weighted by its skin weights.
 */
const SLIM: Record<string, { to: string; k: number; kz?: number }> = {
  spine_01: { to: "spine_02", k: 0.93, kz: 0.92 },
  spine_02: { to: "spine_03", k: 0.82, kz: 0.78 },
  spine_03: { to: "neck_01", k: 0.8, kz: 0.72 },
  clavicle_l: { to: "upperarm_l", k: 0.72 },
  clavicle_r: { to: "upperarm_r", k: 0.72 },
  upperarm_l: { to: "lowerarm_l", k: 0.76 },
  upperarm_r: { to: "lowerarm_r", k: 0.76 },
  lowerarm_l: { to: "hand_l", k: 0.86 },
  lowerarm_r: { to: "hand_r", k: 0.86 },
  neck_01: { to: "Head", k: 0.88 },
  thigh_l: { to: "calf_l", k: 0.94 },
  thigh_r: { to: "calf_r", k: 0.94 },
};
const slimBody = (root: THREE.Object3D, sm: THREE.SkinnedMesh, g: THREE.BufferGeometry, extra = 1) => {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(sm.matrixWorld).invert();
  const local = (name: string) => {
    const b = root.getObjectByName(name);
    return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv) : null;
  };
  const axes = new Map<number, { a: THREE.Vector3; d: THREE.Vector3; k: number; kz: number }>();
  sm.skeleton.bones.forEach((b, idx) => {
    const S = SLIM[b.name];
    if (!S) return;
    const a = local(b.name), c = local(S.to);
    if (!a || !c) return;
    axes.set(idx, { a, d: c.clone().sub(a).normalize(), k: S.k * extra, kz: (S.kz ?? S.k) * extra });
  });
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const p = new THREE.Vector3(), out = new THREE.Vector3(), off = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    out.copy(p);
    for (let q = 0; q < 4; q++) {
      const w = sw.getComponent(i, q);
      const ax = axes.get(si.getComponent(i, q));
      if (!ax || w <= 0) continue;
      // offset from the bone axis, shrunk (front-back shrunk more on the torso: pectorals and back)
      off.copy(p).sub(ax.a);
      off.addScaledVector(ax.d, -off.dot(ax.d));
      const dz = off.z * (1 - ax.kz), dxy = new THREE.Vector3(off.x, off.y, 0).multiplyScalar(1 - ax.k);
      out.x -= w * dxy.x;
      out.y -= w * dxy.y;
      out.z -= w * dz;
    }
    pos.setXYZ(i, out.x, out.y, out.z);
  }
  pos.needsUpdate = true;
};

/** (3/12/2026) Taubin λ/μ smoothing of the cloth vertices (weight from `clothW`, 0 = skin, left alone); vertices split
 *  at UV seams are welded by position so no cracks open. Bind-pose geometry only: skinning is unchanged. */
const clothSmooth = (sm: THREE.SkinnedMesh, g: THREE.BufferGeometry, passes: number, clothW: (i: number, p: THREE.Vector3) => number) => {
  const pos = g.attributes.position;
  const n = pos.count;
  const key = new Map<string, number>(), weld = new Int32Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    const k = `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`;
    if (!key.has(k)) key.set(k, i);
    weld[i] = key.get(k)!;
  }
  const nb: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  const idx = g.index;
  const tri = idx ? idx.count : n;
  for (let t = 0; t < tri; t += 3) {
    const a = weld[idx ? idx.getX(t) : t], b = weld[idx ? idx.getX(t + 1) : t + 1], c = weld[idx ? idx.getX(t + 2) : t + 2];
    nb[a].add(b).add(c);
    nb[b].add(a).add(c);
    nb[c].add(a).add(b);
  }
  const wv = new Float32Array(n);
  for (let i = 0; i < n; i++) if (weld[i] === i) wv[i] = Math.min(1, clothW(i, v.fromBufferAttribute(pos, i).applyMatrix4(sm.matrixWorld)));
  const P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) P.set([pos.getX(i), pos.getY(i), pos.getZ(i)], i * 3);
  const step = (lam: number) => {
    const Q = P.slice();
    for (let i = 0; i < n; i++) {
      if (weld[i] !== i || wv[i] <= 0 || nb[i].size < 3) continue;
      let x = 0, y = 0, z = 0;
      for (const j of nb[i]) {
        x += P[j * 3];
        y += P[j * 3 + 1];
        z += P[j * 3 + 2];
      }
      const m = nb[i].size, k = lam * wv[i];
      Q[i * 3] += k * (x / m - P[i * 3]);
      Q[i * 3 + 1] += k * (y / m - P[i * 3 + 1]);
      Q[i * 3 + 2] += k * (z / m - P[i * 3 + 2]);
    }
    P.set(Q);
  };
  for (let p = 0; p < passes; p++) {
    step(0.5);
    step(-0.53);
  }
  for (let i = 0; i < n; i++) {
    const r = weld[i];
    pos.setXYZ(i, P[r * 3], P[r * 3 + 1], P[r * 3 + 2]);
  }
  pos.needsUpdate = true;
  // new normals on the cloth only (averaged over welded seam copies); skin keeps the model's own normals
  const old = g.attributes.normal.clone();
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  const acc = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = weld[i];
    acc[r * 3] += nr.getX(i);
    acc[r * 3 + 1] += nr.getY(i);
    acc[r * 3 + 2] += nr.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const r = weld[i];
    if (wv[r] <= 0) nr.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i));
    else {
      v.set(acc[r * 3], acc[r * 3 + 1], acc[r * 3 + 2]).normalize();
      nr.setXYZ(i, v.x, v.y, v.z);
    }
  }
  nr.needsUpdate = true;
};

/** Simple, generic face (no likeness): eyes, brows, nose, mouth, ears, hair, fitted to the head of this mesh. */
const face = (o: THREE.Object3D, seed: number, skin: THREE.Color, hairOnly = false) => {
  const r = rng(seed * 31 + 7);
  const min = new THREE.Vector3(1e9, 1e9, 1e9), max = new THREE.Vector3(-1e9, -1e9, -1e9), v = new THREE.Vector3();
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    if (/eye|hair|brow/i.test((Array.isArray(sm.material) ? sm.material[0] : sm.material).name)) return;
    const pos = sm.geometry.attributes.position, si = sm.geometry.attributes.skinIndex, sw = sm.geometry.attributes.skinWeight;
    for (let i = 0; i < pos.count; i++) {
      const b = sm.skeleton.bones[si.getComponent(i, 0)];
      if (!b || b.name !== "Head" || sw.getComponent(i, 0) < 0.6) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(sm.matrixWorld);
      min.min(v);
      max.max(v);
    }
  });
  if (min.x > max.x) return;
  const c = min.clone().add(max).multiplyScalar(0.5), size = max.clone().sub(min);
  const fz = max.z, ey = c.y - size.y * 0.04, ex = size.x * 0.19;
  const dark = "#1B1714", hair = ["#15120F", "#221B15", "#0F0D0B"][seed % 3];
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // a body whose face is already modelled: eyes, brows, lips and cropped hair are painted by faces.tsx (upgradeFace)
  if (hairOnly) return;
  for (const sx of [-1, 1]) {
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.06, 12, 8), "#E9E2D2", at(c.x + sx * ex, ey, fz - size.z * 0.04), [0, 0, 0], 0.4);
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.036, 10, 6), dark, at(c.x + sx * ex, ey, fz - size.z * 0.004), [0, 0, 0], 0.3);
    piece(o, "Head", new THREE.BoxGeometry(size.x * 0.2, size.y * 0.03, size.z * 0.05), hair, at(c.x + sx * ex, ey + size.y * 0.1, fz - size.z * 0.03), [0, 0, -sx * (0.04 + r() * 0.06)]);
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.11, 10, 8), skin.getStyle(), at(c.x + sx * size.x * 0.5, c.y, c.z), [0, 0, 0]);
  }
  const nose = new THREE.SphereGeometry(size.x * 0.07, 10, 8);
  nose.scale(0.85, 1.25, 1.1);
  piece(o, "Head", nose, shade(skin.getStyle(), 0.92).getStyle(), at(c.x, c.y - size.y * 0.14, fz - size.z * 0.01));
  const lips = new THREE.CapsuleGeometry(size.y * 0.014, size.x * 0.18, 4, 8);
  lips.rotateZ(Math.PI / 2);
  piece(o, "Head", lips, "#7A4436", at(c.x, c.y - size.y * 0.24, fz - size.z * 0.035), [0, 0, (r() - 0.5) * 0.08]);
  // hair: a cap on the top and back of the head
  const capG = new THREE.SphereGeometry(Math.max(size.x, size.z) * 0.54, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  capG.scale(size.x / Math.max(size.x, size.z), (size.y * 0.55) / (Math.max(size.x, size.z) * 0.54), size.z / Math.max(size.x, size.z));
  piece(o, "Head", capG, hair, at(c.x, c.y + size.y * 0.08, c.z - size.z * 0.04), [-0.25, 0, 0]);
};

// ---------- gear fitted to the body's own surface (fix 5, 2/12/2026) ----------
export type Surf = { p: THREE.Vector3; bone: string }[];
export const tubeMesh = (pts: THREE.Vector3[], r: number, color: string) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 4), r, 6), cm(color, 0.85));
  m.castShadow = true;
  return m;
};
/** superellipse arc (foot cross-section: near-vertical sides, rounded top) */
const sp = (c: number, e: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
/**
 * Rubber-tyre sandal (dép cao su, sources.md U2) UNDER the sole of this figure's foot: outline taken from the foot's own
 * mesh in the bind pose; heel part on `foot_*`, toe part on `ball_*` so it bends with the toes when the heel lifts
 * (N1: one rigid plate on `foot_*` stood up behind the heel at toe-off and poked through the toes). Two straps crossing over
 * the forefoot and one behind the heel (generic layout: the strap pattern itself is not sourced).
 */
const sandal = (o: THREE.Object3D, s: string, surf: Surf, color: string) => {
  const fv = surf.filter((q) => q.bone === `foot_${s}` || q.bone === `ball_${s}`).map((q) => q.p);
  const ball = wpos(o, `ball_${s}`);
  if (fv.length < 20 || !ball) return false;
  let z0 = 1e9, z1 = -1e9;
  for (const p of fv) {
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  const sec = (zc: number, half: number, ymin = -1, ymax = 1) => {
    let xl = 1e9, xr = -1e9, top = -1e9;
    for (const p of fv) {
      if (Math.abs(p.z - zc) > half || p.y < ymin || p.y > ymax) continue;
      xl = Math.min(xl, p.x);
      xr = Math.max(xr, p.x);
      top = Math.max(top, p.y);
    }
    return xl < xr ? { xl, xr, top } : null;
  };
  const N = 20, step = (z1 - z0) / N;
  const rows: { z: number; xl: number; xr: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const zc = z0 + i * step;
    const r = sec(zc, step * 0.75, -1, 0.045) ?? sec(zc, step * 1.5);
    if (r) rows.push({ z: zc, xl: r.xl - 0.007, xr: r.xr + 0.007 });
  }
  if (rows.length < 4) return false;
  // rounded heel and toe ends
  const end = (r: { xl: number; xr: number }, z: number, k: number) => {
    const c = (r.xl + r.xr) / 2, h = ((r.xr - r.xl) / 2) * k;
    return { z, xl: c - h, xr: c + h };
  };
  rows.unshift(end(rows[0], z0 - 0.004, 0.85), end(rows[0], z0 - 0.009, 0.5));
  rows.unshift(rows.splice(1, 1)[0]);
  rows.push(end(rows[rows.length - 1], z1 + 0.006, 0.85), end(rows[rows.length - 1], z1 + 0.011, 0.5));
  const T = 0.013, TOP = 0.012;
  const part = (list: typeof rows, bone: string) => {
    if (list.length < 2) return;
    const sh = new THREE.Shape();
    list.forEach((r, i) => (i ? sh.lineTo(r.xl, r.z) : sh.moveTo(r.xl, r.z)));
    for (let i = list.length - 1; i >= 0; i--) sh.lineTo(list[i].xr, list[i].z);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1, curveSegments: 4 });
    geo.rotateX(Math.PI / 2); // shape y (= foot z) -> z, extrusion -> down
    geo.translate(0, TOP, 0);
    const m = new THREE.Mesh(geo, cm(color, 0.85));
    m.castShadow = true;
    m.receiveShadow = true;
    attachWorld(o, bone, m);
  };
  // the two parts overlap 3 cm each side of the toe joint, so no slit opens when the toes bend
  part(rows.filter((r) => r.z <= ball.z + 0.03), `foot_${s}`);
  part(rows.filter((r) => r.z >= ball.z - 0.03), `ball_${s}`);
  // straps: crossing over the forefoot (behind the toe joint, so they ride on foot_*), and round the back of the heel
  const strapCol = shade(color, 1.1).getStyle();
  const over = (zA: number, zB: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, z = zA + (zB - zA) * u;
      const c = sec(z, 0.008);
      if (!c) continue;
      const cx = (c.xl + c.xr) / 2, hw = (c.xr - c.xl) / 2 + 0.004, h = c.top + 0.005 - TOP;
      pts.push(new THREE.Vector3(cx - hw * sp(Math.cos(Math.PI * u), 0.55), TOP + h * sp(Math.sin(Math.PI * u), 0.55), z));
    }
    if (pts.length > 3) attachWorld(o, `foot_${s}`, tubeMesh(pts, 0.0042, strapCol));
  };
  const zf = Math.min(ball.z - 0.012, z1 - 0.06);
  over(zf - 0.05, zf);
  over(zf, zf - 0.05);
  const heel = sec(z0 + 0.04, 0.012, 0.025, 0.08);
  if (heel) {
    const cx = (heel.xl + heel.xr) / 2, hw = (heel.xr - heel.xl) / 2 + 0.004, zb = z0 - 0.004, zs = z0 + 0.05;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const th = (Math.PI * i) / 12;
      pts.push(new THREE.Vector3(cx + hw * sp(Math.cos(th), 0.6), TOP + 0.045 * Math.pow(Math.sin(th), 0.35), zs - (zs - zb) * sp(Math.sin(th), 0.6)));
    }
    attachWorld(o, `foot_${s}`, tubeMesh(pts, 0.0042, strapCol));
  }
  return true;
};
/** front (max z) or back (min z) of the torso skin near (x, y), bind pose; null if no body verts there */
export const torsoZ = (surf: Surf, x: number, y: number, front: boolean) => {
  let best = front ? -1e9 : 1e9;
  for (const q of surf) {
    if (!/^(spine|pelvis|clavicle)/.test(q.bone) || Math.abs(q.p.x - x) > 0.025 || Math.abs(q.p.y - y) > 0.025) continue;
    best = front ? Math.max(best, q.p.z) : Math.min(best, q.p.z);
  }
  return Math.abs(best) < 1e8 ? best : null;
};
/** a flat strap (w x t) laid along a polyline; each piece rides on the spine bone at its height (bends with the back) */
const strapLine = (o: THREE.Object3D, pts: THREE.Vector3[], w: number, t: number, color: string, boneAt: (y: number) => string) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const Y = b.clone().sub(a);
    const len = Y.length();
    Y.normalize();
    const Z = new THREE.Vector3(0, 0, 1).addScaledVector(Y, -Y.z).normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len + 0.008, t), cm(color, 0.7));
    m.castShadow = true;
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    attachWorld(o, boneAt(m.position.y), m);
  }
};

/** optional dress overrides (2/12/2026, interiors): darker cloth under warm lamp light, a shirt collar and button placket
 *  so a plain jacket reads as cloth, not skin, in close-ups. Defaults leave every existing figure unchanged. */
/** (3/12/2026, R2) which outfit family: "soldier1954" (default, unchanged) adds belt, canteen, chest pockets and webbing
 *  (and lets Trooper hang its pack/rifle); every other kit skips ALL soldier gear. Garments come from `garment`
 *  (presets in civilians.tsx). */
export type DressKit = "soldier1954" | "civilian" | "militia1972" | "medic" | "worker" | "aircrew" | "groundcrew";
export type Region = "skin" | "jacket" | "trousers" | "feet";
/** garment hooks (civilians.tsx): repaint regions by bind-pose position (hems, long coats), cloth thickness, quilting, extras */
export type Garment = {
  /** region of a vertex (bind-pose world position `p`) for one of its bones; `def` = the default by bone */
  region?: (bone: string, p: THREE.Vector3, def: Region) => Region;
  /** normal push (m) from the jacket weight kJ, trouser weight kT, torso weight and position (smooth body only) */
  inflate?: (kJ: number, kT: number, torso: number, p: THREE.Vector3, surf?: Surf) => number;
  /** extra slimming of the base body under the clothes (multiplies the SLIM factors; 0.85 = slight build) */
  slim?: number;
  /** Taubin smoothing passes over the cloth (bind pose) so a padded jacket or loose trousers hide the base body's
   *  sculpted muscles (pecs, shoulder blades, buttocks); skin is untouched. ~6–10 */
  smooth?: number;
  /** (3/12/2026, suit QA r4) reshape the cloth part of the slimmed body BEFORE smoothing: called once per mesh with the
   *  bind-pose world positions of its cloth vertices (figure frame, m), moved in place (e.g. a seat that hangs as one
   *  curtain instead of following the buttocks) */
  shape?: (pts: THREE.Vector3[]) => void;
  /** quilted stitch lines per body height on the jacket (padded cotton jacket), 0/undefined = none */
  quilt?: number;
  /** (3/12/2026, suit QA r4) per-vertex crease weights from the bind-pose position p and normal n (figure frame, m):
   *  [concertina folds (back of the knee, ankles), seat drape (U-shaped sag), crotch drape (V folds), front-facing 0..1].
   *  Drawn by the cloth shader as creases (bent normal + darker valleys) that move with the skin: a baggy suit, not a
   *  leotard. Only on figures whose garment sets it. */
  folds?: (p: THREE.Vector3, n: THREE.Vector3, bone: string) => [number, number, number, number];
  /** (3/12/2026, suit QA r4) pockets PAINTED into the cloth (bind-pose figure frame, m: centre x/y, width, height; zip
   *  from (zx0, zy0) to (zx1, zy1)) on front-facing cloth (folds()[3]): panel tone, stitched edge groove, raised panel,
   *  zip tape and pull. They deform with the cloth (a rigid patch on a thigh bone floated off / let the cloth poke through
   *  as black blotches in any pose but the bind pose). Max 4; needs `folds`. */
  pockets?: { x: number; y: number; w: number; h: number; zip: [number, number, number, number] }[];
  /** extra pieces hung on the bones in the bind pose (collar, placket, headgear, hair bun) */
  extras?: (o: THREE.Object3D, ctx: { surf: Surf; J: string; T: string; skin: THREE.Color; smoothBody: boolean; seed: number }) => void;
};
export type DressOpts = {
  jacket?: string;
  trousers?: string;
  collar?: boolean;
  kit?: DressKit;
  garment?: Garment;
  /** (3/12/2026, crew kits) closed boots of this colour instead of the side's footwear (painted foot + boot upper) */
  boots?: string;
  /** (3/12/2026, crew kits) gloves of this colour painted on the hands (a garment cuff still covers the wrist) */
  gloves?: string;
  /** (3/12/2026, aircrew QA) the neck painted this colour (a dark undershirt / neck layer under the collar), so no bare
   *  nape shows between a helmet and a collar from any angle */
  neck?: string;
  /** (3/12/2026, aircrew QA) the cloth keeps its hue under strong light (HUE_HOLD_GLSL): no white suits, no tan gloves */
  hold?: boolean;
  /** (4/12/2026, b03 P3) bare feet: no sandals drawn (sources: "mostly barefoot") */
  barefoot?: boolean;
};
export const dress = (o: THREE.Object3D, side: Side, seed: number, smoothBody = false, opts: DressOpts = {}) => {
  const r = rng(seed * 13 + 5);
  const soldierKit = (opts.kit ?? "soldier1954") === "soldier1954";
  const G = opts.garment;
  const quiltOn = !!G?.quilt;
  const foldsOn = !!G?.folds;
  const U = { ...UNIFORM[side], ...(opts.jacket ? { jacket: opts.jacket } : {}), ...(opts.trousers ? { trousers: opts.trousers } : {}), ...(opts.boots ? { boots: opts.boots, boot: "boot" as const } : {}) };
  const J = shade(U.jacket, 0.9 + r() * 0.2).getStyle(), T = shade(U.trousers, 0.9 + r() * 0.2).getStyle();
  o.updateMatrixWorld(true);
  const camoOn = side === "french" && seed % 5 !== 4;
  const surf: { p: THREE.Vector3; bone: string }[] = [];
  // paint the body itself by bone: skin on head and hands, jacket on torso and arms, trousers on legs, boots on feet
  const skin = new THREE.Color(SKIN[seed % SKIN.length]);
  const cJ = new THREE.Color(J), cT = new THREE.Color(T), cB = new THREE.Color(U.boots);
  const cG = opts.gloves ? new THREE.Color(opts.gloves) : null;
  const cN = opts.neck ? new THREE.Color(opts.neck) : null;
  const hd = cN ? wpos(o, "Head") : null;
  const regionColor = (bone: string): THREE.Color => {
    if (cG && /^(hand|index|middle|pinky|ring|thumb)_/.test(bone)) return cG;
    if (cN && bone === "neck_01") return cN;
    if (bone === "Head" || bone === "neck_01" || /^(hand|index|middle|pinky|ring|thumb)_/.test(bone)) return skin;
    if (bone.startsWith("lowerarm")) return side === "porter" ? skin : cJ;
    if (bone.startsWith("upperarm") || bone.startsWith("clavicle") || bone.startsWith("spine")) return cJ;
    if (bone.startsWith("calf")) return side === "porter" ? skin : cT;
    if (bone.startsWith("foot") || bone.startsWith("ball")) return U.boot === "boot" ? cB : skin;
    return cT; // pelvis, thighs, root
  };
  // garment override by bind-pose position (identity when no garment: default figures unchanged)
  const regionAt = (bone: string, p: THREE.Vector3 | null): THREE.Color => {
    const c = regionColor(bone);
    // the dark neck layer reaches up the nape and under the jaw (Head-weighted skin behind the chin, below the ears)
    if (cN && p && hd && bone === "Head" && p.y < hd.y + 0.012 && p.z < hd.z + 0.045) return cN;
    if (!G?.region || !p) return c;
    const def: Region = c === cJ ? "jacket" : c === cT ? "trousers" : /^(foot|ball)/.test(bone) ? "feet" : "skin";
    const rg = G.region(bone, p, def);
    // "skin" keeps a glove colour on gloved hands (cG) but turns any other region back to bare skin
    return rg === "jacket" ? cJ : rg === "trousers" ? cT : rg === "skin" ? (def === "skin" ? c : skin) : U.boot === "boot" ? cB : skin;
  };
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const mname = (Array.isArray(sm.material) ? sm.material[0] : sm.material).name;
    if (/eye|hair|brow/i.test(mname)) return; // modelled eyes and eyebrows keep their own colours
    const g = sm.geometry.clone();
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (smoothBody) slimBody(o, sm, g, G?.slim ?? 1);
    if (smoothBody && G?.shape) {
      const ps = g.attributes.position, mw = sm.matrixWorld, inv = mw.clone().invert(), v = new THREE.Vector3();
      const ids: number[] = [], pts: THREE.Vector3[] = [];
      for (let i = 0; i < ps.count; i++) {
        v.fromBufferAttribute(ps, i).applyMatrix4(mw);
        let k = 0;
        for (let q = 0; q < 4; q++) {
          const w = sw.getComponent(i, q);
          if (w <= 0) continue;
          const b = sm.skeleton.bones[si.getComponent(i, q)];
          const rc = regionAt(b ? b.name : "", v);
          if (rc === cJ || rc === cT) k += w;
        }
        if (k < 0.99) continue;
        ids.push(i);
        pts.push(v.clone());
      }
      G.shape(pts);
      ids.forEach((i, j) => {
        const q = pts[j].applyMatrix4(inv);
        ps.setXYZ(i, q.x, q.y, q.z);
      });
      ps.needsUpdate = true;
    }
    if (smoothBody && G?.smooth) clothSmooth(sm, g, G.smooth, (i, p) => {
      let k = 0;
      for (let q = 0; q < 4; q++) {
        const w = sw.getComponent(i, q);
        const b = sm.skeleton.bones[si.getComponent(i, q)];
        const rc = w > 0 ? regionAt(b ? b.name : "", p) : null;
        if (rc === cJ || rc === cT || (opts.boots && rc === cB)) k += w;
      }
      return k;
    });
    {
      // (fix 5) remember the body's own surface (after slimming) for gear that must lie ON it: sandals, straps, bundle
      const ps = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < ps.count; i++) {
        if (sw.getComponent(i, 0) < 0.5) continue;
        const b = sm.skeleton.bones[si.getComponent(i, 0)];
        if (!b || !/^(foot|ball|spine|pelvis|clavicle)/.test(b.name)) continue;
        v.fromBufferAttribute(ps, i).applyMatrix4(sm.matrixWorld);
        surf.push({ p: v.clone(), bone: b.name });
      }
    }
    const col = new Float32Array(si.count * 3);
    const c = new THREE.Color();
    // bind-pose world position of vertex i (only computed for garments that repaint by position)
    const gp = g.attributes.position, gv = new THREE.Vector3();
    const vAt = (i: number) => (G?.region || G?.inflate ? gv.fromBufferAttribute(gp, i).applyMatrix4(sm.matrixWorld) : null);
    for (let i = 0; i < si.count; i++) {
      c.setRGB(0, 0, 0);
      const pv = vAt(i);
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (w <= 0) continue;
        const b = sm.skeleton.bones[si.getComponent(i, k)];
        c.add(regionAt(b ? b.name : "", pv).clone().multiplyScalar(w));
      }
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    // camouflage mask: 1 where the cloth is (jacket / trousers), for French paratroopers' lizard pattern
    const cam = new Float32Array(si.count);
    if (camoOn) {
      for (let i = 0; i < si.count; i++) {
        const b = sm.skeleton.bones[si.getComponent(i, 0)];
        const rc = regionColor(b ? b.name : "");
        cam[i] = rc === cJ || rc === cT ? 1 : 0;
      }
    }
    g.setAttribute("camo", new THREE.BufferAttribute(cam, 1));
    // quilting mask (padded jacket): 1 = torso (stitch lines across the body), 2 = sleeves (lines round the arm)
    const qlt = new Float32Array(si.count);
    if (quiltOn) {
      for (let i = 0; i < si.count; i++) {
        const b = sm.skeleton.bones[si.getComponent(i, 0)];
        const bn = b ? b.name : "";
        if (regionAt(bn, vAt(i)) !== cJ) continue;
        qlt[i] = /^(upperarm|lowerarm)/.test(bn) ? 2 : 1;
      }
      g.setAttribute("quilt", new THREE.BufferAttribute(qlt, 1));
    }
    // (suit QA r4) creases + painted pockets: bind-pose position and per-vertex fold weights (cloth vertices only)
    if (foldsOn && G?.folds) {
      const bp = new Float32Array(si.count * 3), fw = new Float32Array(si.count * 4);
      const nrm = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(sm.matrixWorld), nv = new THREE.Vector3();
      for (let i = 0; i < si.count; i++) {
        const pv = vAt(i);
        if (!pv) continue;
        bp.set([pv.x, pv.y, pv.z], i * 3);
        let kc = 0, wb = 0, bn = "";
        for (let q = 0; q < 4; q++) {
          const w = sw.getComponent(i, q);
          if (w <= 0) continue;
          const b = sm.skeleton.bones[si.getComponent(i, q)];
          const rc = regionAt(b ? b.name : "", pv);
          if (rc === cJ || rc === cT) kc += w;
          if (w > wb) (wb = w), (bn = b ? b.name : "");
        }
        if (kc < 0.5 || !nrm) continue;
        nv.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
        const f = G.folds(pv, nv, bn);
        fw.set([f[0] * kc, f[1] * kc, f[2] * kc, f[3]], i * 4);
      }
      g.setAttribute("bpos", new THREE.BufferAttribute(bp, 3));
      g.setAttribute("fold", new THREE.BufferAttribute(fw, 4));
    }
    // cloth thickness: push jacket and trousers out along the normal so they read as fabric over the body,
    // not paint on the muscles (more on the torso, where the base body is most sculpted)
    const inf = new Float32Array(si.count);
    for (let i = 0; i < si.count; i++) {
      let k = 0, torso = 0, kJ = 0, kB = 0;
      const pv = vAt(i);
      for (let q = 0; q < 4; q++) {
        const w = sw.getComponent(i, q);
        if (w <= 0) continue;
        const b = sm.skeleton.bones[si.getComponent(i, q)];
        const rc = regionAt(b ? b.name : "", pv);
        if (rc === cJ || rc === cT) k += w;
        if (rc === cJ) kJ += w;
        if (rc === cB) kB += w;
        if (b && /spine|clavicle|pelvis/.test(b.name)) torso += w;
      }
      inf[i] = !smoothBody ? 0 : G?.inflate && pv ? G.inflate(kJ, k - kJ, torso, pv, surf) : k * (0.012 + 0.016 * torso);
      // (3/12, crew kits) closed boots: the painted foot is smoothed (no toes) and thickened into a leather boot
      if (smoothBody && opts.boots) inf[i] += kB * 0.011;
    }
    g.setAttribute("inflate", new THREE.BufferAttribute(inf, 1));
    g.computeBoundingBox();
    const hgt = g.boundingBox ? g.boundingBox.max.y - g.boundingBox.min.y : 1;
    sm.geometry = g;
    const tex = camoOn ? lizardTex() : null;
    for (const mm of Array.isArray(sm.material) ? sm.material : [sm.material]) {
      mm.onBeforeCompile = (sh) => {
        sh.uniforms.tCamo = { value: tex };
        sh.uniforms.camoScale = { value: 3.2 / hgt };
        sh.uniforms.quiltScale = { value: (G?.quilt ?? 0) / hgt };
        if (quiltOn) {
          // padded cotton jacket: stitched channels (dark seam, slightly puffed cloth between seams); shading only
          sh.vertexShader = sh.vertexShader
            .replace("#include <common>", "#include <common>\nattribute float quilt;\nvarying float vQuilt;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvQuilt = quilt;");
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform float quiltScale;\nvarying float vQuilt;")
            .replace(
              "#include <color_fragment>",
              "#include <color_fragment>\nif (vQuilt > 0.5) { float qv = (vQuilt > 1.5 ? abs(vObj.x) : vObj.y) * quiltScale; float qf = fract(qv); float qd = min(qf, 1.0 - qf) * 2.0; float qw = fwidth(qv) * 1.2 + 0.03; float seam = 1.0 - smoothstep(0.0, qw, qd); diffuseColor.rgb *= (0.975 + 0.025 * sin(qf * 3.14159)) * (1.0 - 0.16 * seam); }",
            );
        }
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float camo;\nattribute float inflate;\nvarying float vCamo;\nvarying vec3 vObj;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += objectNormal * inflate;\nvCamo = camo;\nvObj = position;");
        if (foldsOn) {
          const pk = (G?.pockets ?? []).slice(0, 4);
          const R = Array.from({ length: 4 }, (_, i) => (pk[i] ? new THREE.Vector4(pk[i].x, pk[i].y, pk[i].w, pk[i].h) : new THREE.Vector4()));
          const Z = Array.from({ length: 4 }, (_, i) => (pk[i] ? new THREE.Vector4(...pk[i].zip) : new THREE.Vector4()));
          sh.uniforms.pkR = { value: R };
          sh.uniforms.pkZ = { value: Z };
          sh.uniforms.pkN = { value: pk.length };
          sh.uniforms.pkZipC = { value: new THREE.Color("#2A2C2A") };
          sh.vertexShader = sh.vertexShader
            .replace("#include <common>", "#include <common>\nattribute vec3 bpos;\nattribute vec4 fold;\nvarying vec3 vBpos;\nvarying vec4 vFold;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBpos = bpos;\nvFold = fold;");
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\n" + CLOTH_FOLD_GLSL)
            .replace("#include <color_fragment>", "#include <color_fragment>\n" + CLOTH_FOLD_COLOR)
            .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + CLOTH_FOLD_NORMAL);
        }
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D tCamo;\nuniform float camoScale;\nvarying float vCamo;\nvarying vec3 vObj;")
          .replace(
            "#include <color_fragment>",
            camoOn ? "#include <color_fragment>\nif (vCamo > 0.5) { vec2 cu = vec2(vObj.y, vObj.x + vObj.z * 0.7) * camoScale; /* French TAP 47 lizard: strokes run vertically */ diffuseColor.rgb = texture2D(tCamo, cu).rgb; }" : "#include <color_fragment>",
          );
      };
      if (opts.hold) {
        const cloth = mm.onBeforeCompile;
        mm.onBeforeCompile = (sh, r) => {
          cloth.call(mm, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", HUE_HOLD_GLSL);
        };
      }
      mm.customProgramCacheKey = () => (camoOn ? "cloth-lizard" : quiltOn ? "cloth-quilt" : "cloth") + (opts.hold ? "-hold" : "") + (foldsOn ? "-folds" + JSON.stringify(G?.pockets ?? []) : "");
    }
    const mats = Array.isArray(sm.material) ? sm.material : [sm.material];
    for (const mm of mats) {
      const sm2 = mm as THREE.MeshStandardMaterial;
      sm2.vertexColors = true;
      sm2.color.set("#ffffff");
      sm2.roughness = 0.92;
      sm2.needsUpdate = true;
    }
  });
  // cloth over the mannequin's ball joints: continuous sleeves, trouser legs and jacket, same colours as the body paint
  // (only needed on the segmented mannequin; a continuous-skin body is painted and needs no pads)
  const cloth = (sg: Omit<Seg, "color"> & { color: string }) => (smoothBody ? undefined : segment(o, { ...sg, camo: camoOn && sg.color !== U.boots && sg.color !== skin.getStyle() }));
  cloth({ bone: "spine_01", to: "spine_02", r: 0.13, color: J, sx: 1.12, sz: 0.95, from: -0.3, till: 1.3 });
  cloth({ bone: "spine_02", to: "spine_03", r: 0.138, color: J, sx: 1.14, sz: 0.98, from: -0.2, till: 1.25 });
  cloth({ bone: "spine_03", to: "neck_01", r: 0.135, color: J, sx: 1.16, sz: 0.95, till: 0.6 });
  cloth({ bone: "pelvis", to: "spine_01", r: 0.115, color: T, sx: 1.18, sz: 0.85, from: -0.3, till: 0.9 });
  for (const s of ["l", "r"]) {
    cloth({ bone: `upperarm_${s}`, to: `lowerarm_${s}`, r: 0.054, color: J, from: -0.05, till: 1.08 });
    if (side !== "porter") cloth({ bone: `lowerarm_${s}`, to: `hand_${s}`, r: 0.047, color: J, from: -0.08, till: 0.86 });
    cloth({ bone: `thigh_${s}`, to: `calf_${s}`, r: 0.078, color: T, from: 0.05, till: 1.08 });
    if (side !== "porter") cloth({ bone: `calf_${s}`, to: `foot_${s}`, r: 0.06, color: T, from: -0.08, till: U.boot === "boot" ? 0.75 : 0.95 });
  }
  face(o, seed, skin, smoothBody);
  if (opts.collar) {
    // turned-down shirt collar round the neck and a button placket down the front
    const ch3 = wpos(o, "spine_03"), nk3 = wpos(o, "neck_01");
    if (ch3 && nk3) {
      const base = ch3.clone().lerp(nk3, 0.78);
      const col = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 6, 18), cm(shade(J, 0.92).getStyle()));
      col.rotation.x = Math.PI / 2 - 0.25;
      col.scale.set(1.1, 1.25, 1);
      const g = new THREE.Group();
      g.position.copy(base).add(new THREE.Vector3(0, 0, 0.012));
      g.add(col);
      attachWorld(o, "spine_03", g);
      for (const sx of [-1, 1]) piece(o, "spine_03", new THREE.BoxGeometry(0.06, 0.05, 0.012), shade(J, 0.92).getStyle(), base.clone().add(new THREE.Vector3(sx * 0.035, -0.035, 0.085)), [0.35, 0, sx * 0.5]);
      piece(o, "spine_03", new THREE.BoxGeometry(0.03, 0.34, 0.012), shade(J, 0.88).getStyle(), ch3.clone().add(new THREE.Vector3(0, -0.06, 0.15)), [0.12, 0, 0]);
      for (let i = 0; i < 4; i++) piece(o, "spine_03", new THREE.SphereGeometry(0.008, 6, 4), "#3A3428", ch3.clone().add(new THREE.Vector3(0, 0.08 - i * 0.085, 0.158 - i * 0.008)), [0, 0, 0], 0.5);
    }
  }
  for (const s of ["l", "r"]) {
    // trouser seams at the knee, rolled cuffs for porters
    if (side === "porter") {
      segment(o, { bone: `calf_${s}`, to: `foot_${s}`, r: 0.07, color: T, from: -0.05, till: 0.12 });
      segment(o, { bone: `lowerarm_${s}`, to: `hand_${s}`, r: 0.055, color: J, from: -0.05, till: 0.08 });
    }
    // footwear
    const f = wpos(o, `foot_${s}`), b = wpos(o, `ball_${s}`);
    if (f && b) {
      const mid = f.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(0.035, mid.y - 0.04);
      const yaw = Math.atan2(b.x - f.x, b.z - f.z);
      if (U.boot === "boot") {
        segment(o, { bone: `calf_${s}`, to: `foot_${s}`, r: 0.066, color: U.boots, from: 0.7, till: 1.0, rough: 0.6 });
      } else if (opts.barefoot) {
        // bare feet: the painted skin is the foot
      } else if (!sandal(o, s, surf, U.boots)) {
        piece(o, `foot_${s}`, new THREE.BoxGeometry(0.1, 0.02, 0.26), U.boots, mid.clone().setY(0.012), [0, yaw, 0]);
      }
    }
  }
  // belt, pouches, canteen (soldier kit only: civilians, militia, medics, workers get none of it, R2)
  const sp = wpos(o, "spine_01"), pv = wpos(o, "pelvis"), ch = wpos(o, "spine_03"), nk = wpos(o, "neck_01");
  if (sp && pv && soldierKit) {
    const bp = sp.clone().lerp(pv, 0.35);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 6, 20), cm(U.belt, 0.7));
    belt.scale.set(1.2, 0.86, 1);
    belt.rotation.x = Math.PI / 2;
    const g = new THREE.Group();
    g.position.copy(bp);
    g.add(belt);
    attachWorld(o, "spine_01", g);
    if (side !== "porter") {
      for (const dx of [-0.09, 0.09]) piece(o, "spine_01", new THREE.BoxGeometry(0.075, 0.08, 0.04), shade(U.belt, 1.15).getStyle(), bp.clone().add(new THREE.Vector3(dx, -0.005, 0.14)));
      const cant = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), cm(side === "french" ? "#4A4D3A" : "#5B5A44", 0.6));
      cant.position.copy(bp.clone().add(new THREE.Vector3(0.19, -0.08, -0.04)));
      cant.castShadow = true;
      attachWorld(o, "pelvis", cant);
    }
  }
  if (ch && nk) {
    // collar (only needed on the mannequin, the base body has a neck)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 16), cm(J));
    collar.rotation.x = Math.PI / 2;
    const g = new THREE.Group();
    g.position.copy(ch.clone().lerp(nk, 0.85));
    g.add(collar);
    if (!smoothBody) attachWorld(o, "spine_03", g);
    if (!soldierKit) {
      // no chest pockets, webbing or porter bundle: the garment's own extras below
    } else if (side !== "porter") {
      // chest pockets and webbing straps
      for (const dx of [-0.075, 0.075]) piece(o, "spine_03", new THREE.BoxGeometry(0.09, 0.1, 0.03), shade(J, 0.85).getStyle(), ch.clone().add(new THREE.Vector3(dx, -0.02, 0.13)));
      // webbing straps from the belt up the chest (N2, fix 5): laid on the jacket surface in short pieces, each on the spine
      // bone at its height, so they bend with the back instead of a rigid 0.4 m bar sticking out of the belly when leaning
      const s2y = wpos(o, "spine_02")?.y ?? ch.y - 0.13;
      const boneAt = (y: number) => (y < s2y ? "spine_01" : y < ch.y ? "spine_02" : "spine_03");
      const cloth = smoothBody ? 0.028 : 0.02;
      const y0 = sp && pv ? sp.clone().lerp(pv, 0.35).y + 0.02 : ch.y - 0.28;
      for (const dx of [-0.075, 0.075]) {
        // profile of the jacket front (y, z) every 2 cm, the chest pocket included; a strap under tension lies on its
        // convex hull (bridges the hollows), so take the upper hull, plus a point at each spine joint so it bends there
        const prof: [number, number][] = [];
        for (let y = y0; y <= ch.y + 0.121; y += 0.02) {
          let z = (torsoZ(surf, dx, y, true) ?? ch.z + 0.13) + cloth + 0.004;
          if (Math.abs(y - (ch.y - 0.02)) < 0.052) z = Math.max(z, ch.z + 0.13 + 0.015 + 0.004); // over the chest pocket
          prof.push([y, z]);
        }
        const hull: [number, number][] = [];
        for (const q of prof) {
          while (hull.length >= 2) {
            const a = hull[hull.length - 2], b = hull[hull.length - 1];
            if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) >= 0) hull.pop();
            else break;
          }
          hull.push(q);
        }
        const zAt = (y: number) => {
          for (let i = 0; i + 1 < hull.length; i++) if (y >= hull[i][0] && y <= hull[i + 1][0]) return hull[i][1] + ((hull[i + 1][1] - hull[i][1]) * (y - hull[i][0])) / (hull[i + 1][0] - hull[i][0]);
          return hull[hull.length - 1][1];
        };
        const ys = [...hull.map((h) => h[0]), s2y, ch.y].filter((y) => y >= y0 && y <= hull[hull.length - 1][0]).sort((a, b) => a - b);
        const pts = ys.filter((y, i) => i === 0 || y - ys[i - 1] > 0.005).map((y) => new THREE.Vector3(dx, y, zAt(y)));
        strapLine(o, pts, 0.03, 0.008, U.belt, boneAt);
      }
    } else {
      // porter: a soft cloth bundle (rounded, not a flat box) seated ON the upper back (N8, fix 5: it floated 5 cm off the
      // back) and tied with a cloth band over both shoulders to a knot on the chest
      const yb = ch.y - 0.02;
      const back = (torsoZ(surf, 0, yb, false) ?? ch.z - 0.12) - (smoothBody ? 0.028 : 0.02);
      const R = 0.075, sz = 0.75;
      const bundle = new THREE.CapsuleGeometry(R, 0.22, 4, 12);
      bundle.rotateZ(Math.PI / 2);
      bundle.scale(1, 1, sz);
      const zc = back - R * sz + 0.01;
      piece(o, "spine_03", bundle, "#7A6A4E", new THREE.Vector3(0, yb, zc));
      const tie = "#4E4232";
      // the band runs round the chest under the arms (a band over the shoulders could not follow the shoulder blades
      // and rose as loops above them): outline of the torso's own skin at the bundle's height, 15° steps, back to front
      const yt = yb + 0.01, cz = -0.01;
      for (const sx of [-1, 1]) {
        const pts: THREE.Vector3[] = [new THREE.Vector3(sx * 0.13, yt, zc + 0.02)];
        for (let deg = 150; deg >= 0; deg -= 15) {
          const ph = (deg * Math.PI) / 180;
          let r = 0;
          for (const q of surf) {
            if (!/^(spine|clavicle)/.test(q.bone) || Math.abs(q.p.y - yt) > 0.02 || q.p.x * sx < -0.005) continue;
            const a = Math.atan2(Math.abs(q.p.x), q.p.z - cz);
            if (Math.abs(a - ph) < 0.14) r = Math.max(r, Math.hypot(q.p.x, q.p.z - cz));
          }
          if (r > 0) {
            const rr = r + (smoothBody ? 0.036 : 0.028);
            pts.push(new THREE.Vector3(sx * Math.sin(ph) * rr, yt, cz + Math.cos(ph) * rr));
          }
        }
        if (pts.length > 4) attachWorld(o, "spine_03", tubeMesh(pts, 0.01, tie));
      }
      piece(o, "spine_03", new THREE.SphereGeometry(0.022, 10, 8), tie, new THREE.Vector3(0, yb + 0.01, (torsoZ(surf, 0, yb + 0.01, true) ?? ch.z + 0.12) + (smoothBody ? 0.036 : 0.028) + 0.005));
    }
  }
  G?.extras?.(o, { surf, J, T, skin, smoothBody, seed });
};

// US-pattern M1 steel helmet (deep dome, small lip) with a net; or the soft "chapeau de brousse" bush hat
const helmetFrench = (c: string) => {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.75));
  dome.scale.set(1, 1.02, 1.1);
  dome.position.y = -0.03;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.143, 0.012, 6, 20), mat(shade(c, 0.85).getStyle(), 0.7));
  lip.rotation.x = Math.PI / 2;
  lip.scale.set(1, 1.1, 1);
  lip.position.y = -0.03;
  const net = new THREE.Mesh(new THREE.SphereGeometry(0.146, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#3A3B2C", wireframe: true }));
  net.scale.set(1, 1.02, 1.1);
  net.position.y = -0.03;
  g.add(dome, lip, net);
  return g;
};
const bushHat = (c: string) => {
  const g = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 14), mat(c));
  crown.position.y = 0.01;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(c));
  top.scale.set(1, 0.35, 1);
  top.position.y = 0.06;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.012, 18), mat(shade(c, 0.95).getStyle()));
  brim.position.y = -0.035;
  brim.rotation.z = 0.06;
  g.add(crown, top, brim);
  return g;
};
const headscarf = () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), mat("#1E1C1A"));
  m.scale.set(1.08, 1.05, 1.15);
  m.position.y = -0.04;
  return m;
};
const helmetPavn = (c: string, seed: number) => {
  const r = rng(seed);
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(c));
  dome.scale.set(1, 0.62, 1.1);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.015, 14), mat(c));
  g.add(dome, brim);
  // cap badge (owner 2/12/2026: "a gold star so the side reads at a glance"): plain five-point gold star on a red disc,
  // front of the hat. Source: Sắc lệnh 33 (22/3/1946), round badge in the flag's colours on the cap; the wheat-ear rim
  // only from Nghị định 307-TTg (1958), so NOT drawn. ~3 cm across (size of the 1958 pattern, 32 mm; 1954 size unsourced).
  // episodes/b01-dien-bien-phu/sources-pending-badge.md Q1, Q3, Q4.
  {
    const el = 0.5;
    const n = new THREE.Vector3(0, Math.sin(el) / 0.62, Math.cos(el) / 1.1).normalize();
    const badge = new THREE.Group();
    badge.position.set(0, 0.17 * 0.62 * Math.sin(el), 0.17 * 1.1 * Math.cos(el)).addScaledVector(n, 0.002);
    badge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.016, 20), cm("#B8261C", 0.6));
    const star = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const rad = k % 2 ? 0.0052 : 0.0128, a = Math.PI / 2 + (k * Math.PI) / 5;
      if (k) star.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else star.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    const st = new THREE.Mesh(new THREE.ShapeGeometry(star), cm("#F2C230", 0.45));
    st.position.z = 0.0008;
    badge.add(disc, st);
    g.add(badge);
  }
  // camouflage leaves (kept off the front so they do not cover the badge)
  for (let i = 0; i < 18; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035 + r() * 0.02, 5, 3), mat(shade("#5E7044", 0.8 + r() * 0.4).getStyle()));
    let a = r() * Math.PI * 2;
    const rr = 0.05 + r() * 0.1;
    if (Math.sin(a) > 0.55) a += Math.PI * 0.6;
    leaf.position.set(Math.cos(a) * rr, 0.06 + r() * 0.03, Math.sin(a) * rr);
    leaf.scale.set(1.6, 0.35, 0.8);
    leaf.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6);
    g.add(leaf);
  }
  return g;
};
const conicalHat = () => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.17, 24, 3, true), mat("#BFAF80"));
  m.material.side = THREE.DoubleSide;
  m.position.y = 0.06;
  return m;
};
/** (fix 5, N7) polished steel parts (MAS-36 bayonet knob at the muzzle) read as a white dot at figure scale: satin them */
export const dullBright = (g: THREE.Object3D) =>
  g.traverse((m) => {
    const me = m as THREE.Mesh;
    const mt = me.material as THREE.MeshStandardMaterial | undefined;
    if (!me.isMesh || !mt || Array.isArray(mt) || !(mt.metalness > 0.9 && mt.roughness < 0.4)) return;
    me.material = cm("#5A5C5E", 0.6);
  });
const pack = (c: string, w = 0.3, h = 0.36, d = 0.16) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));

// ---------- poses layered on top of the animation clips ----------
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
/** rotate `bone` (in world space) so that its child points at a world target */
const aimBone = (root: THREE.Object3D, bone: string, child: string, target: THREE.Vector3) => {
  const b = root.getObjectByName(bone), c = root.getObjectByName(child);
  if (!b || !c || !b.parent) return;
  b.updateWorldMatrix(true, true);
  const bp = _v1.setFromMatrixPosition(b.matrixWorld);
  const cur = _v2.setFromMatrixPosition(c.matrixWorld).sub(bp).normalize();
  const want = target.clone().sub(bp).normalize();
  _q1.setFromUnitVectors(cur, want);
  b.getWorldQuaternion(_q2);
  b.parent.getWorldQuaternion(_q3);
  b.quaternion.copy(_q3.invert().multiply(_q1.multiply(_q2)));
  b.updateWorldMatrix(false, true);
};
/** which period weapon a figure carries: French Union mostly MAS-36, some MAT-49 (NCOs); Việt Minh captured MAS-36 /
 *  MAT-49 (level V). The Mosin M44 / K44 is modelled but NOT used until it is sourced (skill: "Súng bộ binh"). */
const gunKind = (side: string, seed: number): WeaponKind => (side === "french" ? (seed % 4 === 3 ? "mat49" : "mas36") : seed % 3 === 2 ? "mat49" : "mas36");
export const boneLocal = (root: THREE.Object3D, name: string) => {
  const b = root.getObjectByName(name);
  if (!b) return new THREE.Vector3();
  return root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(b.matrixWorld));
};
/** dev only: coloured 1 cm markers at character-space points (set DEV_MARKS.on from a check shot) */
export const DEV_MARKS = { on: false };
const devMark = (o: THREE.Object3D, name: string, p: THREE.Vector3, color: string) => {
  if (!DEV_MARKS.on) return;
  let m = o.getObjectByName("devmark_" + name) as THREE.Mesh | undefined;
  if (!m) {
    m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color, depthTest: false }));
    m.name = "devmark_" + name;
    m.renderOrder = 999;
    o.add(m);
  }
  m.position.copy(p);
};
/** chest frame in the character's space, following the bent spine: shoulders, "up" along the upper spine, forward */
export const chestFrame = (o: THREE.Object3D) => {
  const s2 = boneLocal(o, "spine_02"), hd = boneLocal(o, "neck_01");
  const up = hd.clone().sub(s2).normalize();
  const fwd = new THREE.Vector3(0, 0, 1).addScaledVector(up, -up.z).normalize();
  return { up, fwd, shR: boneLocal(o, "upperarm_r"), shL: boneLocal(o, "upperarm_l"), neck: hd };
};
/** arms placed by targets given in the character's own space (metres, facing +z) relative to each shoulder */
const armsTo = (root: THREE.Object3D, targets: { l: { elbow: V3; hand: V3 }; r: { elbow: V3; hand: V3 } }) => {
  root.updateWorldMatrix(true, true);
  for (const s of ["l", "r"] as const) {
    const sh = boneLocal(root, `upperarm_${s}`);
    const T = targets[s];
    aimBone(root, `upperarm_${s}`, `lowerarm_${s}`, root.localToWorld(sh.clone().add(new THREE.Vector3(...T.elbow))));
    aimBone(root, `lowerarm_${s}`, `hand_${s}`, root.localToWorld(sh.clone().add(new THREE.Vector3(...T.hand))));
  }
};
/** two-bone IK: put the hand at `target` (character space), elbow bending towards `pole` (character space) */
export const ikArm = (root: THREE.Object3D, side: "l" | "r", target: V3, pole: V3, palm = 0) => {
  root.updateWorldMatrix(true, true);
  const S = boneLocal(root, `upperarm_${side}`), E0 = boneLocal(root, `lowerarm_${side}`), H0 = boneLocal(root, `hand_${side}`);
  const a = S.distanceTo(E0), b = E0.distanceTo(H0);
  const T = new THREE.Vector3(...target);
  // the hand bone is the wrist: stop the wrist short of the grip point by the palm length
  if (palm > 0) T.addScaledVector(T.clone().sub(S).normalize(), -palm);
  const toT = T.clone().sub(S);
  const d = Math.min(toT.length(), (a + b) * 0.999);
  const dir = toT.normalize();
  const T2 = S.clone().addScaledVector(dir, d);
  // elbow position from the law of cosines, in the plane towards the pole hint
  const x = (a * a - b * b + d * d) / (2 * d);
  const hgt = Math.sqrt(Math.max(0, a * a - x * x));
  const P = new THREE.Vector3(...pole).sub(S);
  const perp = P.sub(dir.clone().multiplyScalar(P.dot(dir))).normalize();
  const E = S.clone().addScaledVector(dir, x).addScaledVector(perp, hgt);
  aimBone(root, `upperarm_${side}`, `lowerarm_${side}`, root.localToWorld(E));
  aimBone(root, `lowerarm_${side}`, `hand_${side}`, root.localToWorld(T2));
};
/** "port" (2/12/2026, request C): rifle carried across the chest while running/advancing (butt at the right hip, muzzle
 *  up to the left, both hands on it); same rifle and grips as "aim", no muzzle flash */
export type PoseName = "pull" | "aim" | "port" | "bike" | WorkPose;
/**
 * Indoor work poses (command posts, sand table), added 2/12/2026. All hands are placed by IK on world anchors (`reach`)
 * and the wrist is turned so the fingers point where the hand works (`orientHand`):
 * - "table": both palms flat on a table (stand with `lean`, or sit with clip "Sitting_Idle_Loop")
 * - "point": right hand points at the `reach.r` anchor (finger, or the tip of a held pointer stick); left palm on the table
 * - "phone": right hand holds a telephone receiver to the right ear (`holds: "receiver"`); left hand on `reach.l` (or at rest)
 * - "write": right hand on the table with a pencil (`holds: "pencil"`), left palm on the table
 */
export type WorkPose = "table" | "point" | "phone" | "write" | "ears";
const WORK_POSES: WorkPose[] = ["table", "point", "phone", "write", "ears"];
/** hand targets in the character's own space (metres, facing +z, right side = -x) for IK poses */
// wrist: [pitch, yaw, roll] of each hand relative to its bind pose (palm down, fingers forward = default bike grip).
const WRIST_DEFAULT = { l: [0.15, -Math.PI / 2, 0] as V3, r: [0.1, Math.PI / 2, 0] as V3 };
/** dev only: try wrist orientations from a check shot (ShotsCheck) without rebuilding poses */
export const WRIST_TRY: { v: { l: V3; r: V3 } | null } = { v: null };
const IK_POSES: Partial<Record<PoseName, { l: { hand: V3; pole: V3 }; r: { hand: V3; pole: V3 }; wrist?: { l: V3; r: V3 } }>> = {
  // walking on the LEFT of a loaded bicycle: left hand on the near handlebar grip, right hand on the saddle
  // targets are in the UNleaned frame (the bike does not lean with the man): left hand round the handlebar grip,
  // right hand resting on the rice sack hung on the near side of the bike
  bike: { l: { hand: [-0.04, 1.0, 0.66], pole: [0.45, 0.8, 0.2] }, r: { hand: [-0.2, 0.86, 0.12], pole: [0.05, 1.0, -0.3] } },
  // rope over the right shoulder, both fists on it in front of the chest (use `reach` with anchors ON the rope)
  // fists stand UPRIGHT round the rope (thumb along the rope, palm facing in), not flat like on a handlebar (owner, 2/12/2026)
  pull: { l: { hand: [0.08, 1.2, 0.42], pole: [0.5, 0.7, 0.0] }, r: { hand: [-0.02, 1.25, 0.3], pole: [-0.5, 0.7, 0.0] }, wrist: { l: [-Math.PI / 2, -Math.PI / 2, 0], r: [-Math.PI / 2, Math.PI / 2, 0] } },
};
// hands gripping a rope that runs over the right shoulder, in front of the chest
export const PULL_HAND: V3 = [0.0, 1.28, 0.24];
const POSES: Record<"pull" | "aim", Parameters<typeof armsTo>[1]> = {
  // character faces +z, so its right side is -x: "towards the centre" is +x for the right arm, -x for the left
  pull: { r: { elbow: [0.02, -0.27, 0.12], hand: [0.16, -0.12, 0.28] }, l: { elbow: [-0.02, -0.27, 0.15], hand: [-0.12, -0.08, 0.33] } },
  aim: { r: { elbow: [0.0, -0.25, 0.06], hand: [0.08, -0.08, 0.25] }, l: { elbow: [-0.15, -0.3, 0.3], hand: [-0.28, -0.06, 0.58] } },
};

// ---------- indoor work poses (2/12/2026): hand orientation, finger curl, held props, head turn ----------
export type HeldProp = "receiver" | "pointer" | "pencil";
const FINGERS = ["index", "middle", "ring", "pinky"] as const;
/** remember, in the bind pose, each hand's finger direction and each finger bone's curl axis (bone-local) */
const bindWork = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const oInv = o.getWorldQuaternion(new THREE.Quaternion()).invert();
  const fdir: Record<string, THREE.Vector3> = {};
  const curl: { bone: THREE.Object3D; axis: THREE.Vector3; k: number; finger: string; bind: THREE.Quaternion; last: THREE.Quaternion }[] = [];
  for (const s of ["l", "r"] as const) {
    const h = wpos(o, `hand_${s}`), m = wpos(o, `middle_01_${s}`);
    if (!h || !m) continue;
    const d = m.clone().sub(h).normalize();
    fdir[s] = d;
    // fingers bend towards the palm (palm faces down, -y, in the bind pose): axis = finger dir x down
    const axisW = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, -1, 0)).normalize();
    for (const f of [...FINGERS, "thumb"]) {
      for (const j of [1, 2, 3]) {
        const b = o.getObjectByName(`${f}_0${j}_${s}`);
        if (!b) continue;
        const bq = oInv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
        // the thumb closes across the palm about the finger axis instead
        const ax = f === "thumb" ? d.clone().multiplyScalar(s === "r" ? -1 : 1) : axisW;
        curl.push({ bone: b, axis: ax.clone().applyQuaternion(bq.invert()).normalize(), k: f === "thumb" ? 0.45 : j === 1 ? 0.55 : j === 2 ? 0.75 : 0.5, finger: f, bind: b.quaternion.clone(), last: new THREE.Quaternion(2, 2, 2, 2) });
      }
    }
  }
  const hb = o.getObjectByName("Head");
  const head = hb ? { bind: hb.quaternion.clone(), rel: oInv.clone().multiply(hb.getWorldQuaternion(new THREE.Quaternion())), last: new THREE.Quaternion(2, 2, 2, 2) } : undefined;
  // face landmarks (fix 5), measured on the base body's mesh in the bind pose relative to the Head bone (out/f5-head.mjs,
  // out/f5-eye.mjs): right ear canal, right mouth corner, right eye centre. Stored in the Head bone's own space so they
  // follow every head turn and the figure's scale.
  const lm: Record<string, THREE.Vector3> = {};
  if (hb) {
    const hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld);
    const L = (x: number, y: number, z: number) => hb.worldToLocal(o.localToWorld(hp.clone().add(new THREE.Vector3(x, y, z))));
    lm.origin = L(0, 0, 0);
    lm.ear = L(-0.09, 0.075, -0.003); // skin at the right ear
    lm.earCup = L(-0.107, 0.075, -0.003); // centre of a receiver's earpiece cup held on that ear
    // aim point for the handset axis: just above and in front of the right mouth corner. The handset (18.5 cm between
    // cups) is longer than ear -> mouth, so the mouthpiece cup itself ends ~2 cm further along, level with the mouth.
    lm.mouthpiece = L(-0.04, 0.03, 0.105);
    lm.eye = L(-0.034, 0.099, 0.083); // right eye centre
    lm.fx = L(0.1, 0, 0.025); // head's left (+x) direction, a little forward
    // palms over the ears (pose "ears"): centre of each palm just off the ear, and a point above it (finger direction)
    lm.palmEarR = L(-0.105, 0.07, -0.02);
    lm.palmEarL = L(0.105, 0.07, -0.02);
    lm.aboveEar = L(0, 0.2, -0.04);
  }
  const nb = o.getObjectByName("neck_01");
  const neck = nb ? { bind: nb.quaternion.clone(), last: new THREE.Quaternion(2, 2, 2, 2) } : undefined;
  o.userData.work = { fdir, curl, head, lm, neck };
};
/** a face landmark (bindWork `lm`) in the character's own space, following the posed head */
const headPt = (o: THREE.Object3D, key: string) => {
  const h = o.getObjectByName("Head");
  const lm = (o.userData.work?.lm as Record<string, THREE.Vector3> | undefined)?.[key];
  if (!h || !lm) return null;
  h.updateWorldMatrix(true, false);
  return o.worldToLocal(h.localToWorld(lm.clone()));
};
/** rotate a bone by a rotation given in the character's own space (about the bone's pivot) */
const rotateBoneChar = (o: THREE.Object3D, b: THREE.Object3D, qChar: THREE.Quaternion) => {
  if (!b.parent) return;
  const oq = o.getWorldQuaternion(new THREE.Quaternion());
  const qW = oq.clone().multiply(qChar).multiply(oq.clone().invert());
  const world = qW.multiply(b.getWorldQuaternion(new THREE.Quaternion()));
  b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  b.updateWorldMatrix(false, true);
};
/** curl the fingers (0 = open, 1 = fist); `open` fingers stay straight (e.g. the index when pointing) */
export const curlFingers = (o: THREE.Object3D, side: "l" | "r", k: number, open: string[] = [], fromBind = true) => {
  const w = o.userData.work as ReturnType<typeof Object> & { curl: { bone: THREE.Object3D; axis: THREE.Vector3; k: number; finger: string; bind: THREE.Quaternion; last: THREE.Quaternion }[] };
  if (!w) return;
  for (const c of w.curl) {
    if (!c.bone.name.endsWith(`_${side}`)) continue;
    // always start from the BIND (straight) finger: the idle clips close the hand into a fist already, so curling on top of
    // the clip made flat palms into fists and pointing fingers into knuckles (review 4, G1). `fromBind = false` keeps the
    // clip's finger pose as the base (only for a clip whose fingers are wanted).
    const base = !fromBind && !c.bone.quaternion.equals(c.last) ? c.bone.quaternion.clone() : c.bind;
    const a = open.includes(c.finger) ? 0 : k * c.k * 1.9;
    c.bone.quaternion.copy(base).multiply(new THREE.Quaternion().setFromAxisAngle(c.axis, a));
    c.last.copy(c.bone.quaternion);
  }
};
/** turn a hand (character space) so its fingers point along `dir` and its palm faces `palm` as nearly as possible */
export const orientHand = (o: THREE.Object3D, side: "l" | "r", dir: THREE.Vector3, palm: THREE.Vector3) => {
  const bh = (o.userData.bindHand as Record<string, THREE.Quaternion> | undefined)?.[side];
  const fd = (o.userData.work?.fdir as Record<string, THREE.Vector3> | undefined)?.[side];
  const h = o.getObjectByName(`hand_${side}`);
  if (!bh || !fd || !h || !h.parent) return;
  const D = dir.clone().normalize();
  const q1 = new THREE.Quaternion().setFromUnitVectors(fd, D);
  // roll about the finger axis: bring the bind palm normal (down) onto the wanted palm direction
  const n1 = new THREE.Vector3(0, -1, 0).applyQuaternion(q1);
  const P = palm.clone().addScaledVector(D, -palm.dot(D)).normalize();
  n1.addScaledVector(D, -n1.dot(D)).normalize();
  const ang = Math.atan2(new THREE.Vector3().crossVectors(n1, P).dot(D), n1.dot(P));
  const q = new THREE.Quaternion().setFromAxisAngle(D, ang).multiply(q1).multiply(bh);
  const world = o.getWorldQuaternion(new THREE.Quaternion()).multiply(q);
  h.quaternion.copy(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  h.updateWorldMatrix(false, true);
};
/** a held object built along the bind-pose fingers of the right hand, in the fist */
const heldProp = (o: THREE.Object3D, kind: HeldProp) => {
  const h = wpos(o, "hand_r"), m = wpos(o, "middle_01_r");
  if (!h || !m) return;
  const d = m.clone().sub(h).normalize();
  const g = new THREE.Group();
  g.name = "heldProp";
  // grip point: in the closed fist, a little past the knuckles and below the palm
  g.position.copy(h).addScaledVector(d, 0.075).add(new THREE.Vector3(0, -0.035, 0));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); // prop's +y = finger direction
  const black = cm("#1A1917", 0.8);
  const add = (geo: THREE.BufferGeometry, mt: THREE.Material, p: V3, rx = 0) => {
    const me = new THREE.Mesh(geo, mt);
    me.position.set(...p);
    me.rotation.x = rx;
    me.castShadow = true;
    g.add(me);
  };
  if (kind === "receiver") {
    // field-telephone handset: handle with an earpiece cup above the fist and a mouthpiece below; cups face the palm side (-z here)
    add(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 10), black, [0, 0.0, 0]);
    add(new THREE.CylinderGeometry(0.03, 0.026, 0.035, 14), black, [0, 0.095, -0.02], Math.PI / 2 - 0.25);
    add(new THREE.CylinderGeometry(0.026, 0.022, 0.03, 14), black, [0, -0.09, -0.02], Math.PI / 2 + 0.25);
  } else if (kind === "pointer") {
    // plain wooden pointer stick, held like a pen; tip forward
    add(new THREE.CylinderGeometry(0.004, 0.008, 0.6, 8), cm("#7A5A36", 0.7), [0, 0.26, 0]);
  } else {
    // pencil: runs out past the curled fingertips so the point shows on the paper (review 4, item 11)
    add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.16, 6), cm("#5B6B3A", 0.6), [0, 0.075, -0.004]);
    add(new THREE.ConeGeometry(0.0045, 0.018, 6), cm("#C9B48A", 0.8), [0, 0.164, -0.004]);
  }
  if (kind === "receiver") {
    // (review 4) a handset lies ACROSS the palm: its long axis along the knuckle line (pinky -> index, earpiece on the
    // index side), cups facing the palm side (local -z = palm, which faces down in the bind pose)
    const K = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, -1, 0)).normalize();
    const Z = new THREE.Vector3(0, 1, 0).addScaledVector(K, -K.y).normalize();
    const X = new THREE.Vector3().crossVectors(K, Z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, K, Z));
  } else {
    // the prop's local z must be the palm side: rotate about the finger axis so -z points down (bind palm)
    const zNow = new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion);
    const want = new THREE.Vector3(0, -1, 0).addScaledVector(d, -d.y).normalize();
    zNow.addScaledVector(d, -zNow.dot(d)).normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(zNow, want).dot(d), zNow.dot(want));
    g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(d, ang));
  }
  attachWorld(o, "hand_r", g);
};
/** length from the wrist to the far end of a held prop, along the fingers (pointer tip, for "point") */
export const POINTER_REACH = 0.075 + 0.26 + 0.3;

type Reach = { l?: React.RefObject<THREE.Object3D | null>; r?: React.RefObject<THREE.Object3D | null> };
const _hq = new THREE.Quaternion();
/** turn the head towards a world point; never accumulates frame to frame (starts from the clip or bind rotation) */
export const turnHead = (o: THREE.Object3D, look: V3, k: number) => {
  const h = o.getObjectByName("Head");
  const w = o.userData.work as { head?: { bind: THREE.Quaternion; rel: THREE.Quaternion; last: THREE.Quaternion } } | undefined;
  if (!h || !h.parent || !w?.head) return;
  if (h.quaternion.equals(w.head.last)) h.quaternion.copy(w.head.bind);
  h.updateWorldMatrix(true, false);
  const oq = o.getWorldQuaternion(new THREE.Quaternion());
  const rel = oq.clone().invert().multiply(h.getWorldQuaternion(_hq));
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rel.clone().multiply(w.head.rel.clone().invert()));
  const hp = o.worldToLocal(h.getWorldPosition(new THREE.Vector3()));
  const want = o.worldToLocal(new THREE.Vector3(...look)).sub(hp).normalize();
  const dq = new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), new THREE.Quaternion().setFromUnitVectors(fwd, want), k);
  const world = oq.multiply(dq.multiply(rel));
  h.quaternion.copy(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  h.updateWorldMatrix(false, true);
  w.head.last.copy(h.quaternion);
};
/** the work poses: IK arms onto anchors, hands turned to the task, fingers curled round what they hold */
/** soft four-point star for muzzle flashes (canvas, made once) */
let _flashStar: THREE.Texture | null = null;
const flashStarTex = () => {
  if (_flashStar) return _flashStar;
  const N = 128, c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,220,150,0.8)");
  g.addColorStop(1, "rgba(255,160,60,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, N, N);
  // spikes
  x.globalCompositeOperation = "lighter";
  for (const [w, h] of [[N, N * 0.08], [N * 0.08, N]] as const) {
    const sg = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    sg.addColorStop(0, "rgba(255,230,170,0.9)");
    sg.addColorStop(1, "rgba(255,180,80,0)");
    x.fillStyle = sg;
    x.fillRect((N - w) / 2, (N - h) / 2, w, h);
  }
  _flashStar = new THREE.CanvasTexture(c);
  _flashStar.colorSpace = THREE.SRGBColorSpace;
  return _flashStar;
};
const workPose = (o: THREE.Object3D, pose: WorkPose, tt: number, seed: number, reach: Reach | undefined, holds: HeldProp | undefined, look: V3 | undefined, lookK: number, poseK = 1) => {
  o.updateWorldMatrix(true, true);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const anchor = (ref?: React.RefObject<THREE.Object3D | null>) => {
    const a = ref?.current;
    if (!a) return null;
    a.updateWorldMatrix(true, false);
    return o.worldToLocal(a.getWorldPosition(new THREE.Vector3()));
  };
  if (look) turnHead(o, look, lookK);
  o.updateWorldMatrix(true, true);
  const sh = { l: boneLocal(o, "upperarm_l"), r: boneLocal(o, "upperarm_r") };
  const breathe = Math.sin(tt * 1.4 + seed) * 0.006;
  // palm flat on a surface: `at` = centre of the palm on the surface
  const palmDown = (side: "l" | "r", at: THREE.Vector3) => {
    const sx = side === "r" ? -1 : 1;
    // fingers point away from the body; when the man leans far over the table his shoulder is AHEAD of a palm near the
    // edge, and "away from the shoulder" turned the fingers back towards him (fix 5, N4): keep them pointing forward
    const back = at.clone().sub(sh[side]).setY(0);
    back.z = Math.max(back.z, 0.12);
    back.normalize();
    const wrist = at.clone().addScaledVector(back, -0.075).add(V(0, 0.03 + breathe, 0));
    ikArm(o, side, wrist.toArray() as V3, sh[side].clone().add(V(sx * 0.45, -0.35, -0.35)).toArray() as V3, 0);
    devMark(o, "palm_" + side, at, "#ff00ff");
    devMark(o, "wrist_" + side, wrist, "#00ffff");
    devMark(o, "sh_" + side, sh[side], "#ffff00");
    orientHand(o, side, back.clone().add(V(-sx * 0.3, -0.03, 0)), V(0, -1, 0));
    curlFingers(o, side, 0.1);
  };
  const lAt = anchor(reach?.l), rAt = anchor(reach?.r);
  const restL = sh.l.clone().add(V(0.05, -0.45, 0.4)), restR = sh.r.clone().add(V(-0.05, -0.45, 0.4));
  // hands clamped over the ears against a gun's blast (owner 2/12/2026, 2:35: a man sitting idle beside a firing gun "means
  // nothing"). `poseK` 0..1 blends from the clip's own hands to the ears; fingers point up the side of the head, palms in.
  if (pose === "ears") {
    if (poseK <= 0.001) return;
    const o0 = headPt(o, "origin"), up = headPt(o, "aboveEar");
    for (const side of ["l", "r"] as const) {
      const pe = headPt(o, side === "l" ? "palmEarL" : "palmEarR");
      if (!pe || !o0 || !up) continue;
      const fingers = up.clone().sub(o0).normalize();
      const inward = o0.clone().sub(pe).setComponent(1, 0).normalize();
      const target = pe.clone().addScaledVector(fingers, -0.075).addScaledVector(inward, -0.02);
      const cur = boneLocal(o, `hand_${side}`);
      const wrist = cur.clone().lerp(target, poseK);
      const sx = side === "r" ? -1 : 1;
      ikArm(o, side, wrist.toArray() as V3, sh[side].clone().add(V(sx * 0.35, -0.3, 0.15)).toArray() as V3, 0);
      if (poseK > 0.5) orientHand(o, side, fingers, inward);
      curlFingers(o, side, 0.15);
    }
    return;
  }
  if (pose === "table" || pose === "write") {
    palmDown("l", lAt ?? restL);
    palmDown("r", rAt ?? restR);
    if (pose === "write") curlFingers(o, "r", 0.5);
    return;
  }
  if (pose === "point") {
    palmDown("l", lAt ?? restL);
    const tip = rAt ?? sh.r.clone().add(V(0.1, -0.35, 0.65));
    const d = tip.clone().sub(sh.r.clone().add(V(0, 0.1, 0))).normalize();
    const L = holds === "pointer" ? POINTER_REACH : 0.19;
    const wrist = tip.clone().addScaledVector(d, -L);
    ikArm(o, "r", wrist.toArray() as V3, sh.r.clone().add(V(-0.45, -0.4, -0.2)).toArray() as V3, 0);
    orientHand(o, "r", d, V(0.2, -1, 0));
    curlFingers(o, "r", holds === "pointer" ? 0.85 : 1, holds === "pointer" ? [] : ["index"]);
    return;
  }
  // phone (review 4): receiver across the palm, earpiece ON the ear, mouthpiece at the mouth; palm towards the cheek.
  // The hand frame follows the handset: knuckle line (pinky -> index) = mouth -> ear, palm = towards the face,
  // so the fingers point forward (F x D) and wrap round the handle, the index on top under the earpiece.
  // (fix 5, item 13) the handset axis runs from the earpiece cup ON the ear to the mouthpiece just in front of the mouth
  // corner, both read from the posed head (face landmarks), not guessed from the Head bone (the old "mouth" was 5 cm low,
  // under the jaw)
  const hd = boneLocal(o, "Head");
  const ear = headPt(o, "earCup") ?? hd.clone().add(V(-0.107, 0.075, -0.003));
  const mouth = headPt(o, "mouthpiece") ?? hd.clone().add(V(-0.04, 0.03, 0.105));
  const D = ear.clone().sub(mouth).normalize();
  const hx = (headPt(o, "fx") ?? V(0.1, 0, 0.025)).sub(headPt(o, "origin") ?? V(0, 0, 0));
  const F = hx.addScaledVector(D, -hx.dot(D)).normalize(); // from the handset towards the face
  const fd = new THREE.Vector3().crossVectors(F, D).normalize();
  // handle centre: 9.5 cm below the earpiece cup along the handset; the cups sit 2 cm on the face side of the handle
  const grip = ear.clone().addScaledVector(D, -0.095).addScaledVector(F, -0.02);
  const wrist = grip.clone().addScaledVector(fd, -0.075).addScaledVector(F, -0.035);
  devMark(o, "ear", ear, "#ff0000");
  devMark(o, "mouth", mouth, "#0000ff");
  ikArm(o, "r", wrist.toArray() as V3, sh.r.clone().add(V(-0.35, -0.45, 0.1)).toArray() as V3, 0);
  orientHand(o, "r", fd, F);
  curlFingers(o, "r", 0.8);
  if (lAt) palmDown("l", lAt);
};

// ---------- firing schedule (fix 5, owner): MAT-49 bursts, MAS-36 single bolt-action shots ----------
const h01 = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** MAT-49 (submachine gun, automatic): 3–6 rounds per burst at 10 rounds/s, then a pause of `shootEvery` */
export const BURST_GAP = 0.1;
/** MAS-36 is bolt-action: never faster than one shot per 1.2 s */
export const BOLT_MIN = 1.2;
const shotOffset = (seed: number) => seed * 0.37;
/**
 * Times (seconds, same clock as the Trooper's `t`) of every round fired between t0 and t1 by a figure with `pose="aim"`,
 * carrying `kind` (see `trooperGun`), with `shootEvery` = pause between bursts (MAT-49) or between shots (MAS-36).
 * One gunshot sound per returned time (sound.tsx).
 */
export const shotTimes = (kind: WeaponKind, shootEvery: number | undefined, seed: number, t0: number, t1: number): number[] => {
  const out: number[] = [];
  if (!shootEvery || shootEvery <= 0 || t1 < t0) return out;
  const off = shotOffset(seed);
  if (kind === "mat49") {
    const P = shootEvery + 6 * BURST_GAP;
    for (let k = Math.floor((t0 + off) / P) - 1; k * P - off <= t1; k++) {
      const s = k * P - off;
      const n = 3 + Math.floor(h01(seed, k) * 4);
      for (let j = 0; j < n; j++) {
        const t = s + j * BURST_GAP;
        if (t >= t0 && t <= t1) out.push(t);
      }
    }
  } else {
    const P = Math.max(shootEvery, BOLT_MIN);
    for (let k = Math.ceil((t0 + off) / P); k * P - off <= t1; k++) out.push(k * P - off);
  }
  return out;
};
/** which weapon a Trooper of this side and seed carries (for shotTimes) */
export const trooperGun = (side: Side, seed: number): WeaponKind => gunKind(side, seed);
/** state of the gun at time t: seconds since the last round, rounds fired so far in the current burst */
const fireState = (kind: WeaponKind, shootEvery: number | undefined, seed: number, t: number) => {
  const span = (shootEvery ?? 0) + 1 + 6 * BURST_GAP;
  const shots = shotTimes(kind, shootEvery, seed, t - span, t);
  if (!shots.length) return { since: 99, inBurst: 0 };
  const last = shots[shots.length - 1];
  let n = 1;
  for (let i = shots.length - 2; i >= 0 && shots[i + 1] - shots[i] < BURST_GAP * 1.5; i--) n++;
  return { since: t - last, inBurst: n };
};

export const Trooper: React.FC<{
  side: Side;
  pos: V3;
  rotY?: number;
  clip: string;
  t: number;
  seed?: number;
  hat?: boolean;
  scale?: number;
  pose?: PoseName;
  /** forward lean (rad) about the feet, e.g. straining on a rope */
  lean?: number;
  /** when aiming: seconds between shots (muzzle flash on the rifle in the hands) */
  shootEvery?: number;
  /** world-space anchors the hands must hold (e.g. a handlebar grip): overrides the pose's built-in targets */
  reach?: { l?: React.RefObject<THREE.Object3D | null>; r?: React.RefObject<THREE.Object3D | null> };
  /** object held in the right fist (work poses): telephone receiver, pointer stick, pencil */
  holds?: HeldProp;
  /** field kit (pack, bedroll, slung rifle); off for officers indoors. Default on. */
  kit?: boolean;
  /** world point the head turns towards (work poses only), and how far (0..1) */
  look?: V3;
  lookK?: number;
  /** blend 0..1 of a pose that comes and goes ("ears": hands up over the ears, eyes shut) */
  poseK?: number;
  /** receives the held prop (e.g. to run a telephone cord to the receiver) */
  holdRef?: React.MutableRefObject<THREE.Object3D | null>;
  /** cloth colour overrides and a collar (see DressOpts); pass a memoised/constant object */
  dressOpts?: DressOpts;
  /** crossfade to a second clip on the same clock (0 = clip, 1 = clipB); ramp over ~0.35 s for a soft stand <-> crouch */
  clipB?: string;
  blend?: number;
  /** (3/12/2026, civilians.tsx) own pose run every frame after the clip and `lean` (IK helpers exported above);
   *  replaces `pose`. Pass a memoised function. */
  customPose?: (o: THREE.Object3D, t: number) => void;
  /** (4/12/2026, b03 P3) with `kit`: false = pack and bedroll only, no slung rifle (e.g. regroupment north, rifles unsourced) */
  rifle?: boolean;
}> = ({ side, pos, rotY = 0, clip, t, seed = 1, hat = true, scale = 1, pose, lean = 0, shootEvery, reach, holds, kit = true, look, lookK = 0.7, holdRef, dressOpts, clipB, blend, poseK = 1, customPose, rifle: slungRifle = true }) => {
  const soldierKit = (dressOpts?.kit ?? "soldier1954") === "soldier1954";
  const r = rng(seed * 7 + 3);
  const cloth = SKIN[seed % SKIN.length]; // the mannequin is the body; the uniform is dressed on top
  const joints = shade(cloth, 0.92).getStyle();
  const recolor = useCallback((m: string) => (m === "M_Main" ? cloth : m === "M_Joints" ? joints : undefined), [cloth, joints]);
  const attach = useCallback(
    (o: THREE.Object3D) => {
      // remember each hand's bind-pose orientation (palm down) in the character's own space
      o.updateMatrixWorld(true);
      const bindHand: Record<string, THREE.Quaternion> = {};
      for (const s2 of ["l", "r"]) {
        const h = o.getObjectByName(`hand_${s2}`);
        if (h) bindHand[s2] = h.getWorldQuaternion(new THREE.Quaternion());
      }
      o.userData.bindHand = bindHand;
      if (customPose || (pose && (WORK_POSES.includes(pose as WorkPose) || IK_POSES[pose] || pose === "aim" || pose === "port"))) bindWork(o);
      if (holds) {
        heldProp(o, holds);
        if (holdRef) holdRef.current = o.getObjectByName("heldProp") ?? null;
      }
      dress(o, side, seed, !!BASE_BODY, dressOpts);
      if (BASE_BODY) upgradeFace(o, { seed });
      if (hat) {
        const h =
          side === "french"
            ? seed % 2
              ? helmetFrench(shade("#4A4E38", 0.9 + r() * 0.2).getStyle())
              : bushHat(shade("#8C8760", 0.85 + r() * 0.25).getStyle())
            : side === "pavn"
              ? helmetPavn("#8E8A5E", seed)
              : seed % 4 === 1
                ? headscarf()
                : conicalHat();
        hang(o, "Head", h, [0, side === "french" && !(seed % 2) ? 0.19 : side === "pavn" ? 0.155 : 0.17, -0.005]);
      }
      if (pose === "aim" || pose === "port") {
        // period rifle in the hands (weapons.tsx): MAS-36 for the French Union; the Việt Minh with captured MAS-36 / MAT-49
        // (sources-pending-weapons.md). Placed each frame: butt in the shoulder, hands IK'd onto the gun's own grip anchors.
        const rifle = new THREE.Group();
        rifle.name = "handRifle";
        const g = buildWeapon(gunKind(side, seed), { woodTone: 0.9 + r() * 0.2 });
        // weapons.tsx builds the bolt handle (MAS-36) / ejection port (MAT-49) on +X, which for a figure facing +z is his
        // LEFT; mirror so they are on the shooter's right as on the real guns (review 4 side finding, 2/12/2026)
        g.scale.x = -1;
        rifle.add(g);
        g.updateMatrixWorld(true);
        rifle.userData.butt = weaponAnchor(g, "butt").clone();
        rifle.userData.kind = gunKind(side, seed);
        dullBright(g);
        // muzzle flash: a cone along the bore + a camera-facing star (owner 2/12/2026, 2:22: "no flash" — the bare cone
        // was 7 cm wide and seen end-on or edge-on it vanished). Both far over the bloom threshold.
        const flash = new THREE.Group();
        flash.name = "muzzleFlash";
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFE2A0").multiplyScalar(8), transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }));
        cone.rotation.x = Math.PI / 2;
        cone.position.z = 0.22;
        cone.layers.set(2);
        flash.add(cone);
        const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashStarTex(), color: new THREE.Color("#FFB458").multiplyScalar(6), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
        star.scale.setScalar(0.42);
        star.position.z = 0.08;
        star.layers.set(2);
        flash.add(star);
        flash.position.copy(weaponAnchor(g, "muzzle"));
        flash.visible = false;
        rifle.add(flash);
        o.add(rifle);
      }
      if (side !== "porter" && kit && soldierKit) {
        const p = pack(shade(side === "french" ? "#4B4E3A" : "#6F6A48", 0.9 + r() * 0.2).getStyle());
        hang(o, "spine_03", p, [0, 0.02, -0.17]);
        const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), mat(side === "french" ? "#5C5A45" : "#8A8466"));
        roll.rotation.z = Math.PI / 2;
        hang(o, "spine_03", roll, [0, 0.22, -0.18]);
        if (side === "pavn") {
          // camouflage sprigs tucked into the pack
          for (let i = 0; i < 6; i++) {
            const leaf = new THREE.Mesh(new THREE.TetrahedronGeometry(0.07, 0), mat(shade("#5E7044", 0.8 + r() * 0.4).getStyle()));
            leaf.rotation.set(r() * 3, r() * 3, r() * 3);
            hang(o, "spine_03", leaf, [(r() - 0.5) * 0.25, 0.15 + r() * 0.2, -0.22 - r() * 0.05]);
          }
        }
        // the same period rifle slung diagonally across the back, barrel up
        const rifle = new THREE.Group();
        const sg = buildWeapon(gunKind(side, seed));
        dullBright(sg);
        sg.scale.x = -1; // bolt on the correct side (see the hand-held rifle above)
        sg.rotation.x = -Math.PI / 2; // barrel (+z) up
        sg.position.y = 0.05;
        rifle.add(sg);
        rifle.rotation.z = side === "french" ? 0.28 : -0.28; // (review 4) steeper: the barrel clears the helmet brim
        if (pose !== "aim" && pose !== "port" && slungRifle) hang(o, "spine_03", rifle, [0, -0.1, -0.34]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [side, seed, hat, pose, holds, kit, dressOpts, !!customPose, slungRifle],
  );
  const poseFn = useCallback(
    (o: THREE.Object3D, tt: number) => {
      if (!pose && !customPose) return;
      if (lean) {
        // lean = bend at the hips and back only; legs stay on the ground (tilting the whole body pushed the front foot into the earth)
        o.updateWorldMatrix(true, true);
        const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        for (const [bn, f] of [["spine_01", 0.3], ["spine_02", 0.35], ["spine_03", 0.35]] as const) {
          const b = o.getObjectByName(bn);
          if (!b || !b.parent) continue;
          const qw = new THREE.Quaternion().setFromAxisAngle(axis, lean * f).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
          b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw));
          b.updateWorldMatrix(false, true);
        }
      }
      if (customPose) {
        customPose(o, tt);
        return;
      }
      if (!pose) return;
      if (WORK_POSES.includes(pose as WorkPose)) {
        workPose(o, pose as WorkPose, tt, seed, reach, holds, look, lookK, poseK);
        if (pose === "ears") setEyesShut(o, poseK > 0.6, new THREE.Color(SKIN[seed % SKIN.length]));
        return;
      }
      const ik = IK_POSES[pose];
      if (ik) {
        // small sway with the walk so the arms are never frozen
        const sw = Math.sin(tt * 5.2 + seed) * 0.015;
        // targets are given before the body lean: rotate them into the leaned body frame
        const L = (v: V3): V3 => v; // targets are in the character's (upright) frame
        const anchor = (ref?: React.RefObject<THREE.Object3D | null>): V3 | null => {
          const a = ref?.current;
          if (!a) return null;
          a.updateWorldMatrix(true, false);
          o.updateWorldMatrix(true, false);
          return o.worldToLocal(a.getWorldPosition(new THREE.Vector3())).toArray() as V3;
        };
        // the wrist sits behind and a little above the bar the fist closes round: aim it just under the anchor
        const al = anchor(reach?.l);
        const ar = anchor(reach?.r);
        const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
        if (ik.wrist && !WRIST_TRY.v && o.userData.work) {
          // (review 4, G3) rope over the RIGHT shoulder, dropping down the front of the chest; both fists closed round it,
          // STACKED on the vertical rope: upper fist (right) at the upper chest, lower fist (left) 11 cm below, knuckles forward,
          // palm to the chest, thumb up. The targets follow the bent spine (chest frame from the bones), not the scene's
          // guesses of the lean; the rope itself is drawn through `fistCentre` after posing (kit2 LiveRope).
          o.updateWorldMatrix(true, true);
          const cf = chestFrame(o);
          const tug = Math.sin(tt * 2 * Math.PI * 0.9 + seed) * 0.012;
          const f1 = cf.shR.clone().addScaledVector(cf.up, -0.035 + tug).addScaledVector(cf.fwd, 0.17).add(V(0.01, 0, 0));
          const f2 = f1.clone().addScaledVector(cf.up, -0.105);
          // wrist from the fist hole: hole = wrist + 7.5 cm along the fingers + 3 cm towards the palm (palm = -fwd)
          const X = V(1, 0, 0);
          const wr = f1.clone().addScaledVector(X, -0.075).addScaledVector(cf.fwd, 0.03);
          const wl = f2.clone().addScaledVector(X, 0.075).addScaledVector(cf.fwd, 0.03);
          ikArm(o, "r", wr.toArray() as V3, cf.shR.clone().add(V(-0.45, -0.35, -0.15)).toArray() as V3, 0);
          ikArm(o, "l", wl.toArray() as V3, cf.shL.clone().add(V(0.45, -0.4, -0.1)).toArray() as V3, 0);
          orientHand(o, "r", X, cf.fwd.clone().negate());
          orientHand(o, "l", X.clone().negate(), cf.fwd.clone().negate());
          curlFingers(o, "r", 1);
          curlFingers(o, "l", 1);
          o.updateWorldMatrix(true, true);
          devMark(o, "f1", f1, "#ff0000");
          devMark(o, "f2", f2, "#0000ff");
          devMark(o, "wr", wr, "#ffff00");
          return;
        }
        if (pose === "bike" && o.userData.work) {
          // (review 4, G2) left hand closed round the horizontal handlebar grip from above (knuckles forward, fingers wrapping
          // under the bar); right hand FLAT on top of the rice sack (palm down, fingers relaxed, natural wrist)
          if (al) {
            const D = V(0.12, -0.35, 1).normalize();
            const g = V(...al);
            // (fix 5, item 9) fist centred on the grip axis: wrist 2 cm higher along the back of the hand than before
            const wrist = g.clone().add(V(0, 0.03, 0)).addScaledVector(V(0, 1, 0.2).normalize(), 0.02).addScaledVector(D, -0.065);
            ikArm(o, "l", wrist.toArray() as V3, L(ik.l.pole), 0);
            orientHand(o, "l", D, V(0, -1, -0.2));
            curlFingers(o, "l", 0.95);
          } else ikArm(o, "l", L([ik.l.hand[0], ik.l.hand[1] + sw, ik.l.hand[2]]), L(ik.l.pole), 0);
          if (ar) {
            const D = V(-0.15, -0.12, 1).normalize();
            const at = V(...ar);
            const wrist = at.clone().addScaledVector(D, -0.07).add(V(0, 0.03 + sw * 0.3, 0));
            ikArm(o, "r", wrist.toArray() as V3, L(ik.r.pole), 0);
            orientHand(o, "r", D, V(0, -1, 0));
            curlFingers(o, "r", 0.18);
          } else ikArm(o, "r", L([ik.r.hand[0], ik.r.hand[1] - sw, ik.r.hand[2]]), L(ik.r.pole), 0);
          return;
        }
        {
          const tl = al ? ([al[0], al[1] - 0.045, al[2]] as V3) : L([ik.l.hand[0], ik.l.hand[1] + sw, ik.l.hand[2]]);
          const tr = ar ? ([ar[0], ar[1] - 0.02, ar[2]] as V3) : L([ik.r.hand[0], ik.r.hand[1] - sw, ik.r.hand[2]]);
          ikArm(o, "l", tl, L(ik.l.pole), reach?.l ? 0.075 : 0);
          ikArm(o, "r", tr, L(ik.r.pole), reach?.r ? 0.06 : 0);
        }
        // dev fallback (WRIST_TRY, or no bind data): fixed wrist Euler per side
        const bh = o.userData.bindHand as Record<string, THREE.Quaternion> | undefined;
        if (bh) {
          const rootQ = o.getWorldQuaternion(new THREE.Quaternion());
          const wr = (ik.wrist && WRIST_TRY.v) || ik.wrist || WRIST_DEFAULT;
          for (const s2 of ["l", "r"] as const) {
            const [pitch, yaw, roll] = wr[s2];
            const h = o.getObjectByName(`hand_${s2}`);
            if (!h || !h.parent || !bh[s2]) continue;
            const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")).multiply(bh[s2]);
            const world = rootQ.clone().multiply(want);
            const parentQ = h.parent.getWorldQuaternion(new THREE.Quaternion());
            h.quaternion.copy(parentQ.invert().multiply(world));
            h.updateWorldMatrix(false, true);
          }
        }
        return;
      }
      if (pose === "pull") {
        // tug on the rope in step with the walk
        const tug = Math.sin(tt * 2 * Math.PI * 0.9 + seed) * 0.04;
        const P = POSES.pull;
        armsTo(o, { l: { elbow: P.l.elbow, hand: [P.l.hand[0], P.l.hand[1] + tug, P.l.hand[2] - tug] }, r: { elbow: P.r.elbow, hand: [P.r.hand[0], P.r.hand[1] + tug, P.r.hand[2] - tug] } });
        return;
      }
      const rifle = pose === "aim" || pose === "port" ? o.getObjectByName("handRifle") : undefined;
      if (!rifle && pose === "aim") armsTo(o, POSES.aim);
      if (pose === "aim" || pose === "port") {
        if (rifle) {
          o.updateWorldMatrix(true, true);
          const sh = boneLocal(o, "upperarm_r");
          const port = pose === "port";
          const gKind = (rifle.userData.kind as WeaponKind) ?? "mas36";
          const fs = port ? { since: 99, inBurst: 0 } : fireState(gKind, shootEvery, seed, tt);
          const since = fs.since;
          // recoil: MAS-36 one hard kick per shot; MAT-49 a small kick per round and the muzzle climbing through the burst,
          // settling after it
          const kick = gKind === "mat49" ? (since < BURST_GAP ? 0.45 * Math.exp(-since * 30) : 0) : since < 0.25 ? Math.exp(-since * 22) : 0;
          const climb = gKind === "mat49" && fs.inBurst > 0 ? Math.min(fs.inBurst, 6) * 0.012 * Math.exp(-Math.max(0, since - BURST_GAP) * 5) : 0;
          // MAS-36 bolt cycle: the trigger hand goes up to the bolt handle and back between shots
          const bolt = gKind !== "mat49" && !port && since > 0.35 && since < 1.0 ? Math.sin((Math.PI * (since - 0.35)) / 0.65) : 0;
          if (port) {
            // across the chest, in the chest's own plane (follows the bent spine, so a crouched runner keeps it in front
            // of the chest and the muzzle goes forward-up, never into the ground): butt low on the right, muzzle past the
            // left shoulder, the gun 18 cm in front of the chest
            const cf = chestFrame(o);
            const Bz = new THREE.Vector3(0.5, 0, 0).addScaledVector(cf.up, 0.85).normalize();
            // sights face out from the chest and up (magazine / housing down towards the belt)
            const Bo = cf.fwd.clone().add(new THREE.Vector3(0, 1, 0));
            const By = Bo.addScaledVector(Bz, -Bo.dot(Bz)).normalize();
            const Bx = new THREE.Vector3().crossVectors(By, Bz);
            rifle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Bx, By, Bz));
            const hip = cf.shR.clone().add(new THREE.Vector3(0.02, 0, 0)).addScaledVector(cf.up, -0.42).addScaledVector(cf.fwd, 0.2);
            const buttL = (rifle.userData.butt as THREE.Vector3).clone().applyQuaternion(rifle.quaternion);
            rifle.position.copy(hip.sub(buttL));
          } else {
            // butt plate in the right shoulder pocket (a little inside the shoulder joint), barrel forward, tiny yaw inwards
            rifle.rotation.set(-0.04 - kick * 0.12 - climb, 0.05, 0);
            const pocket = sh.clone().add(new THREE.Vector3(0.04, -0.02, 0.07 - kick * 0.05));
            const buttL = (rifle.userData.butt as THREE.Vector3).clone().applyEuler(rifle.rotation);
            rifle.position.copy(pocket.sub(buttL));
          }
          rifle.updateWorldMatrix(true, true);
          const gun = rifle.children[0];
          if (!port && o.userData.work?.lm?.eye) {
            // (fix 5, item 21) cheek on the stock: the right eye 7 cm behind the rear sight, on the line of sight. Head looks
            // along the barrel; the neck bends (down and towards the stock, which also tilts the head) to bring the eye
            // onto the line; whatever is left (≤ 3 cm) is taken up by raising the gun in the shoulder.
            const W = o.userData.work as { neck?: { bind: THREE.Quaternion; last: THREE.Quaternion } };
            const nb = o.getObjectByName("neck_01");
            if (nb && W.neck) {
              if (nb.quaternion.equals(W.neck.last)) nb.quaternion.copy(W.neck.bind);
              nb.updateWorldMatrix(true, true);
            }
            const gzW = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(gun.getWorldQuaternion(new THREE.Quaternion())));
            const eyeT = () => o.worldToLocal(weaponAnchor(gun, "sight")).addScaledVector(gzW, -0.07);
            let total = 0;
            for (let i = 0; i < 4; i++) {
              const et = eyeT();
              turnHead(o, o.localToWorld(et.clone().addScaledVector(gzW, 5)).toArray() as V3, 1);
              if (!nb || i === 3) break;
              const eye = headPt(o, "eye")!;
              const pv = boneLocal(o, "neck_01");
              const a = eye.clone().sub(pv).normalize(), b = et.clone().sub(pv).normalize();
              const ang = Math.min(Math.acos(Math.min(1, a.dot(b))), 0.3, 0.65 - total);
              if (ang < 0.002) continue;
              total += ang;
              const axis = new THREE.Vector3().crossVectors(a, b).normalize();
              rotateBoneChar(o, nb, new THREE.Quaternion().setFromAxisAngle(axis, ang));
            }
            if (nb && W.neck) W.neck.last.copy(nb.quaternion);
            const eye = headPt(o, "eye")!;
            const res = eye.clone().sub(eyeT());
            if (res.length() > 0.03) res.setLength(0.03);
            rifle.position.add(res);
            rifle.updateWorldMatrix(true, true);
          }
          const toL = (n: "gripR" | "gripL" | "sight"): V3 => o.worldToLocal(weaponAnchor(gun, n)).toArray() as V3;
          // (review 4, G4) hands placed and turned in the GUN's frame (it pitches with the recoil), not the body's
          const gq = o.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(gun.getWorldQuaternion(new THREE.Quaternion()));
          const gy = new THREE.Vector3(0, 1, 0).applyQuaternion(gq), gz = new THREE.Vector3(0, 0, 1).applyQuaternion(gq);
          // the SHOOTER's right (character faces +z, right = -x): barrel x up
          const gx = new THREE.Vector3().crossVectors(gz, gy).normalize();
          const V = (v: V3) => new THREE.Vector3(...v);
          const kind = gKind;
          // trigger hand: palm against the RIGHT side of the stock wrist / pistol grip, knuckles over the top, fingers
          // running down and forward and wrapping under to the left side (index at the trigger)
          const dR = gy.clone().multiplyScalar(-0.85).addScaledVector(gz, kind === "mat49" ? 0.25 : 0.5).addScaledVector(gx, -0.15).normalize();
          const holeR = V(toL("gripR")).addScaledVector(gx, kind === "mat49" ? 0.03 : 0.032);
          if (bolt > 0) holeR.addScaledVector(gy, 0.07 * bolt).addScaledVector(gx, 0.03 * bolt).addScaledVector(gz, 0.05 * bolt);
          const wristR = holeR.clone().addScaledVector(dR, -0.07).addScaledVector(gx, 0.02);
          ikArm(o, "r", wristR.toArray() as V3, sh.clone().add(port ? new THREE.Vector3(-0.35, -0.5, -0.25) : new THREE.Vector3(-0.45, -0.15, -0.25)).toArray() as V3, 0);
          orientHand(o, "r", dR, gx.clone().negate());
          // (fix 5, N7) a fist round the grip in every pose (the port MAT-49 hand read as open)
          curlFingers(o, "r", (port ? 0.95 : 0.85) - 0.35 * bolt);
          const gl = V(toL("gripL"));
          if (kind === "mat49") {
            // support hand round the magazine housing from the left: palm on its left face, fingers wrapping round the front
            const dL = gz.clone().multiplyScalar(0.75).addScaledVector(gy, -0.35).addScaledVector(gx, 0.3).normalize();
            const wristL = gl.clone().addScaledVector(gx, -0.035).addScaledVector(gy, 0.02).addScaledVector(dL, -0.06);
            ikArm(o, "l", wristL.toArray() as V3, port ? [0.5, 0.8, 0.0] : [0.55, 0.9, 0.2], 0);
            orientHand(o, "l", dL, gx);
            // (fix 5, N6) the thumb lies along the left face of the housing; curling it across the palm crossed the fingers
            curlFingers(o, "l", 0.85, ["thumb"]);
          } else {
            // rifles: support hand UNDER the forend, the wood lying across the palm; fingers to the right side, curled up round it
            const dL = gx.clone().multiplyScalar(0.75).addScaledVector(gz, 0.55).addScaledVector(gy, 0.1).normalize();
            const wristL = gl.clone().addScaledVector(gy, -0.04).addScaledVector(dL, -0.06);
            ikArm(o, "l", wristL.toArray() as V3, port ? [0.5, 0.8, 0.0] : [0.45, 0.85, 0.3], 0);
            orientHand(o, "l", dL, gy);
            curlFingers(o, "l", 0.7);
          }
          const fl = rifle.getObjectByName("muzzleFlash");
          if (fl) {
            // one flash per round: one frame for the MAT-49 (rounds 3 frames apart), two for the MAS-36
            fl.visible = !port && since < (gKind === "mat49" ? 0.034 : 0.1);
            fl.scale.setScalar((gKind === "mat49" ? 0.65 : 0.8) + ((seed * 7 + Math.floor(tt * 30)) % 5) * 0.1);
          }
        }
      }
    },
    [pose, shootEvery, seed, lean, reach, holds, look, lookK, poseK, customPose],
  );
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Model file={BASE_BODY ?? MANNEQUIN} animFile={MANNEQUIN} scale={scale * (0.95 + ((seed * 37) % 10) * 0.01)} clip={clip} clipB={clipB} blend={blend} t={t} recolor={recolor} attach={attach} pose={pose || customPose ? poseFn : undefined} />
    </group>
  );
};

/**
 * Ground speed (m/s) of each in-place clip at playback rate 1, measured from the planted foot (out/gait.mjs).
 * Play a clip at rate = moving speed / GAIT[clip], otherwise the feet slide and the walk looks jerky.
 */
export const GAIT: Record<string, number> = { Walk_Loop: 0.923, Push_Loop: 0.252, Crouch_Fwd_Loop: 0.712 };
/** clip time for a figure that has covered `metres` with clip `clip` */
export const gaitTime = (clip: string, metres: number) => metres / (GAIT[clip] ?? 1);

/** heading (rad, +x forward convention used by makePath) -> rotY for +z-forward models */
export const faceZ = (heading: number) => heading + Math.PI / 2;
