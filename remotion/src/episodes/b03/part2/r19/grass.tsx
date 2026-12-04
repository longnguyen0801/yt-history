// Elephant grass (~1.8 m, Fall p. 194: "dense, six-feet high elephant grass"; Nhân Dân: "cỏ tranh rậm rạp"): instanced clumps of
// stems + long arching leaves, placed at random (no nursery rows), in rings of falling density/detail inside the camera's view wedge.
// Wind sway in the vertex shader, driven by the Remotion clock (deterministic). Drawn on LAYER_CHAR (no world ink pass), white
// material: the instance colour carries the hue (INBOX 3/12: setColorAt multiplies the material colour).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { LAYER_CHAR } from "../../../../components/battle3d/Stage";
import { rng } from "../../../../components/battle3d/tex";
import { R19 } from "./terrain";
import { ROAD_HALF, WIND } from "./geo";

export type ClumpKind = "full" | "mid" | "far";
const KIND: Record<ClumpKind, { stems: number; leaves: number; seg: number; w: number }> = {
  full: { stems: 2, leaves: 24, seg: 7, w: 0.028 },
  mid: { stems: 2, leaves: 8, seg: 4, w: 0.034 },
  far: { stems: 1, leaves: 5, seg: 3, w: 0.06 },
};
const C_BASE = new THREE.Color("#3F5A22"), C_MID = new THREE.Color("#748C38"), C_TIP = new THREE.Color("#B3AE5E");

/** one clump: stems + arching leaves as tapered strips; attributes aH (0 root .. 1 top, sway weight) and colour gradient */
const clumpGeo = (kind: ClumpKind, seed: number) => {
  const K = KIND[kind];
  const r = rng(seed);
  const pos: number[] = [], nor: number[] = [], col: number[] = [], hh: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  const strip = (pts: THREE.Vector3[], widths: number[], side: THREE.Vector3[], dry: number) => {
    const base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const u = i / (pts.length - 1);
      const p = pts[i], s = side[i].clone().multiplyScalar(widths[i] / 2);
      // normal: the strip's face normal bent towards +y (soft, no black backs on thin blades)
      const tan = (i < pts.length - 1 ? pts[i + 1].clone().sub(p) : p.clone().sub(pts[i - 1])).normalize();
      const n = new THREE.Vector3().crossVectors(side[i], tan).normalize();
      if (n.y < 0) n.negate();
      n.lerp(new THREE.Vector3(0, 1, 0), 0.55).normalize();
      c.copy(C_BASE).lerp(C_MID, Math.min(1, u * 1.6)).lerp(C_TIP, Math.max(0, u - 0.55) * 2.2 * dry);
      for (const sg of [-1, 1]) {
        pos.push(p.x + s.x * sg, p.y + s.y * sg, p.z + s.z * sg);
        nor.push(n.x, n.y, n.z);
        col.push(c.r, c.g, c.b);
        hh.push(Math.max(0, p.y) / 2.0);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  const stemTops: THREE.Vector3[] = [];
  for (let k = 0; k < K.stems; k++) {
    const h = 1.25 + r() * 0.65;
    const bx = (r() - 0.5) * 0.22, bz = (r() - 0.5) * 0.22;
    const lx = (r() - 0.5) * 0.25, lz = (r() - 0.5) * 0.25; // lean of the top
    const pts: THREE.Vector3[] = [], w: number[] = [], sd: THREE.Vector3[] = [];
    const sideV = new THREE.Vector3(Math.cos(r() * 6.3), 0, Math.sin(r() * 6.3));
    for (let i = 0; i <= K.seg; i++) {
      const u = i / K.seg;
      pts.push(new THREE.Vector3(bx + lx * u * u, h * u, bz + lz * u * u));
      w.push(K.w * 0.4 * (1 - 0.6 * u));
      sd.push(sideV);
    }
    strip(pts, w, sd, 0.6);
    stemTops.push(pts[pts.length - 1]);
  }
  for (let k = 0; k < K.leaves; k++) {
    const a = r() * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const h0 = 0.03 + Math.pow(r(), 1.3) * 1.1;
    const L = 0.9 + r() * 0.8;
    const rise = 0.8 + r() * 0.5; // initial steepness: elephant-grass leaves stand up, then arch over at the tip
    const droop = 0.6 + r() * 0.6;
    const o = new THREE.Vector3((r() - 0.5) * 0.18, h0, (r() - 0.5) * 0.18);
    const pts: THREE.Vector3[] = [], w: number[] = [], sd: THREE.Vector3[] = [];
    const twist = (r() - 0.5) * 1.2;
    for (let i = 0; i <= K.seg; i++) {
      const u = i / K.seg;
      // arc: up and out first, then over and down (a long grass leaf), length ~L
      const out = L * u * (0.3 + 0.4 * u);
      const up = L * (rise * u - droop * 0.75 * u * u);
      pts.push(o.clone().addScaledVector(dir, out).add(new THREE.Vector3(0, up, 0)));
      w.push(K.w * (u < 0.15 ? 0.6 + u * 2.6 : 1.0 - 0.9 * Math.pow((u - 0.15) / 0.85, 1.4)));
      const sv = new THREE.Vector3(-dir.z, 0, dir.x).applyAxisAngle(dir, twist * u);
      sd.push(sv);
    }
    strip(pts, w, sd, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("aH", new THREE.Float32BufferAttribute(hh, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
};

let grassMat: THREE.MeshStandardMaterial | null = null;
const grassTime = { value: 0 };
const getGrassMat = () => {
  if (grassMat) return grassMat;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = grassTime;
    sh.uniforms.uWind = { value: new THREE.Vector2(WIND[0], WIND[2]).normalize() };
    // keep the bent-up blade normals on BOTH faces (three flips back-face normals for DoubleSide: thin blades went black)
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif");
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aH;\nuniform float uTime;\nuniform vec2 uWind;")
      .replace(
        "#include <project_vertex>",
        `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
vec2 o = instanceMatrix[3].xz;
#else
vec2 o = vec2(0.0);
#endif
{
  // gusts travel across the field with the wind (phase from world position), plus a faster flutter per clump
  float w = aH * aH;
  float ph = dot(o, uWind) * 0.09;
  float gust = 0.55 + 0.45 * sin(uTime * 0.9 - ph + sin(o.y * 0.05) * 1.7);
  float flut = sin(uTime * 3.3 + o.x * 1.7 + o.y * 2.3 + aH * 2.0);
  vec2 perp = vec2(-uWind.y, uWind.x);
  mvPosition.xz += uWind * w * (0.09 + 0.13 * gust) + perp * w * 0.035 * flut;
  mvPosition.y -= w * 0.03 * gust;
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  grassMat = m;
  return m;
};

export type Ring = { r0: number; r1: number; density: number; kind: ClumpKind; scale?: number };
export type GrassProps = {
  r: R19;
  /** camera ground position and the point it looks at (x,z): grass is placed inside this view wedge */
  cam: [number, number];
  look: [number, number];
  half: number; // half angle of the wedge (rad), include margin
  rings: Ring[];
  seed?: number;
  /** no grass here (figures lying in it, the camera position) */
  exclude?: (x: number, z: number) => boolean;
  /** height multiplier at x,z (shorter grass on the worn verge) */
  heightK?: (x: number, z: number) => number;
  shadows?: boolean;
};
/** variants per kind: different random clumps, so neighbours are never identical */
const VARIANTS = 4;
export const GrassOff = React.createContext(false);
export const Grass: React.FC<GrassProps> = ({ r, cam, look, half, rings, seed = 1, exclude, heightK, shadows = true }) => {
  const off = React.useContext(GrassOff);
  const { road, ground } = r;
  const mat = getGrassMat();
  const meshes = useMemo(() => {
    const rr = rng(seed * 31 + 7);
    const a0 = Math.atan2(look[1] - cam[1], look[0] - cam[0]);
    const out: THREE.InstancedMesh[] = [];
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (const ring of rings) {
      const area = half * (ring.r1 * ring.r1 - ring.r0 * ring.r0);
      const n = Math.round(area * ring.density);
      const per: THREE.Matrix4[][] = Array.from({ length: VARIANTS }, () => []);
      const cols: THREE.Color[][] = Array.from({ length: VARIANTS }, () => []);
      for (let i = 0; i < n; i++) {
        // uniform in the annulus wedge
        const rad = Math.sqrt(ring.r0 * ring.r0 + rr() * (ring.r1 * ring.r1 - ring.r0 * ring.r0));
        const ang = a0 + (rr() * 2 - 1) * half;
        const x = cam[0] + Math.cos(ang) * rad, z = cam[1] + Math.sin(ang) * rad;
        const v = Math.floor(rr() * VARIANTS), rot = rr() * Math.PI * 2, sc0 = 0.82 + rr() * 0.4, tone = rr(), dry = rr();
        if (exclude && exclude(x, z)) continue;
        const nr = road.near(x, z);
        if (nr.d < ROAD_HALF + 0.9) continue;
        // the worn verge: sparse and short; full height from ~3.5 m beyond the running surface
        let k = nr.d < ROAD_HALF + 4.5 ? 0.25 + 0.75 * ((nr.d - ROAD_HALF - 0.9) / 3.6) : 1;
        if (nr.d < ROAD_HALF + 2.5 && rr() < 0.5) continue;
        if (heightK) k *= heightK(x, z);
        if (k < 0.08) continue;
        const sc = sc0 * (ring.scale ?? 1);
        o.position.set(x, ground(x, z) - 0.08, z);
        o.rotation.set(0, rot, 0);
        // short grass = smaller clumps, not squashed ones (squashed leaves lie flat as long bright lines)
        const kw = 0.35 + 0.65 * k;
        o.scale.set(sc * kw, sc * k, sc * kw);
        o.updateMatrix();
        per[v].push(o.matrix.clone());
        // colour: fresh green to straw, per clump (June, early rains: mostly green, some dry clumps)
        col.setRGB(1, 1, 1).multiplyScalar(0.86 + tone * 0.26);
        if (dry > 0.82) col.multiply(new THREE.Color("#E8DCB0"));
        cols[v].push(col.clone());
      }
      for (let v = 0; v < VARIANTS; v++) {
        if (!per[v].length) continue;
        const im = new THREE.InstancedMesh(clumpGeo(ring.kind, seed * 10 + v + (ring.kind === "full" ? 0 : ring.kind === "mid" ? 100 : 200)), mat, per[v].length);
        per[v].forEach((m, i) => {
          im.setMatrixAt(i, m);
          im.setColorAt(i, cols[v][i]);
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = shadows && ring.kind !== "far";
        im.receiveShadow = true;
        im.frustumCulled = false;
        im.layers.set(LAYER_CHAR);
        out.push(im);
      }
    }
    return out;
  }, [road, ground, cam[0], cam[1], look[0], look[1], half, rings, seed, exclude, heightK, mat, shadows]); // eslint-disable-line react-hooks/exhaustive-deps
  if (off) return null;
  return (
    <group>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <GrassClock />
    </group>
  );
};
/** the event clock in seconds for the sway (set by the shot through GrassTime) */
export const GrassTimeContext = React.createContext(0);
const GrassClock: React.FC = () => {
  const t = React.useContext(GrassTimeContext);
  useFrame(() => {
    grassTime.value = t;
  }, -3);
  return null;
};
