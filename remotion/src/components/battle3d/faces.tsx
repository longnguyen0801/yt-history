// Better generic faces for the continuous-skin base body (Quaternius Universal Base Characters, CC0) used in troops.tsx.
// Nothing downloaded: the eye and face paint are drawn in code on canvases, mapped on the model's own UVs; lids and hair
// are placed in 3D (bind-pose object space), so they sit exactly on the sculpted eyelids and scalp.
// Never a likeness: the face is the stock generic sculpt; only colour and shading change.
//
// Call `upgradeFace(o, { seed })` once on a dressed character (after `dress()`), before it is first rendered.
import * as THREE from "three";
import { rng } from "./tex";

export type FaceOpts = {
  seed: number;
  /** painted short hair on the scalp (replaces the dome cap; under a helmet it does no harm) */
  hair?: boolean;
  /** 0..1 shadow of stubble on the jaw and upper lip; default by seed */
  stubble?: number;
  /** brown (default) or a lighter hazel / grey-blue for some French Union figures */
  iris?: "brown" | "dark" | "hazel" | "grey";
  /** soft fill in the shadows of the face (0 = off); default 0.6 */
  fill?: number;
  /** (3/12/2026, Part 3 QA r2) share of the key light that a SHADOWED face still gets (brim/helmet shadow, bounce from
   *  the brim underside, collar and ground): 0 = off, default 0.5. Faces in light are unchanged; scales with the scene's
   *  own lights, so night stays night. */
  shadeFill?: number;
  /** paint the brows on the skin and hide the stock brow cards (default on) */
  paintBrows?: boolean;
  /** painted hair colour (e.g. grey for older civilians, 3/12/2026); default dark by seed */
  hairColor?: string;
  /** dev: switch parts off to compare */
  paint?: boolean;
  lids?: boolean;
};

// ---------- eye texture (glTF UV layout of the "Eyes" mesh: front pole at uv (0.5, 0.5), v down, ~0.0026 uv per degree) ----------
const eyeCache = new Map<string, THREE.CanvasTexture>();
const IRIS: Record<NonNullable<FaceOpts["iris"]>, [string, string, string]> = {
  // [outer ring, mid, inner (round the pupil)]
  brown: ["#1E130C", "#4A2E1A", "#6B4424"],
  dark: ["#140D08", "#2E1C10", "#43291A"],
  hazel: ["#2A2214", "#5E4A26", "#7A6232"],
  grey: ["#283038", "#5A6672", "#7C8790"],
};
export const eyeTexture = (iris: NonNullable<FaceOpts["iris"]>) => {
  const hit = eyeCache.get(iris);
  if (hit) return hit;
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  // sclera: warm off-white, greyer and pinker towards the back of the ball (reads as depth under the lids)
  const sc = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.36);
  sc.addColorStop(0, "#E2DACB");
  sc.addColorStop(0.45, "#D8CEBE");
  sc.addColorStop(0.8, "#CDB9AA");
  sc.addColorStop(1, "#A88A7E");
  g.fillStyle = sc;
  g.fillRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2 + S * 0.006; // a hair below centre: a relaxed, level gaze
  const R = S * 0.078; // ~30 degrees: the lower lid touches the iris, the upper lid covers its top
  const [o, m, i] = IRIS[iris];
  // limbal ring + iris body
  const ir = g.createRadialGradient(cx, cy, R * 0.25, cx, cy, R);
  ir.addColorStop(0, i);
  ir.addColorStop(0.55, m);
  ir.addColorStop(0.86, m);
  ir.addColorStop(1, o);
  g.fillStyle = ir;
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fill();
  // radial fibres
  const r = rng(7 + iris.length);
  g.globalAlpha = 0.35;
  for (let k = 0; k < 90; k++) {
    const a = r() * Math.PI * 2, r0 = R * (0.35 + r() * 0.1), r1 = R * (0.7 + r() * 0.25);
    g.strokeStyle = r() < 0.5 ? o : i;
    g.lineWidth = 0.6 + r() * 0.8;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
  }
  g.globalAlpha = 1;
  // soft limbal edge
  g.strokeStyle = "rgba(20,12,8,0.6)";
  g.lineWidth = R * 0.08;
  g.beginPath();
  g.arc(cx, cy, R * 0.97, 0, Math.PI * 2);
  g.stroke();
  // pupil
  g.fillStyle = "#070505";
  g.beginPath();
  g.arc(cx, cy, R * 0.36, 0, Math.PI * 2);
  g.fill();
  // the upper lid shades the top of the ball
  const ls = g.createLinearGradient(0, S * 0.38, 0, S * 0.5);
  ls.addColorStop(0, "rgba(70,45,35,0.55)");
  ls.addColorStop(1, "rgba(70,45,35,0)");
  g.fillStyle = ls;
  g.fillRect(0, 0, S, S * 0.5);
  // small painted catchlight (upper left), as in illustration; the real specular comes from the lights
  g.fillStyle = "rgba(255,250,240,0.85)";
  g.beginPath();
  g.ellipse(cx - R * 0.32, cy - R * 0.34, R * 0.13, R * 0.1, -0.5, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  eyeCache.set(iris, t);
  return t;
};

// ---------- face paint: multiply map on the face UV island (canvas covers UV 0..0.5; 0.5 grey = unchanged) ----------
// Landmarks in the 2048-px UV atlas of char_base_male (from the model's UVs and its own CC0 colour map):
// eyes (285,365)/(485,365), nose tip (381,459), mouth corners (308,549)/(452,549), lip line y 549.
const paintCache = new Map<string, THREE.CanvasTexture>();
const N = 1024; // canvas px = atlas px (the canvas covers UV 0..0.5 of the 2048-px atlas)
export const facePaint = (seed: number, stubble: number) => {
  const key = `${seed % 8}-${stubble.toFixed(2)}`;
  const hit = paintCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, N, N);
  const P = (x: number) => x; // atlas px -> canvas px (same scale)
  const r = rng(seed * 17 + 3);
  // multiply factor f (1 = unchanged) -> canvas value f * 128
  const col = (f: [number, number, number], a = 1) => `rgba(${Math.round(f[0] * 128)},${Math.round(f[1] * 128)},${Math.round(f[2] * 128)},${a})`;
  const blob = (x: number, y: number, rx: number, ry: number, f: [number, number, number], a = 1, rot = 0) => {
    g.save();
    g.translate(P(x), P(y));
    g.rotate(rot);
    g.scale(P(rx), P(ry));
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, col(f, a));
    gr.addColorStop(1, col(f, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  // cheeks and nose: a little warmth (blood under the skin), brighter bridge
  for (const sx of [-1, 1]) blob(381 + sx * 125, 455, 75, 58, [1.08, 0.93, 0.9], 0.9);
  blob(381, 470, 38, 30, [1.04, 0.95, 0.93], 0.8);
  blob(381, 400, 10, 50, [1.07, 1.06, 1.05], 0.7);
  // under-eye and inner-corner shading (soft), eyelid warmth
  for (const sx of [-1, 1]) {
    blob(381 + sx * 100, 402, 42, 16, [0.9, 0.86, 0.86], 0.8);
    blob(381 + sx * 62, 372, 14, 18, [0.86, 0.78, 0.78], 0.8);
    blob(381 + sx * 100, 345, 40, 12, [0.96, 0.9, 0.88], 0.8);
  }
  // nostrils: two small dark openings under the tip, alar creases
  for (const sx of [-1, 1]) {
    blob(381 + sx * 17, 487, 9, 5, [0.42, 0.34, 0.33], 1, sx * 0.35);
    blob(381 + sx * 34, 474, 6, 16, [0.82, 0.76, 0.75], 0.9, -sx * 0.4);
  }
  // nasolabial folds (very soft) and philtrum
  for (const sx of [-1, 1]) blob(381 + sx * 66, 515, 10, 32, [0.9, 0.86, 0.86], 0.7, -sx * 0.45);
  blob(381, 515, 7, 14, [0.92, 0.88, 0.88], 0.8);
  // stubble: a fine grey-blue shadow on the jaw, chin and upper lip
  if (stubble > 0) {
    const s = stubble;
    g.save();
    g.globalAlpha = 0.9 * s;
    blob(381, 600, 190, 105, [0.82, 0.84, 0.86], 1);
    blob(381, 518, 70, 16, [0.84, 0.85, 0.87], 1);
    g.restore();
    g.globalAlpha = 0.25 * s;
    for (let k = 0; k < 2600; k++) {
      const a = r() * Math.PI, rr = Math.sqrt(r());
      const x = 381 + Math.cos(a) * 185 * rr * (r() < 0.5 ? -1 : 1), y = 560 + Math.sin(a) * 120 * rr;
      if (y < 505 || (Math.abs(x - 381) < 80 && y > 530 && y < 575)) continue;
      g.fillStyle = "rgb(80,82,86)";
      g.fillRect(P(x), P(y), 1, 1);
    }
    g.globalAlpha = 1;
  }
  // lips: upper lip darker and redder, lower lip lighter with a soft highlight, a thin dark line between, shaded corners
  const lip = (pts: [number, number][], f: [number, number, number], a = 1) => {
    g.fillStyle = col(f, a);
    g.beginPath();
    g.moveTo(P(pts[0][0]), P(pts[0][1]));
    for (let k = 1; k < pts.length; k += 2) g.quadraticCurveTo(P(pts[k][0]), P(pts[k][1]), P(pts[k + 1][0]), P(pts[k + 1][1]));
    g.closePath();
    g.filter = "blur(2px)";
    g.fill();
    g.filter = "none";
  };
  const w = 0.96 + r() * 0.08;
  const X = (dx: number) => 381 + dx * w;
  lip([[X(-72), 549], [X(-45), 533], [X(-14), 528], [X(0), 532], [X(14), 528], [X(45), 533], [X(72), 549], [X(0), 552], [X(-72), 549]], [0.66, 0.42, 0.4]);
  lip([[X(-70), 550], [X(0), 553], [X(70), 550], [X(40), 570], [X(0), 572], [X(-40), 570], [X(-70), 550]], [0.8, 0.55, 0.51]);
  blob(381, 561, 26, 6, [1.06, 1.02, 1.0], 0.7);
  g.strokeStyle = col([0.5, 0.36, 0.35]);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(P(X(-74)), P(549));
  g.quadraticCurveTo(P(381), P(554), P(X(74)), P(549));
  g.stroke();
  for (const sx of [-1, 1]) blob(X(sx * 74), 550, 9, 7, [0.62, 0.5, 0.5], 0.9);
  // shadow under the lower lip (chin dimple)
  blob(381, 584, 34, 8, [0.9, 0.86, 0.86], 0.7);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace; // factors, not colours
  t.anisotropy = 4;
  paintCache.set(key, t);
  return t;
};

const isSkinBody = (m: THREE.Object3D): m is THREE.SkinnedMesh => {
  const sm = m as THREE.SkinnedMesh;
  if (!sm.isSkinnedMesh) return false;
  const name = (Array.isArray(sm.material) ? sm.material[0] : sm.material).name;
  return !/eye|hair|brow/i.test(name);
};

/** Upgrade the face of a dressed base-body character. Safe to call twice (second call does nothing). */
export const upgradeFace = (o: THREE.Object3D, opts: FaceOpts) => {
  if (o.userData.faceUpgraded) return;
  const r = rng(opts.seed * 29 + 11);
  const stubble = opts.stubble ?? [0, 0.35, 0.6, 0.15][opts.seed % 4];
  const iris = opts.iris ?? (opts.seed % 3 === 0 ? "dark" : "brown");
  const fill = opts.fill ?? 0.6;
  o.updateMatrixWorld(true);
  let body: THREE.SkinnedMesh | null = null, eyes: THREE.SkinnedMesh | null = null, brows: THREE.SkinnedMesh | null = null;
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const name = (Array.isArray(sm.material) ? sm.material[0] : sm.material).name;
    if (/eye/i.test(name)) eyes = sm;
    else if (/hair|brow/i.test(name)) brows = sm;
    else if (isSkinBody(sm) && !body) body = sm;
  });
  if (!body) return;
  o.userData.faceUpgraded = true;
  if (eyes) o.userData.eyesMesh = eyes;
  const B = body as THREE.SkinnedMesh;
  // (fix 5) the mark lives on the BODY too: a wrapper group (FaceLab) calling again on a Trooper that already upgraded its own
  // face would inject the shader twice (duplicate declarations: the body silently stops rendering)
  if (B.userData.faceUpgraded) return;
  B.userData.faceUpgraded = true;
  const g = B.geometry;
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const headIdx = B.skeleton.bones.findIndex((b) => b.name === "Head");
  if (headIdx < 0) return;
  // per-vertex weight of the Head bone; head bounds in the body's own (bind) space
  const hw = new Float32Array(pos.count);
  const min = new THREE.Vector3(1e9, 1e9, 1e9), max = new THREE.Vector3(-1e9, -1e9, -1e9), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    let w = 0;
    for (let q = 0; q < 4; q++) if (si.getComponent(i, q) === headIdx) w += sw.getComponent(i, q);
    hw[i] = w;
    if (w > 0.6) {
      v.fromBufferAttribute(pos, i);
      min.min(v);
      max.max(v);
    }
  }
  g.setAttribute("headW", new THREE.BufferAttribute(hw, 1));
  // eyeball centres and radius, in the body's space
  const eyeC = [new THREE.Vector3(), new THREE.Vector3()];
  let eyeR = 0.015;
  if (eyes) {
    const E = eyes as THREE.SkinnedMesh;
    const ep = E.geometry.attributes.position;
    const toBody = new THREE.Matrix4().copy(B.matrixWorld).invert().multiply(E.matrixWorld);
    const n = [0, 0];
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < ep.count; i++) {
      v.fromBufferAttribute(ep, i).applyMatrix4(toBody);
      pts.push(v.clone());
      const k = v.x > 0 ? 0 : 1;
      eyeC[k].add(v);
      n[k]++;
    }
    eyeC[0].divideScalar(Math.max(1, n[0]));
    eyeC[1].divideScalar(Math.max(1, n[1]));
    eyeR = Math.max(...pts.filter((p) => p.x > 0).map((p) => Math.abs(p.x - eyeC[0].x)));
    // the eyes: painted sclera / iris / pupil, wet (low roughness)
    const em = new THREE.MeshStandardMaterial({ map: eyeTexture(iris), roughness: 0.18, metalness: 0, envMapIntensity: 1.2 });
    em.name = "MI_Eyes_painted";
    E.material = em;
  }
  // brows: the stock brow cards read as thick black slabs. Paint the brows on the skin instead, along the same arch:
  // fit the card's centre line (height over distance from the eye centre), then hide the cards.
  const browFit = new THREE.Vector3(0.014, 0, 0), browSpan = new THREE.Vector2(-0.022, 0.026);
  let browZ = eyeC[0].z;
  if (brows && opts.paintBrows !== false) {
    const Bw = brows as THREE.SkinnedMesh;
    const bp = Bw.geometry.attributes.position;
    const toBody = new THREE.Matrix4().copy(B.matrixWorld).invert().multiply(Bw.matrixWorld);
    // least squares y - eyeY = a + b d + c d^2, d = |x| - eyeX
    const S = [0, 0, 0, 0, 0], T = [0, 0, 0];
    let dmin = 1, dmax = -1, zs = 0;
    for (let i = 0; i < bp.count; i++) {
      v.fromBufferAttribute(bp, i).applyMatrix4(toBody);
      const d = Math.abs(v.x) - Math.abs(eyeC[0].x), y = v.y - eyeC[0].y;
      S[0]++; S[1] += d; S[2] += d * d; S[3] += d * d * d; S[4] += d * d * d * d;
      T[0] += y; T[1] += d * y; T[2] += d * d * y;
      dmin = Math.min(dmin, d); dmax = Math.max(dmax, d); zs += v.z;
    }
    const M = new THREE.Matrix3().set(S[0], S[1], S[2], S[1], S[2], S[3], S[2], S[3], S[4]);
    const sol = new THREE.Vector3(T[0], T[1], T[2]).applyMatrix3(M.invert());
    // (fix 5, owner) flatter, calmer arch: keep the brow's mid height, halve its slope and curve (the stock arch rises
    // at the inner end, which read as a "worried" frown)
    const dm = (dmin + dmax) / 2, ymid = sol.x + sol.y * dm + sol.z * dm * dm;
    const b2 = sol.y * 0.2, c2 = sol.z * 0.35;
    browFit.set(ymid - b2 * dm - c2 * dm * dm, b2, c2);
    browSpan.set(dmin + 0.002, dmax - 0.002);
    browZ = zs / bp.count - 0.025;
    Bw.visible = false;
  }
  // hide the dome hair cap that face() hangs on the head (the scalp is painted instead)
  if (opts.hair !== false) {
    const head = o.getObjectByName("Head");
    head?.traverse((m) => {
      const mesh = m as THREE.Mesh;
      const gp = (mesh.geometry as THREE.SphereGeometry | undefined)?.parameters as { thetaLength?: number; phiLength?: number } | undefined;
      if (mesh.isMesh && mesh.geometry?.type === "SphereGeometry" && gp && gp.thetaLength !== undefined && gp.thetaLength < Math.PI * 0.6 && gp.thetaLength > Math.PI * 0.45) mesh.visible = false;
    });
  }
  const paint = facePaint(opts.seed, stubble);
  const hair = new THREE.Color(opts.hairColor ?? ["#17120E", "#1E1712", "#110E0B", "#231B14"][opts.seed % 4]);
  const uni = {
    tFacePaint: { value: paint },
    fEyeA: { value: eyeC[0] },
    fEyeB: { value: eyeC[1] },
    fEyeR: { value: eyeR },
    fHeadMin: { value: min },
    fHeadMax: { value: max },
    fHair: { value: new THREE.Vector3(hair.r, hair.g, hair.b) },
    fHairOn: { value: opts.hair === false ? 0 : 1 },
    fHairLine: { value: 0.775 + (r() - 0.5) * 0.03 },
    fFill: { value: fill },
    fShade: { value: opts.shadeFill ?? 0.5 },
    fPaintOn: { value: opts.paint === false ? 0 : 1 },
    fLidOn: { value: opts.lids === false ? 0 : 1 },
    fBrowFit: { value: browFit },
    fBrowSpan: { value: browSpan },
    fBrowZ: { value: browZ },
    fBrowOn: { value: brows && opts.paintBrows !== false ? 1 : 0 },
    fBrowCol: { value: new THREE.Vector3().setFromColor(new THREE.Color(["#21170F", "#2A1D13", "#1A130D"][opts.seed % 3])) },
    fBrowW: { value: 0.9 + r() * 0.25 },
  };
  for (const mm of Array.isArray(B.material) ? B.material : [B.material]) {
    const prev = mm.onBeforeCompile;
    const prevKey = mm.customProgramCacheKey.bind(mm);
    mm.onBeforeCompile = (sh, renderer) => {
      prev.call(mm, sh, renderer);
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float headW;\nvarying float vHeadW;\nvarying vec3 vFObj;\nvarying vec2 vFUv;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHeadW = headW;\nvFObj = position;\nvFUv = uv;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\n${FRAG_PARS}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${FRAG_COLOR}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, vHeadW * (1.0 - fHairK));\nroughnessFactor = mix(roughnessFactor, 0.75, fHairK);")
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${FRAG_LIGHT}`);
    };
    mm.customProgramCacheKey = () => prevKey() + "+face";
    mm.needsUpdate = true;
  }
};

const FRAG_PARS = /* glsl */ `
uniform sampler2D tFacePaint;
uniform vec3 fEyeA, fEyeB, fHeadMin, fHeadMax, fHair;
uniform float fShade;
uniform float fEyeR, fHairOn, fHairLine, fFill, fPaintOn, fLidOn, fBrowZ, fBrowOn, fBrowW;
uniform vec3 fBrowFit, fBrowCol;
uniform vec2 fBrowSpan;
varying float vHeadW;
varying vec3 vFObj;
varying vec2 vFUv;
float fHash(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
// smooth value noise (no blocky cells), faded out where it would alias (far away: one pixel covers many cells)
float fNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fHash(i), fHash(i + vec3(1, 0, 0)), f.x), mix(fHash(i + vec3(0, 1, 0)), fHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(fHash(i + vec3(0, 0, 1)), fHash(i + vec3(1, 0, 1)), f.x), mix(fHash(i + vec3(0, 1, 1)), fHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fDetail(vec3 p, float freq) {
  float fw = length(fwidth(p)) * freq;
  return mix(fNoise(p * freq), 0.5, smoothstep(0.35, 1.0, fw));
}
// eyelid shading round one eyeball: dark lash line on the upper rim, soft lower rim, a crease above
float fLid(vec3 p, vec3 c) {
  vec3 d = p - c;
  float r = length(d);
  if (d.z < -0.004) return 1.0;
  float up = smoothstep(-0.0025, 0.002, d.y);
  float rim = 1.0 - smoothstep(fEyeR + 0.0004, fEyeR + mix(0.0026, 0.0034, up), r);
  float k = mix(1.0, mix(0.7, 0.2, up), rim);
  // lid crease: a soft band ~5-7 mm above the upper rim
  float crease = smoothstep(0.003, 0.0055, d.y) * (1.0 - smoothstep(0.0065, 0.0095, d.y)) * (1.0 - smoothstep(0.012, 0.02, abs(d.x)));
  k *= 1.0 - 0.18 * crease;
  return k;
}
float fHairK = 0.0;
// painted brow: a tapered band along the fitted arch, thick at the inner end, feathered strokes, soft ends
float fBrow(vec3 p) {
  if (p.z < fBrowZ) return 0.0;
  float d = abs(p.x) - abs(fEyeA.x);
  float t = (d - fBrowSpan.x) / (fBrowSpan.y - fBrowSpan.x);
  if (t < -0.1 || t > 1.1) return 0.0;
  float cy = fEyeA.y + fBrowFit.x + fBrowFit.y * d + fBrowFit.z * d * d + 0.0026 + 0.0012 * t;
  float hw = mix(0.0048, 0.0022, smoothstep(0.0, 1.0, t)) * fBrowW;
  float dy = p.y - cy;
  // hairs slant up and outwards at the inner end, lie flat towards the outer end
  float slant = mix(0.6, 0.2, t);
  float stroke = fDetail(vec3(d * 5200.0 - dy * 5200.0 * slant, dy * 900.0, 0.0), 1.0);
  float edge = abs(dy) + (stroke - 0.5) * hw * 0.9;
  float k = 1.0 - smoothstep(hw * 0.45, hw * 1.05, edge);
  k *= smoothstep(-0.08, 0.1, t) * (1.0 - smoothstep(0.85, 1.08, t));
  return k * (0.8 + 0.2 * stroke);
}
`;

const FRAG_COLOR = /* glsl */ `
if (vHeadW > 0.01) {
  vec3 pf = diffuseColor.rgb;
  if (vFUv.x < 0.5 && vFUv.y < 0.5) {
    vec3 fp = texture2D(tFacePaint, vFUv * 2.0).rgb * 2.0;
    pf *= mix(vec3(1.0), fp, vHeadW * fPaintOn);
  }
  pf *= mix(1.0, fLid(vFObj, fEyeA) * fLid(vFObj, fEyeB), vHeadW * fLidOn);
  // short hair painted on the scalp, by angle round the head: forehead line, temples, above the ears, nape
  vec3 hn = (vFObj - fHeadMin) / max(fHeadMax - fHeadMin, vec3(1e-4));
  float phi = abs(atan(vFObj.x - 0.5 * (fHeadMin.x + fHeadMax.x), vFObj.z - mix(fHeadMin.z, fHeadMax.z, 0.42)));
  float line = phi < 0.55 ? fHairLine + 0.03 * smoothstep(0.0, 0.55, phi)
             : phi < 1.2 ? mix(fHairLine + 0.03, 0.64, smoothstep(0.55, 1.2, phi))
             : phi < 1.9 ? mix(0.64, 0.6, smoothstep(1.2, 1.9, phi))
             : mix(0.6, 0.2, smoothstep(1.9, 2.7, phi));
  // strands: fine noise stretched along the hair growth (back and down), clumps near the hairline
  vec3 sp = vFObj * vec3(1.0, 0.35, 1.0);
  float grain = fDetail(sp, 2600.0);
  // (fix 5) cleaner hairline: a gentle wobble only, no blotches
  float edge = hn.y - line + (fNoise(vFObj * 110.0) - 0.5) * 0.014;
  float clump = fDetail(vFObj, 1300.0);
  // coverage: none below the line, sparse short hairs over the first ~1 cm, full above
  float cover = smoothstep(-0.1, 0.35, edge * 26.0 + (clump - 0.5) * 0.22);
  fHairK = fHairOn * cover * smoothstep(0.5, 0.9, vHeadW);
  vec3 hc = fHair * (0.7 + 0.6 * grain);
  // a short crop lets a little scalp through: hair mixes with a darkened skin tone
  pf = mix(pf, mix(pf * 0.6, hc, 0.82 + 0.18 * smoothstep(0.0, 0.08, edge)), fHairK);
  float bk = fBrowOn * fBrow(vFObj) * vHeadW;
  pf = mix(pf, fBrowCol, bk * 0.92);
  diffuseColor.rgb = pf;
}
`;

const FRAG_LIGHT = /* glsl */ `
// soft fill on the face: lift the bounce light (sockets under a hat brim are not pitch black), a little warmer, like light
// scattering in skin; scales with the scene's own ambient, so a dark scene stays dark
{
  float fk = vHeadW * (1.0 - fHairK) * fFill;
  reflectedLight.indirectDiffuse *= 1.0 + fk * vec3(1.25, 0.95, 0.8);
  vec3 vdir = normalize(vViewPosition);
  float rimk = pow(1.0 - saturate(dot(normal, vdir)), 3.0);
  reflectedLight.indirectDiffuse += fk * 0.35 * rimk * diffuseColor.rgb * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse);
}
// brim-aware fill (3/12/2026, Part 3 QA r2: faces under helmets / pith-helmet brims rendered black): what the face WOULD
// receive from the key lights without shadows, minus what it gets; a share fShade of that missing light comes back as
// bounce. Lit faces: missing = 0, unchanged. Same rule day and night (it follows the scene's own lights).
// NB: each unrolled loop body sits in its own { } — three.js pastes the body once per light into ONE scope, so a local
// declared in it broke the whole body shader (figure invisible) as soon as there were 2+ point lights.
{
  float sk = vHeadW * (1.0 - fHairK) * fShade;
  if (sk > 0.001) {
    vec3 unsh = vec3(0.0), full = vec3(0.0);
    vec3 fPos = - vViewPosition;
    #if NUM_DIR_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
      {
      unsh += saturate( dot( normal, directionalLights[ i ].direction ) ) * directionalLights[ i ].color;
      full += directionalLights[ i ].color;
      }
    }
    #pragma unroll_loop_end
    #endif
    #if NUM_POINT_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      {
      vec3 lv = pointLights[ i ].position - fPos;
      float ld = length( lv );
      vec3 pc = pointLights[ i ].color * getDistanceAttenuation( ld, pointLights[ i ].distance, pointLights[ i ].decay );
      unsh += saturate( dot( normal, lv / max( ld, 1e-4 ) ) ) * pc;
      full += pc;
      }
    }
    #pragma unroll_loop_end
    #endif
    #if NUM_SPOT_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
      {
      vec3 lv = spotLights[ i ].position - fPos;
      float ld = length( lv );
      vec3 ldir = lv / max( ld, 1e-4 );
      float sa = getSpotAttenuation( spotLights[ i ].coneCos, spotLights[ i ].penumbraCos, dot( ldir, spotLights[ i ].direction ) );
      unsh += saturate( dot( normal, ldir ) ) * spotLights[ i ].color * getDistanceAttenuation( ld, spotLights[ i ].distance, spotLights[ i ].decay ) * sa;
      }
    }
    #pragma unroll_loop_end
    #endif
    vec3 brdf = BRDF_Lambert( diffuseColor.rgb );
    vec3 want = unsh * brdf;
    reflectedLight.indirectDiffuse += sk * max( want - reflectedLight.directDiffuse, vec3( 0.0 ) ) * vec3( 1.05, 0.98, 0.92 );
    // a face turned from the key light or deep under a brim (where the screen-space AO also darkens it) still gets the
    // sky's light bounced off the brim underside, collar and ground: a lift by the scene's ambient level, fading out as
    // the face comes into direct light (litK)
    const vec3 lw = vec3( 0.2126, 0.7152, 0.0722 );
    float litK = saturate( dot( reflectedLight.directDiffuse, lw ) / max( dot( full * brdf, lw ) * 0.6, 1e-5 ) );
    vec3 amb = ambientLightColor;
    #if NUM_HEMI_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
      {
      amb += hemisphereLights[ i ].skyColor * 0.75 + hemisphereLights[ i ].groundColor * 0.25;
      }
    }
    #pragma unroll_loop_end
    #endif
    reflectedLight.indirectDiffuse += sk * 1.3 * ( 1.0 - litK ) * amb * brdf * vec3( 1.05, 0.98, 0.92 );
  }
}
`;

/** Shut the eyes (squeezed against a gun blast): the eyeballs take the colour of the skin with a dark lash line drawn
 *  across, so the lids read as closed. `skin` = the figure's skin colour. Reversible; call every frame with the state. */
export const setEyesShut = (o: THREE.Object3D, shut: boolean, skin: THREE.Color) => {
  const e = o.userData.eyesMesh as THREE.SkinnedMesh | undefined;
  if (!e) return;
  if (!e.userData.openMat) e.userData.openMat = e.material;
  if (!e.userData.shutMat) {
    const N = 64, c = document.createElement("canvas");
    c.width = c.height = N;
    const x = c.getContext("2d")!;
    x.fillStyle = "#" + skin.clone().multiplyScalar(0.82).getHexString();
    x.fillRect(0, 0, N, N);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    e.userData.shutMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  }
  e.material = shut ? e.userData.shutMat : e.userData.openMat;
};
