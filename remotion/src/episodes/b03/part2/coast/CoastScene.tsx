// b03 Part 2 · CoastLine: one real-terrain coast shot (Copernicus DEM crop + sea + sky + a red line ribbon on a parallel).
// Shots are configured in ../shotsCoast.tsx. No people, no vehicles. The line is the frame's ONE red element (R4).
// Rules followed (SKILL "Lessons from Parts 1/3/4"): full-resolution DEM grid (segs explicit = the DEM's own 30 m grid),
// far crop edges flattened + haze (no cut wall), sea plane at y = 0 ≥ 40 m over the sea floor, land ≥ 1.2 m over the water,
// near plane 100 m (camera ≥ 800 m above ground), fog colour == dome horizon colour, own dome radius 0.6 × far,
// world-space detail faded by fwidth (no camo blobs, no tiling), camera height checked against the terrain along its path.
import React, { useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Stage, Look, CamKeys, V3, LAYER_FX, camPose } from "../../../../components/battle3d/Stage";
import { useDem } from "../../../../components/battle3d/dem";
import { fbm, smooth } from "../../../../components/battle3d/tex";
import { fonts } from "../../../../components/brand/theme";
import { coastField, CoastField } from "./field";
import { landMaterial, seaMaterial, setSea, skyMaterial, ribbonMaterial, ribbonGeometry, SeaOpts } from "./materials";

export type LonLatAlt = [number, number, number];
export type CoastShotCfg = {
  key: string;
  dem: string;
  /** the crop's bbox (lonW, latS, lonE, latN), same as the DEM json: camera keys are computed before the DEM loads */
  bbox: [number, number, number, number];
  /** sun azimuth (deg from north, clockwise) and altitude (deg) */
  sun: { az: number; alt: number; color: string; intensity: number };
  hemi: { sky: string; ground: string; intensity: number };
  sky: { hor: string; zen: string; glow: string; glowK: number };
  fogDensity: number;
  exposure: number;
  saturation?: number;
  sea: Omit<SeaOpts, "tSD" | "size" | "sunDir" | "hor" | "zen" | "coastP" | "coastN" | "sunCol"> & {
    /** coast continuation outside the crop: a point (lon,lat) and the seaward direction (deg from north) */
    coastAt: [number, number];
    seaward: number;
  };
  /** the parallel drawn as a red ribbon from `lonWest` (inland) to the shoreline */
  line: { lat: number; lonWest: number; widthPx?: number };
  lineLabel: { text: string; lon: number; dy?: number; dx?: number };
  pins: { text: string; lon: number; lat: number; dx?: number; dy?: number; align?: "left" | "right" | "center" }[];
  cam: { from: LonLatAlt; to: LonLatAlt; lookFrom: LonLatAlt; lookTo: LonLatAlt; fov: number; fovTo?: number };
  /** optional river-bed classification (wide sandy beds lower than their surroundings) */
  bed?: { box: [number, number, number, number]; drop: number; maxE: number };
};

const sunVec = (az: number, alt: number) => {
  const a = THREE.MathUtils.degToRad(az), b = THREE.MathUtils.degToRad(alt);
  return new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b));
};

const NEAR = 100, FAR = 260000;

const C = {
  paddy: ["#6F8A47", "#83964F", "#62803F", "#A09C5E", "#7C8452"].map((h) => new THREE.Color(h)),
  forest: new THREE.Color("#3F5935"),
  forest2: new THREE.Color("#4E6A3C"),
  scrub: new THREE.Color("#78824F"),
  grass: new THREE.Color("#8E8E5E"),
  sand: new THREE.Color("#CFC6AA"),
  high: new THREE.Color("#455A40"),
};

/** DEM mesh on the DEM's own grid, class colours + aK = (field, sand, rock, bed). */
const useLandGeometry = (f: CoastField, cfg: CoastShotCfg) =>
  useMemo(() => {
    const { dem, w, h, hg, sd, dSea } = f;
    const g = new THREE.PlaneGeometry(dem.sizeX, dem.sizeZ, w - 1, h - 1);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hg[i]);
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const data = dem.data;
    const at = (i: number, j: number) => data[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
    const R = Math.round(450 / f.cellX);
    const ring = Array.from({ length: 10 }).map((_, k) => [Math.round(Math.cos((k / 10) * Math.PI * 2) * R), Math.round(Math.sin((k / 10) * Math.PI * 2) * R)]);
    // local mean elevation (r ≈ 450 m) for the river-bed test
    let mean: Float32Array | null = null;
    if (cfg.bed) {
      const I = new Float64Array((w + 1) * (h + 1));
      for (let j = 0; j < h; j++) {
        let row = 0;
        for (let i = 0; i < w; i++) {
          row += Math.max(0, data[j * w + i]);
          I[(j + 1) * (w + 1) + i + 1] = I[j * (w + 1) + i + 1] + row;
        }
      }
      mean = new Float32Array(w * h);
      const r = Math.round(450 / f.cellX);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const i0 = Math.max(0, i - r), i1 = Math.min(w, i + r + 1), j0 = Math.max(0, j - r), j1 = Math.min(h, j + r + 1);
          mean[j * w + i] = (I[j1 * (w + 1) + i1] - I[j0 * (w + 1) + i1] - I[j1 * (w + 1) + i0] + I[j0 * (w + 1) + i0]) / ((i1 - i0) * (j1 - j0));
        }
    }
    const bedBox = cfg.bed ? (() => {
      const [a, b] = dem.toLocal(cfg.bed.box[0], cfg.bed.box[3]);
      const [c, d] = dem.toLocal(cfg.bed.box[2], cfg.bed.box[1]);
      return [a, b, c, d];
    })() : null;
    const col = new Float32Array(p.count * 3), kind = new Float32Array(p.count * 4);
    const c = new THREE.Color(), veg = new THREE.Color();
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        const x = p.getX(k), z = p.getZ(k), e = data[k];
        let lo = e;
        for (const [di, dj] of ring) lo = Math.min(lo, at(i + di, j + dj));
        const relief = e - lo;
        const slope = 1 - nrm.getY(k);
        const field = 1 - smooth(5, 24, relief + slope * 110);
        // fields: smooth low-frequency mosaic of young rice, a few ripening and fallow areas (late June, summer-autumn crop)
        const a = fbm(x * 0.0016, z * 0.0016, 5, 3), b = fbm(x * 0.0007 + 3, z * 0.0007, 9, 2);
        c.copy(C.paddy[0]).lerp(C.paddy[1], smooth(0.45, 0.65, a)).lerp(C.paddy[2], smooth(0.55, 0.7, b) * 0.7).lerp(C.paddy[3], smooth(0.62, 0.74, a * 0.6 + b * 0.4) * 0.6);
        c.lerp(C.paddy[4], smooth(0.6, 0.72, fbm(x * 0.0011, z * 0.0011, 41, 2)) * 0.5);
        veg.copy(C.forest).lerp(C.forest2, fbm(x * 0.003, z * 0.003, 13, 3)).lerp(C.scrub, smooth(0.5, 0.72, fbm(x * 0.0014, z * 0.0014, 17, 3)) * 0.75);
        veg.lerp(C.grass, smooth(0.6, 0.75, fbm(x * 0.001, z * 0.001, 19, 2)) * (1 - smooth(200, 500, e)) * 0.6);
        veg.lerp(C.high, smooth(500, 900, e) * 0.5);
        c.lerp(veg, 1 - field);
        // coastal sand belt: beach + low dunes (with casuarina / scrub patches in the shader), width varies 0.5–2.4 km
        const bw = 250 + 1000 * fbm(x * 0.00035 + 11, z * 0.00035, 23, 3);
        const sand = sd[k] < 0 ? (1 - smooth(bw * 0.55, bw, dSea[k])) * (1 - smooth(22, 40, e)) : 0;
        c.lerp(C.sand, sand);
        let bed = 0;
        if (mean && bedBox && x > bedBox[0] && x < bedBox[2] && z > bedBox[1] && z < bedBox[3] && e < cfg.bed!.maxE && sd[k] < 0) bed = smooth(cfg.bed!.drop * 0.6, cfg.bed!.drop, mean[k] - e);
        c.multiplyScalar(0.92 + fbm(x * 0.01, z * 0.01, 37, 2) * 0.16);
        col[k * 3] = c.r;
        col[k * 3 + 1] = c.g;
        col[k * 3 + 2] = c.b;
        kind[k * 4] = field * (1 - sand);
        kind[k * 4 + 1] = sand;
        kind[k * 4 + 2] = smooth(15, 40, e);
        kind[k * 4 + 3] = bed;
      }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aK", new THREE.BufferAttribute(kind, 4));
    return g;
  }, [f, cfg]);

const Land: React.FC<{ f: CoastField; cfg: CoastShotCfg }> = ({ f, cfg }) => {
  const geo = useLandGeometry(f, cfg);
  const mat = useMemo(() => landMaterial({ tSD: f.tex, size: [f.dem.sizeX, f.dem.sizeZ] }), [f]);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow />;
};

const Sea: React.FC<{ f: CoastField; cfg: CoastShotCfg; sun: THREE.Vector3 }> = ({ f, cfg, sun }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mat = useMemo(() => {
    const m = seaMaterial({} as SeaOpts);
    const [cx, cz] = f.dem.toLocal(cfg.sea.coastAt[0], cfg.sea.coastAt[1]);
    const s = THREE.MathUtils.degToRad(cfg.sea.seaward);
    setSea(m, {
      ...cfg.sea,
      tSD: f.tex,
      size: [f.dem.sizeX, f.dem.sizeZ],
      sunDir: sun,
      sunCol: cfg.sun.color,
      hor: cfg.sky.hor,
      zen: cfg.sky.zen,
      coastP: [cx, cz],
      coastN: [Math.sin(s), -Math.cos(s)],
    });
    return m;
  }, [f, cfg, sun]);
  mat.uniforms.time.value = frame / fps;
  return (
    <mesh material={mat} rotation-x={-Math.PI / 2} position={[0, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[1200000, 1200000, 1, 1]} />
    </mesh>
  );
};

const SkyDome: React.FC<{ cfg: CoastShotCfg; sun: THREE.Vector3 }> = ({ cfg, sun }) => {
  const ref = React.useRef<THREE.Mesh>(null);
  const mat = useMemo(() => skyMaterial(cfg.sky.hor, cfg.sky.zen, sun, cfg.sky.glow, cfg.sky.glowK), [cfg, sun]);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
  }, 0);
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false} layers={LAYER_FX}>
      <sphereGeometry args={[FAR * 0.6, 128, 64]} />
    </mesh>
  );
};

/** World points of the line: along the parallel from lonWest to the shoreline, draped (max of the terrain around each
 *  sample + lift), every 12 m. */
export const linePoints = (f: CoastField, cfg: CoastShotCfg) => {
  const [x0, z] = f.dem.toLocal(cfg.line.lonWest, cfg.line.lat);
  const xs = f.shoreX(z, x0, f.dem.sizeX / 2 - 50);
  const pts: THREE.Vector3[] = [];
  const step = 12;
  for (let x = x0; x <= xs + 1e-6; x += step) {
    let y = -1e9;
    for (const [dx, dz] of [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]]) y = Math.max(y, f.H(x + dx, z + dz));
    pts.push(new THREE.Vector3(x, Math.max(y, 0.5) + 7, z));
  }
  const yEnd = Math.max(f.H(xs, z), 0.5) + 7;
  pts.push(new THREE.Vector3(xs, yEnd, z));
  return pts;
};

const Line: React.FC<{ f: CoastField; cfg: CoastShotCfg }> = ({ f, cfg }) => {
  const geo = useMemo(() => ribbonGeometry(linePoints(f, cfg)), [f, cfg]);
  const mat = useMemo(() => ribbonMaterial("#C8302A", cfg.line.widthPx ?? 5, 2.5), [cfg]);
  return <mesh geometry={geo} material={mat} renderOrder={5} frustumCulled={false} layers={LAYER_FX} />;
};

const ReadySignal: React.FC<{ handle: number }> = ({ handle }) => {
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    invalidate();
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        continueRender(handle);
      }
    };
    const a = requestAnimationFrame(() => {
      invalidate();
      requestAnimationFrame(finish);
    });
    return () => {
      cancelAnimationFrame(a);
      finish();
    };
  }, [handle, invalidate]);
  return null;
};

const camKeys = (toLocal: (lon: number, lat: number) => [number, number], c: CoastShotCfg["cam"], dur: number): CamKeys => {
  const P = (q: LonLatAlt): V3 => {
    const [x, z] = toLocal(q[0], q[1]);
    return [x, q[2], z];
  };
  return { from: P(c.from), to: P(c.to), lookFrom: P(c.lookFrom), lookTo: P(c.lookTo), fov: c.fov, fovTo: c.fovTo ?? c.fov, ease: "linear", sway: 0, glide: dur };
};

/** min clearance (m) of the camera over the rendered terrain along its glide */
export const camClearance = (f: CoastField, k: CamKeys) => {
  let m = Infinity;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = k.from[0] + (k.to[0] - k.from[0]) * t, y = k.from[1] + (k.to[1] - k.from[1]) * t, z = k.from[2] + (k.to[2] - k.from[2]) * t;
    m = Math.min(m, y - Math.max(0, f.H(x, z)));
  }
  return m;
};

// ---------------------------------------------------------------------------------------------------------------------
// 2D labels projected from the 3D camera
const TXT: React.CSSProperties = {
  position: "absolute",
  fontFamily: fonts.body,
  color: "rgba(242,232,213,0.97)",
  textShadow: "0 1px 3px rgba(0,0,0,0.9), 0 0 14px rgba(0,0,0,0.55)",
  whiteSpace: "nowrap",
};

const Labels: React.FC<{ f: CoastField; cfg: CoastShotCfg; cam: CamKeys; dur: number }> = ({ f, cfg, cam, dur }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const pc = useMemo(() => new THREE.PerspectiveCamera(50, width / height, NEAR, FAR), [width, height]);
  const pose = camPose(cam, frame, dur, fps);
  pc.fov = pose.fov;
  pc.position.copy(pose.pos);
  pc.lookAt(pose.look);
  pc.updateProjectionMatrix();
  pc.updateMatrixWorld(true);
  const proj = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z).project(pc);
    return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, ok: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 };
  };
  const k = interpolate(frame, [12, 22, dur - 14, dur - 5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const [lx, lz] = f.dem.toLocal(cfg.lineLabel.lon, cfg.line.lat);
  const lp = proj(lx, Math.max(0.5, f.H(lx, lz)) + 7, lz);
  return (
    <AbsoluteFill style={{ opacity: k, pointerEvents: "none" }}>
      {lp.ok ? (
        <div style={{ ...TXT, left: lp.x + (cfg.lineLabel.dx ?? 0), top: lp.y - (cfg.lineLabel.dy ?? 46), transform: "translateX(-50%)", fontSize: 38, fontWeight: 600, letterSpacing: 1 }}>{cfg.lineLabel.text}</div>
      ) : null}
      {cfg.pins.map((pin) => {
        const [x, z] = f.dem.toLocal(pin.lon, pin.lat);
        const q = proj(x, Math.max(0.5, f.H(x, z)) + 3, z);
        if (!q.ok) return null;
        const dy = pin.dy ?? 54, dx = pin.dx ?? 0;
        const tx = pin.align === "right" ? "translateX(-100%)" : pin.align === "left" ? "none" : "translateX(-50%)";
        return (
          <React.Fragment key={pin.text}>
            <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={width} height={height}>
              <line x1={q.x} y1={q.y - 6} x2={q.x + dx} y2={q.y - dy + 6} stroke="rgba(242,232,213,0.85)" strokeWidth={1.6} />
              <circle cx={q.x} cy={q.y} r={6} fill="rgba(242,232,213,0.95)" stroke="rgba(30,27,24,0.9)" strokeWidth={2} />
            </svg>
            <div style={{ ...TXT, left: q.x + dx, top: q.y - dy - 34, transform: tx, fontSize: 32, fontWeight: 600, background: "rgba(14,12,10,0.55)", padding: "2px 10px", borderRadius: 3 }}>{pin.text}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

const Tag: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, 14, 100, 118], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return k <= 0 ? null : (
    <div style={{ position: "absolute", right: 40, bottom: 30, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      {text}
    </div>
  );
};

/** Everything that needs the DEM lives INSIDE the canvas (suspends in the r3f tree, not in the Remotion tree); the field is
 *  handed back up for the 2D labels. */
const World: React.FC<{ cfg: CoastShotCfg; cam: CamKeys; sun: THREE.Vector3; onField: (f: CoastField) => void; handle: number }> = ({ cfg, cam, sun, onField, handle }) => {
  const dem = useDem(cfg.dem, 512);
  const f = useMemo(() => coastField(cfg.key, dem), [cfg, dem]);
  useLayoutEffect(() => {
    const clear = camClearance(f, cam);
    if (clear < 300) console.warn(`[coast ${cfg.key}] camera clearance only ${clear.toFixed(0)} m`);
    onField(f);
  }, [f, cam, cfg, onField]);
  return (
    <>
      <Sea f={f} cfg={cfg} sun={sun} />
      <Land f={f} cfg={cfg} />
      <Line f={f} cfg={cfg} />
      <ReadySignal handle={handle} />
    </>
  );
};

/** lon/lat → local metres for a crop bbox (same maths as useDem.toLocal) */
const toLocalFor = (bbox: [number, number, number, number]) => {
  const [lonW, latS, lonE, latN] = bbox;
  const latC = (latS + latN) / 2, lonC = (lonW + lonE) / 2;
  const mLon = 111320 * Math.cos((latC * Math.PI) / 180), mLat = 110574;
  return (lon: number, lat: number): [number, number] => [(lon - lonC) * mLon, -(lat - latC) * mLat];
};

export const CoastScene: React.FC<{ cfg: CoastShotCfg; dur: number }> = ({ cfg, dur }) => {
  const [handle] = useState(() => delayRender(`coast ${cfg.key}: DEM and first frame`, { timeoutInMilliseconds: 180000 }));
  const [f, setF] = useState<CoastField | null>(null);
  const sun = useMemo(() => sunVec(cfg.sun.az, cfg.sun.alt), [cfg]);
  const cam = useMemo(() => camKeys(toLocalFor(cfg.bbox), cfg.cam, dur), [cfg, dur]);
  const shadowS = useMemo(() => {
    const L = toLocalFor(cfg.bbox);
    const [x0, z0] = L(cfg.bbox[0], cfg.bbox[3]);
    return Math.max(Math.abs(x0), Math.abs(z0)) * 1.2;
  }, [cfg]);
  const look: Look = useMemo(
    () => ({
      bg: cfg.sky.hor,
      fog: cfg.sky.hor,
      fogDensity: cfg.fogDensity,
      near: NEAR,
      far: FAR,
      sun: { pos: sun.clone().multiplyScalar(70000).toArray() as V3, color: cfg.sun.color, intensity: cfg.sun.intensity, shadow: shadowS },
      hemi: cfg.hemi,
      ambient: 0.04,
      exposure: cfg.exposure,
      focus: 1e5,
      aperture: 0,
      ink: 0,
      ao: 0,
      vignette: 0.28,
      saturation: cfg.saturation ?? 0.95,
      cool: "#30425A",
      warm: "#F4E6CC",
      bloom: 0.12,
      bloomThreshold: 1.6,
      godRays: 0,
    }),
    [cfg, sun, shadowS],
  );
  return (
    <AbsoluteFill style={{ background: cfg.sky.hor }}>
      <Stage look={look} cam={cam} dur={dur}>
        <SkyDome cfg={cfg} sun={sun} />
        <World cfg={cfg} cam={cam} sun={sun} onField={setF} handle={handle} />
      </Stage>
      {f ? <Labels f={f} cfg={cfg} cam={cam} dur={dur} /> : null}
      <Tag text="3D terrain (Copernicus DEM) · line schematic · not to scale" />
    </AbsoluteFill>
  );
};
