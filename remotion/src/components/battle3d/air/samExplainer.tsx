// SA-2 explainer helpers (b02 part 2, script-p2 rows 14–17): radar beams, schematic guidance geometry, 2D overlays projected
// from the 3D camera. Everything here is a SIMPLIFIED DIAGRAM (time and distances compressed); shots using it carry the label.
// Colours: brand palette; red is used for ONE thing only (the target-cell marker) or not at all.
import React, { useMemo } from "react";
import * as THREE from "three";
import { CamKeys, camPose, LAYER_FX, V3 } from "../Stage";
import { TrailRibbon, TrailPt, GlowItem, GlowPoints } from "./sam";
import { fonts, palette } from "../../brand/theme";

export const EXPLAIN = {
  beam: "#CFE6F5",
  line: palette.paper,
  missile: "#FFE9C4",
  text: palette.paper,
  red: palette.red,
};

// ---------------------------------------------------------------------------------------------
// Projection of world points to the 1920×1080 frame, with the same camera the Stage uses (no shake)

export const makeProjector = (cam: CamKeys, frame: number, dur: number, fps: number, w = 1920, h = 1080, near = 0.5, far = 60000) => {
  const p = camPose(cam, frame, dur, fps);
  const c = new THREE.PerspectiveCamera(p.fov, w / h, near, far);
  c.position.copy(p.pos);
  c.lookAt(p.look);
  c.updateMatrixWorld(true);
  c.updateProjectionMatrix();
  return (v: V3 | THREE.Vector3): [number, number, boolean] => {
    const q = (v instanceof THREE.Vector3 ? v.clone() : new THREE.Vector3(...v)).project(c);
    return [(q.x * 0.5 + 0.5) * w, (1 - (q.y * 0.5 + 0.5)) * h, q.z < 1 && q.z > -1];
  };
};

// ---------------------------------------------------------------------------------------------
// Fan-shaped radar beams: translucent, soft at the edges, fading with range (never a hard "laser" line: R6)

const fanVert = /* glsl */ `varying vec2 vQ; attribute vec2 q; void main(){ vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fanFrag = /* glsl */ `
uniform vec3 uCol; uniform float uK;
varying vec2 vQ; // x: -1..1 across the fan, y: 0..1 along the range
void main(){
  float across = 1.0 - smoothstep(0.6, 1.0, abs(vQ.x));
  float along = smoothstep(0.0, 0.04, vQ.y) * pow(1.0 - vQ.y, 0.9);
  float core = exp(-pow(vQ.x / 0.3, 2.0)) * 0.25;
  // faint radial ripples suggest the scan without hard lines
  float rip = 0.85 + 0.15 * sin(vQ.y * 60.0);
  float a = (across * 0.6 + core) * along * rip * uK;
  gl_FragColor = vec4(uCol * a, a);
}`;
/** A flat fan from `apex` toward `dir`: `span` (rad) wide in its own plane, `range` metres long. `vertical` puts the fan
 *  in the vertical plane (scanning in elevation) instead of the horizontal one (scanning in azimuth). */
export const RadarFan: React.FC<{ apex: V3; dir: THREE.Vector3; span: number; range: number; vertical?: boolean; k?: number; color?: string }> = ({
  apex,
  dir,
  span,
  range,
  vertical = false,
  k = 1,
  color = EXPLAIN.beam,
}) => {
  const geo = useMemo(() => {
    const N = 40;
    const pos: number[] = [], q: number[] = [], idx: number[] = [];
    const R = 8; // radial rows
    for (let j = 0; j <= R; j++) {
      const r = (j / R) * range;
      for (let i = 0; i <= N; i++) {
        const a = (i / N - 0.5) * span;
        if (vertical) pos.push(0, Math.sin(a) * r, Math.cos(a) * r);
        else pos.push(Math.sin(a) * r, 0, Math.cos(a) * r);
        q.push((i / N) * 2 - 1, j / R);
      }
    }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("q", new THREE.Float32BufferAttribute(q, 2));
    g.setIndex(idx);
    return g;
  }, [span, range, vertical]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: fanVert,
        fragmentShader: fanFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uCol: { value: new THREE.Color(color) }, uK: { value: 1 } },
      }),
    [color],
  );
  mat.uniforms.uK.value = k;
  // orient +Z to dir, keep the fan's plane level (horizontal) or upright (vertical)
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
  const quat = new THREE.Quaternion().setFromRotationMatrix(m);
  return <mesh geometry={geo} material={mat} position={apex} quaternion={quat} layers={LAYER_FX} renderOrder={5} frustumCulled={false} />;
};

// ---------------------------------------------------------------------------------------------
// Guidance geometry (schematic): radar R, target path T(st), missile range rm(st); st = simulated seconds

export type GuidanceOpts = { radar: V3; target: (st: number) => THREE.Vector3; accel?: number; boost?: number; stop?: number };
/** Missile range from the radar (boost, then sustainer): simplified. */
export const missileRange = (st: number, o: GuidanceOpts) => {
  const a = o.accel ?? 60, b = o.boost ?? 4;
  if (st <= b) return 0.5 * a * st * st;
  const u = st - b;
  return 0.5 * a * b * b + a * b * u + 15 * u * u;
};
/** Time when the missile's range reaches the target's range (the intercept). */
export const interceptTime = (o: GuidanceOpts) => {
  const R = new THREE.Vector3(...o.radar);
  for (let st = 0; st < 60; st += 0.02) if (missileRange(st, o) >= o.target(st).distanceTo(R)) return st;
  return 60;
};
/** Missile position: "three" keeps it on the radar→target line; "half" leads the target by half the angle it will still turn. */
export const guidedPos = (st: number, o: GuidanceOpts, method: "three" | "half", ti: number) => {
  const R = new THREE.Vector3(...o.radar);
  const rm = missileRange(Math.min(st, ti), o);
  const dT = o.target(Math.min(st, ti)).sub(R).normalize();
  if (method === "three") return R.clone().addScaledVector(dT, rm);
  const dI = o.target(ti).sub(R).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(dT, dI);
  const half = new THREE.Quaternion().slerp(q, 0.5);
  return R.clone().addScaledVector(dT.clone().applyQuaternion(half), rm);
};

/** A missile on any path (st → position): warm-white flame glow and a soft widening smoke trail. `st` = now. */
export const PathMissile: React.FC<{ path: (st: number) => THREE.Vector3; st: number; st0?: number; smoke?: string; scale?: number }> = ({ path, st, st0 = 0, smoke = "#7A8496", scale = 1 }) => {
  if (st <= st0) return null;
  const pts: TrailPt[] = [];
  const amb = new THREE.Color(smoke), warm = new THREE.Color("#FFD9A0");
  let along = 0;
  let last: THREE.Vector3 | null = null;
  const step = 0.04;
  for (let te = st0 + 0.05; te <= st + 1e-6; te += step) {
    const p = path(te);
    const tg = path(te + 0.02).sub(path(te - 0.02));
    if (tg.lengthSq() < 1e-8) continue;
    tg.normalize();
    if (last) along += p.distanceTo(last);
    last = p;
    const age = st - te;
    pts.push({ p, t: tg, w: scale * (6 + 10 * (1 - Math.exp(-age / 1.5)) + age * 2), a: 0.75 * Math.exp(-age / 30) * Math.min(1, age * 6), c: amb.clone().add(warm.clone().multiplyScalar(Math.exp(-age * 2.5) * 1.8)), along });
  }
  const head = path(st);
  const glows: GlowItem[] = [
    { p: head, size: 18 * scale, col: new THREE.Color(EXPLAIN.missile).multiplyScalar(5) },
    { p: head, size: 60 * scale, col: new THREE.Color("#FFD9A0").multiplyScalar(0.9) },
  ];
  return (
    <group>
      <TrailRibbon pts={pts} max={2000} ceil={1e9} />
      <GlowPoints items={glows} max={2} minPx={7} />
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// 2D overlay pieces (SVG in the 1920×1080 frame)

const txtStyle = (size: number, color: string = EXPLAIN.text, weight = 600): React.CSSProperties => ({
  fontFamily: fonts.body,
  fontSize: size,
  fontWeight: weight,
  fill: color,
  paintOrder: "stroke",
  stroke: "rgba(8,12,20,0.75)",
  strokeWidth: size * 0.16,
  letterSpacing: 0.4,
});

/** Title label (top-left) and the small "Simplified diagram" / scale note (bottom-right). */
export const ExplainLabels: React.FC<{ title: string; note?: string; opacity?: number }> = ({ title, note, opacity = 1 }) => (
  <g opacity={opacity}>
    <text x={96} y={118} style={txtStyle(40)}>
      {title}
    </text>
    {note ? (
      <text x={1824} y={1010} textAnchor="end" style={txtStyle(24, "rgba(242,232,213,0.85)", 400)}>
        {note}
      </text>
    ) : null}
  </g>
);

export const SmallTag: React.FC<{ at: [number, number]; text: string; dx?: number; dy?: number; opacity?: number; anchor?: "start" | "end" | "middle" }> = ({ at, text, dx = 18, dy = -14, opacity = 1, anchor = "start" }) => (
  <text x={at[0] + dx} y={at[1] + dy} textAnchor={anchor} style={txtStyle(24, "rgba(242,232,213,0.92)", 400)} opacity={opacity}>
    {text}
  </text>
);

export const polyline = (pts: [number, number, boolean][]) => pts.filter((p) => p[2]).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

/** Moonlit night sky for explainer shots (R3: readable, median luma ~80): a smooth slate gradient, lighter toward the
 *  horizon, dithered with fine noise so 8-bit output shows no bands. No cloud shapes (they banded). Use as Look.sky. */
let exSky: THREE.Texture | null = null;
export const explainSkyTex = () => {
  if (exSky) return exSky;
  const W = 1024, H = 1024, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const img = g.createImageData(W, H);
  const stops: [number, [number, number, number]][] = [
    [0, [14, 22, 36]],
    [0.3, [26, 38, 58]],
    [0.47, [52, 66, 88]],
    [0.5, [62, 74, 94]],
    [0.53, [30, 36, 46]],
    [1, [16, 20, 26]],
  ];
  const col = (v: number) => {
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, ca] = stops[i], [b, cb] = stops[i + 1];
      if (v <= b) {
        const u = (v - a) / (b - a), s = u * u * (3 - 2 * u);
        return ca.map((x, k) => x + (cb[k] - x) * s);
      }
    }
    return stops[stops.length - 1][1];
  };
  let sd = 91;
  const r = () => ((sd = (Math.imul(sd, 1103515245) + 12345) >>> 0) / 4294967296);
  for (let y = 0; y < H; y++) {
    const base = col(y / (H - 1));
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const d = (r() + r() - 1) * 1.6; // triangular dither, ±1.6 levels
      img.data[i] = Math.max(0, Math.min(255, base[0] + d));
      img.data[i + 1] = Math.max(0, Math.min(255, base[1] + d));
      img.data[i + 2] = Math.max(0, Math.min(255, base[2] + d));
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  exSky = t;
  return t;
};
