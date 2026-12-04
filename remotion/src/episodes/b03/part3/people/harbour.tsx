// b03 Part 3 · harbour and beach sets for the boarding scenes: mirror sea with drifting ripples (Reflector, b02 P4 pond /
// river3d RiverMirror technique), concrete quay with bollards and fenders, riveted steel pontoon, a sand beach with a wet band
// and moving swash foam, a hazy far shore. Generic (no buildings, no signs): the photos (U-P3-1/2) do not show the
// background, so nothing specific is drawn there (R9).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { useCurrentFrame } from "remotion";
import { useFrame } from "@react-three/fiber";
import { V3 } from "../../../../components/battle3d/Stage";
import { fbm, rng, shade } from "../../../../components/battle3d/tex";
import { mergeGeos } from "./vessels";

// ---------------------------------------------------------------- sea
const seaVert = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vW;
void main(){
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const seaFrag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec3 uDeep, uShallow, uSunC, uSunDir, uFog;
uniform float uTime, uRefl, uRip, uFogD, uGlint;
varying vec4 vUv;
varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(mod(p, 512.0), vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float wav(vec2 p, float t){
  float s = sin(dot(p, vec2(0.21, 0.13)) + t * 1.1) * 0.25 + sin(dot(p, vec2(-0.11, 0.29)) + t * 1.4) * 0.18;
  return 0.5 + s * 0.5 + (vn(p * 0.45 + vec2(t * 0.12, t * 0.05)) - 0.5) * 0.5 + (vn(p * 1.3 + vec2(-t * 0.2, t * 0.15)) - 0.5) * 0.3 + (vn(p * 3.1 + vec2(t * 0.3, -t * 0.25)) - 0.5) * 0.15;
}
void main(){
  vec2 p = vW.xz;
  float e = 0.15;
  float c0 = wav(p, uTime);
  vec2 g = vec2(wav(p + vec2(e, 0.0), uTime) - c0, wav(p + vec2(0.0, e), uTime) - c0) / e;
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float fres = 0.04 + 0.96 * pow(1.0 - max(V.y, 0.0), 5.0);
  float fade = 1.0 / (1.0 + dist * 0.015);
  vec4 uv = vUv;
  uv.xy += g * uRip * fade * uv.w * 0.6;
  vec3 refl = texture2DProj(tDiffuse, uv).rgb;
  vec3 nrm = normalize(vec3(-g.x * 0.9, 1.0, -g.y * 0.9));
  vec3 R = reflect(-V, nrm);
  float gl = pow(max(dot(R, uSunDir), 0.0), 80.0) * smoothstep(0.45, 0.8, c0);
  float k = clamp(uRefl * (0.35 + 0.65 * fres), 0.0, 1.0);
  vec3 body = mix(uShallow, uDeep, smoothstep(0.0, 1.0, 1.0 - V.y));
  vec3 col = mix(body, refl, k);
  col *= 1.0 + (c0 - 0.5) * 0.22 * fade;
  col += uSunC * gl * uGlint;
  col = mix(col, uFog, 1.0 - exp(-uFogD * uFogD * dist * dist));
  gl_FragColor = vec4(col, 1.0);
}`;
/** mirror sea plane (size × size m, centred at cx, cz), water at y = 0 */
export const Sea: React.FC<{ cx: number; cz: number; size: number; sun: V3; fog: string; fogD: number; deep?: string; shallow?: string; res?: number }> = ({ cx, cz, size, sun, fog, fogD, deep = "#2C3E44", shallow = "#4A5E5E", res = 1536 }) => {
  const sx = sun[0], sy = sun[1], sz = sun[2];
  const mirror = useMemo(() => {
    const m = new Reflector(new THREE.PlaneGeometry(size, size), {
      textureWidth: res,
      textureHeight: Math.round(res * 0.5625),
      clipBias: 0.003,
      multisample: 4,
      shader: {
        name: "BoardSea",
        uniforms: {
          color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
          uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uSunC: { value: new THREE.Color("#FFF1DC") }, uSunDir: { value: new THREE.Vector3(sx, sy, sz).normalize() },
          uFog: { value: new THREE.Color(fog) }, uTime: { value: 0 }, uRefl: { value: 0.78 }, uRip: { value: 0.05 }, uFogD: { value: fogD }, uGlint: { value: 1.4 },
        },
        vertexShader: seaVert,
        fragmentShader: seaFrag,
      },
    });
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, 0, cz);
    return m;
  }, [cx, cz, size, res, sx, sy, sz, fog, fogD, deep, shallow]);
  useEffect(() => {
    const orig = mirror.onBeforeRender;
    mirror.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      if (scene.overrideMaterial) return;
      orig.call(this, renderer, scene, camera, geometry, material, group);
    };
    return () => {
      mirror.onBeforeRender = orig;
      mirror.dispose();
    };
  }, [mirror]);
  const frame = useCurrentFrame();
  const u = (mirror.material as THREE.ShaderMaterial).uniforms;
  u.uTime.value = frame / 30;
  useFrame(() => {
    u.uTime.value = frame / 30;
  });
  return <primitive object={mirror} />;
};

// ---------------------------------------------------------------- concrete, steel
const texCache: Record<string, THREE.Texture> = {};
const canvasTex = (key: string, N: number, draw: (g: CanvasRenderingContext2D, N: number) => void) => {
  if (texCache[key]) return texCache[key];
  const c = document.createElement("canvas");
  c.width = c.height = N;
  draw(c.getContext("2d")!, N);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  texCache[key] = t;
  return t;
};
/** 6 m × 6 m concrete slabs: tone per slab, joints, stains, aggregate speckle */
const concrete = () =>
  canvasTex("concrete", 512, (g, N) => {
    const r = rng(17);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = shade("#8E8A80", 0.92 + r() * 0.14).getStyle();
        g.fillRect(i * 256, j * 256, 256, 256);
      }
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(40,38,34,0.18)" : "rgba(230,226,215,0.16)";
      g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2);
    }
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.06 + r() * 0.08;
      g.fillStyle = "#3E3A32";
      g.beginPath();
      g.ellipse(r() * N, r() * N, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = "rgba(30,28,24,0.55)";
    g.fillRect(0, 0, N, 2);
    g.fillRect(0, 256, N, 2);
    g.fillRect(0, 0, 2, N);
    g.fillRect(256, 0, 2, N);
  });
/** riveted steel deck: plates with rivet rows, rust at the seams */
const rivets = () =>
  canvasTex("rivets", 256, (g, N) => {
    const r = rng(23);
    g.fillStyle = "#5A5C5A";
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = shade("#5E605C", 0.9 + r() * 0.2).getStyle();
        g.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
      }
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.1;
      g.fillStyle = r() < 0.6 ? "#6E4A30" : "#222";
      g.beginPath();
      g.ellipse(r() * N, r() * N, 6 + r() * 20, 3 + r() * 10, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = "rgba(25,25,25,0.7)";
    for (const k of [0, 128]) {
      g.fillRect(0, k, N, 2);
      g.fillRect(k, 0, 2, N);
    }
    g.fillStyle = "#77786F";
    for (const k of [6, 122, 134, 250]) for (let s = 4; s < N; s += 9) {
      g.beginPath();
      g.arc(s, k, 1.6, 0, Math.PI * 2);
      g.arc(k, s, 1.6, 0, Math.PI * 2);
      g.fill();
    }
  });
/** a box with world-metre UVs on every face (tile size `tile` m) */
const tiledBox = (w: number, h: number, d: number, tile: number) => {
  const b = new THREE.BoxGeometry(w, h, d);
  const p = b.attributes.position, n = b.attributes.normal, uv = b.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ax > 0.5 ? p.getZ(i) : p.getX(i);
    const v = ay > 0.5 ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u / tile, v / tile);
  }
  return b;
};

/** bollard (cast iron, mushroom head) at the quay edge */
const bollardGeo = () => {
  const pts = [new THREE.Vector2(0.0, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0.2, 0.06), new THREE.Vector2(0.15, 0.08), new THREE.Vector2(0.14, 0.45), new THREE.Vector2(0.2, 0.52), new THREE.Vector2(0.22, 0.58), new THREE.Vector2(0.17, 0.64), new THREE.Vector2(0.0, 0.66)];
  return new THREE.LatheGeometry(pts, 20);
};
/** concrete quay block: top at `top`, front face at x = x0 (facing -x), extends to +x; bollards + timber fenders along the face */
export const Quay: React.FC<{ x0: number; top: number; z0: number; z1: number; depth?: number; bollards?: number[] }> = ({ x0, top, z0, z1, depth = 60, bollards = [] }) => {
  const zs = bollards.join(",");
  const built = useMemo(() => {
    const w = z1 - z0;
    const block = tiledBox(depth, top + 3, w, 6);
    block.translate(x0 + depth / 2, (top - 3) / 2, (z0 + z1) / 2);
    const coping = tiledBox(0.6, 0.25, w, 6);
    coping.translate(x0 + 0.3, top + 0.02, (z0 + z1) / 2);
    const fenders: THREE.BufferGeometry[] = [];
    for (let z = z0 + 2; z < z1 - 1; z += 4) {
      const f = new THREE.BoxGeometry(0.3, top + 0.6, 0.3);
      f.translate(x0 - 0.15, (top - 0.6) / 2, z);
      fenders.push(f);
    }
    const bol = zs ? zs.split(",").map(Number).map((z) => bollardGeo().translate(x0 + 0.7, top, z)) : [];
    return { block, coping, fenders: mergeGeos(fenders), bol: bol.length ? mergeGeos(bol) : null };
  }, [x0, top, z0, z1, depth, zs]);
  const mats = useMemo(
    () => ({
      con: new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.95 }),
      cop: new THREE.MeshStandardMaterial({ map: concrete(), color: "#C9C4B8", roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: "#3E3328", roughness: 0.95 }),
      iron: new THREE.MeshStandardMaterial({ color: "#2A2B2B", roughness: 0.6, metalness: 0.4 }),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={built.block} material={mats.con} receiveShadow castShadow />
      <mesh geometry={built.coping} material={mats.cop} receiveShadow castShadow />
      <mesh geometry={built.fenders} material={mats.wood} castShadow receiveShadow />
      {built.bol ? <mesh geometry={built.bol} material={mats.iron} castShadow /> : null}
    </group>
  );
};
/** riveted steel pontoon floating at the water (U-P3-1: "cầu nổi/sàn thép tán đinh") */
export const Pontoon: React.FC<{ x0: number; x1: number; z0: number; z1: number; top: number }> = ({ x0, x1, z0, z1, top }) => {
  const built = useMemo(() => {
    const b = tiledBox(x1 - x0, top + 1.2, z1 - z0, 4);
    b.translate((x0 + x1) / 2, (top - 1.2) / 2, (z0 + z1) / 2);
    const lip: THREE.BufferGeometry[] = [];
    for (const z of [z0, z1]) {
      const l = new THREE.BoxGeometry(x1 - x0, 0.12, 0.14);
      l.translate((x0 + x1) / 2, top + 0.06, z);
      lip.push(l);
    }
    return { b, lip: mergeGeos(lip) };
  }, [x0, x1, z0, z1, top]);
  const mats = useMemo(() => ({ steel: new THREE.MeshStandardMaterial({ map: rivets(), roughness: 0.75, metalness: 0.3 }), dark: new THREE.MeshStandardMaterial({ color: "#2C2D2C", roughness: 0.7, metalness: 0.3 }) }), []);
  return (
    <group>
      <mesh geometry={built.b} material={mats.steel} receiveShadow castShadow />
      <mesh geometry={built.lip} material={mats.dark} castShadow />
    </group>
  );
};
/** mooring line: a sagging rope between two points */
export const Rope: React.FC<{ a: V3; b: V3; sag?: number }> = ({ a, b, sag = 0.6 }) => {
  const key = [...a, ...b, sag].join(",");
  const geo = useMemo(() => {
    const [ax, ay, az, bx, by, bz, s] = key.split(",").map(Number);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      pts.push(new THREE.Vector3(ax + (bx - ax) * u, ay + (by - ay) * u - Math.sin(Math.PI * u) * s, az + (bz - az) * u));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.03, 6, false);
  }, [key]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#6A5C44" roughness={0.95} />
    </mesh>
  );
};

// ---------------------------------------------------------------- beach
/** sand beach rising towards +x from the waterline at x = xw (shoreline gently wavy in z); analytic so the foam can follow */
export const BEACH = { xw: 0, slope: 0.035 };
export const shoreOff = (z: number) => Math.sin(z * 0.045) * 2.2 + Math.sin(z * 0.13 + 1.3) * 0.8;
export const beachY = (x: number, z: number) => (x - BEACH.xw + shoreOff(z)) * BEACH.slope + (fbm(x * 0.08, z * 0.08, 3, 3) - 0.5) * 0.12 * Math.min(1, Math.max(0, (x - BEACH.xw) / 6));
const sandTex = () =>
  canvasTex("sand", 512, (g, N) => {
    const r = rng(41);
    g.fillStyle = "#C8B894";
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 26000; i++) {
      const v = r();
      g.fillStyle = v < 0.33 ? "rgba(120,104,78,0.22)" : v < 0.66 ? "rgba(245,236,214,0.2)" : "rgba(150,135,105,0.15)";
      g.fillRect(r() * N, r() * N, 1, 1);
    }
    // wind ripples
    for (let y = 0; y < N; y += 6 + r() * 4) {
      g.strokeStyle = "rgba(110,95,70,0.08)";
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 2);
      g.stroke();
    }
    // footprints scuffs
    for (let i = 0; i < 80; i++) {
      g.fillStyle = "rgba(100,85,62,0.12)";
      g.beginPath();
      g.ellipse(r() * N, r() * N, 3, 6, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
export const Beach: React.FC<{ x0: number; x1: number; z0: number; z1: number }> = ({ x0, x1, z0, z1 }) => {
  const geo = useMemo(() => {
    const nx = 160, nz = 160;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    const col: number[] = [];
    const dry = new THREE.Color("#CDBE9A"), wet = new THREE.Color("#7E715A"), damp = new THREE.Color("#A8987A");
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = beachY(x, z);
      p.setY(i, y);
      uv.setXY(i, x / 6, z / 6);
      // wet below ~0.25 m above the water, damp to 0.45, dry above; patchy
      const n = fbm(x * 0.15, z * 0.15, 7, 2);
      const kw = 1 - Math.min(1, Math.max(0, (y - 0.12 - n * 0.1) / 0.18));
      const kd = 1 - Math.min(1, Math.max(0, (y - 0.32 - n * 0.15) / 0.25));
      c.copy(dry).lerp(damp, kd * 0.8).lerp(wet, kw);
      c.multiplyScalar(0.94 + fbm(x * 0.03, z * 0.03, 11, 2) * 0.12);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [x0, x1, z0, z1]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: sandTex(), vertexColors: true, roughness: 0.97 }), []);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};
/** swash foam: bands of broken white foam along the shoreline, washing up and back (time t s) */
export const Foam: React.FC<{ z0: number; z1: number; t: number }> = ({ z0, z1, t }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uT: { value: 0 }, uXW: { value: BEACH.xw }, uS: { value: BEACH.slope } },
        vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: `
          uniform float uT, uXW, uS; varying vec3 vW;
          float h(vec2 p){ return fract(sin(dot(mod(p,512.0), vec2(127.1,311.7))) * 43758.5453); }
          float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
          void main(){
            float off = sin(vW.z*0.045)*2.2 + sin(vW.z*0.13+1.3)*0.8;
            float d = vW.x - (uXW - off);              // metres from the still-water shoreline (+ = up the beach)
            float sw = 1.6 + 1.4 * sin(uT * 0.9 + vW.z * 0.02);   // swash reach
            float edge = smoothstep(0.5, 0.0, abs(d - sw)) ;
            float back = smoothstep(sw, sw - 1.5, d) * smoothstep(-1.5, -0.2, d) * 0.18;
            float n = vn(vW.xz * vec2(1.6, 0.9) + vec2(uT * 0.3, 0.0)) * 0.6 + vn(vW.xz * 4.0 - uT * 0.2) * 0.4;
            float line2 = smoothstep(0.35, 0.0, abs(d + 4.0 - sin(uT*0.7 + vW.z*0.03)*1.0)) * 0.35;
            float a = clamp((edge * 0.9 + back + line2) * smoothstep(0.35, 0.7, n), 0.0, 0.85);
            if (d > sw + 0.9) a = 0.0;
            gl_FragColor = vec4(vec3(0.93, 0.94, 0.92), a);
          }`,
      }),
    [],
  );
  mat.uniforms.uT.value = t;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(12, z1 - z0, 32, 120);
    g.rotateX(-Math.PI / 2);
    // drape over the sand / water surface
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + BEACH.xw - 4, z = p.getZ(i) + (z0 + z1) / 2;
      p.setXYZ(i, x - shoreOff(z), Math.max(0.03, beachY(x - shoreOff(z), z) + 0.025), z);
    }
    return g;
  }, [z0, z1]);
  return <mesh geometry={geo} material={mat} renderOrder={3} />;
};

// ---------------------------------------------------------------- far shore
/** low hazy hills along a far shore line (x from xa to xb at distance), heights h; seen through fog */
export const FarShore: React.FC<{ pts: [number, number][]; h: number; seed: number; color?: string }> = ({ pts, h, seed, color = "#56604E" }) => {
  const key = pts.flat().join(",");
  const geo = useMemo(() => {
    const P = key.split(",").map(Number);
    const line: [number, number][] = [];
    for (let i = 0; i < P.length; i += 2) line.push([P[i], P[i + 1]]);
    const pos: number[] = [], idx: number[] = [];
    const N = 200;
    const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (let i = 0; i <= N; i++) {
      const p = curve.getPoint(i / N);
      const u = i / N;
      const hh = h * (0.35 + 0.65 * fbm(u * 6, seed, seed, 4)) * (0.6 + 0.4 * Math.sin(u * Math.PI));
      pos.push(p.x, -1, p.z, p.x, hh, p.z);
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [key, h, seed]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
};
