// Night and weather for the battle 3D engine (1 unit = 1 m): parachute illumination flares, rain, puddles and ripples,
// a night sky. Everything is deterministic from the time passed in (no state between frames), so any frame renders alone.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { LAYER_FX, V3 } from "./Stage";
import { SpriteCloud, Particle } from "./sprites";
import { rng } from "./tex";

// ---------------------------------------------------------------------------------------------
// Illumination flare (a "luciole" drop: a magnesium flare hanging under a small parachute)

export type FlareOpts = {
  /** where the flare ignites */
  at: V3;
  /** seconds it burns (default 30) */
  burn?: number;
  /** sink rate under the canopy, m/s (default 2.2) */
  fall?: number;
  /** wind drift, m/s */
  drift?: V3;
  seed?: number;
};

/** Position of the flare `t` seconds after ignition (the canopy sways a little). */
export const flarePos = (o: FlareOpts, t: number): V3 => {
  const d = o.drift ?? [1.2, 0, 0.4], f = o.fall ?? 2.2, s = o.seed ?? 1;
  const tt = Math.max(0, t);
  return [o.at[0] + d[0] * tt + Math.sin(tt * 0.7 + s) * 0.6, o.at[1] - f * tt, o.at[2] + d[2] * tt + Math.cos(tt * 0.6 + s) * 0.5];
};

/** Light output 0..1 at `t`: ramps up over ~0.8 s (no strobe), small flicker, gutters out over the last 2 s. */
export const flareLevel = (o: FlareOpts, t: number) => {
  const burn = o.burn ?? 30, s = o.seed ?? 1;
  if (t <= 0 || t >= burn) return 0;
  const up = Math.min(1, t / 0.8);
  const k = up * up * (3 - 2 * up);
  const out = Math.min(1, Math.max(0, (burn - t) / 2));
  // flicker ±8 %: three incommensurate frequencies, so the frame brightness never pulses at a strobe rate
  const flick = 1 + 0.04 * Math.sin(t * 21 + s) + 0.025 * Math.sin(t * 33.7 + s * 2.1) + 0.015 * Math.sin(t * 57.3 + s * 3.3);
  return k * out * flick;
};

/**
 * Parachute flare: a white-hot core far above the bloom threshold, a soft halo, a small dark canopy above it,
 * a thin smoke trail left behind and drifting with the wind, and a point light that really lights terrain and figures.
 * t = seconds since ignition. power = light intensity (candela-like, decay 2): 9000 lights the ground ~60–90 m below.
 */
export const Flare: React.FC<FlareOpts & { t: number; power?: number; shadow?: boolean; trail?: number; canopy?: boolean }> = ({
  t,
  power = 9000,
  shadow = false,
  trail = 14,
  canopy = true,
  ...o
}) => {
  const k = flareLevel(o, t);
  const p = flarePos(o, t);
  const seed = o.seed ?? 1;
  const smoke: Particle[] = [];
  if (t > 0 && trail > 0) {
    const r = rng(seed * 17 + 3);
    const burn = o.burn ?? 30;
    // puffs left behind every 0.25 s; each stays where it was emitted (plus wind and a slow rise), widens and fades
    for (let a = 0.15; a < trail; a += 0.25) {
      const te = t - a;
      const jx = r() - 0.5, jz = r() - 0.5, rv = Math.floor(r() * 4), rr = r() * 6;
      if (te < 0 || te > burn) continue;
      const e = flarePos(o, te);
      const d = o.drift ?? [1.2, 0, 0.4];
      const u = a / trail;
      // near the flare the smoke is lit white-yellow by it; older puffs fall back into the dark
      const lit = Math.exp(-a * 0.55) * flareLevel(o, t);
      smoke.push({
        p: [e[0] + d[0] * a * 0.6 + jx * a * 0.25, e[1] + 0.9 + a * 0.35, e[2] + d[2] * a * 0.6 + jz * a * 0.25],
        size: 0.5 + a * 0.45,
        rot: rr + a * 0.1,
        alpha: (1 - u) * 0.38 * Math.min(1, a * 3),
        variant: rv,
        col: new THREE.Color("#2A2F38").lerp(new THREE.Color("#FFF0D0"), Math.min(1, lit * 0.9)).multiplyScalar(1 + lit * 1.6),
      });
    }
  }
  if (k <= 0) return smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={64} selfLit /> : null;
  const core: Particle[] = [
    { p, size: 0.6, rot: seed, alpha: 1, variant: 0, col: new THREE.Color("#FFF8E6").multiplyScalar(16 * k) },
    { p, size: 2.4, rot: seed + 1, alpha: 0.35, variant: 1, col: new THREE.Color("#FFE2A6").multiplyScalar(1.0 * k) },
    { p, size: 10, rot: seed + 2, alpha: 0.22, variant: 2, col: new THREE.Color("#FFD08A").multiplyScalar(0.7 * k) },
  ];
  return (
    <group>
      {canopy ? (
        <group position={[p[0], p[1] + 2.2, p[2]]}>
          <mesh scale={[1, 0.5, 1]}>
            <sphereGeometry args={[0.8, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#8A8676" roughness={1} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -1.1, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 2.1, 3]} />
            <meshBasicMaterial color="#2A2824" />
          </mesh>
        </group>
      ) : null}
      <SpriteCloud items={core} kind="fire" max={3} />
      {smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={64} selfLit /> : null}
      <pointLight
        position={p}
        intensity={power * k}
        distance={0}
        decay={2}
        color="#FFE9C4"
        castShadow={shadow}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.002}
        shadow-camera-near={1}
        shadow-camera-far={400}
      />
    </group>
  );
};

/** Sum of all flares' levels at t (use it to lift unlit smoke sprites or the grade while flares burn). */
export const flaresLevel = (fl: (FlareOpts & { t0: number })[], t: number) => fl.reduce((a, f) => a + flareLevel(f, t - f.t0), 0);

// ---------------------------------------------------------------------------------------------
// Rain: streaks in a box that travels with the camera (wrapped in the shader), so rain is everywhere the camera looks
// at a fixed cost. One instanced draw call. Depth-tested, so walls and roofs hide the rain behind them.

const rainVert = /* glsl */ `
attribute vec4 iOff; // xyz in [0,1), w random
uniform vec3 uCam, uBox, uVel; uniform float uTime, uLen, uWidth;
varying float vA; varying vec2 vQ;
void main(){
  vec3 vel = uVel * (0.85 + 0.3 * iOff.w);
  vec3 p = iOff.xyz * uBox + vel * uTime;
  vec3 rel = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5;
  vec3 head = uCam + rel;
  vec3 dir = normalize(vel);
  vec3 wp = head - dir * uLen * (0.7 + 0.6 * iOff.w) * position.y;
  vec3 toCam = normalize(uCam - wp);
  vec3 side = normalize(cross(dir, toCam));
  wp += side * position.x * uWidth;
  float d = length(rel);
  // fade out right at the lens (no giant streaks) and towards the edge of the box (no visible box)
  vA = smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(0.32, 0.5, d / uBox.x));
  vQ = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const rainFrag = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity;
varying float vA; varying vec2 vQ;
void main(){
  float across = 1.0 - pow(abs(vQ.x) * 2.0, 2.0);
  float along = (1.0 - vQ.y) * smoothstep(0.0, 0.15, vQ.y) + 0.25;
  float a = uOpacity * vA * across * along;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

export const Rain: React.FC<{
  t: number;
  /** number of streaks in the box (density) */
  count?: number;
  /** box size around the camera, m */
  box?: V3;
  /** fall velocity, m/s (wind tilts it) */
  vel?: V3;
  /** streak length (motion blur), m */
  len?: number;
  width?: number;
  color?: string;
  opacity?: number;
}> = ({ t, count = 9000, box = [26, 16, 26], vel = [1.2, -9, 0.6], len = 0.75, width = 0.012, color = "#B9C4CC", opacity = 0.32 }) => {
  const { camera } = useThree();
  const mesh = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    base.translate(0, 0.5, 0); // y in [0,1]: 0 = head, 1 = tail
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    const r = rng(4242);
    const off = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) off[i] = r();
    g.setAttribute("iOff", new THREE.InstancedBufferAttribute(off, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      vertexShader: rainVert,
      fragmentShader: rainFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide, // the streak quad faces the camera only up to sign: never cull it
      uniforms: {
        uCam: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3() },
        uVel: { value: new THREE.Vector3() },
        uTime: { value: 0 },
        uLen: { value: 0.75 },
        uWidth: { value: 0.012 },
        uColor: { value: new THREE.Color() },
        uOpacity: { value: 0.3 },
      },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.layers.set(LAYER_FX);
    o.renderOrder = 9;
    return o;
  }, [count]);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uBox.value.set(...box);
  u.uVel.value.set(...vel);
  u.uTime.value = t;
  u.uLen.value = len;
  u.uWidth.value = width;
  (u.uColor.value as THREE.Color).set(color);
  u.uOpacity.value = opacity;
  // the camera is placed by the Stage rig (priority -1); read it after that, before the pipeline renders (priority 1)
  useFrame(() => {
    u.uCam.value.copy(camera.position);
  }, 0);
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------------------------------------
// Wet ground: puddles (glossy dark water with a ragged edge, reflecting the sky/HDRI) and expanding rain ripples.

const blobCache = new Map<number, THREE.Texture>();
const blobTex = (seed: number) => {
  const hit = blobCache.get(seed);
  if (hit) return hit;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(seed);
  g.fillStyle = "#000";
  g.fillRect(0, 0, S, S);
  g.filter = "blur(6px)";
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "#fff";
    g.beginPath();
    g.ellipse(S / 2 + (r() - 0.5) * S * 0.5, S / 2 + (r() - 0.5) * S * 0.5, S * (0.12 + r() * 0.16), S * (0.08 + r() * 0.12), r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  blobCache.set(seed, t);
  return t;
};

/** A puddle (or a wet film when opacity is low): flat, glossy, ragged edge. y is the water surface. */
export const Puddle: React.FC<{ pos: V3; size: [number, number]; rotY?: number; seed?: number; opacity?: number; color?: string; rough?: number; env?: number }> = ({
  pos,
  size,
  rotY = 0,
  seed = 1,
  opacity = 0.8,
  color = "#24292C",
  rough = 0.04,
  env = 0.7,
}) => (
  <mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow>
    <planeGeometry args={size} />
    <meshStandardMaterial color={color} roughness={rough} metalness={0.0} envMapIntensity={env} transparent opacity={opacity} alphaMap={blobTex(seed)} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>
);

/** A thin wet sheen over a flat top face (a duckboard, a crate lid): darker and glossy. */
export const WetFilm: React.FC<{ pos: V3; size: [number, number]; rotY?: number; opacity?: number; env?: number; color?: string }> = ({ pos, size, rotY = 0, opacity = 0.5, env = 0.8, color = "#1E2224" }) => (
  <mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]}>
    <planeGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.12} metalness={0} envMapIntensity={env} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>
);

let ringT: THREE.Texture | null = null;
const ringTex = () => {
  if (ringT) return ringT;
  const S = 128, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, "rgba(255,255,255,0)");
  grd.addColorStop(0.72, "rgba(255,255,255,0)");
  grd.addColorStop(0.84, "rgba(255,255,255,1)");
  grd.addColorStop(0.92, "rgba(255,255,255,0.25)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  ringT = new THREE.CanvasTexture(c);
  return ringT;
};

/** Raindrop ripples on water: rings that expand and fade, each restarting on its own period. One draw call. */
export const RainRipples: React.FC<{ t: number; areas: { x0: number; x1: number; z0: number; z1: number; y: number }[]; n?: number; seed?: number; color?: string; size?: number }> = ({
  t,
  areas,
  n = 120,
  seed = 1,
  color = "#3E464C",
  size = 1,
}) => {
  const P = useMemo(() => {
    const r = rng(seed * 31 + 7);
    const total = areas.reduce((a, b) => a + (b.x1 - b.x0) * (b.z1 - b.z0), 0);
    return Array.from({ length: n }).map(() => {
      let pick = r() * total, ar = areas[0];
      for (const a of areas) {
        const w = (a.x1 - a.x0) * (a.z1 - a.z0);
        if (pick <= w) {
          ar = a;
          break;
        }
        pick -= w;
      }
      return { ar, fx: r(), fz: r(), fx2: r(), fz2: r(), per: 0.5 + r() * 0.7, ph: r() };
    });
  }, [areas, n, seed]);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      n,
    );
    m.frustumCulled = false;
    m.layers.set(LAYER_FX);
    m.renderOrder = 6;
    return m;
  }, [n]);
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion();
  P.forEach((p, i) => {
    const cyc = (t + 30) / p.per + p.ph;
    const age = (cyc % 1) * p.per;
    const odd = Math.floor(cyc) % 2 === 1; // each ring jumps to a second spot on alternate cycles
    const fx = odd ? p.fx2 : p.fx, fz = odd ? p.fz2 : p.fz;
    const u = age / p.per;
    const s = (0.04 + u * 0.34) * size * (1 - u * 0.2);
    // fade with age through the instance colour (additive blending: black = invisible)
    const k = (1 - u) * (1 - u);
    mat.compose(new THREE.Vector3(p.ar.x0 + fx * (p.ar.x1 - p.ar.x0), p.ar.y, p.ar.z0 + fz * (p.ar.z1 - p.ar.z0)), q, new THREE.Vector3(s, 1, s));
    mesh.setMatrixAt(i, mat);
    mesh.setColorAt(i, new THREE.Color(color).multiplyScalar(k));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------------------------------------
// Night sky dome: deep slate at the zenith, a faint lighter band at the horizon, a few dark cloud banks. No stars
// (the weather on a given night is not sourced). Use as Look.sky.
let nightSky: THREE.Texture | null = null;
export const nightSkyTex = () => {
  if (nightSky) return nightSky;
  const W = 2048, H = 1024, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#070B14");
  grd.addColorStop(0.36, "#111A2A");
  grd.addColorStop(0.5, "#22304A");
  grd.addColorStop(1, "#161E2C");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = rng(808);
  for (let k = 0; k < 40; k++) {
    const cx = r() * W, cy = 260 + r() * 230, sc = 0.6 + r() * 1.6;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = r() < 0.5 ? "#0A0F18" : "#2A3650";
      g.globalAlpha = 0.12 + r() * 0.2;
      g.beginPath();
      g.ellipse(cx + (r() - 0.5) * 260 * sc, cy + (r() - 0.5) * 24 * sc, (60 + r() * 140) * sc, (10 + r() * 16) * sc, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  nightSky = t;
  return t;
};
