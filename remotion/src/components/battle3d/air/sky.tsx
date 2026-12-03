// Air-scene environment for b02 (Hà Nội, December 1972, night): sky dome with stars and moon, a raymarched cloud deck
// lit by moonlight from above and by flashes from below, contrails, searchlight beams, anti-aircraft tracer streams,
// glow points. Units: metres, +Y up, north = -Z, east = +X (same as flight.ts). Everything is a pure function of the time
// passed in (no state between frames), so any frame renders alone. Nothing here carries text.
//
// Depth range: air shots span ~2 m (aircraft next to a chase camera) to ~80 km (horizon). Stage takes `near`/`far` from the
// Look every frame and its post passes linearise a standard (non-logarithmic) 24-bit depth buffer, so use AIR_LOOK presets:
// near 2–5 m, far 120 km. The sky dome and stars are pinned to the far plane in their vertex shader (no clipping at any
// `far`), the cloud deck plane follows the camera, so nothing here depends on the far plane except fades.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { LAYER_FX, Look, V3 } from "../Stage";
import { useQuality } from "../quality";
import { rng } from "../tex";
import { FlightPath, flightPose } from "./flight";

// ------------------------------------------------------------------------------------------------------------------
// Shared bits

/** Put an object and all its children on the FX layer (skips Stage's normal/ink pass: cheaper, no outlines). */
export const fxLayer = <T extends THREE.Object3D>(o: T): T => {
  o.traverse((c) => c.layers.set(LAYER_FX));
  return o;
};

/** GLSL: world size of one screen pixel at view distance `dist` (needs uniform uH = render-target height in px). */
const PIX = /* glsl */ `
uniform float uH;
float pixW(float dist){ return dist * 2.0 / (projectionMatrix[1][1] * uH); }
`;

/** Render-target height in px (Stage supersamples by quality.ss). */
const useRenderH = () => {
  const { size } = useThree();
  const q = useQuality();
  return size.height * q.ss;
};

// ------------------------------------------------------------------------------------------------------------------
// Moon

/** Moon placement. az = degrees clockwise from north, alt = degrees above the horizon, phase 0 = new, 0.5 = full, 1 = new.
 *  Source (visual-spec.md "Trăng tháng 12/1972", timeanddate.com, Hà Nội): full moon 20 Dec 1972 16:45; 18 Dec rises 15:06,
 *  transits ~22:02 at ~87°, ~95 % lit. MOON_1972 = evening of 18 Dec ~20:00 (az/alt computed by hand from lat 21° N,
 *  dec ≈ +23°, hour angle ≈ −30°: approximate). 26 Dec first wave (~22:30): moon NOT yet risen (rises ~23:19). */
export type MoonOpts = { az: number; alt: number; phase: number; scale?: number; brightness?: number };
export const MOON_1972: MoonOpts = { az: 80, alt: 60, phase: 0.43, scale: 1.3, brightness: 1 };

export const moonDir = (m: MoonOpts) => {
  const az = THREE.MathUtils.degToRad(m.az), alt = THREE.MathUtils.degToRad(m.alt);
  return new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)).normalize();
};
/** Direction of the sun as seen from the moon, so the lit side of the disc is right for the phase
 *  (waxing: sun to the west; waning: to the east; elongation from the phase). */
export const sunFromMoon = (m: MoonOpts) => {
  const md = moonDir(m);
  const p = ((m.phase % 1) + 1) % 1;
  const elong = 2 * Math.PI * (p <= 0.5 ? p : 1 - p); // 0 at new, π at full
  const side = new THREE.Vector3(p <= 0.5 ? -1 : 1, -0.25, 0);
  const t = side.sub(md.clone().multiplyScalar(side.dot(md))).normalize();
  return md.clone().multiplyScalar(Math.cos(elong)).addScaledVector(t, Math.sin(elong)).normalize();
};
/** Fraction of the disc that is lit (0..1). */
export const moonLit = (m: MoonOpts) => (1 - Math.cos(2 * Math.PI * m.phase)) / 2;
/** Moonlight colour × strength for lighting clouds / ground (linear). */
export const moonLight = (m: MoonOpts) => {
  const k = moonLit(m) * (m.brightness ?? 1) * THREE.MathUtils.smoothstep(m.alt, -2, 12);
  return new THREE.Color(0.55, 0.62, 0.78).multiplyScalar(k);
};

// ------------------------------------------------------------------------------------------------------------------
// Look presets for air scenes (pass to <Stage look>)

export const AIR_LOOK = (o: { moon?: MoonOpts; near?: number; far?: number; exposure?: number; bloom?: number } = {}): Look => {
  const m = o.moon ?? MOON_1972;
  const d = moonDir(m);
  const k = moonLit(m) * THREE.MathUtils.smoothstep(m.alt, -2, 12);
  return {
    bg: "#03050A",
    sun: { pos: [d.x * 100, d.y * 100, d.z * 100], color: "#A9B8D4", intensity: 0.55 * k + 0.02, shadow: 60 },
    hemi: { sky: "#1C2638", ground: "#07090D", intensity: 0.35 },
    ambient: 0.03,
    exposure: o.exposure ?? 1.15,
    ink: 0,
    ao: 0,
    aperture: 0,
    focus: 100,
    bloom: o.bloom ?? 0.32,
    bloomThreshold: 0.9,
    godRays: 0,
    vignette: 0.55,
    saturation: 0.82,
    near: o.near ?? 3,
    far: o.far ?? 120000,
  };
};

// ------------------------------------------------------------------------------------------------------------------
// Sky dome: gradient + airglow + moon disc and halo (one shader), stars (one Points draw)

const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 1000.0, 1.0);
  p.z = p.w * 0.99999; // pinned to the far plane: never clipped, always behind everything
  gl_Position = p;
}`;
const skyFrag = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 uMoon, uSunM, uZen, uHor, uLow, uGlow, uCityGlow, uMoonSky;
uniform float uMoonR, uMoonK, uDip, uAirglow;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 d = normalize(vDir);
  float el = asin(clamp(d.y, -1.0, 1.0)) + uDip; // elevation above the (dipped) horizon seen from altitude
  float up = clamp(el / 1.4, 0.0, 1.0);
  vec3 col = mix(uHor, uZen, pow(up, 0.45));
  col += uGlow * uAirglow * exp(-pow((el - 0.12) / 0.09, 2.0));          // airglow band ~7° up
  col += uCityGlow * exp(-max(el, 0.0) / 0.05);                           // faint warm glow on the horizon (fires)
  col = mix(col, uLow, smoothstep(0.0, -0.06, el));                       // below the horizon: dark haze
  float cm = dot(d, uMoon);
  float ang = acos(clamp(cm, -1.0, 1.0));
  col += uMoonSky * (0.35 * exp(-ang / 0.6) + 0.12 * exp(-ang / 0.12) + 0.6 * exp(-ang / 0.025)) * uMoonK;
  // moon disc with phase (lit by the sun direction uSunM), faint maria
  if (ang < uMoonR * 1.08) {
    vec3 r = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
    vec3 u = cross(r, uMoon);
    vec2 q = vec2(dot(d, r), dot(d, u)) / sin(uMoonR);
    float rr = dot(q, q);
    if (rr < 1.0) {
      vec3 n = normalize(-uMoon * sqrt(1.0 - rr) + r * q.x + u * q.y);
      float lit = smoothstep(-0.02, 0.06, dot(n, uSunM));
      float mar = vn(q * 3.0 + 7.0) * 0.6 + vn(q * 7.0 + 3.0) * 0.4;
      float alb = mix(1.0, 0.62, smoothstep(0.45, 0.7, mar));
      float limb = 0.75 + 0.25 * sqrt(1.0 - rr);
      vec3 mc = vec3(1.0, 0.97, 0.9) * 5.5 * alb * limb * lit * uMoonK + vec3(0.004) ;
      col = mix(col, mc, smoothstep(1.0, 0.92, sqrt(rr)));
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const starVert = /* glsl */ `
attribute float aMag; attribute vec3 aCol;
uniform float uScale, uDip, uK; uniform vec3 uMoon;
varying vec3 vCol;
void main(){
  vec3 d = normalize(position);
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + d * 1000.0, 1.0);
  p.z = p.w * 0.99998;
  gl_Position = p;
  float el = asin(d.y) + uDip;
  float ext = smoothstep(-0.01, 0.25, el);             // extinction near the horizon
  float moonWash = 1.0 - 0.85 * exp(-acos(clamp(dot(d, uMoon), -1.0, 1.0)) / 0.35);
  vCol = aCol * aMag * ext * moonWash * uK;
  gl_PointSize = uScale * (1.2 + 1.8 * sqrt(aMag));
}`;
const starFrag = /* glsl */ `
precision highp float;
varying vec3 vCol;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c) * 4.0;
  float a = exp(-r2 * 4.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

/** Night sky seen from up to ~11 km: stars (0 = none, 1 = clear dark sky), moon with phase and halo, airglow, horizon
 *  gradient. `cityGlow` adds a faint warm band on the horizon (fires; keep ≤ 0.3: wartime blackout). */
export const NightSkyAir: React.FC<{ moon?: MoonOpts; stars?: number; airglow?: number; cityGlow?: number; seed?: number; altitude?: number }> = ({
  moon = MOON_1972,
  stars = 0.8,
  airglow = 1,
  cityGlow = 0.08,
  seed = 7,
  altitude,
}) => {
  const { camera, size } = useThree();
  const q = useQuality();
  const md = moonDir(moon);
  const mk = moonLit(moon) * (moon.brightness ?? 1);
  const sky = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      depthWrite: false,
      uniforms: {
        uMoon: { value: new THREE.Vector3() }, uSunM: { value: new THREE.Vector3() },
        uZen: { value: new THREE.Color(0.0016, 0.0026, 0.0062) }, uHor: { value: new THREE.Color(0.011, 0.015, 0.026) },
        uLow: { value: new THREE.Color(0.004, 0.005, 0.007) }, uGlow: { value: new THREE.Color(0.0035, 0.0075, 0.004) },
        uCityGlow: { value: new THREE.Color(0.03, 0.012, 0.004) }, uMoonSky: { value: new THREE.Color(0.01, 0.014, 0.024) },
        uMoonR: { value: 0.0045 }, uMoonK: { value: 1 }, uDip: { value: 0 }, uAirglow: { value: 1 },
      },
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), m);
    mesh.material.side = THREE.BackSide;
    mesh.frustumCulled = false;
    mesh.renderOrder = -20;
    return fxLayer(mesh);
  }, []);
  const starObj = useMemo(() => {
    const N = 7000, r = rng(seed * 977 + 3);
    const pos = new Float32Array(N * 3), mag = new Float32Array(N), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([s * Math.cos(a), u, s * Math.sin(a)], i * 3);
      mag[i] = 0.025 + 1.6 * Math.pow(r(), 14) + 0.12 * Math.pow(r(), 3);
      const tmp = r();
      const c = tmp < 0.2 ? [1, 0.82, 0.62] : tmp < 0.55 ? [1, 0.95, 0.86] : [0.78, 0.86, 1];
      col.set(c, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aMag", new THREE.BufferAttribute(mag, 1));
    g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: starVert, fragmentShader: starFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 1 }, uDip: { value: 0 }, uK: { value: 1 }, uMoon: { value: new THREE.Vector3() } },
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.renderOrder = -19;
    return fxLayer(p);
  }, [seed]);
  const su = (sky.material as THREE.ShaderMaterial).uniforms;
  su.uMoon.value.copy(md);
  su.uSunM.value.copy(sunFromMoon(moon));
  su.uMoonR.value = 0.0045 * (moon.scale ?? 1.6);
  su.uMoonK.value = (moon.alt > -1 ? 1 : 0) * Math.max(0.05, mk);
  su.uAirglow.value = airglow;
  su.uCityGlow.value.setRGB(0.03, 0.012, 0.004).multiplyScalar(cityGlow / 0.15);
  su.uMoonSky.value.setRGB(0.01, 0.014, 0.024).multiplyScalar(moon.alt > -1 ? 1 : 0);
  const stu = (starObj.material as THREE.ShaderMaterial).uniforms;
  stu.uScale.value = q.ss * (size.height / 1080);
  stu.uK.value = stars;
  stu.uMoon.value.copy(md);
  useFrame(() => {
    // horizon dip seen from altitude h: sqrt(2h/R_earth)
    const h = Math.max(0, altitude ?? camera.position.y);
    const dip = Math.sqrt((2 * h) / 6.371e6);
    su.uDip.value = dip;
    stu.uDip.value = dip;
  }, 0);
  return (
    <>
      <primitive object={sky} />
      <primitive object={starObj} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------------------------
// Light events (flashes under / above the clouds, fires, searchlight spots)

export type LightEvent = {
  pos: V3;
  /** time (s) the event starts */
  t: number;
  /** peak intensity (1 = a SAM launch seen through a 1 km thick cloud; fires ~0.3) */
  intensity: number;
  color?: string;
  /** seconds: flash decay time, or burn length for "steady" */
  dur?: number;
  /** metres: reach of the light on the cloud base / ground (default 1500) */
  radius?: number;
  /** flash: fast (≥0.12 s) rise, exponential decay · steady: ramps over 1 s, slow flicker, ends after dur */
  kind?: "flash" | "steady";
};

/** Light level 0..1 of an event at time `now`. Rises are never shorter than 0.12 s (flash safety). */
export const lightLevel = (e: LightEvent, now: number) => {
  const a = now - e.t;
  if (a < 0) return 0;
  const dur = e.dur ?? (e.kind === "steady" ? 1e9 : 1.2);
  if (e.kind === "steady") {
    if (a > dur + 2) return 0;
    const up = Math.min(1, a / 1.0), out = Math.min(1, Math.max(0, (dur + 2 - a) / 2));
    const fl = 1 + 0.07 * Math.sin(a * 5.3 + e.pos[0]) + 0.05 * Math.sin(a * 8.9 + e.pos[2]);
    return up * up * (3 - 2 * up) * out * fl;
  }
  const rise = Math.min(1, a / 0.12);
  return rise * rise * Math.exp(-Math.max(0, a - 0.12) / dur);
};

/** The `max` strongest lights at `now` (shaders take a fixed number). */
export const activeLights = (evs: LightEvent[], now: number, max = 8) =>
  evs
    .map((e) => ({ e, k: lightLevel(e, now) * e.intensity }))
    .filter((x) => x.k > 0.002)
    .sort((a, b) => b.k - a.k)
    .slice(0, max);

const N_LIGHTS = 8;
const FLASH_WHITE = new THREE.Color("#E9EEFF");
const lightUniforms = () => ({
  uLp: { value: Array.from({ length: N_LIGHTS }, () => new THREE.Vector3()) },
  uLc: { value: Array.from({ length: N_LIGHTS }, () => new THREE.Vector3()) },
  uLr: { value: new Array(N_LIGHTS).fill(1000) },
});
const setLights = (u: Record<string, THREE.IUniform>, evs: LightEvent[], now: number) => {
  const act = activeLights(evs, now, N_LIGHTS);
  const c = new THREE.Color();
  for (let i = 0; i < N_LIGHTS; i++) {
    const a = act[i];
    if (a) {
      (u.uLp.value[i] as THREE.Vector3).set(...a.e.pos);
      c.set(a.e.color ?? "#FFC890");
      // flashes (explosions, launches, bursts) read cool-white in the cloud: the hot core light is near white and the cloud
      // scatters it neutral; only steady ground fires stay orange
      if (a.e.kind !== "steady") c.lerp(FLASH_WHITE, 0.7);
      (u.uLc.value[i] as THREE.Vector3).set(c.r * a.k, c.g * a.k, c.b * a.k);
      u.uLr.value[i] = a.e.radius ?? 1500;
    } else (u.uLc.value[i] as THREE.Vector3).set(0, 0, 0);
  }
};

// ------------------------------------------------------------------------------------------------------------------
// Noise texture (tileable value-noise fbm, 4 channels at different periods), shared by clouds, contrails, ground

let noiseTexCache: THREE.DataTexture | null = null;
export const noiseTex = () => {
  if (noiseTexCache) return noiseTexCache;
  const S = 256, data = new Uint8Array(S * S * 4);
  const lattice = (per: number, seed: number) => {
    const r = rng(seed), g = new Float32Array(per * per);
    for (let i = 0; i < g.length; i++) g[i] = r();
    return (x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const at = (i: number, j: number) => g[(((j % per) + per) % per) * per + (((i % per) + per) % per)];
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  };
  const fbmCh = (base: number, seed: number) => {
    const oct = [lattice(base, seed), lattice(base * 2, seed + 1), lattice(base * 4, seed + 2), lattice(base * 8, seed + 3), lattice(base * 16, seed + 4)];
    return (x: number, y: number) => {
      let s = 0, a = 0.5, n = 0;
      oct.forEach((f, i) => {
        const k = base * Math.pow(2, i);
        s += f((x / S) * k, (y / S) * k) * a;
        n += a;
        a *= 0.5;
      });
      return s / n;
    };
  };
  const ch = [fbmCh(4, 11), fbmCh(6, 23), fbmCh(8, 37), fbmCh(3, 53)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      for (let c = 0; c < 4; c++) {
        // stretch contrast (fbm piles up around 0.5)
        const v = (ch[c](x, y) - 0.5) * 1.9 + 0.5;
        data[(y * S + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
      }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  noiseTexCache = t;
  return t;
};

/** Tileable 3D value-noise fbm (64³, RGBA = 4 base frequencies) for cloud erosion (true 3D: no streaks along the view). */
let noise3Cache: THREE.Data3DTexture | null = null;
export const noise3Tex = () => {
  if (noise3Cache) return noise3Cache;
  const S = 64, data = new Uint8Array(S * S * S * 4);
  const lat = (per: number, seed: number) => {
    const r = rng(seed), g = new Float32Array(per * per * per);
    for (let i = 0; i < g.length; i++) g[i] = r();
    const at = (i: number, j: number, k: number) => g[(((k % per) + per) % per) * per * per + (((j % per) + per) % per) * per + (((i % per) + per) % per)];
    return (x: number, y: number, z: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      let fx = x - xi, fy = y - yi, fz = z - zi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
      const l = (a: number, b: number, t: number) => a + (b - a) * t;
      return l(
        l(l(at(xi, yi, zi), at(xi + 1, yi, zi), fx), l(at(xi, yi + 1, zi), at(xi + 1, yi + 1, zi), fx), fy),
        l(l(at(xi, yi, zi + 1), at(xi + 1, yi, zi + 1), fx), l(at(xi, yi + 1, zi + 1), at(xi + 1, yi + 1, zi + 1), fx), fy),
        fz,
      );
    };
  };
  const chans = [4, 8, 16, 6].map((b, c) => {
    const o = [lat(b, 100 + c * 7), lat(b * 2, 101 + c * 7), lat(b * 4, 102 + c * 7)];
    return (x: number, y: number, z: number) => (o[0]((x * b) / S, (y * b) / S, (z * b) / S) * 0.57 + o[1]((x * b * 2) / S, (y * b * 2) / S, (z * b * 2) / S) * 0.29 + o[2]((x * b * 4) / S, (y * b * 4) / S, (z * b * 4) / S) * 0.14);
  });
  for (let z = 0; z < S; z++)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++)
        for (let c = 0; c < 4; c++) {
          const v = (chans[c](x, y, z) - 0.5) * 2.0 + 0.5;
          data[((z * S + y) * S + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
        }
  const t = new THREE.Data3DTexture(data, S, S, S);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  noise3Cache = t;
  return t;
};

// ------------------------------------------------------------------------------------------------------------------
// Cloud deck: one plane on the deck face nearest the camera; each pixel marches a ray through the slab

const cloudVert = /* glsl */ `
uniform float uY;
varying vec3 vW;
void main(){
  vec3 w = vec3(cameraPosition.x + position.x, uY, cameraPosition.z + position.y);
  vW = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const cloudFrag = /* glsl */ `
precision highp float;
precision highp sampler3D;
#define NL ${N_LIGHTS}
varying vec3 vW;
uniform sampler2D uNoise;
uniform sampler3D uN3;
uniform float uBase, uThick, uCov, uSigma, uFade, uSeed, uTime, uPixA, uMaxL, uLightK, uDensK, uBelowK;
uniform vec2 uWind;
uniform vec3 uMoonD, uMoonC, uAmb, uUnder, uHaze;
uniform vec3 uLp[NL]; uniform vec3 uLc[NL]; uniform float uLr[NL];
float gLod;
// all cloud shape comes from ISOTROPIC 3D noise; the only 2D field is a very large, very soft "weather" map
// (coverage / height), so no vertical walls or streaks appear from any angle
vec4 n3(vec3 p, float scale){ return textureLod(uN3, p / scale, max(0.0, gLod - log2(scale / 64.0))); }
// each octave sampled in its own rotated, offset domain: value-noise lattice lines and tile edges never line up
const mat3 R1 = mat3(0.788, 0.0, -0.616, 0.0, 1.0, 0.0, 0.616, 0.0, 0.788);
const mat3 R2 = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
const mat3 R3 = mat3(0.6, 0.0, 0.8, 0.0, 1.0, 0.0, -0.8, 0.0, 0.6);
const mat3 R4 = mat3(0.857, -0.286, 0.429, 0.429, 0.857, -0.286, -0.286, 0.429, 0.857);
float weather(vec2 p){
  vec2 q = p + uWind * uTime * 0.5 + uSeed * 1731.0;
  return textureLod(uNoise, q / 26000.0, 0.0).r * 0.65 + textureLod(uNoise, mat2(0.8, -0.6, 0.6, 0.8) * q / 9000.0 + 0.37, 0.0).g * 0.35;
}
float remap(float x, float a, float b){ return clamp((x - a) / max(1e-4, b - a), 0.0, 1.0); }
vec3 wq(vec3 p){ return p + vec3(uWind.x, 0.0, uWind.y) * uTime + vec3(uSeed * 911.0, 0.0, uSeed * 577.0); }
// height fraction in the slab
float hfr(float y){ return clamp((y - uBase) / uThick, 0.0, 1.0); }
// coarse density (shape only): used by the light march and light-event shadows
float densC(vec3 p, float w){
  float hf = hfr(p.y);
  float top = 0.45 + 0.55 * w;                               // taller tops where the weather map is denser
  float prof = smoothstep(0.0, 0.1, hf) * (1.0 - smoothstep(top * 0.45, top, hf));
  vec3 q = wq(p);
  float s = n3(R1 * q + 1234.5, 3600.0).r * 0.55 + n3(R2 * q + 777.7, 1500.0).g * 0.45;
  float cv = uCov * (0.55 + 0.9 * w);
  return remap(s * prof, 1.0 - cv, 1.0 - cv * 0.35) * uDensK;
}
float dens(vec3 p, float w){
  float d = densC(p, w);
  if (d <= 0.0) return 0.0;
  vec3 q = wq(p) * 1.0;
  float hf = hfr(p.y);
  float det = n3(R3 * q + 91.3, 520.0).b * 0.65 + n3(R4 * q + 31.0, 170.0).a * 0.35;
  // billows: erode the edges, more at the top (rounded cauliflower), little at the flat base
  return remap(d, (1.0 - det) * mix(0.18, 0.5, hf), 1.0) * uDensK;
}
float hg(float c, float g){ return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.0796; }
float ign(vec2 px){ return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715)))); } // interleaved gradient noise
void main(){
  vec3 ro = cameraPosition;
  vec3 rd = normalize(vW - ro);
  float y0 = uBase, y1 = uBase + uThick;
  if (abs(rd.y) < 1e-4) discard;
  float ta = (y0 - ro.y) / rd.y, tb = (y1 - ro.y) / rd.y;
  float tin = max(0.0, min(ta, tb)), tout = max(ta, tb);
  if (tout <= 0.0) discard;
  float dist0 = tin;
  // grazing rays need a long march to descend into the billows near the horizon (no empty band above the tops)
  float L = min(tout - tin, min(max(uMaxL, 0.8 * uThick / abs(rd.y)), 30000.0));
  float aniso = 0.8 * log2(1.0 / max(abs(rd.y), 0.06));
  float dt = L / float(STEPS);
  float jit = ign(gl_FragCoord.xy);
  float T = 1.0; vec3 acc = vec3(0.0);
  float cm = dot(rd, uMoonD);
  // phase: forward lobe (silver lining toward the moon) + back lobe + a little isotropic
  float phase = (hg(cm, 0.65) * 0.55 + hg(cm, 0.9) * 0.15 + hg(cm, -0.25) * 0.3) * 5.0;
  float ls[5]; ls[0] = 35.0; ls[1] = 110.0; ls[2] = 260.0; ls[3] = 560.0; ls[4] = 1100.0;
  for (int i = 0; i < STEPS; i++) {
    float t = tin + (float(i) + jit) * dt;
    vec3 p = ro + rd * t;
    gLod = log2(max(1e-3, t * uPixA)) + aniso;
    float w = weather(p.xz);
    float d = dens(p, w);
    if (d < 0.003) continue;
    float hf = hfr(p.y);
    // light march toward the moon (coarse density): self-shadowing gives lit tops, dark valleys and sides
    float od = 0.0, prev = 0.0;
    float lodKeep = gLod;
    for (int k = 0; k < 5; k++) {
      vec3 lp = p + uMoonD * ls[k];
      if (lp.y > y1 || lp.y < y0) break;
      gLod = lodKeep + float(k) * 0.7;
      od += densC(lp, w) * (ls[k] - prev);
      prev = ls[k];
    }
    gLod = lodKeep;
    float trM = exp(-od * uSigma);
    float powder = 1.0 - exp(-d * 6.0);                         // darker, softer edges facing the light (beer-powder)
    // seen from below at night the underside is nearly black: moon and sky light scaled by uBelowK (camera under the deck)
    vec3 lit = uMoonC * trM * phase * mix(0.6, 1.0, powder) * uBelowK;
    lit += uMoonC * 0.05 * exp(-od * uSigma * 0.25) * uBelowK;    // multiple-scattering floor
    lit += uAmb * (0.25 + 0.75 * hf) * mix(1.0, uBelowK, 0.85);
    lit += uUnder * exp(-(p.y - y0) * uSigma * 0.6);              // warm city / fire glow from below
    // light events: point lights with 3D falloff, shadowed by the cloud between the light and this point
    for (int k = 0; k < NL; k++) {
      vec3 lc = uLc[k];
      if (lc.r + lc.g + lc.b < 1e-4) continue;
      vec3 v = uLp[k] - p;
      float r2 = dot(v, v);
      float fall = 1.0 / (1.0 + r2 / (uLr[k] * uLr[k]));
      if (fall < 0.004) continue;
      float dl = sqrt(r2);
      // optical depth to the light: clip the segment to the slab, sample its middle once (coarse)
      vec3 dir = v / max(dl, 1e-3);
      float s0 = 0.0, s1 = dl;
      if (abs(dir.y) > 1e-4) {
        float a0 = (y0 - p.y) / dir.y, a1 = (y1 - p.y) / dir.y;
        s1 = min(s1, max(a0, a1));
      }
      float seg = max(0.0, s1 - s0);
      float dm = seg > 1.0 ? densC(p + dir * seg * 0.5, w) : 0.0;
      // seen from below, a flash lights a patch of the cloud base, not the whole sky: tighter falloff, lower gain
      float fb = uBelowK < 0.999 ? 0.45 * fall : fall;
      lit += lc * fb * fall * exp(-dm * seg * uSigma * 0.5) * uLightK;
    }
    float a = 1.0 - exp(-d * uSigma * dt);
    acc += T * a * lit;
    T *= 1.0 - a;
    if (T < 0.015) break;
  }
  float alpha = 1.0 - T;
  // aerial haze with distance: the deck melts into the moonlit horizon haze
  float f = exp(-dist0 / uFade);
  acc = mix(uHaze * alpha, acc, f);
  alpha *= mix(0.85, 1.0, f);
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(acc, alpha);
}`;

export type CloudDeckProps = {
  /** cloud base, metres above ground */
  base: number;
  /** slab thickness (m) */
  thick?: number;
  /** 0 = scattered, 0.5 = broken, 0.85+ = overcast */
  coverage?: number;
  /** wind drift of the cloud field, m/s [x, z] */
  wind?: [number, number];
  /** seconds (drives drift and lights) */
  t: number;
  lights?: LightEvent[];
  moon?: MoonOpts;
  /** warm glow from the city / fires on the cloud base (linear colour; keep dim) */
  under?: string;
  underK?: number;
  /** extinction per metre at full density */
  sigma?: number;
  /** distance (m) over which the deck fades into haze */
  fade?: number;
  seed?: number;
  /** ray-march steps (default by quality: standard 32, high 48) */
  steps?: number;
  /** moonlight strength on the deck, max march length through the slab (m), gain on light events */
  moonK?: number;
  maxMarch?: number;
  flashK?: number;
  /** density gain (thicker, more opaque billows) */
  density?: number;
  /** moon/sky light on the deck when the camera is BELOW it (night underside ~70 % darker); flashes are not scaled */
  belowK?: number;
  /** OPTIONAL (Part 3 QA1 fix, 3/12): edge length (m) of the deck plane, default 180000 (old behaviour). Seen from ~10 km the
   *  default plane ends ~5° below the horizon: a hard straight far edge with a dark band of below-horizon sky above it. Pass
   *  ~1.2e6 in high views so the deck runs on into the horizon haze. */
  extent?: number;
};

/** A broken / overcast deck at `base`..`base + thick`. Parallax-correct from above, below and at a slant. Objects above the
 *  deck seen from above (aircraft) and below it seen from below are composited correctly; objects INSIDE the slab appear
 *  either in front of or behind the whole deck (deck depth = its face nearest the camera). */
export const CloudDeck: React.FC<CloudDeckProps> = ({
  base,
  thick = 1200,
  coverage = 0.6,
  wind = [8, 3],
  t,
  lights = [],
  moon = MOON_1972,
  under = "#FF9A50",
  underK = 0.002,
  sigma = 0.0045,
  fade = 28000,
  seed = 1,
  steps,
  moonK = 0.5,
  maxMarch = 6000,
  flashK = 1,
  density = 1.8,
  belowK = 0.12,
  extent = 180000,
}) => {
  const q = useQuality();
  const n = steps ?? (q.name === "high" ? 72 : 56);
  const { camera } = useThree();
  const H = useRenderH();
  const mesh = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: cloudVert,
      fragmentShader: cloudFrag,
      defines: { STEPS: n },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uNoise: { value: noiseTex() }, uN3: { value: noise3Tex() }, uY: { value: 0 }, uBase: { value: 0 }, uThick: { value: 1 }, uCov: { value: 0.5 }, uSigma: { value: 0.004 },
        uFade: { value: 30000 }, uSeed: { value: 0 }, uTime: { value: 0 }, uPixA: { value: 0.001 }, uMaxL: { value: 5000 }, uLightK: { value: 3 }, uDensK: { value: 1.8 }, uBelowK: { value: 1 }, uWind: { value: new THREE.Vector2() },
        uMoonD: { value: new THREE.Vector3() }, uMoonC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() },
        uUnder: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() },
        ...lightUniforms(),
      },
    });
    // square around the camera, finely subdivided: huge triangles interpolate the view ray imprecisely at grazing
    // angles and show their edges as straight seams in the clouds
    const g = new THREE.PlaneGeometry(extent, extent, 160, 160);
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 2;
    return fxLayer(o);
  }, [n, extent]);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uBase.value = base;
  u.uThick.value = thick;
  u.uCov.value = coverage;
  u.uSigma.value = sigma;
  u.uFade.value = fade;
  u.uSeed.value = seed;
  u.uTime.value = t;
  u.uWind.value.set(wind[0], wind[1]);
  u.uMoonD.value.copy(moonDir(moon));
  u.uMoonC.value.copy(moonLight(moon)).multiplyScalar(moonK);
  u.uMaxL.value = maxMarch;
  u.uLightK.value = flashK;
  u.uDensK.value = density;
  u.uAmb.value.setRGB(0.003, 0.004, 0.0068);
  u.uUnder.value.set(under).multiplyScalar(underK);
  u.uHaze.value.setRGB(0.010, 0.013, 0.021).add(moonLight(moon).multiplyScalar(0.025));
  setLights(u, lights, t);
  useFrame(({ camera: c }) => {
    const pc = c as THREE.PerspectiveCamera;
    u.uPixA.value = (2 * Math.tan(THREE.MathUtils.degToRad(pc.fov) / 2)) / H;
    // the plane sits on the slab face nearest the camera (inside the slab: the far face, so it still draws)
    const y = camera.position.y;
    u.uY.value = y >= base + thick ? base + thick : y <= base ? base : base;
    u.uBelowK.value = y < base ? belowK : 1;
  }, 0);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------------------------
// Instanced camera-facing streaks (tracers, missile trails seen far off, rain of sparks) and glow points

const streakVert = /* glsl */ `
${PIX}
attribute vec3 iA; attribute vec3 iB; attribute vec4 iC; attribute vec2 iW;
varying vec2 vUv; varying vec4 vC;
void main(){
  vec3 p = mix(iA, iB, position.x);
  vec3 dir = iB - iA;
  float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec3(0.0, 1.0, 0.0);
  vec3 toCam = normalize(cameraPosition - p);
  vec3 side = cross(dir, toCam);
  side = length(side) > 1e-4 ? normalize(side) : vec3(1.0, 0.0, 0.0);
  float dist = length(cameraPosition - p);
  float w = max(iW.x, pixW(dist) * iW.y);
  // extend the ends a little so the round caps fit
  p += dir * (position.x - 0.5) * w * 2.0;
  p += side * position.y * w;
  vUv = vec2(position.x, position.y);
  vC = vec4(iC.rgb, iC.a * clamp(iW.x / w, 0.25, 1.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const streakFrag = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec4 vC;
void main(){
  float across = exp(-vUv.y * vUv.y * 3.5);
  float along = smoothstep(0.0, 0.25, vUv.x) * (0.55 + 0.45 * vUv.x);
  float a = across * along * vC.a;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vC.rgb * a, 1.0);
}`;

export type Streak = { a: V3; b: V3; color: THREE.Color; alpha?: number; width?: number; minPx?: number };

/** Additive camera-facing streaks in one draw call. Width in metres, but never thinner than `minPx` pixels
 *  (distant tracers stay visible; their brightness is reduced to keep the same total light). */
export const Streaks: React.FC<{ items: Streak[]; max?: number }> = ({ items, max = 512 }) => {
  const H = useRenderH();
  const obj = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const pos = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    g.setAttribute("iW", new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2));
    const m = new THREE.ShaderMaterial({
      vertexShader: streakVert, fragmentShader: streakFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide, uniforms: { uH: { value: H } },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 9;
    return fxLayer(o);
  }, [max, H]);
  const g = obj.geometry as THREE.InstancedBufferGeometry;
  const A = g.attributes.iA as THREE.InstancedBufferAttribute, B = g.attributes.iB as THREE.InstancedBufferAttribute;
  const C = g.attributes.iC as THREE.InstancedBufferAttribute, W = g.attributes.iW as THREE.InstancedBufferAttribute;
  const n = Math.min(max, items.length);
  for (let i = 0; i < n; i++) {
    const s = items[i];
    A.setXYZ(i, ...s.a);
    B.setXYZ(i, ...s.b);
    C.setXYZW(i, s.color.r, s.color.g, s.color.b, s.alpha ?? 1);
    W.setXY(i, s.width ?? 0.15, s.minPx ?? 1.4);
  }
  g.instanceCount = n;
  A.needsUpdate = B.needsUpdate = C.needsUpdate = W.needsUpdate = true;
  return <primitive object={obj} />;
};

const glowVert = /* glsl */ `
${PIX}
attribute vec3 iP; attribute vec4 iS; attribute vec3 iC;
varying vec2 vUv; varying vec3 vC; varying float vCore;
void main(){
  vec4 mv = modelViewMatrix * vec4(iP, 1.0);
  float dist = -mv.z;
  float s = max(iS.x, pixW(dist) * iS.z);
  mv.xy += position.xy * s;
  vUv = position.xy;
  vC = iC * iS.y;
  vCore = iS.w;
  gl_Position = projectionMatrix * mv;
}`;
const glowFrag = /* glsl */ `
precision highp float;
varying vec2 vUv; varying vec3 vC; varying float vCore;
void main(){
  float r2 = dot(vUv, vUv);
  float a = exp(-r2 * 18.0) * vCore + exp(-r2 * 4.5) * (1.0 - vCore) * 0.6;
  a *= smoothstep(1.0, 0.7, r2);
  if (a < 0.002) discard;
  gl_FragColor = vec4(vC * a, 1.0);
}`;

export type Glow = { p: V3; size: number; color: THREE.Color; intensity: number; minPx?: number; core?: number };

/** Additive glow points (city lights, fires, launch flashes, searchlight lamps). `size` = radius in metres, but at least
 *  `minPx` pixels on screen; `core` 0..1 = sharp point vs soft halo. */
export const Glows: React.FC<{ items: Glow[]; max?: number }> = ({ items, max = 2048 }) => {
  const H = useRenderH();
  const obj = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(2, 2);
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    g.setAttribute("iP", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    g.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: glowVert, fragmentShader: glowFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uH: { value: H } },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 8;
    return fxLayer(o);
  }, [max, H]);
  const g = obj.geometry as THREE.InstancedBufferGeometry;
  const P = g.attributes.iP as THREE.InstancedBufferAttribute, S = g.attributes.iS as THREE.InstancedBufferAttribute, C = g.attributes.iC as THREE.InstancedBufferAttribute;
  const n = Math.min(max, items.length);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    P.setXYZ(i, ...it.p);
    S.setXYZW(i, it.size, it.intensity, it.minPx ?? 2, it.core ?? 0.7);
    C.setXYZ(i, it.color.r, it.color.g, it.color.b);
  }
  g.instanceCount = n;
  P.needsUpdate = S.needsUpdate = C.needsUpdate = true;
  return <primitive object={obj} />;
};

// ------------------------------------------------------------------------------------------------------------------
// Anti-aircraft tracer streams

export type AAAGun = {
  at: V3;
  /** aim: azimuth (deg from north, clockwise) and elevation (deg); the gun traverses slowly around these */
  az: number;
  el: number;
  /** muzzle velocity m/s (37 mm ≈ 880, 57 mm ≈ 1000) — TODO(source) before naming a gun type on screen */
  v0?: number;
  /** rounds per second while firing, burst length / pause (s) */
  rate?: number;
  burst?: number;
  pause?: number;
  /** tracer burn time (s) */
  burn?: number;
  color?: string;
  seed?: number;
  /** traverse amplitude (deg) */
  sweep?: number;
};

const shellPos = (g: AAAGun, dir: THREE.Vector3, tau: number, out: THREE.Vector3) => {
  const v0 = g.v0 ?? 900, k = 0.22; // drag constant (1/s): fast fall-off of speed, as for small-calibre shells
  const s = (v0 * (1 - Math.exp(-k * tau))) / k;
  out.set(...g.at).addScaledVector(dir, s);
  out.y -= 0.5 * 9.81 * tau * tau;
  return out;
};
const gunDir = (g: AAAGun, tFire: number) => {
  const s = g.seed ?? 1, sw = g.sweep ?? 8;
  const az = THREE.MathUtils.degToRad(g.az + sw * Math.sin(tFire * 0.23 + s) + sw * 0.3 * Math.sin(tFire * 0.71 + s * 2));
  const el = THREE.MathUtils.degToRad(Math.min(87, g.el + sw * 0.5 * Math.sin(tFire * 0.31 + s * 3)));
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
};

/** Streak list for AAA guns at time t (feed into <Streaks>). Width/min pixel tuned for viewing from far away. */
export const aaaStreaks = (guns: AAAGun[], t: number, opts: { width?: number; minPx?: number; brightness?: number; tail?: number } = {}): Streak[] => {
  const out: Streak[] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  for (const g of guns) {
    const rate = g.rate ?? 2, burst = g.burst ?? 3, pause = g.pause ?? 2.5, burn = g.burn ?? 5, s = g.seed ?? 1;
    const col = new THREE.Color(g.color ?? "#FF8A3A").multiplyScalar(opts.brightness ?? 6);
    const cyc = burst + pause;
    const t0 = Math.max(0, t - burn);
    for (let k = Math.floor(t0 * rate); k <= Math.floor(t * rate); k++) {
      const tf = k / rate + (Math.sin(k * 12.9898 + s) * 0.5 + 0.5) * 0.15 / rate;
      if (tf > t || tf < 0) continue;
      const ph = ((tf + s * 1.7) % cyc + cyc) % cyc;
      if (ph > burst) continue; // pause between bursts
      const tau = t - tf;
      if (tau > burn) continue;
      const dir = gunDir(g, tf);
      const tail = opts.tail ?? 0.06;
      shellPos(g, dir, tau, B);
      shellPos(g, dir, Math.max(0, tau - tail), A);
      const fade = 1 - THREE.MathUtils.smoothstep(tau, burn * 0.75, burn);
      out.push({ a: [A.x, A.y, A.z], b: [B.x, B.y, B.z], color: col, alpha: fade, width: opts.width ?? 0.5, minPx: opts.minPx ?? 1.6 });
    }
  }
  return out;
};

// ------------------------------------------------------------------------------------------------------------------
// Searchlight

const beamVert = /* glsl */ `
${PIX}
uniform float uLen, uR0, uR1, uMinPx;
varying float vAlong; varying vec3 vN; varying vec3 vW; varying float uThinK;
void main(){
  // unit cone along +Y: position.y in [0,1], radius from position.xz
  float a = position.y;
  float r = mix(uR0, uR1, a);
  vec3 axisP = (modelMatrix * vec4(0.0, a * uLen, 0.0, 1.0)).xyz;
  float dist = length(cameraPosition - axisP);
  float rMin = pixW(dist) * uMinPx;
  uThinK = clamp(r / rMin, 0.2, 1.0);
  r = max(r, rMin);
  vec3 lp = vec3(position.x * r, a * uLen, position.z * r);
  vec4 w = modelMatrix * vec4(lp, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
  vAlong = a;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const beamFrag = /* glsl */ `
precision highp float;
uniform vec3 uCol; uniform float uLen, uCut, uHaze;
varying float vAlong; varying vec3 vN; varying vec3 vW; varying float uThinK;
void main(){
  vec3 v = normalize(cameraPosition - vW);
  float edge = pow(abs(dot(normalize(vN), v)), 1.8);            // bright core, soft edges
  float d = vAlong * uLen;
  float fall = (0.35 + 0.65 / (1.0 + d / 700.0)) * (1.0 - smoothstep(0.6, 1.0, vAlong)) * smoothstep(0.0, 25.0, d);
  float cut = 1.0 - smoothstep(uCut - 60.0, uCut + 20.0, vW.y); // stops in the cloud base
  float a = edge * fall * cut * uHaze * uThinK;
  if (a < 0.001) discard;
  gl_FragColor = vec4(uCol * a, 1.0);
}`;

export type SearchlightOpts = {
  at: V3;
  /** aim at time t: azimuth/elevation (deg) */
  az: (t: number) => number;
  el: (t: number) => number;
  /** beam length (m) and half-angle of spread (deg) */
  len?: number;
  spread?: number;
  /** linear brightness of the beam haze (night air) */
  power?: number;
  color?: string;
  /** beams end (soft) at this height: cloud base */
  cut?: number;
};

export const searchlightDir = (o: SearchlightOpts, t: number) => {
  const az = THREE.MathUtils.degToRad(o.az(t)), el = THREE.MathUtils.degToRad(o.el(t));
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
};
/** Where the beam meets the cloud base (for a CloudDeck light event), or null if it does not reach it. */
export const searchlightHit = (o: SearchlightOpts, t: number, base: number): V3 | null => {
  const d = searchlightDir(o, t);
  if (d.y <= 0.02) return null;
  const s = (base - o.at[1]) / d.y;
  if (s > (o.len ?? 9000)) return null;
  return [o.at[0] + d.x * s, base, o.at[2] + d.z * s];
};
/** Steady light events for every beam's spot on the cloud base (add to CloudDeck lights). */
export const searchlightSpots = (ls: SearchlightOpts[], t: number, base: number, k = 0.25): LightEvent[] =>
  ls.flatMap((o) => {
    const h = searchlightHit(o, t, base);
    return h ? [{ pos: h, t: -10, intensity: k * (o.power ?? 1), color: o.color ?? "#DCE6FF", radius: 260, kind: "steady" as const }] : [];
  });

/** Searchlight beam: soft volumetric cone (additive), a bright lamp at the source, stops in the cloud base.
 *  Usable from the ground or from altitude. TODO(source): searchlights at Hà Nội in Dec 1972 must be sourced before use. */
export const Searchlight: React.FC<SearchlightOpts & { t: number }> = ({ t, ...o }) => {
  const H = useRenderH();
  const len = o.len ?? 9000;
  // two nested cones: a soft core and a wide faint halo (scattering in haze), both additive
  const meshes = useMemo(
    () =>
      [0, 1].map((k) => {
        const g = new THREE.CylinderGeometry(1, 1, 1, 32, 48, true);
        g.translate(0, 0.5, 0);
        const m = new THREE.ShaderMaterial({
          vertexShader: beamVert, fragmentShader: beamFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: { uH: { value: H }, uLen: { value: 1 }, uR0: { value: 0.8 }, uR1: { value: 10 }, uCol: { value: new THREE.Color() }, uCut: { value: 1e9 }, uHaze: { value: 1 }, uMinPx: { value: k ? 14 : 6 } },
        });
        const o2 = new THREE.Mesh(g, m);
        o2.frustumCulled = false;
        o2.renderOrder = 6;
        return fxLayer(o2);
      }),
    [H],
  );
  const d = searchlightDir(o, t);
  const spread = o.spread ?? 1.1;
  meshes.forEach((mesh, k) => {
    const u = (mesh.material as THREE.ShaderMaterial).uniforms;
    u.uLen.value = len;
    u.uR0.value = k ? 2.5 : 0.8;
    u.uR1.value = u.uR0.value + len * Math.tan(THREE.MathUtils.degToRad(spread * (k ? 3 : 1)));
    u.uCol.value.set(o.color ?? "#DCE6FF").multiplyScalar((k ? 0.012 : 0.035) * (o.power ?? 1));
    u.uCut.value = o.cut ?? 1e9;
    mesh.position.set(...o.at);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  });
  const lamp: Glow[] = [{ p: o.at, size: 3, color: new THREE.Color(o.color ?? "#DCE6FF"), intensity: 2.5 * (o.power ?? 1), minPx: 3, core: 0.8 }];
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <Glows items={lamp} max={1} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------------------------
// Contrail: persistent ribbon behind an emitter path; widens, fades and drifts with the wind

const trailVert = /* glsl */ `
${PIX}
attribute vec3 aTan; attribute float aSide; attribute float aAge; attribute float aW; attribute float aDist;
varying float vSide; varying float vAge; varying float vDist; varying float vThin; varying vec3 vW;
void main(){
  vec3 c = position;
  vec3 toCam = normalize(cameraPosition - c);
  vec3 side = cross(normalize(aTan), toCam);
  side = length(side) > 1e-4 ? normalize(side) : vec3(1.0, 0.0, 0.0);
  float dist = length(cameraPosition - c);
  float w = max(aW, pixW(dist) * 1.2);
  vThin = clamp(aW / w, 0.15, 1.0);
  vec3 p = c + side * aSide * w;
  vSide = aSide; vAge = aAge; vDist = aDist; vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const trailFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise; uniform vec3 uCol, uMoonC, uMoonD, uAmb; uniform float uLife, uOnset, uOpacity, uSeed, uGrain;
varying float vSide; varying float vAge; varying float vDist; varying float vThin; varying vec3 vW;
void main(){
  float across = exp(-vSide * vSide * 2.6);
  float n = texture2D(uNoise, vec2(vDist / (260.0 * uGrain) + uSeed, vSide * 0.18 + vAge * 0.004)).r;
  float n2 = texture2D(uNoise, vec2(vDist / (70.0 * uGrain) - uSeed, vSide * 0.4)).g;
  float puff = mix(0.8 + 0.4 * n2, 0.25 + 1.2 * n * (0.6 + 0.8 * n2), smoothstep(0.0, 6.0, vAge));
  float born = smoothstep(0.0, uOnset, vAge);
  float die = 1.0 - smoothstep(uLife * 0.45, uLife, vAge);
  float a = across * puff * born * die * uOpacity * vThin;
  if (a < 0.002) discard;
  vec3 v = normalize(cameraPosition - vW);
  float fwd = pow(max(0.0, dot(-v, uMoonD)), 6.0);      // brighter when looking toward the moon (forward scatter)
  vec3 col = uCol * (uAmb * 1.5 + uMoonC * (0.32 + 0.6 * fwd)); // about as bright as moonlit cloud tops, never a dark groove
  gl_FragColor = vec4(col * a, a);
}`;

export type ContrailProps = {
  path: FlightPath;
  /** current time (s) on the path's clock */
  t: number;
  /** emission points in the aircraft frame (nose +Z, up +Y, right wing -X); default one trail 30 m behind centre */
  offsets?: V3[];
  /** emission starts / stops (s on the path clock) */
  from?: number;
  until?: number;
  /** seconds a trail persists (persistent contrails in moist air: 60–600 s) */
  life?: number;
  /** wind m/s */
  wind?: V3;
  /** initial half-width (m) and spread rate (m per sqrt(s)) */
  w0?: number;
  spread?: number;
  /** seconds behind the engine before the trail is visible (condensation onset) */
  onset?: number;
  /** sample spacing (s) */
  dt?: number;
  opacity?: number;
  color?: string;
  moon?: MoonOpts;
  seed?: number;
  /** length scale of the puff noise along the trail (default 1). Seen from the ground at 10+ km the 70 m noise reads as a
   *  checker/rope pattern: use ~8–12 there */
  grain?: number;
  /** render order (default 5 = over a CloudDeck). Below a deck seen from the ground use 1 so the deck covers the trail */
  order?: number;
};

/** Persistent contrail ribbons (one per offset) as camera-facing strips. Pure function of t. */
export const Contrail: React.FC<ContrailProps> = ({
  path,
  t,
  offsets = [[0, 0, -30]],
  from = -1e9,
  until = 1e9,
  life = 120,
  wind = [6, 0, 2],
  w0 = 1.5,
  spread = 2.2,
  onset = 0.6,
  dt = 0.25,
  opacity = 0.35,
  color = "#E6EAF2",
  moon = MOON_1972,
  seed = 1,
  grain = 1,
  order = 5,
}) => {
  const H = useRenderH();
  const maxS = Math.ceil(life / dt) + 2;
  const nT = offsets.length;
  const obj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const V = maxS * 2 * nT;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    g.setAttribute("aTan", new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    g.setAttribute("aSide", new THREE.BufferAttribute(new Float32Array(V), 1));
    g.setAttribute("aAge", new THREE.BufferAttribute(new Float32Array(V), 1));
    g.setAttribute("aW", new THREE.BufferAttribute(new Float32Array(V), 1));
    g.setAttribute("aDist", new THREE.BufferAttribute(new Float32Array(V), 1));
    const idx: number[] = [];
    for (let k = 0; k < nT; k++)
      for (let i = 0; i < maxS - 1; i++) {
        const a = (k * maxS + i) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      vertexShader: trailVert, fragmentShader: trailFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uH: { value: H }, uNoise: { value: noiseTex() }, uCol: { value: new THREE.Color() }, uMoonC: { value: new THREE.Color() },
        uMoonD: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Color() }, uLife: { value: 60 }, uOnset: { value: 0.5 },
        uOpacity: { value: 0.5 }, uSeed: { value: 0 }, uGrain: { value: 1 },
      },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 5;
    return fxLayer(o);
  }, [maxS, nT, H]);
  const u = (obj.material as THREE.ShaderMaterial).uniforms;
  u.uCol.value.set(color);
  u.uMoonC.value.copy(moonLight(moon));
  u.uMoonD.value.copy(moonDir(moon));
  u.uAmb.value.setRGB(0.012, 0.015, 0.022);
  u.uLife.value = life;
  u.uOnset.value = onset;
  u.uOpacity.value = opacity;
  u.uSeed.value = seed * 0.137;
  u.uGrain.value = grain;
  obj.renderOrder = order;
  // build samples: emission times from newest (t) back to t - life, aligned to a fixed grid so the trail does not crawl
  const g = obj.geometry;
  const P = g.attributes.position as THREE.BufferAttribute, T = g.attributes.aTan as THREE.BufferAttribute;
  const S = g.attributes.aSide as THREE.BufferAttribute, AG = g.attributes.aAge as THREE.BufferAttribute;
  const W = g.attributes.aW as THREE.BufferAttribute, D = g.attributes.aDist as THREE.BufferAttribute;
  const tEnd = Math.min(t, until);
  const times: number[] = [];
  if (tEnd > from) {
    times.push(tEnd);
    let te = Math.floor(tEnd / dt) * dt;
    if (te >= tEnd - 1e-6) te -= dt;
    while (te > Math.max(from, t - life) && times.length < maxS - 1) {
      times.push(te);
      te -= dt;
    }
    const last = Math.max(from, t - life);
    if (times[times.length - 1] > last + 1e-6 && times.length < maxS) times.push(last);
  }
  const poses = times.map((te) => flightPose(path, te));
  const tmp = new THREE.Vector3();
  for (let k = 0; k < nT; k++) {
    const off = new THREE.Vector3(...offsets[k]);
    const pts: THREE.Vector3[] = poses.map((ps, i) => {
      const age = t - times[i];
      return tmp
        .copy(off)
        .applyQuaternion(ps.quat)
        .add(ps.pos)
        .clone()
        .add(new THREE.Vector3(wind[0] * age, wind[1] * age - 0.15 * age, wind[2] * age));
    });
    let dist = 0;
    for (let i = 0; i < maxS; i++) {
      const j = Math.min(i, Math.max(0, pts.length - 1));
      const base = (k * maxS + i) * 2;
      if (pts.length < 2) {
        for (let s = 0; s < 2; s++) W.setX(base + s, 0), AG.setX(base + s, 1e6);
        continue;
      }
      const p = pts[j];
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)];
      const tan = a.clone().sub(b);
      if (tan.lengthSq() < 1e-6) tan.set(0, 0, 1);
      if (i > 0 && j === i) dist += pts[j].distanceTo(pts[j - 1]);
      const age = i < pts.length ? t - times[j] : 1e6;
      const w = w0 + spread * Math.sqrt(Math.max(0, age));
      for (let s = 0; s < 2; s++) {
        P.setXYZ(base + s, p.x, p.y, p.z);
        T.setXYZ(base + s, tan.x, tan.y, tan.z);
        S.setX(base + s, s === 0 ? -1 : 1);
        AG.setX(base + s, age);
        W.setX(base + s, i < pts.length ? w : 0);
        D.setX(base + s, dist + (seed * 997) % 500);
      }
    }
  }
  P.needsUpdate = T.needsUpdate = S.needsUpdate = AG.needsUpdate = W.needsUpdate = D.needsUpdate = true;
  return <primitive object={obj} />;
};

// ------------------------------------------------------------------------------------------------------------------
// Speed cues: cloud wisps that stay put in the world near a flight path, so a chase camera rushes past them at the true
// relative speed (strong parallax), and a thin high cirrus layer above the bombers.

const wispVert = /* glsl */ `
${PIX}
attribute vec3 iA; attribute vec3 iB; attribute vec4 iD; // iD: width (m), alpha, seed, lit
varying vec2 vUv; varying vec4 vD; varying float vFade;
void main(){
  vec3 dir = iB - iA;
  float len = length(dir);
  dir = len > 1e-3 ? dir / len : vec3(1.0, 0.0, 0.0);
  vec3 c = mix(iA, iB, position.x);
  vec3 toCam = normalize(cameraPosition - c);
  vec3 side = cross(dir, toCam);
  side = length(side) > 1e-4 ? normalize(side) : vec3(0.0, 1.0, 0.0);
  float dist = length(cameraPosition - c);
  float w = iD.x;
  vec3 p = c + dir * (position.x - 0.5) * len + side * position.y * w;
  vUv = vec2(position.x, position.y);
  vD = iD;
  // fade very close (no puff filling the lens) and far
  // fade very close (no puff filling the lens), far away, and when smaller than ~8 px (no sparkly shards)
  vFade = smoothstep(1.5, 6.0, dist) * (1.0 - smoothstep(800.0, 1800.0, dist)) * smoothstep(10.0, 24.0, w / pixW(dist));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const wispFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise; uniform vec3 uMoonC, uAmb;
varying vec2 vUv; varying vec4 vD; varying float vFade;
void main(){
  vec2 q = vec2(vUv.x * 2.0 - 1.0, vUv.y);
  float r = length(q * vec2(1.0, 1.0));
  float n = texture2D(uNoise, vec2(vUv.x * 0.9 + vD.z, vUv.y * 0.35 + vD.z * 1.7)).r;
  float n2 = texture2D(uNoise, vec2(vUv.x * 2.3 - vD.z, vUv.y * 0.8 + vD.z)).g;
  float a = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.45 + (n2 - 0.5) * 0.2) * vD.y * vFade;
  a *= a * (3.0 - 2.0 * a); // soft, thin streamers
  if (a < 0.003) discard;
  vec3 col = uAmb + uMoonC * vD.w * (0.55 + 0.45 * n);
  gl_FragColor = vec4(col * a, a);
}`;

export type CloudWispsProps = {
  /** the path the camera / aircraft follows (wisps are scattered around it) */
  path: FlightPath;
  t: number;
  /** seconds of path ahead and behind to populate (default 4 behind, 10 ahead) */
  ahead?: number;
  behind?: number;
  /** wisps per second of flight (default 6) */
  rate?: number;
  /** lateral / vertical scatter around the path (m) */
  spread?: number;
  /** size range (m) and streamer stretch along the wind */
  size?: [number, number];
  stretch?: number;
  /** keep wisps below this height (e.g. near the deck top) — optional */
  maxY?: number;
  opacity?: number;
  moon?: MoonOpts;
  seed?: number;
  /** direction streamers are stretched along (default: the path direction) */
  wind?: V3;
  /** multiplier on every wisp / crystal count (default 1) */
  density?: number;
  /** NEAR FIELD speed cue: small wisps in a tube 3–40 m around the CAMERA path, always several within reach, motion-
   *  stretched along the relative velocity (shutter), plus a sparse ice-crystal / haze speck field near the lens.
   *  `camPath` = camera position over time (e.g. `(tt) => chaseCam(...).pos`). */
  near?: { camPath: FlightPath; rate?: number; tube?: [number, number]; size?: [number, number]; shutter?: number; crystals?: number; opacity?: number };
};

/** Scattered small cloud puffs / streamers fixed in the world along a flight path: they rush past a chase camera at true
 *  relative speed. Deterministic: each wisp is keyed to a grid of path time, so it never pops between frames. */
export const CloudWisps: React.FC<CloudWispsProps> = ({
  path,
  t,
  ahead = 10,
  behind = 4,
  rate = 6,
  spread = 220,
  size = [25, 90],
  stretch = 3.2,
  maxY,
  opacity = 0.22,
  moon = MOON_1972,
  seed = 1,
  wind,
  density = 1,
  near,
}) => {
  const H = useRenderH();
  const nearRate = (near?.rate ?? 90) * density;
  const max = Math.ceil((ahead + behind + 1) * rate * density) + Math.ceil(4 * nearRate) + 8;
  const obj = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const pos = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iD", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: wispVert, fragmentShader: wispFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uH: { value: H }, uNoise: { value: noiseTex() }, uMoonC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() } },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 4;
    return fxLayer(o);
  }, [max, H]);
  const u = (obj.material as THREE.ShaderMaterial).uniforms;
  u.uMoonC.value.copy(moonLight(moon)).multiplyScalar(0.35);
  u.uAmb.value.setRGB(0.005, 0.0065, 0.01);
  const g = obj.geometry as THREE.InstancedBufferGeometry;
  const A = g.attributes.iA as THREE.InstancedBufferAttribute, B = g.attributes.iB as THREE.InstancedBufferAttribute, D = g.attributes.iD as THREE.InstancedBufferAttribute;
  let n = 0;
  const rateD = rate * density;
  const k0 = Math.floor((t - behind) * rateD), k1 = Math.ceil((t + ahead) * rateD);
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = k0; k <= k1 && n < max; k++) {
    const r = rng((k * 7919 + seed * 104729) >>> 0);
    const te = k / rateD + r() / rateD;
    const c = path(te);
    const fwd = path(te + 0.1).sub(c).normalize();
    const side = new THREE.Vector3().crossVectors(fwd, up).normalize();
    // keep a clear tube around the path itself (the aircraft flies through it): scatter outside ~25 % of the spread
    let a = (r() - 0.5) * 2, b = (r() - 0.5) * 2;
    if (Math.abs(a) < 0.25 && Math.abs(b) < 0.25) a = a < 0 ? a - 0.3 : a + 0.3;
    const p = c.clone().addScaledVector(side, a * spread).addScaledVector(up, b * spread * 0.45);
    if (maxY !== undefined) p.y = Math.min(p.y, maxY - r() * 40);
    const sz = size[0] + (size[1] - size[0]) * Math.pow(r(), 1.6);
    const d = wind ? new THREE.Vector3(...wind).normalize() : fwd.clone().setY(0).normalize();
    if (near) {
      const cn = near.camPath(t), cf = near.camPath(t + 0.05).sub(cn).normalize();
      if (p.clone().sub(cn).dot(cf) < 150) continue;
    }
    // with a near field the far wisps are soft round puffs laid broadside to the path (a ribbon along the view direction
    // collapses into a thin radial shard)
    if (near) d.copy(side);
    const half = (sz * (near ? 1.1 : stretch)) / 2;
    A.setXYZ(n, p.x - d.x * half, p.y - d.y * half, p.z - d.z * half);
    B.setXYZ(n, p.x + d.x * half, p.y + d.y * half, p.z + d.z * half);
    D.setXYZW(n, sz * 0.5, opacity * (0.5 + r() * 0.8), r() * 10, 0.6 + r() * 0.6);
    n++;
  }
  // --- near field around the camera path: wisps fixed in the world, keyed on camera-path time (recycled as the camera
  // advances), motion-stretched along the camera velocity so they streak past the lens
  const crystals: Streak[] = [];
  if (near) {
    const cp = near.camPath;
    const sh = near.shutter ?? 0.05; // seconds of "exposure" for the motion stretch
    const [t0, t1] = near.tube ?? [3, 40];
    const [s0, s1] = near.size ?? [4, 18];
    const vCam = cp(t + 0.05).sub(cp(t - 0.05)).divideScalar(0.1);
    const kk0 = Math.floor((t - 0.3) * nearRate), kk1 = Math.ceil((t + 0.6) * nearRate);
    const camNow = cp(t), camFwd = vCam.clone().normalize();
    for (let k = kk0; k <= kk1 && n < max; k++) {
      const r = rng((k * 6151 + seed * 3301 + 17) >>> 0);
      const te = (k + r()) / nearRate;
      const c = cp(te);
      const fwd = cp(te + 0.05).sub(c).normalize();
      const side = new THREE.Vector3().crossVectors(fwd, up).normalize();
      const upv = new THREE.Vector3().crossVectors(side, fwd).normalize();
      // random point in the annulus (area-uniform, then jittered along the path): no ring, no tunnel
      const ang = r() * Math.PI * 2, rad = Math.sqrt(t0 * t0 + (t1 * t1 - t0 * t0) * r());
      const p = c.clone().addScaledVector(side, Math.cos(ang) * rad).addScaledVector(upv, Math.sin(ang) * rad * (0.4 + 0.6 * r())).addScaledVector(fwd, (r() - 0.5) * 30);
      // fade in only within ~30 m ahead of the camera (no visible spawn zone)
      const aheadM = p.clone().sub(camNow).dot(camFwd);
      const fadeIn = 1 - THREE.MathUtils.smoothstep(aheadM, 18, 45); // only close: wisps further ahead converge on the vanishing point as a "warp tunnel"
      if (fadeIn <= 0.001) continue;
      const sz = s0 + (s1 - s0) * Math.pow(r(), 1.5);
      // relative velocity of the wisp seen from the camera = -vCam; stretch = |v| × shutter, plus the puff's own length
      const L = vCam.length() * sh + sz * 1.4;
      const d = vCam.clone().normalize();
      A.setXYZ(n, p.x - d.x * L / 2, p.y - d.y * L / 2, p.z - d.z * L / 2);
      B.setXYZ(n, p.x + d.x * L / 2, p.y + d.y * L / 2, p.z + d.z * L / 2);
      D.setXYZW(n, sz * 0.5, (near.opacity ?? 0.5) * (0.6 + r() * 0.7) * fadeIn, r() * 10, 0.8 + r() * 0.6);
      n++;
    }
    // ice crystals / haze specks: tiny, faint, 1.5–25 m from the lens, long motion streaks
    const cr = (near.crystals ?? 35) * density;
    const ck0 = Math.floor((t - 0.15) * cr), ck1 = Math.ceil((t + 0.6) * cr);
    const col = moonLight(moon).multiplyScalar(0.35).add(new THREE.Color(0.01, 0.012, 0.018));
    for (let k = ck0; k <= ck1; k++) {
      const r = rng((k * 92821 + seed * 7) >>> 0);
      const te = (k + r()) / cr;
      const c = cp(te);
      const fwd = cp(te + 0.05).sub(c).normalize();
      const side = new THREE.Vector3().crossVectors(fwd, up).normalize();
      const upv = new THREE.Vector3().crossVectors(side, fwd).normalize();
      const ang = r() * Math.PI * 2, rad = 1.5 + 23 * r();
      const p = c.clone().addScaledVector(side, Math.cos(ang) * rad).addScaledVector(upv, Math.sin(ang) * rad);
      const L = vCam.length() * sh * 0.5;
      const d = vCam.clone().normalize();
      crystals.push({ a: [p.x - d.x * L / 2, p.y - d.y * L / 2, p.z - d.z * L / 2], b: [p.x + d.x * L / 2, p.y + d.y * L / 2, p.z + d.z * L / 2], color: col, alpha: 0.15 + r() * 0.25, width: 0.02, minPx: 1.0 });
    }
  }
  g.instanceCount = n;
  A.needsUpdate = B.needsUpdate = D.needsUpdate = true;
  return (
    <>
      <primitive object={obj} />
      {near ? <Streaks items={crystals} max={Math.ceil(((near.crystals ?? 35) * density) * 0.8) + 8} /> : null}
    </>
  );
};

const cirrusFrag = /* glsl */ `
precision highp float;
varying vec3 vW;
uniform sampler2D uNoise; uniform vec3 uMoonC, uMoonD; uniform float uCov, uK, uFade, uTime; uniform vec2 uWind;
void main(){
  vec3 rd = normalize(vW - cameraPosition);
  float d = length(vW - cameraPosition);
  // fibrous streaks: noise stretched along the wind (x), sheared in two octaves
  vec2 p = vW.xz + uWind * uTime;
  vec2 q = vec2(p.x / 12000.0, p.y / 4200.0);
  float n = texture2D(uNoise, q).r * 0.65 + texture2D(uNoise, q * vec2(2.1, 2.6) + 0.3).g * 0.35;
  float big = texture2D(uNoise, vW.xz / 40000.0 + 0.7).a;
  float a = smoothstep(1.0 - uCov, 1.0 - uCov + 0.3, n * (0.6 + 0.8 * big)) * uK;
  a *= exp(-d / uFade);
  if (a < 0.002) discard;
  float fwd = pow(max(0.0, dot(rd, uMoonD)), 8.0);
  vec3 col = uMoonC * (0.35 + 1.5 * fwd) + vec3(0.004, 0.005, 0.008);
  gl_FragColor = vec4(col * a, a);
}`;

/** Thin high cirrus (ice) layer: a single sheet at `height` with fibrous streaks, very faint, moonlit, brighter toward the
 *  moon. Gives parallax above the bombers. `coverage` 0..1, `opacity` peak alpha. */
export const CirrusLayer: React.FC<{ height?: number; coverage?: number; opacity?: number; t: number; wind?: [number, number]; moon?: MoonOpts; fade?: number }> = ({
  height = 12500,
  coverage = 0.4,
  opacity = 0.18,
  t,
  wind = [25, 4],
  moon = MOON_1972,
  fade = 60000,
}) => {
  const mesh = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: cloudVert, fragmentShader: cirrusFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uY: { value: 0 }, uNoise: { value: noiseTex() }, uMoonC: { value: new THREE.Color() }, uMoonD: { value: new THREE.Vector3() },
        uCov: { value: 0.4 }, uK: { value: 0.3 }, uFade: { value: 60000 }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2() },
      },
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(180000, 180000, 120, 120), m);
    o.frustumCulled = false;
    o.renderOrder = 3;
    return fxLayer(o);
  }, []);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uY.value = height;
  u.uMoonC.value.copy(moonLight(moon)).multiplyScalar(0.25);
  u.uMoonD.value.copy(moonDir(moon));
  u.uCov.value = coverage;
  u.uK.value = opacity;
  u.uFade.value = fade;
  u.uTime.value = t;
  u.uWind.value.set(wind[0], wind[1]);
  return <primitive object={mesh} />;
};
