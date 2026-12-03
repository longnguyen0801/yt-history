// b02 Part 4 day shots: terrain colouring and ground detail for the karst country SW of Hà Nội (Copernicus DEM, real relief).
// QA p4-1: far DEM band cream and blotchy (hashed 150 m field cells on 185 m vertices), hills like pale clay, no trees.
// Here: ONE smooth colour function in world coordinates for both crops (near and far match), valley floor found from LOCAL
// relief (inner karst valleys sit at 80–150 m, the delta at 4 m), forest/scrub on slopes, grey limestone on steep faces,
// red-brown soil patches; no per-cell hash (no blocks). December dry season: stubble and a few green winter plots.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Dem, InstancedGlb } from "../../../../components/battle3d/dem";
import { fbm, rng, smooth } from "../../../../components/battle3d/tex";

const C = {
  stubble: new THREE.Color("#9A9065"),
  green: new THREE.Color("#6F8048"),
  plough: new THREE.Color("#7E6A4E"),
  forest: new THREE.Color("#3C5134"),
  forest2: new THREE.Color("#4A6038"),
  scrub: new THREE.Color("#66704A"),
  rock: new THREE.Color("#8C897E"),
  rockDark: new THREE.Color("#5E5D56"),
  soil: new THREE.Color("#7A5A40"),
};

/** colour at world x,z (metres), elevation e, slope (1 - normal.y), relief above the local floor (m) */
export const fieldWeight = (slope: number, relief: number) => 1 - smooth(6, 26, relief + slope * 120);
export const rockWeight = (x: number, z: number, slope: number) => Math.min(1, smooth(0.2, 0.42, slope) * (0.6 + 0.4 * fbm(x * 0.01, z * 0.01, 29, 2)));
export const groundColour = (out: THREE.Color, x: number, z: number, slope: number, relief: number) => {
  const field = fieldWeight(slope, relief);
  // fields: smooth large-scale mosaic (no cells), with stripy plots along a slowly turning direction
  const a = fbm(x * 0.0021, z * 0.0021, 5, 3);
  const b = fbm(x * 0.0009 + 3, z * 0.0009, 9, 2);
  out.copy(C.stubble).lerp(C.green, smooth(0.5, 0.7, a) * 0.8).lerp(C.plough, smooth(0.55, 0.72, b) * 0.6);
  const veg = new THREE.Color().copy(C.forest).lerp(C.forest2, fbm(x * 0.003, z * 0.003, 13, 3)).lerp(C.scrub, smooth(0.55, 0.75, fbm(x * 0.0016, z * 0.0016, 17, 3)) * 0.7);
  // soil patches on gentle slopes near the fields
  veg.lerp(C.soil, smooth(0.62, 0.74, fbm(x * 0.0035, z * 0.0035, 23, 3)) * (1 - smooth(0.25, 0.45, slope)) * 0.35);
  // limestone: steep faces, broken by vegetation ledges
  out.lerp(veg, 1 - field);
  out.multiplyScalar(0.9 + fbm(x * 0.012, z * 0.012, 37, 2) * 0.2);
  return out;
};

/** World-space ground detail in the shader (fields: blocks of narrow plots with pale dikes; forest: canopy speckle;
 *  limestone: vertical streaks). Every pattern fades out by fwidth before it drops under ~2 px (A25: no aliasing blocks
 *  or speckle from altitude); hash on cell indices taken mod 512 (no float-precision bands at km coordinates). */
let detail: THREE.MeshStandardMaterial | null = null;
const detailMat = () => {
  if (detail) return detail;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aKind;\nvarying vec2 vKind;\nvarying vec3 vWP;\nvarying vec3 vWN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = aKind;\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * normal);");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vKind;
varying vec3 vWP;
varying vec3 vWN;
float dh(vec2 i){ i = mod(i, 512.0); return fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); }
float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y); }
// canopy speckle on one projection plane (q in metres), fading by its own fwidth
float canopyN(vec2 q){ float f1 = fwidth(q.x / 6.0) + fwidth(q.y / 6.0);
  return dn(q / 6.0) * mix(0.65, 0.0, smoothstep(0.3, 0.8, f1)) + dn(q / 26.0) * 0.35 + mix(0.0, 0.325, smoothstep(0.3, 0.8, f1)); }
// limestone on a VERTICAL plane (u along the face, v = height): bedding rows ~3.5 m with staggered blocks 5–9 m, one tone per
// block, dark joints; joints fade by fwidth (A25). QA p4-4: blocks and shadowed joints instead of stretched smears.
float rockBlocks(vec2 q){
  // irregular beds: rows wobble by ~±1 bed, block length 3–14 m, joints broken (drawn only in part of each bed)
  float v = q.y / 3.2 + 1.1 * (dn(q / 17.0) - 0.5) + 0.4 * (dn(q / 5.0) - 0.5);
  float row = floor(v);
  float u = q.x / (3.0 + 11.0 * dh(vec2(row, 3.0))) + dh(vec2(row, 1.0)) + 0.3 * (dn(q / 7.0) - 0.5);
  vec2 c = vec2(floor(u), row);
  float tone = 0.6 + 0.55 * dh(c + 11.0) + 0.22 * (dn(q / 1.9) - 0.5);
  vec2 fr = fract(vec2(u, v)), fw = max(fwidth(vec2(u, v)), vec2(1e-4));
  float jv = smoothstep(0.0, 1.6 * fw.y + 0.03, fr.y);
  float ju = smoothstep(0.0, 1.6 * fw.x + 0.04, fr.x) * smoothstep(0.0, 1.6 * fw.x + 0.04, 1.0 - fr.x);
  jv = mix(1.0, jv, step(0.45, dh(c + 5.0)));
  ju = mix(1.0, ju, step(0.3, dh(c + 7.0)));
  float vis = 1.0 - smoothstep(0.25, 0.6, max(fw.x, fw.y));
  float ledge = mix(0.75, 1.0, smoothstep(0.0, 0.3, fr.y));
  // dark vertical water streaks (elongated noise in the face plane by design, not a projection stretch)
  float streak = smoothstep(0.55, 0.85, dn(vec2(q.x / 2.2, q.y / 38.0)));
  float detailV = tone * ledge * mix(0.55, 1.0, jv * ju);
  return mix(0.85 + 0.2 * (dn(q / 6.0) - 0.5), detailV, vis) * (1.0 - 0.45 * streak);
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec2 p = vWP.xz;
  // fields (A32 / QA p4-2 "parquet"): irregular blocks (noise-warped cells) of NARROW strips at the block's own angle,
  // close dun tones, thin dikes; everything fades by fwidth before it drops under ~2 px
  vec2 wq = p + 70.0 * vec2(dn(p / 260.0) - 0.5, dn(p / 260.0 + 9.0) - 0.5);
  vec2 bi = floor(wq / vec2(170.0, 120.0));
  float a = dh(bi) * 3.1416;
  float w = 4.0 + 4.0 * dh(bi + 7.0);
  float s = dot(p, vec2(cos(a), sin(a))) / w;
  float fs = fwidth(s);
  float strip = 0.95 + 0.1 * dh(vec2(floor(s), bi.x * 7.0 + bi.y));
  float dike = 1.0 - smoothstep(0.0, max(0.06, fs), fract(s));
  float fk = 1.0 - smoothstep(0.2, 0.55, fs);
  float blockTone = 0.9 + 0.2 * dh(bi + 3.0);
  float fieldM = blockTone * mix(1.0, strip * (1.0 + 0.1 * dike), fk);
  // triplanar weights (results blended, never coordinates: INBOX 149); xz-only noise smeared into vertical streaks on
  // the steep karst faces (QA p4-4 twoChutes)
  vec3 wn = normalize(vWN);
  vec3 tw = pow(abs(wn), vec3(4.0));
  tw /= (tw.x + tw.y + tw.z + 1e-5);
  vec2 qx = vec2(vWP.z, vWP.y), qz = vec2(vWP.x, vWP.y);
  // forest canopy
  float n = tw.y * canopyN(p) + tw.x * canopyN(qx) + tw.z * canopyN(qz);
  float forestM = 0.62 + 0.76 * n;
  // limestone: only on genuinely steep relief, as bedded blocks on the two vertical planes
  float steep = 1.0 - wn.y;
  float wz = tw.x / (tw.x + tw.z + 1e-5);
  float rockM = mix(rockBlocks(qz), rockBlocks(qx), wz);
  float rmask = smoothstep(0.42, 0.55, steep + (dn(p / 18.0) - 0.5) * 0.2) * (1.0 - 0.6 * smoothstep(0.55, 0.8, dn(p / 9.0 + 3.0)));
  float m = mix(forestM, fieldM, vKind.x);
  diffuseColor.rgb *= m;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.17, 0.158) * rockM, rmask);
}`,
      );
  };
  detail = m;
  return m;
};

/** DEM mesh with the day colouring. `off` = the crop centre in world coordinates (for noise continuity). */
const ZERO: [number, number] = [0, 0];
const SEA = new THREE.Color("#3D5866");
/** b03 P3 addition: `sea(x, z, e)` (dem-local metres, raw elevation) marks sea cells: flattened to −0.3 m and painted sea (Copernicus
 *  sets the sea to ~0 m; a separate sea plane z-fought with the 0–1 m coastal plain). */
export const DayDem: React.FC<{ dem: Dem; segs: number; off?: [number, number]; modElev?: (x: number, z: number, e: number) => number; sea?: (x: number, z: number, e: number) => boolean }> = ({ dem, segs, off = ZERO, modElev, sea }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(dem.sizeX, dem.sizeZ, segs, segs);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const E = (x: number, z: number) => (modElev ? modElev(x, z, dem.elev(x, z)) : dem.elev(x, z));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, sea && sea(x, z, dem.elev(x, z)) ? -0.3 : E(x, z));
    }
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const col = new Float32Array(p.count * 3), kind = new Float32Array(p.count * 2);
    const c = new THREE.Color();
    const R = 450;
    const ring = Array.from({ length: 10 }).map((_, k) => [Math.cos((k / 10) * Math.PI * 2) * R, Math.sin((k / 10) * Math.PI * 2) * R]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), e = dem.elev(x, z);
      let lo = e;
      for (const [dx, dz] of ring) lo = Math.min(lo, dem.elev(x + dx, z + dz));
      const sl = 1 - nrm.getY(i);
      groundColour(c, x + off[0], z + off[1], sl, e - lo);
      if (sea && sea(x, z, e)) c.copy(SEA);
      kind[i * 2] = fieldWeight(sl, e - lo);
      kind[i * 2 + 1] = rockWeight(x + off[0], z + off[1], sl);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aKind", new THREE.BufferAttribute(kind, 2));
    return g;
  }, [dem, segs, off, modElev, sea]);
  return <mesh geometry={geo} material={detailMat()} receiveShadow castShadow />;
};

/** Tree points on vegetated slopes, in CLUMPS (QA p4-2: single trees read as rows of lollipops): clump centres on
 *  vegetated ground, 6–18 trees scattered within ~12–35 m of each. December foliage: model A, low-red tint. */
export const slopeTrees = (dem: Dem, area: [number, number, number, number], count: number, seed = 7, minRelief = 10) => {
  const r = rng(seed);
  const pts: { x: number; y: number; z: number; s: number }[] = [];
  const [x0, z0, x1, z1] = area;
  let tries = 0;
  const ok = (x: number, z: number) => {
    const e = dem.elev(x, z);
    let lo = e;
    for (let k = 0; k < 8; k++) lo = Math.min(lo, dem.elev(x + Math.cos(k * 0.785) * 450, z + Math.sin(k * 0.785) * 450));
    const sl = (Math.abs(dem.elev(x + 20, z) - dem.elev(x - 20, z)) + Math.abs(dem.elev(x, z + 20) - dem.elev(x, z - 20))) / 40;
    return e - lo >= minRelief && sl < 1.5 ? e : null;
  };
  while (pts.length < count && tries < count) {
    tries++;
    const cx = x0 + r() * (x1 - x0), cz = z0 + r() * (z1 - z0);
    if (ok(cx, cz) === null || fbm(cx * 0.004, cz * 0.004, 21) < 0.4) continue;
    const n = 6 + Math.floor(r() * 13), rad = 12 + r() * 23;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const e = ok(x, z);
      if (e !== null) pts.push({ x, y: e - 0.6, z, s: 0.5 + r() * r() * 1.4 + r() * 0.3 });
    }
  }
  return pts;
};
export const TREE_TINT = "#7FB070";
export const Trees: React.FC<{ pts: { x: number; y: number; z: number; s: number }[]; scale?: number }> = ({ pts, scale = 1.2 }) =>
  pts.length ? <InstancedGlb file="battle3d/models/tree_broadleaf_a.glb" points={pts} scale={scale} seed={3} tint={TREE_TINT} /> : null;

// ---------- paddy patch (eye-level shots on the delta) ----------
let paddyTex: THREE.Texture | null = null;
const paddyCanvas = () => {
  if (paddyTex) return paddyTex;
  const N = 2048, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8F8760";
  g.fillRect(0, 0, N, N);
  const r = rng(41);
  const tones = ["#9A9064", "#8C875C", "#A39669", "#7D8650", "#6F7E47", "#8A7656", "#968A62"];
  // blocks of narrow plots, each block at its own angle
  for (let b = 0; b < 60; b++) {
    const cx = r() * N, cy = r() * N, w = 180 + r() * 320, h = 140 + r() * 260, ang = (r() - 0.5) * 0.5 + (r() < 0.5 ? 0 : Math.PI / 2);
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    const sw = 16 + r() * 18;
    for (let y = -h / 2; y < h / 2; y += sw) {
      const k = r();
      g.fillStyle = k < 0.07 ? "#8E9AA0" : tones[Math.floor(r() * tones.length)]; // a few flooded plots (sky grey)
      g.fillRect(-w / 2, y, w, sw - 1.5);
      g.fillStyle = "rgba(176,168,132,0.55)"; // dike (raised, drier, paler)
      g.fillRect(-w / 2, y + sw - 2.2, w, 2.2);
    }
    g.strokeStyle = "rgba(180,170,138,0.6)";
    g.lineWidth = 3;
    g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
  }
  // canals
  g.strokeStyle = "#5E6A62";
  g.lineWidth = 5;
  for (let k = 0; k < 0; k++) { // b03 P3: no canvas canals (they crossed the real river)
    g.beginPath();
    g.moveTo(0, r() * N);
    g.bezierCurveTo(N * 0.3, r() * N, N * 0.6, r() * N, N, r() * N);
    g.stroke();
  }
  // grain
  const img = g.getImageData(0, 0, N, N);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 18;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n * 0.8;
  }
  g.putImageData(img, 0, 0);
  paddyTex = new THREE.CanvasTexture(c);
  paddyTex.colorSpace = THREE.SRGBColorSpace;
  paddyTex.anisotropy = 8;
  // b03 P3: plots ~20–45 m at a 5.6 km patch (were 45–90 m)
  paddyTex.wrapS = paddyTex.wrapT = THREE.RepeatWrapping;
  paddyTex.repeat.set(2.2, 2.2);
  return paddyTex;
};
/** Paddy patch conforming to the DEM, centred at cx,cz (world), size sx × sz metres; `hole` = a strip kept clear (dirt). */
/** b03 P3: optional `elev(x, z)` (world) replaces dem.elev (lets the patch follow a carved river channel and sink under the water). */
let edgeTex: THREE.Texture | null = null;
const edgeAlpha = () => {
  if (edgeTex) return edgeTex;
  const N = 256, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.min(x, y, N - 1 - x, N - 1 - y) / (N * 0.16);
      const k = Math.max(0, Math.min(1, d));
      const v = Math.round(255 * k * k * (3 - 2 * k));
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  edgeTex = new THREE.CanvasTexture(c);
  return edgeTex;
};
/** b03 P3: `opacity` (0..1) and a soft feathered edge (the patch was a pasted square seen from above). */
export const PaddyPatch: React.FC<{ dem: Dem; cx: number; cz: number; sx: number; sz: number; lift?: number; elev?: (x: number, z: number) => number; segs?: [number, number]; opacity?: number }> = ({ dem, cx, cz, sx, sz, lift = 0.12, elev, segs = [120, 80], opacity = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(sx, sz, segs[0], segs[1]);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const E = elev ?? ((x: number, z: number) => dem.elev(x, z));
    for (let i = 0; i < p.count; i++) p.setY(i, E(cx + p.getX(i), cz + p.getZ(i)) + lift);
    g.computeVertexNormals();
    return g;
  }, [dem, cx, cz, sx, sz, lift, elev, segs]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: paddyCanvas(), alphaMap: edgeAlpha(), transparent: true, depthWrite: false, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), []);
  mat.opacity = opacity;
  return <mesh geometry={geo} material={mat} position={[cx, 0, cz]} receiveShadow />;
};
