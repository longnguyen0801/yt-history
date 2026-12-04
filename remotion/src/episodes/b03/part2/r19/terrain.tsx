// Route 19 ambush: real terrain (Copernicus GLO-30 crops r19_hi ~31 m, r19_wide ~92 m) + a fine near patch per shot, the graded
// road cut into it, and one ground colour function in world coordinates for all three meshes (b02 P4 lesson: near and far match).
// Land cover is OUR reading of the sources, not data: a small highland plain under ~1.8 m elephant grass, trees cleared ~50 m
// either side of the road, grass hills to the north with the forest edge beyond (U-R19-7, Fall p. 194–197, Nhân Dân).
// Vertex colours + world-space shader detail (INBOX: splat textures alias from altitude); every detail fades by fwidth (A25).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Dem, InstancedGlb, useDem } from "../../../../components/battle3d/dem";
import { fbm, rng, smooth } from "../../../../components/battle3d/tex";
import { buildRoad, DEM_HI, DEM_WIDE, ll, Road, roadBlend, setStop, STOP_XZ, WIDE_OFF } from "./geo";

export type R19 = { dem: Dem; wide: Dem; road: Road; ground: (x: number, z: number) => number };

const roadCache = new WeakMap<Dem, Road>();
export const useR19 = (): R19 => {
  const dem = useDem(DEM_HI, 512);
  const wide = useDem(DEM_WIDE, 512);
  const road = useMemo(() => {
    const hit = roadCache.get(dem);
    if (hit) return hit;
    const r = buildRoad(dem.elev);
    roadCache.set(dem, r);
    return r;
  }, [dem]);
  setStop(road.sAt(STOP_XZ[0], STOP_XZ[1]));
  const ground = useMemo(() => groundFn(dem, road), [dem, road]);
  return { dem, wide, road, ground };
};

/** terrain height (m a.s.l.) at x,z: DEM cut/filled to the graded road, plus a little sub-cell relief off the road */
export const groundFn = (dem: Dem, road: Road) => (x: number, z: number) => {
  const e = dem.elev(x, z);
  const nr = road.near(x, z);
  const w = nr.d < 1e8 ? roadBlend(nr.d) : 0;
  const micro = (fbm(x * 0.05, z * 0.05, 7, 3) - 0.5) * 0.9 * (1 - w);
  return e + micro + (nr.y - 0.06 - e) * w;
};

// ---------------------------------------------------------------------------------------------------------------
// land cover (0..1 forest) and base colour at world x,z
const C = {
  grass: new THREE.Color("#7E8649"),
  grass2: new THREE.Color("#6A7740"),
  grassDry: new THREE.Color("#968F62"),
  scrubDark: new THREE.Color("#4C5A33"),
  forest: new THREE.Color("#3A5530"),
  forest2: new THREE.Color("#4A6436"),
  scrub: new THREE.Color("#66783F"),
};
export const forestW = (x: number, z: number, relief: number, roadD: number) => {
  const n = fbm(x * 0.0011 + 5, z * 0.0011, 31, 4);
  const hill = smooth(18, 60, relief);
  // the ambush stretch: grass hills north of the road (Nhân Dân "đồi … cỏ tranh rậm rạp"), the jungle edge further back (Fall)
  const cleared = smooth(55, 95, roadD) * smooth(560, 820, roadD);
  const f = smooth(0.4, 0.5, n * 0.85 + hill * 0.4 + smooth(520, 1100, roadD) * 0.16);
  // no forest on the low ground south of the ambush stretch (where the far cameras stand): a grass and scrub plain (Fall)
  const south = z < -1500 ? 1 : Math.min(1, Math.max(0, (Math.hypot((x + 700) / 1.3, z + 700) - 1500) / 400));
  return f * Math.max(cleared, roadD > 820 ? 1 : 0) * south;
};
const baseColour = (out: THREE.Color, x: number, z: number, forest: number) => {
  const a = fbm(x * 0.004, z * 0.004, 3, 3), b = fbm(x * 0.0013 + 2, z * 0.0013, 9, 3);
  out.copy(C.grass).lerp(C.grass2, smooth(0.45, 0.7, a) * 0.8).lerp(C.grassDry, smooth(0.55, 0.75, b) * 0.5);
  // darker scrub / bush patches scattered in the grass (40–120 m mottling): the plain is not a lawn
  out.lerp(C.scrubDark, smooth(0.62, 0.74, fbm(x * 0.009 + 7, z * 0.009, 41, 3)) * 0.3);
  const v = new THREE.Color().copy(C.forest).lerp(C.forest2, fbm(x * 0.003, z * 0.003, 13, 3)).lerp(C.scrub, smooth(0.6, 0.8, fbm(x * 0.002, z * 0.002, 17, 3)) * 0.5);
  out.lerp(v, forest);
  out.multiplyScalar(0.92 + fbm(x * 0.02, z * 0.02, 37, 2) * 0.16);
  return out;
};

// ---------------------------------------------------------------------------------------------------------------
// road masks (canvas, R = running surface, G = worn verge), sampled in the ground shader by world x,z
type MaskBox = { x0: number; z0: number; w: number; h: number };
const NEAR_BOX: MaskBox = { x0: -1724, z0: -2824, w: 2048, h: 2048 };
const FAR_BOX: MaskBox = { x0: -14788, z0: -7344, w: 24576, h: 12288 };
const maskCache = new WeakMap<Road, { near: THREE.Texture; far: THREE.Texture }>();
const drawMask = (road: Road, box: MaskBox, W: number, H: number) => {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const px = W / box.w;
  const path = () => {
    g.beginPath();
    for (let i = 0; i < road.n; i += 2) {
      const X = (road.x[i] - box.x0) * px, Y = (road.z[i] - box.z0) * px;
      if (i) g.lineTo(X, Y);
      else g.moveTo(X, Y);
    }
  };
  g.globalCompositeOperation = "lighter";
  g.lineCap = g.lineJoin = "round";
  // near-road band (blue): where trampled / bare ochre patches may show (vehicles, the cleared ~50 m strip)
  g.filter = `blur(${Math.max(1, 18 * px)}px)`;
  g.strokeStyle = "rgb(0,0,255)";
  g.lineWidth = Math.max(3, 110 * px);
  path();
  g.stroke();
  // verge: worn ground either side (green channel), wider and softer
  g.filter = `blur(${Math.max(0.5, 1.6 * px)}px)`;
  g.strokeStyle = "rgb(0,255,0)";
  g.lineWidth = Math.max(2, 10.5 * px);
  path();
  g.stroke();
  g.filter = `blur(${Math.max(0.4, 0.5 * px)}px)`;
  g.strokeStyle = "rgb(255,0,0)";
  g.lineWidth = Math.max(1.2, 5.8 * px);
  path();
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false; // canvas row 0 = z0 (uv v = (z − z0)/h in the shader)
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
};
const useMasks = (road: Road) =>
  useMemo(() => {
    const hit = maskCache.get(road);
    if (hit) return hit;
    const m = { near: drawMask(road, NEAR_BOX, 2048, 2048), far: drawMask(road, FAR_BOX, 4096, 2048) };
    maskCache.set(road, m);
    return m;
  }, [road]);

const matCache = new WeakMap<Road, THREE.MeshStandardMaterial>();
export const useGroundMat = (road: Road) => {
  const masks = useMasks(road);
  return useMemo(() => {
    const hit = matCache.get(road);
    if (hit) return hit;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNear = { value: masks.near };
      sh.uniforms.uFar = { value: masks.far };
      sh.uniforms.uNearBox = { value: new THREE.Vector4(NEAR_BOX.x0, NEAR_BOX.z0, NEAR_BOX.w, NEAR_BOX.h) };
      sh.uniforms.uFarBox = { value: new THREE.Vector4(FAR_BOX.x0, FAR_BOX.z0, FAR_BOX.w, FAR_BOX.h) };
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
uniform sampler2D uNear, uFar;
uniform vec4 uNearBox, uFarBox;
float dh(vec2 i){ i = mod(i, 512.0); return fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); }
float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y); }
// fade a pattern of period P (m) out before it drops under ~2 px
float vis(vec2 p, float P){ float f = fwidth(p.x / P) + fwidth(p.y / P); return 1.0 - smoothstep(0.25, 0.7, f); }
float dv(vec2 p, float P){ return mix(0.5, dn(p / P), vis(p, P)); }
// crowns: jittered cells (~9 m), each a dome lit from the sun side (sun from the WNW, high), dark gaps between crowns
vec2 h2(vec2 i){ i = mod(i, 512.0); return fract(sin(vec2(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)))) * 43758.5453); }
float crowns(vec2 q, float P){
  vec2 c = q / P, i = floor(c); float best = 9.0; vec2 bo = vec2(0.0); float br = 1.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 g = i + vec2(float(a), float(b)); vec2 o = h2(g); float rr = 0.55 + 0.4 * o.y;
    vec2 d = g + 0.15 + 0.7 * o - c; float dd = length(d) / rr;
    if (dd < best) { best = dd; bo = d / rr; br = rr; }
  }
  float dome = 1.0 - smoothstep(0.55, 1.0, best);
  float lit = clamp(0.5 + 0.9 * dot(-bo, normalize(vec2(-0.9, -0.45))), 0.0, 1.0);
  return mix(0.45, 0.75 + 0.4 * lit, dome);
}
// crowns only where a crown is a few px (forest seen from afar); close up they would read as cobbles (the instanced trees and
// the dark under-canopy carry the near forest)
float canopyN(vec2 q){ float fw = fwidth(q.x / 9.0) + fwidth(q.y / 9.0);
  float k = smoothstep(0.04, 0.12, fw) * vis(q, 9.0);
  return mix(0.62 + 0.1 * (dv(q, 4.0) - 0.5), crowns(q, 9.0), k) * (0.8 + 0.4 * dv(q, 37.0)); }
// lone bushes in the grass: a dark round patch in ~25 % of 22 m cells
float bushes(vec2 q){
  vec2 c = q / 22.0, i = floor(c); vec2 o = h2(i + 17.0);
  if (o.x > 0.25) return 1.0;
  float d = length(c - i - 0.2 - 0.6 * o) * 22.0;
  float rr = 1.8 + 2.5 * o.y;
  float k = vis(q, 4.0);
  return mix(1.0, mix(0.97, 0.55, 1.0 - smoothstep(rr * 0.6, rr, d)), 0.4 + 0.6 * k);
}
float grassN(vec2 q){
  // elephant grass from above: tall clump crowns (~2.6 m, lit tops, dark gaps), wind-combed streaks (~6 m), stands (~30 m)
  // clump crowns only where a clump is a few px (mid / far ground); close up they would read as scales or cobbles
  float fw = fwidth(q.x / 2.6) + fwidth(q.y / 2.6);
  float far = smoothstep(0.02, 0.08, fw) * vis(q, 2.6);
  float cr = mix(0.78, mix(0.8, crowns(q + 31.0, 2.6), 0.55) + 0.12 * (dv(q, 1.7) - 0.5), far);
  float c = mix(0.5, dv(q, 0.9), vis(q, 0.9));
  float s = mix(0.5, dn(vec2(q.x / 9.0 + q.y / 14.0, q.y / 3.0 - q.x / 11.0)), vis(q, 3.0));
  float stand = smoothstep(0.35, 0.75, dv(q, 31.0));
  return (0.45 + 0.7 * cr * (0.85 + 0.3 * c)) * (0.82 + 0.3 * s) * mix(0.86, 1.08, stand) + 0.1 * (dv(q, 13.0) - 0.5);
}
// large-scale tone of the plain (0 green .. 1 dry straw), wind-flattened sheen patches (elongated along the wind)
float dryK(vec2 q){ return smoothstep(0.38, 0.72, dv(q, 260.0) * 0.65 + dv(q, 90.0) * 0.35); }
float flatK(vec2 q){ vec2 w = vec2(dot(q, vec2(0.36, 0.93)), dot(q, vec2(-0.93, 0.36))); return smoothstep(0.62, 0.8, mix(0.5, dn(w / vec2(70.0, 22.0)), vis(q, 22.0))); }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
{
  vec2 p = vWP.xz;
  float grassish = 1.0 - vKind.y;
  // straw vs green across hundreds of metres (June: early rains, the plain is patchy), flattened patches pale and smooth
  float dk = dryK(p) * grassish, fk = flatK(p) * grassish;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.205, 0.105), dk * 0.55);
  float g0 = grassN(p);
  float m = mix(mix(g0, 1.0 + 0.08 * (dv(p, 5.0) - 0.5), fk * 0.75) * (1.0 + 0.09 * fk), canopyN(p), vKind.y);
  diffuseColor.rgb *= m;
  vec2 un = (p - uNearBox.xy) / uNearBox.zw;
  vec2 uf = (p - uFarBox.xy) / uFarBox.zw;
  bool inNear = un.x > 0.01 && un.x < 0.99 && un.y > 0.01 && un.y < 0.99;
  vec4 mk = inNear ? texture2D(uNear, un) : texture2D(uFar, uf);
  float jag = (dv(p, 0.7) - 0.5) * 0.35 * vis(p, 0.7) + (dv(p, 2.9) - 0.5) * 0.35;
  float road = smoothstep(0.32, 0.62, mk.r + jag * 0.5);
  float verge = smoothstep(0.25, 0.75, mk.g + jag);
  // dusty dirt track: neutral ochre-brown (laterite tone kept low so it never reads as "the red thing", R4); pebbles, wheel
  // polish and potholes as fine noise only (surface material unsourced, U-R19-8)
  float fine = mix(0.5, dv(p, 0.28), vis(p, 0.28));
  vec3 dirt = vec3(0.36, 0.27, 0.17) * (0.86 + 0.28 * fine + 0.18 * (dv(p, 3.7) - 0.5));
  vec3 worn = mix(dirt * 0.92, vec3(0.20, 0.22, 0.10), 0.35 + 0.3 * dv(p, 1.1));
  // bare laterite / trampled patches near the road (ochre-brown, kept dull: R4)
  float bare = smoothstep(0.62, 0.8, dv(p, 17.0) * 0.7 + dv(p, 5.0) * 0.3) * smoothstep(0.2, 0.7, mk.b) * grassish;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.19, 0.115) * (0.85 + 0.3 * fine), bare * 0.8);
  diffuseColor.rgb = mix(diffuseColor.rgb, worn, verge * 0.85);
  diffuseColor.rgb = mix(diffuseColor.rgb, dirt, road);
}`,
        );
    };
    matCache.set(road, m);
    return m;
  }, [road, masks]);
};

// ---------------------------------------------------------------------------------------------------------------
type Box = [number, number, number, number]; // x0, z0, x1, z1 (hi-crop frame)
const buildGeo = (
  sizeX: number,
  sizeZ: number,
  nx: number,
  nz: number,
  centre: [number, number],
  height: (x: number, z: number) => number,
  cover: (x: number, z: number) => number,
) => {
  const g = new THREE.PlaneGeometry(sizeX, sizeZ, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i) + centre[0], p.getZ(i) + centre[1]));
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3), kind = new Float32Array(p.count * 2);
  const c = new THREE.Color();
  const nrm = g.attributes.normal;
  // relief shading baked into the colour (the real sun is near the zenith and flattens the DEM): a hillshade from a low WNW key
  // + valley/ridge occlusion from the mesh's own heights (neighbours ~2 cells away), so the hills north of the road read
  const L = new THREE.Vector3(-0.72, 0.5, -0.48).normalize();
  const cs = sizeX / nx, step = Math.max(1, Math.round(90 / cs));
  const H = (ix: number, iz: number) => p.getY(Math.min(nz, Math.max(0, iz)) * (nx + 1) + Math.min(nx, Math.max(0, ix)));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + centre[0], z = p.getZ(i) + centre[1];
    const f = cover(x, z);
    baseColour(c, x, z, f);
    const ix = i % (nx + 1), iz = Math.floor(i / (nx + 1));
    const nb = (H(ix - step, iz) + H(ix + step, iz) + H(ix, iz - step) + H(ix, iz + step)) / 4;
    const conv = Math.max(-1, Math.min(1, (p.getY(i) - nb) / (6 + cs * step * 0.04)));
    const hs = Math.max(0, nrm.getX(i) * L.x + nrm.getY(i) * L.y + nrm.getZ(i) * L.z);
    c.multiplyScalar((0.74 + 0.4 * hs) * (1 + 0.12 * conv));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    kind[i * 2] = 1 - f;
    kind[i * 2 + 1] = f;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aKind", new THREE.BufferAttribute(kind, 2));
  return g;
};

/** distance (m) to the road centre line anywhere in the hi crop: a 20 m grid seeded with exact distances near the line, spread by a
 *  two-pass chamfer transform, read bilinearly (road.near only sees ~60 m) */
const distCache = new WeakMap<Road, (x: number, z: number) => number>();
export const roadDistFn = (dem: Dem, road: Road) => {
  const hit = distCache.get(road);
  if (hit) return hit;
  const C = 20, W = Math.ceil(dem.sizeX / C) + 1, H = Math.ceil(dem.sizeZ / C) + 1;
  const x0 = -dem.sizeX / 2, z0 = -dem.sizeZ / 2;
  const D = new Float32Array(W * H).fill(1e9);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const nr = road.near(x0 + i * C, z0 + j * C);
      if (nr.d < 1e8) D[j * W + i] = nr.d;
    }
  const a = C, b = C * Math.SQRT2;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let v = D[j * W + i];
      if (i > 0) v = Math.min(v, D[j * W + i - 1] + a);
      if (j > 0) v = Math.min(v, D[(j - 1) * W + i] + a);
      if (i > 0 && j > 0) v = Math.min(v, D[(j - 1) * W + i - 1] + b);
      if (i < W - 1 && j > 0) v = Math.min(v, D[(j - 1) * W + i + 1] + b);
      D[j * W + i] = v;
    }
  for (let j = H - 1; j >= 0; j--)
    for (let i = W - 1; i >= 0; i--) {
      let v = D[j * W + i];
      if (i < W - 1) v = Math.min(v, D[j * W + i + 1] + a);
      if (j < H - 1) v = Math.min(v, D[(j + 1) * W + i] + a);
      if (i < W - 1 && j < H - 1) v = Math.min(v, D[(j + 1) * W + i + 1] + b);
      if (i > 0 && j < H - 1) v = Math.min(v, D[(j + 1) * W + i - 1] + b);
      D[j * W + i] = v;
    }
  const f = (x: number, z: number) => {
    const u = Math.min(W - 1.001, Math.max(0, (x - x0) / C)), v = Math.min(H - 1.001, Math.max(0, (z - z0) / C));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const A = D[j * W + i], B2 = D[j * W + i + 1], Cc = D[(j + 1) * W + i], Dd = D[(j + 1) * W + i + 1];
    return A + (B2 - A) * fu + (Cc - A) * fv + (A - B2 - Cc + Dd) * fu * fv;
  };
  distCache.set(road, f);
  return f;
};

/** forest weight at x,z (needs relief above the local floor and distance to the road) */
export const useCover = (dem: Dem, road: Road) =>
  useMemo(() => {
    const dist = roadDistFn(dem, road);
    return (x: number, z: number) => {
      const e = dem.elev(x, z);
      let lo = e;
      for (let k = 0; k < 8; k++) lo = Math.min(lo, dem.elev(x + Math.cos(k * 0.785) * 350, z + Math.sin(k * 0.785) * 350));
      return forestW(x, z, e - lo, dist(x, z));
    };
  }, [dem, road]);

/** All terrain for a shot: wide crop (sunk under the hi crop), hi crop (sunk under the near patch), the near patch, fill plane. */
const HI_SEGS: [number, number] = [840, 500];
export const R19Ground: React.FC<{ r: R19; near: Box; cell?: number; hiSegs?: [number, number] }> = ({ r, near, cell = 3, hiSegs = HI_SEGS }) => {
  const { dem, wide, road, ground } = r;
  const mat = useGroundMat(road);
  const cover = useCover(dem, road);
  const [nx0, nz0, nx1, nz1] = near;
  const hiGeo = useMemo(() => {
    const M = 60;
    const h = (x: number, z: number) => {
      const inside = x > nx0 + M && x < nx1 - M && z > nz0 + M && z < nz1 - M;
      return ground(x, z) - (inside ? 4 : 0);
    };
    return buildGeo(dem.sizeX, dem.sizeZ, hiSegs[0], hiSegs[1], [0, 0], h, cover);
  }, [dem, ground, cover, nx0, nz0, nx1, nz1, hiSegs[0], hiSegs[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const nearGeo = useMemo(() => {
    const w = nx1 - nx0, d = nz1 - nz0, cx = (nx0 + nx1) / 2, cz = (nz0 + nz1) / 2;
    const h = (x: number, z: number) => {
      // edges taper down 1.5 m over the last 30 m, under the (unsunk) hi crop: no z-fighting ring
      const e = Math.min(x - nx0, nx1 - x, z - nz0, nz1 - z);
      return ground(x, z) - 1.5 * (1 - smooth(0, 30, e));
    };
    const g = buildGeo(w, d, Math.round(w / cell), Math.round(d / cell), [cx, cz], h, cover);
    g.translate(cx, 0, cz);
    return g;
  }, [ground, cover, nx0, nz0, nx1, nz1, cell]);
  const wideGeo = useMemo(() => {
    const [hx0, hz0] = ll(108.48, 14.02), [hx1, hz1] = ll(108.72, 13.88);
    const h = (x: number, z: number) => {
      const inside = x > hx0 + 400 && x < hx1 - 400 && z > hz0 + 400 && z < hz1 - 400;
      return wide.elev(x - WIDE_OFF[0], z - WIDE_OFF[1]) - (inside ? 150 : 0);
    };
    const g = buildGeo(wide.sizeX, wide.sizeZ, 640, 460, WIDE_OFF, h, (x, z) => smooth(0.45, 0.6, fbm(x * 0.0011 + 5, z * 0.0011, 31, 4) + 0.15));
    g.translate(WIDE_OFF[0], 0, WIDE_OFF[1]);
    return g;
  }, [wide]);
  return (
    <>
      {/* terrain never casts: with a high sun it shades nothing real, and self-shadowing on km-wide meshes is acne */}
      <mesh geometry={wideGeo} material={mat} receiveShadow />
      <mesh geometry={hiGeo} material={mat} receiveShadow />
      <mesh geometry={nearGeo} material={mat} receiveShadow />
      <mesh rotation-x={-Math.PI / 2} position={[0, -250, 0]}>
        <planeGeometry args={[600000, 600000]} />
        <meshStandardMaterial color="#4E5E3A" roughness={1} />
      </mesh>
    </>
  );
};

/** Forest-edge trees (CC0 broadleaf A, low-red tint #1F9A3A per INBOX: model B leaves read as autumn) in a box, on forest cover,
 *  never within ~55 m of the road (trees cleared, Nhân Dân), away from the given camera points. */
export const R19Trees: React.FC<{ r: R19; area: Box; count: number; seed?: number; avoid?: [number, number, number][]; minCover?: number; scale?: number }> = ({
  r,
  area,
  count,
  seed = 3,
  avoid = NO_AVOID,
  minCover = 0.35,
  scale = 1.35,
}) => {
  const { dem, road, ground } = r;
  const cover = useCover(dem, road);
  const [ax0, az0, ax1, az1] = area;
  const avoidKey = avoid.map((v) => v.join(",")).join(";");
  const pts = useMemo(() => {
    const rr = rng(seed);
    const out: { x: number; y: number; z: number; s: number }[] = [];
    let tries = 0;
    // clusters along the forest edge: a centre on forest cover, then 6–18 crowns packed round it (irregular masses of
    // canopy, varied scale), never lone trees in rows; nothing within ~58 m of the road (cleared strip)
    while (out.length < count && tries < count * 40) {
      tries++;
      const cx = ax0 + rr() * (ax1 - ax0), cz = az0 + rr() * (az1 - az0);
      const f = cover(cx, cz);
      if (f < minCover) continue;
      if (f > 0.9 && rr() > 0.35) continue;
      // dense masses: crowns overlap into one canopy (spacing < crown width), trunks mostly sunk into the under-canopy
      const n = 14 + Math.floor(rr() * 26), R = 9 + rr() * 16;
      for (let k = 0; k < n && out.length < count; k++) {
        const a = rr() * 6.283, d = R * Math.sqrt(rr());
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * (0.6 + rr() * 0.6);
        if (cover(x, z) < minCover * 0.7) continue;
        if (road.near(x, z).d < 58) continue;
        if (avoid.some(([vx, vz, vr]) => Math.hypot(x - vx, z - vz) < vr)) continue;
        out.push({ x, y: ground(x, z) - 2.2 - rr() * 1.5, z, s: 1.0 + Math.pow(rr(), 1.3) * 1.0 });
      }
    }
    return out;
  }, [cover, road, ground, ax0, az0, ax1, az1, count, seed, avoidKey, minCover]); // eslint-disable-line react-hooks/exhaustive-deps
  return <InstancedGlb file="battle3d/models/tree_broadleaf_a.glb" points={pts} scale={scale} tint="#1F9A3A" seed={seed} />;
};
const NO_AVOID: [number, number, number][] = [];

// ---------------------------------------------------------------------------------------------------------------
/** Scrub bushes and small trees standing in the grass beyond the cleared strip, in loose clusters (noise mask, no rows):
 *  displaced blobs (soft, lit from above), white material + instance colour (INBOX 3/12 setColorAt rule). */
const bushGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const b = new THREE.IcosahedronGeometry(1, 2);
    const p = b.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 0.78 + 0.32 * fbm(x * 2.1 + 3, z * 2.1 + y * 1.7, 5, 3);
      const yy = y < -0.2 ? -0.2 + (y + 0.2) * 0.25 : y; // flat-ish underside
      p.setXYZ(i, x * n, (yy + 0.2) * n * 0.8, z * n);
      const k = 0.55 + 0.45 * Math.min(1, Math.max(0, (y + 0.6) / 1.4));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
    }
    b.setAttribute("color", new THREE.BufferAttribute(col, 3));
    b.computeVertexNormals();
    g = b;
    return g;
  };
})();
export const R19Bushes: React.FC<{ r: R19; area: Box; count: number; seed?: number; avoid?: [number, number, number][] }> = ({ r, area, count, seed = 21, avoid = NO_AVOID }) => {
  const { dem, road, ground } = r;
  const cover = useCover(dem, road);
  const mesh = useMemo(() => {
    const rr = rng(seed);
    const dist = roadDistFn(dem, road);
    const o = new THREE.Object3D();
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    const greens = ["#4E6534", "#5B6E3A", "#6A7442", "#46592F", "#76784A", "#7E7A50"].map((c) => new THREE.Color(c));
    let tries = 0;
    while (mats.length < count && tries < count * 40) {
      tries++;
      const x = area[0] + rr() * (area[2] - area[0]), z = area[1] + rr() * (area[3] - area[1]);
      const d = dist(x, z);
      if (d < 14) continue;
      if (cover(x, z) > 0.6) continue;
      // clusters: dense where the noise is high, almost none elsewhere; sparser in the 50 m strip (cleared, Nhân Dân)
      const cl = fbm(x * 0.006 + 11, z * 0.006, 43, 3);
      if (rr() > Math.pow(Math.max(0, (cl - 0.35) / 0.4), 2) * (d < 55 ? 0.25 : 1)) continue;
      if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
      // a clump: one main blob and 1–3 smaller ones leaning on it (irregular outline, not a polka dot)
      const n = 3 + Math.floor(rr() * 4);
      const base = greens[Math.floor(rr() * greens.length)];
      for (let k = 0; k < n; k++) {
        // half the clumps are low spreading scrub (flat, paler), half rounder bushes
        const low = rr() < 0.4;
        const w = (k ? 0.5 + rr() * 0.9 : 0.9 + rr() * 1.8) * (0.8 + rr() * 0.4) * (low ? 0.75 : 1), h = w * (0.8 + rr() * 0.6);
        const a = rr() * 6.28, rd = k ? 0.8 + rr() * 1.8 : 0;
        const bx = x + Math.cos(a) * rd, bz = z + Math.sin(a) * rd;
        // sub-blobs stack on the main one (a mound with height, not a flat disc)
        o.position.set(bx, ground(bx, bz) - 0.25 + (k ? rr() * 0.6 * (1 - rd / 3) : 0), bz);
        o.rotation.set((rr() - 0.5) * 0.3, rr() * 6.28, (rr() - 0.5) * 0.3);
        o.scale.set(w, h, w * (0.7 + rr() * 0.5));
        o.updateMatrix();
        mats.push(o.matrix.clone());
        cols.push(base.clone().multiplyScalar((0.85 + rr() * 0.3) * (low ? 1.2 : 1)));
      }
    }
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.95 });
    const im = new THREE.InstancedMesh(bushGeo(), m, mats.length);
    mats.forEach((M, i) => {
      im.setMatrixAt(i, M);
      im.setColorAt(i, cols[i]);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  }, [dem, road, ground, cover, area[0], area[1], area[2], area[3], count, seed, avoid.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={mesh} />;
};
