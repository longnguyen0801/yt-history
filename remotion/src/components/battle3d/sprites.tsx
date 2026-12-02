// Soft sprite particles (camera-facing quads) for smoke, dust and fire. Textures are generated in code
// (multi-octave noise puffs), so there is nothing to license. One draw call per cloud.
import React, { useContext, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LAYER_FX, V3 } from "./Stage";
import { rng } from "./tex";

// ---------- texture atlas: 2x2 puffs (smoke) or flames (fire) ----------
const atlasCache = new Map<string, THREE.Texture>();
const noise2 = (r: () => number, n: number) => {
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (x: number, y: number) => {
    const xi = Math.floor(x) % n, yi = Math.floor(y) % n, xf = x - Math.floor(x), yf = y - Math.floor(y);
    const a = g[yi * n + xi], b = g[yi * n + ((xi + 1) % n)], c = g[((yi + 1) % n) * n + xi], d = g[((yi + 1) % n) * n + ((xi + 1) % n)];
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
};
export const spriteAtlas = (kind: "smoke" | "fire") => {
  const hit = atlasCache.get(kind);
  if (hit) return hit;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S * 2;
  const g = c.getContext("2d")!;
  const img = g.createImageData(S * 2, S * 2);
  for (let k = 0; k < 4; k++) {
    const r = rng(kind === "smoke" ? 11 + k : 51 + k);
    const n1 = noise2(r, 16), n2 = noise2(r, 32), n3 = noise2(r, 64);
    const ox = (k % 2) * S, oy = Math.floor(k / 2) * S;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S - 0.5, v = y / S - 0.5;
        const d = Math.sqrt(u * u + v * v) * 2;
        const nz = n1(x / 16, y / 16) * 0.5 + n2(x / 8, y / 8) * 0.3 + n3(x / 4, y / 4) * 0.2;
        let a: number, lum: number;
        if (kind === "smoke") {
          const edge = 1 - Math.min(1, Math.max(0, (d - 0.35 - nz * 0.45) / 0.35));
          a = Math.pow(edge, 1.6) * (0.55 + nz * 0.6);
          lum = 0.55 + nz * 0.5 - v * 0.5; // lighter on top, like sunlit billows
        } else {
          const vv = v + 0.15;
          const flame = 1 - Math.min(1, Math.max(0, (Math.sqrt(u * u * 2.2 + vv * vv) * 2 - 0.25 - nz * 0.6) / 0.4));
          a = Math.pow(flame, 1.3);
          lum = 0.6 + nz * 0.6;
        }
        const i = ((oy + y) * S * 2 + ox + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, lum * 255));
        img.data[i + 3] = Math.max(0, Math.min(255, a * 255));
      }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  atlasCache.set(kind, t);
  return t;
};

const vert = /* glsl */ `
attribute vec3 iPos;
attribute vec4 iData; // size, rotation, alpha, variant
attribute vec3 iCol;
varying vec2 vUv; varying float vA; varying vec3 vCol; varying float vDist;
void main(){
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iData.y), s = sin(iData.y);
  vec2 p = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * iData.x;
  mv.xy += p;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
  float vi = iData.w;
  vUv = (uv + vec2(mod(vi, 2.0), floor(vi / 2.0))) * 0.5;
  vA = iData.z; vCol = iCol;
}`;
const frag = /* glsl */ `
uniform sampler2D tex; uniform vec3 fogColor; uniform float fogDensity; uniform float additive;
varying vec2 vUv; varying float vA; varying vec3 vCol; varying float vDist;
void main(){
  vec4 t = texture2D(tex, vUv);
  float a = t.a * vA;
  if (a < 0.003) discard;
  vec3 col = vCol * t.r;
  float f = 1.0 - exp(-pow(vDist * fogDensity, 2.0));
  col = mix(col, fogColor, f * (1.0 - additive));
  a *= mix(1.0, 1.0 - f, additive);
  gl_FragColor = vec4(col, a);
}`;

/** Scene light on unlit smoke sprites (night, rain): smoke colours are multiplied by `smoke` (default white = unchanged).
 *  Fire sprites (additive) are never dimmed. A cloud with `selfLit` ignores it (e.g. smoke right next to a flare). */
export type SpriteLight = { smoke: THREE.Color };
export const SpriteLightContext = React.createContext<SpriteLight | null>(null);

export type Particle = { p: V3; size: number; rot: number; alpha: number; variant: number; col: THREE.Color };

/** A cloud of soft sprites. `items` is recomputed every frame by the caller (deterministic from time). */
export const SpriteCloud: React.FC<{ items: Particle[]; kind: "smoke" | "fire"; max?: number; selfLit?: boolean }> = ({ items, kind, max = 256, selfLit = false }) => {
  const { scene } = useThree();
  const light = useContext(SpriteLightContext);
  const lk = kind === "smoke" && !selfLit && light ? light.smoke : null;
  const obj = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    g.setAttribute("uv", base.attributes.uv);
    g.setAttribute("iPos", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("iData", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    g.setAttribute("iCol", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: kind === "fire" ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { tex: { value: spriteAtlas(kind) }, fogColor: { value: new THREE.Color("#DAD3C2") }, fogDensity: { value: 0 }, additive: { value: kind === "fire" ? 1 : 0 } },
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.layers.set(LAYER_FX);
    mesh.renderOrder = kind === "fire" ? 8 : 7;
    return mesh;
  }, [kind, max]);
  // fill instance data (sorted back-to-front is not needed for soft smoke at this density)
  const g = obj.geometry as THREE.InstancedBufferGeometry;
  const P = g.attributes.iPos as THREE.InstancedBufferAttribute, D = g.attributes.iData as THREE.InstancedBufferAttribute, C = g.attributes.iCol as THREE.InstancedBufferAttribute;
  const n = Math.min(max, items.length);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    P.setXYZ(i, it.p[0], it.p[1], it.p[2]);
    D.setXYZW(i, it.size, it.rot, it.alpha, it.variant);
    if (lk) C.setXYZ(i, it.col.r * lk.r, it.col.g * lk.g, it.col.b * lk.b);
    else C.setXYZ(i, it.col.r, it.col.g, it.col.b);
  }
  g.instanceCount = n;
  P.needsUpdate = D.needsUpdate = C.needsUpdate = true;
  const fog = scene.fog as THREE.FogExp2 | null;
  const mat = obj.material as THREE.ShaderMaterial;
  if (fog && "density" in fog) {
    mat.uniforms.fogDensity.value = fog.density;
    (mat.uniforms.fogColor.value as THREE.Color).copy(fog.color);
  }
  return <primitive object={obj} />;
};
