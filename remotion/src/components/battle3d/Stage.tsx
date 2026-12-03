// Battle 3D engine: one shot = one Stage, a three.js world rendered by Remotion.
//
// Adapted from the "animated-shorts" reference skill (src/engine/Stage.tsx, by its author; studied and
// rewritten here for The Weaker Hand). What we kept: the multi-pass pipeline (scene -> normals ->
// ink edge pass -> depth of field + grade), the camera that glides between two poses, hemi + sun light.
// What we changed: channel palette in the grade (cream highlights, slate shadows, muted saturation),
// configurable near/far and ink fade for kilometre-scale terrain, camera shake, a hold after the glide.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig, interpolate, Easing, staticFile } from "remotion";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { useLoader } from "@react-three/fiber";
import { Quality, QualityContext, useQuality } from "./quality";

export type V3 = [number, number, number];
export type CamKeys = {
  from: V3;
  to: V3;
  lookFrom: V3;
  lookTo?: V3;
  fov?: number;
  fovTo?: number;
  ease?: "inout" | "out" | "linear";
  sway?: number;
  /** frames the glide takes (default: the whole shot); after that the camera holds */
  glide?: number;
  /** frame offset into the glide (lets two shots share one move) */
  offset?: number;
  /** depth-of-field focus distance / aperture for this camera (overrides the Look) */
  focus?: number;
  aperture?: number;
  /** hard cuts inside one shot: from frame `at` on, use `cam` (its glide runs from `at` to the next cut).
   *  The set keeps one clock, so action stays continuous across the cuts (coverage: wide → medium → close). */
  cuts?: { at: number; cam: CamKeys }[];
};

/** The camera in use at a frame, with its local frame and length (resolves `cuts`). */
export const activeCam = (cam: CamKeys, frame: number, dur: number): { cam: CamKeys; frame: number; dur: number } => {
  const cuts = cam.cuts;
  if (!cuts || !cuts.length || frame < cuts[0].at) return { cam, frame, dur: cuts && cuts.length ? cuts[0].at : dur };
  let i = 0;
  for (let k = 0; k < cuts.length; k++) if (frame >= cuts[k].at) i = k;
  const end = i + 1 < cuts.length ? cuts[i + 1].at : dur;
  return { cam: cuts[i].cam, frame: frame - cuts[i].at, dur: end - cuts[i].at };
};
/** Portrait (9:16 Shorts) render of a shot framed for 16:9: three.js keeps the VERTICAL fov, so a portrait canvas would keep only
 *  ~1/3 of the intended width and lose off-centre subjects. Widen the vertical fov (tan × 1.8) so a portrait frame keeps ~57% of
 *  the 16:9 width. Landscape canvases (aspect ≥ 1) are unchanged. */
export const portraitFov = (fov: number, aspect: number) =>
  aspect >= 1 ? fov : (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * 1.8) * 180) / Math.PI;

export type Look = {
  sky?: THREE.Texture;
  bg?: string;
  fog?: string;
  fogNear?: number;
  fogFar?: number;
  sun?: { pos: V3; color: string; intensity: number; shadow?: number; target?: V3 };
  hemi?: { sky: string; ground: string; intensity: number };
  ambient?: number;
  exposure?: number;
  focus?: number;
  aperture?: number;
  ink?: number;
  /** world distance where ink lines start / finish fading out */
  inkFade?: [number, number];
  warm?: string;
  cool?: string;
  vignette?: number;
  saturation?: number;
  near?: number;
  far?: number;
  /** exponential fog density (overrides fogNear/fogFar when set) */
  fogDensity?: number;
  /** HDRI in public/ (e.g. "battle3d/hdri/x.hdr") used for image-based light */
  hdri?: string;
  envIntensity?: number;
  /** strength of the ambient-occlusion darkening in creases (0..1) */
  ao?: number;
  /** glow around bright things (fire, flashes, sun in haze): strength, default 0.5 */
  bloom?: number;
  /** linear brightness above which pixels glow, default 1.1 */
  bloomThreshold?: number;
  /** light shafts from the sun through fog and trees, 0..1, default 0.35 */
  godRays?: number;
  /** (3/12/2026, Part 3 QA r2: stair-step shadow acne on hands and hair under interior lamps) shadow settings Stage gives
   *  every shadow-casting point/spot light in the scene that still has three.js defaults (bias 0, normalBias 0, 512 px
   *  map): world-metre depth bias, normal offset and map size. A light whose bias or normalBias you set yourself is left
   *  alone, as is any light with `userData.keepShadow`. `false` = never touch lamps. */
  lampShadow?: false | { bias?: number; normalBias?: number; mapSize?: number };
};

export const LAYER_CHAR = 1; // figures: no world edge pass
export const LAYER_FX = 2; // sky, mist, smoke, glows: no edge pass


// Grade colours are applied after the gamma step, so they stay in sRGB (no colour management).
const srgb = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const fsVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const inkFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor, tDepth, tNormal, tWDepth;
uniform vec2 texel; uniform float near, far, inkW, inkK, fadeA, fadeB, aoK;
float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
void main(){
  vec4 col = texture2D(tColor, vUv);
  float dm = lin(texture2D(tDepth, vUv).r);
  float dw = lin(texture2D(tWDepth, vUv).r);
  vec3 nc = texture2D(tNormal, vUv).rgb;
  float e = 0.0;
  vec2 o = texel * inkW * mix(1.0, 0.55, smoothstep(fadeA * 0.25, fadeB * 0.5, dw));
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 uv2 = vUv + vec2(cos(a), sin(a)) * o;
    vec3 n2 = texture2D(tNormal, uv2).rgb;
    float d2 = lin(texture2D(tWDepth, uv2).r);
    e = max(e, smoothstep(0.18, 0.4, length(n2 - nc)));
    e = max(e, smoothstep(0.03, 0.08, abs(d2 - dw) / max(dw, 0.001)));
  }
  float visible = 1.0 - smoothstep(0.02, 0.06, (dw - dm) / max(dw, 0.001));
  float fade = 1.0 - smoothstep(fadeA, fadeB, dw);
  vec3 inkc = vec3(0.012, 0.011, 0.010); // channel ink #1E1B18 in linear light
  // screen-space ambient occlusion: neighbours clearly in front of this pixel darken it
  float occ = 0.0;
  #if AO_N > 0
  float rad = 18.0 / max(1.0, sqrt(dm)) + 3.0;
  for (int i = 0; i < AO_N; i++) {
    float fi = float(i);
    float a = fi * 2.39996 + 0.5;
    vec2 uv2 = vUv + vec2(cos(a), sin(a)) * texel * rad * (0.35 + fi / float(AO_N));
    float d2 = lin(texture2D(tDepth, uv2).r);
    float diff = (dm - d2) / max(dm, 0.001);
    occ += smoothstep(0.004, 0.03, diff) * (1.0 - smoothstep(0.08, 0.25, diff));
  }
  occ /= float(AO_N);
  #endif
  col.rgb *= 1.0 - occ * aoK;
  gl_FragColor = vec4(mix(col.rgb, inkc, e * visible * fade * inkK), 1.0);
}`;

const brightFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc, tDepth;
uniform float threshold, near, far;
float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  vec3 b = c * smoothstep(threshold, threshold * 1.6, l);
  // sky mask in alpha (for light shafts)
  float d = lin(texture2D(tDepth, vUv).r);
  float sky = smoothstep(far * 0.6, far * 0.95, d);
  gl_FragColor = vec4(b, sky * dot(c, vec3(0.33)));
}`;
const blurFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc; uniform vec2 dir;
void main(){
  vec4 a = texture2D(tSrc, vUv) * 0.227027;
  a += (texture2D(tSrc, vUv + dir * 1.3846) + texture2D(tSrc, vUv - dir * 1.3846)) * 0.3162162;
  a += (texture2D(tSrc, vUv + dir * 3.2308) + texture2D(tSrc, vUv - dir * 3.2308)) * 0.0702703;
  gl_FragColor = a;
}`;
const raysFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc; uniform vec2 sun; uniform float onScreen;
void main(){
  vec2 d = (vUv - sun) / 40.0;
  vec2 uv = vUv; float acc = 0.0; float w = 1.0;
  for (int i = 0; i < 40; i++) { uv -= d; acc += texture2D(tSrc, uv).a * w; w *= 0.96; }
  gl_FragColor = vec4(vec3(acc / 18.0 * onScreen), 1.0);
}`;

const finalFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tInk, tDepth, tBloom1, tBloom2, tRays;
uniform float bloomK, raysK; uniform vec3 sunCol;
uniform vec2 texel; uniform float near, far, focus, aperture, exposure, vignette, sat, time;
uniform vec3 warm, cool;
float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float coc(vec2 uv){ float d = lin(texture2D(tDepth, uv).r); return clamp(aperture * abs(d - focus) / max(d, 0.1), 0.0, 1.0); }
float cocD(float d){ return clamp(aperture * abs(d - focus) / max(d, 0.1), 0.0, 1.0); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
void main(){
  float d0 = lin(texture2D(tDepth, vUv).r);
  float c0 = cocD(d0);
  vec3 acc = texture2D(tInk, vUv).rgb; float wsum = 1.0;
  float maxR = 14.0;
  for (int i = 1; i < DOF_N; i++) {
    float fi = float(i);
    float r = sqrt(fi / float(DOF_N)) * maxR;
    float a = fi * 2.39996;
    vec2 uv2 = vUv + vec2(cos(a), sin(a)) * r * texel;
    float d2 = lin(texture2D(tDepth, uv2).r);
    float c2 = cocD(d2);
    // a sample BEHIND this pixel may not spread over it (bright sky bled over sharp figures as a jagged white halo):
    // its reach is limited by this pixel's own blur; samples in front may spread (soft foreground edges)
    float reach = d2 > d0 * 1.05 ? min(c2, c0) : max(c2, c0 * 0.6);
    float w = smoothstep(r - 1.5, r + 0.5, reach * maxR + 0.75);
    acc += texture2D(tInk, uv2).rgb * w; wsum += w;
  }
  vec3 col = acc / wsum;
  col += (texture2D(tBloom1, vUv).rgb * 0.6 + texture2D(tBloom2, vUv).rgb * 0.8) * bloomK;
  col += sunCol * texture2D(tRays, vUv).r * raysK;
  col = aces(col * exposure);
  col = pow(col, vec3(1.0 / 2.2));
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, sat);
  // split tone: slate in the shadows, cream in the highlights (channel palette)
  col = mix(col, cool * (0.35 + l), (1.0 - smoothstep(0.0, 0.5, l)) * 0.28);
  col = mix(col, warm, smoothstep(0.55, 1.0, l) * 0.12);
  vec2 q = vUv - 0.5; col *= 1.0 - vignette * dot(q, q) * 1.6;
  col += (hash(vUv * 1000.0) - 0.5) * 0.03;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function Pipeline({ look, q }: { look: Look; q: Quality }) {
  const { gl, scene, camera, size } = useThree();
  const frame = useCurrentFrame();
  const SS = q.ss;
  const P = useMemo(() => {
    const W = Math.round(size.width * SS), H = Math.round(size.height * SS);
    const mk = (type: THREE.TextureDataType) => {
      const rt = new THREE.WebGLRenderTarget(W, H, { type, samples: 0 });
      rt.depthTexture = new THREE.DepthTexture(W, H);
      rt.depthTexture.type = THREE.UnsignedIntType;
      return rt;
    };
    const main = mk(THREE.HalfFloatType), world = mk(THREE.UnsignedByteType);
    const inkRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    const half = (k: number) => new THREE.WebGLRenderTarget(Math.round(size.width / k), Math.round(size.height / k), { type: THREE.HalfFloatType });
    const b1a = half(2), b1b = half(2), b2a = half(4), b2b = half(4), raysRT = half(2);
    const mkQ = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: fsVert, fragmentShader: frag, depthTest: false, depthWrite: false, uniforms });
    const brightM = mkQ(brightFrag, { tSrc: { value: inkRT.texture }, tDepth: { value: main.depthTexture }, threshold: { value: 1.1 }, near: { value: 0.1 }, far: { value: 400 } });
    const blurM = mkQ(blurFrag, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } });
    const raysM = mkQ(raysFrag, { tSrc: { value: b1a.texture }, sun: { value: new THREE.Vector2(0.5, 0.5) }, onScreen: { value: 0 } });
    const normalMat = new THREE.MeshNormalMaterial();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    const qScene = new THREE.Scene();
    qScene.add(quad);
    const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const inkM = new THREE.ShaderMaterial({
      vertexShader: fsVert, fragmentShader: inkFrag, defines: { AO_N: q.ao }, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: main.texture }, tDepth: { value: main.depthTexture }, tNormal: { value: world.texture }, tWDepth: { value: world.depthTexture },
        texel: { value: new THREE.Vector2(1 / W, 1 / H) }, near: { value: 0.1 }, far: { value: 400 },
        inkW: { value: 2.2 * SS * (Math.min(size.width, size.height) / 1080) }, inkK: { value: 1 }, fadeA: { value: 25 }, fadeB: { value: 90 }, aoK: { value: 0.5 },
      },
    });
    const finM = new THREE.ShaderMaterial({
      vertexShader: fsVert, fragmentShader: finalFrag, defines: { DOF_N: q.dof }, depthTest: false, depthWrite: false,
      uniforms: {
        tInk: { value: inkRT.texture }, tDepth: { value: main.depthTexture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) },
        tBloom1: { value: b1b.texture }, tBloom2: { value: b2b.texture }, tRays: { value: raysRT.texture }, bloomK: { value: 0.5 }, raysK: { value: 0.35 }, sunCol: { value: new THREE.Vector3(1, 0.85, 0.65) },
        near: { value: 0.1 }, far: { value: 400 }, focus: { value: 6 }, aperture: { value: 0.35 }, exposure: { value: 1 }, vignette: { value: 0.5 },
        sat: { value: 0.85 }, time: { value: 0 }, warm: { value: srgb("#F2E8D5") }, cool: { value: srgb("#3E5C76") },
      },
    });
    return { main, world, inkRT, normalMat, quad, qScene, qCam, inkM, finM, b1a, b1b, b2a, b2b, raysRT, brightM, blurM, raysM };
  }, [size.width, size.height, SS, q.ao, q.dof]);

  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const u = P.inkM.uniforms, f = P.finM.uniforms;
    u.near.value = f.near.value = cam.near;
    u.far.value = f.far.value = cam.far;
    u.inkK.value = look.ink ?? 0.6;
    u.fadeA.value = look.inkFade?.[0] ?? 25;
    u.fadeB.value = look.inkFade?.[1] ?? 90;
    u.aoK.value = look.ao ?? 0.5;
    f.focus.value = look.focus ?? 6;
    f.aperture.value = look.aperture ?? 0.35;
    f.exposure.value = look.exposure ?? 1;
    f.vignette.value = look.vignette ?? 0.5;
    f.sat.value = look.saturation ?? 0.85;
    f.time.value = frame * 0.37;
    f.warm.value = srgb(look.warm ?? "#F2E8D5");
    f.cool.value = srgb(look.cool ?? "#3E5C76");
    // 1. full scene
    cam.layers.enableAll();
    gl.setRenderTarget(P.main);
    gl.clear();
    gl.render(scene, cam);
    // 2. world only, normals (for ink)
    cam.layers.set(0);
    const bg = scene.background;
    const fog = scene.fog;
    scene.background = null;
    scene.fog = null;
    scene.overrideMaterial = P.normalMat;
    gl.setRenderTarget(P.world);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    gl.render(scene, cam);
    scene.overrideMaterial = null;
    scene.background = bg;
    scene.fog = fog;
    cam.layers.enableAll();
    // 3. ink, 4. depth of field + grade to the screen
    P.quad.material = P.inkM;
    gl.setRenderTarget(P.inkRT);
    gl.render(P.qScene, P.qCam);
    // 4. bloom: bright pass at 1/2 res, blurred at 1/2 and 1/4
    const pass = (m: THREE.Material, rt: THREE.WebGLRenderTarget) => {
      P.quad.material = m;
      gl.setRenderTarget(rt);
      gl.render(P.qScene, P.qCam);
    };
    P.brightM.uniforms.threshold.value = look.bloomThreshold ?? 1.1;
    P.brightM.uniforms.near.value = cam.near;
    P.brightM.uniforms.far.value = cam.far;
    pass(P.brightM, P.b1a);
    const blur = (src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget, x: number, y: number) => {
      P.blurM.uniforms.tSrc.value = src.texture;
      (P.blurM.uniforms.dir.value as THREE.Vector2).set(x / src.width, y / src.height);
      pass(P.blurM, dst);
    };
    // light shafts from the sky mask (alpha of the bright pass) before it is blurred
    const sunW = new THREE.Vector3(...(look.sun?.pos ?? [40, 30, 20])).normalize().multiplyScalar(cam.far * 0.5).add(cam.position);
    const sp = sunW.clone().project(cam);
    const camDir = new THREE.Vector3();
    cam.getWorldDirection(camDir);
    const facing = camDir.dot(sunW.clone().sub(cam.position).normalize());
    (P.raysM.uniforms.sun.value as THREE.Vector2).set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
    P.raysM.uniforms.onScreen.value = Math.max(0, Math.min(1, (facing - 0.1) * 1.6));
    pass(P.raysM, P.raysRT);
    blur(P.b1a, P.b1b, 1, 0);
    blur(P.b1b, P.b1a, 0, 1);
    blur(P.b1a, P.b2a, 2, 0);
    blur(P.b2a, P.b2b, 0, 2);
    blur(P.b1a, P.b1b, 1.5, 1.5);
    f.bloomK.value = look.bloom ?? 0.5;
    f.raysK.value = look.godRays ?? 0.35;
    // 5. depth of field + grade to the screen
    P.quad.material = P.finM;
    gl.setRenderTarget(null);
    gl.render(P.qScene, P.qCam);
  }, 1);
  return null;
}

const ease = (k: CamKeys["ease"]) => (k === "linear" ? (x: number) => x : k === "out" ? Easing.out(Easing.cubic) : Easing.inOut(Easing.sin));

/** Camera pose at a frame; also used outside the canvas to project 3D points for 2D overlays. */
export const camPose = (cam0: CamKeys, frame0: number, dur0: number, fps: number) => {
  const { cam, frame, dur } = activeCam(cam0, frame0, dur0);
  const g = cam.glide ?? dur;
  const t = interpolate(frame + (cam.offset ?? 0), [0, Math.max(1, g - 1)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease(cam.ease) });
  const L = (a: V3, b: V3) => new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  const s = (cam.sway ?? 1) * 0.04, ts = frame / fps;
  const pos = L(cam.from, cam.to).add(new THREE.Vector3(Math.sin(ts * 0.9) * s, Math.sin(ts * 1.3 + 1) * s * 0.6, 0));
  const look = L(cam.lookFrom, cam.lookTo ?? cam.lookFrom);
  const fov = (cam.fov ?? 50) + ((cam.fovTo ?? cam.fov ?? 50) - (cam.fov ?? 50)) * t;
  return { pos, look, fov, focus: cam.focus, aperture: cam.aperture };
};

function Rig({ cam, dur, look, shake }: { cam: CamKeys; dur: number; look: Look; shake?: (f: number) => number }) {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(() => {
    const p = camPose(cam, frame, dur, fps);
    const k = shake ? shake(frame) : 0;
    if (k > 0) p.look.add(new THREE.Vector3(Math.sin(frame * 2.3) * k, Math.sin(frame * 3.1 + 1) * k, 0));
    camera.position.copy(p.pos);
    camera.lookAt(p.look);
    const pc = camera as THREE.PerspectiveCamera;
    pc.fov = portraitFov(p.fov, pc.aspect);
    pc.near = look.near ?? 0.1;
    pc.far = look.far ?? 400;
    pc.updateProjectionMatrix();
  }, -1);
  return null;
}

/** Sensible shadow defaults for the shots' own lamps (point/spot lights with castShadow). three.js leaves them at bias 0,
 *  normalBias 0 and a 512 px map: at close range that gives stair-step acne on curved skin (hands, cheeks) and hair.
 *  Point-light shadows store distance / far, so the depth bias is converted from metres with the light's own far. */
function LampShadows({ look, q }: { look: Look; q: Quality }) {
  const { scene } = useThree();
  const cfg = look.lampShadow;
  useFrame(() => {
    if (cfg === false) return;
    const biasM = cfg?.bias ?? 0.006, nb = cfg?.normalBias ?? 0.012, size = cfg?.mapSize ?? Math.max(1024, q.shadow);
    scene.traverse((o) => {
      const l = o as THREE.PointLight | THREE.SpotLight;
      if (!(l as THREE.PointLight).isPointLight && !(l as THREE.SpotLight).isSpotLight) return;
      if (!l.castShadow || l.userData.keepShadow || l.userData.lampShadowDone) return;
      const sh = l.shadow;
      l.userData.lampShadowDone = true;
      if (sh.bias !== 0 || sh.normalBias !== 0) return; // set by the shot: keep
      if ((l as THREE.PointLight).isPointLight) {
        const far = l.distance || sh.camera.far;
        sh.bias = -biasM / Math.max(0.5, far);
      } else {
        sh.bias = -0.0006;
      }
      sh.normalBias = nb;
      if (sh.mapSize.x <= 512) {
        sh.mapSize.set(size, size);
        if (sh.map) {
          sh.map.dispose();
          (sh as unknown as { map: THREE.WebGLRenderTarget | null }).map = null;
        }
      }
    });
  }, -2);
  return null;
}

function Lights({ look, q }: { look: Look; q: Quality }) {
  const sun = look.sun ?? { pos: [40, 30, 20] as V3, color: "#FFE2B8", intensity: 2.4, shadow: 40 };
  const hemi = look.hemi ?? { sky: "#E9E2D0", ground: "#3E5C76", intensity: 1.0 };
  const S = sun.shadow ?? 40;
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...(sun.target ?? [0, 0, 0]));
    return o;
  }, [sun.target]);
  return (
    <>
      <hemisphereLight args={[hemi.sky, hemi.ground, hemi.intensity]} />
      <ambientLight intensity={look.ambient ?? 0.12} />
      <primitive object={target} />
      <directionalLight
        position={[sun.pos[0] + (sun.target?.[0] ?? 0), sun.pos[1] + (sun.target?.[1] ?? 0), sun.pos[2] + (sun.target?.[2] ?? 0)]}
        target={target}
        color={sun.color}
        intensity={sun.intensity}
        castShadow
        shadow-mapSize={[q.shadow, q.shadow]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-S}
        shadow-camera-right={S}
        shadow-camera-top={S}
        shadow-camera-bottom={-S}
        shadow-camera-near={0.5}
        shadow-camera-far={Math.max(200, S * 6)}
      />
    </>
  );
}

function Sky({ tex, r }: { tex: THREE.Texture; r: number }) {
  return (
    <mesh layers={LAYER_FX} scale={[-1, 1, 1]} renderOrder={-10}>
      <sphereGeometry args={[r, 48, 24]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Sky dome that follows the camera, so it never clips against the far plane. */
function FollowSky({ tex, r }: { tex: THREE.Texture; r: number }) {
  const { camera } = useThree();
  const ref = React.useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.position.copy(camera.position);
  }, 0);
  return (
    <group ref={ref}>
      <Sky tex={tex} r={r} />
    </group>
  );
}

function Env({ file, intensity }: { file: string; intensity: number }) {
  const tex = useLoader(RGBELoader, staticFile(file));
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const rt = pm.fromEquirectangular(tex);
    pm.dispose();
    return rt.texture;
  }, [gl, tex]);
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return null;
}

export const Stage: React.FC<{ look: Look; cam: CamKeys; dur: number; shake?: (f: number) => number; quality?: Quality; children: React.ReactNode }> = ({ look: look0, cam, dur, shake, quality, children }) => {
  const { width, height } = useVideoConfig();
  const frameNow = useCurrentFrame();
  // per-camera focus (cuts): the active camera may carry its own depth of field
  const ac = activeCam(cam, frameNow, dur).cam;
  const look = ac.focus !== undefined || ac.aperture !== undefined ? { ...look0, focus: ac.focus ?? look0.focus, aperture: ac.aperture ?? look0.aperture } : look0;
  const ctxQ = useQuality();
  const q = quality ?? ctxQ;
  const far = look.far ?? 400;
  return (
    <ThreeCanvas
      width={width}
      height={height}
      flat
      gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      camera={{ fov: cam.fov ?? 50, near: look.near ?? 0.1, far, position: cam.from }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping;
        gl.outputColorSpace = THREE.LinearSRGBColorSpace;
      }}
    >
      {look.fog && look.fogDensity ? <fogExp2 attach="fog" args={[look.fog, look.fogDensity]} /> : null}
      {look.fog && !look.fogDensity ? <fog attach="fog" args={[look.fog, look.fogNear ?? 20, look.fogFar ?? 120]} /> : null}
      {look.hdri ? <Env file={look.hdri} intensity={look.envIntensity ?? 0.6} /> : null}
      <color attach="background" args={[look.bg ?? look.fog ?? "#D8D2C2"]} />
      {look.sky ? <FollowSky tex={look.sky} r={far * 0.9} /> : null}
      <Lights look={look} q={q} />
      <LampShadows look={look} q={q} />
      <Rig cam={cam} dur={dur} look={look} shake={shake} />
      <QualityContext.Provider value={q}>{children}</QualityContext.Provider>
      <Pipeline look={look} q={q} />
    </ThreeCanvas>
  );
};
