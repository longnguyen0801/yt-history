// Real terrain from a DEM crop (Copernicus GLO-30, see episodes/b01-dien-bien-phu/assets.csv).
// World units are metres; the crop centre is the origin; north = -z, east = +x. Heights are relative to `base`
// (valley floor elevation) and can be exaggerated with `vScale`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useBin, useJson, useSplatMaterial, TexSet, useGltf } from "./assets";
import { useQuality } from "./quality";
import { fbm, rng, smooth } from "./tex";

export type DemInfo = {
  width: number;
  height: number;
  minElev: number;
  maxElev: number;
  bbox: [number, number, number, number]; // lonW, latS, lonE, latN
  bin512?: { file: string; width: number; height: number };
  bin256?: { file: string; width: number; height: number };
};

export type Dem = {
  info: DemInfo;
  w: number;
  h: number;
  data: Float32Array;
  sizeX: number; // metres
  sizeZ: number;
  /** elevation (m above sea) at local x,z (metres) */
  elev: (x: number, z: number) => number;
  /** lon/lat -> local x,z */
  toLocal: (lon: number, lat: number) => [number, number];
};

export const useDem = (infoFile: string, prefer: 512 | 256): Dem => {
  const info = useJson<DemInfo>(infoFile);
  const pick = (prefer === 512 ? info.bin512 ?? info.bin256 : info.bin256 ?? info.bin512)!;
  const dir = infoFile.slice(0, infoFile.lastIndexOf("/") + 1);
  const data = useBin(pick.file.includes("/") ? pick.file : dir + pick.file);
  return useMemo(() => {
    const [lonW, latS, lonE, latN] = info.bbox;
    const latC = (latS + latN) / 2, lonC = (lonW + lonE) / 2;
    const mLon = 111320 * Math.cos((latC * Math.PI) / 180), mLat = 110574;
    const sizeX = (lonE - lonW) * mLon, sizeZ = (latN - latS) * mLat;
    const w = pick.width, h = pick.height;
    const at = (i: number, j: number) => data[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
    const elev = (x: number, z: number) => {
      const u = (x / sizeX + 0.5) * (w - 1), v = (z / sizeZ + 0.5) * (h - 1);
      const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
    };
    const toLocal = (lon: number, lat: number): [number, number] => [(lon - lonC) * mLon, -(lat - latC) * mLat];
    return { info, w, h, data, sizeX, sizeZ, elev, toLocal };
  }, [info, data, pick.width, pick.height]);
};

export type TerrainProps = {
  dem: Dem;
  base: number; // elevation mapped to y = 0
  vScale?: number;
  segs?: number;
  /** 0..1 cleared ground (bases, roads) at local x,z: becomes dirt */
  cleared?: (x: number, z: number) => number;
  /** paddy / field tint below this elevation */
  floorElev?: number;
  tex: { grass: TexSet; dirt: TexSet; rock: TexSet };
  texScale?: number;
};

export const DemTerrain: React.FC<TerrainProps> = ({ dem, base, vScale = 1, segs, cleared, floorElev, tex, texScale = 1 / 6 }) => {
  const q = useQuality();
  const n = segs ?? q.demSegs;
  const mat = useSplatMaterial(tex, texScale);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(dem.sizeX, dem.sizeZ, n, n);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (dem.elev(p.getX(i), p.getZ(i)) - base) * vScale);
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 3);
    const fl = floorElev ?? base + 12;
    const cField = [new THREE.Color("#C9C08A"), new THREE.Color("#B6B57E"), new THREE.Color("#D2C795")];
    const cForest = new THREE.Color("#6F8160"), cHigh = new THREE.Color("#7D8A6A"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), e = dem.elev(x, z);
      const slope = 1 - nrm.getY(i);
      const clr = cleared ? cleared(x, z) : 0;
      const field = 1 - smooth(fl - 4, fl + 10, e);
      const cell = (Math.floor(x / 140) * 7 + Math.floor(z / 90) * 13) >>> 0;
      c.copy(cField[(cell * 2654435761) % 3]).lerp(cForest, 1 - field).lerp(cHigh, smooth(base + 500, base + 900, e) * 0.5);
      c.multiplyScalar(0.92 + fbm(x * 0.004, z * 0.004, 3) * 0.16);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      const rock = smooth(0.12, 0.32, slope);
      const dirt = Math.max(clr, field * 0.25);
      spl[i * 3] = Math.max(0, 1 - rock - dirt);
      spl[i * 3 + 1] = dirt;
      spl[i * 3 + 2] = rock;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("splat", new THREE.BufferAttribute(spl, 3));
    return g;
  }, [dem, base, vScale, n, cleared, floorElev]);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow />;
};

/** Points for vegetation on the DEM: forested slopes above the valley floor, avoiding cleared ground. */
export const demTreePoints = (dem: Dem, o: { base: number; vScale?: number; count: number; floorElev: number; cleared?: (x: number, z: number) => number; area?: [number, number, number, number]; seed?: number }) => {
  const r = rng(o.seed ?? 11);
  const pts: { x: number; y: number; z: number; s: number }[] = [];
  const [x0, z0, x1, z1] = o.area ?? [-dem.sizeX / 2, -dem.sizeZ / 2, dem.sizeX / 2, dem.sizeZ / 2];
  let tries = 0;
  while (pts.length < o.count && tries < o.count * 8) {
    tries++;
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    const e = dem.elev(x, z);
    if (e < o.floorElev + 8) continue;
    if (o.cleared && o.cleared(x, z) > 0.2) continue;
    const sl = Math.abs(dem.elev(x + 30, z) - dem.elev(x - 30, z)) + Math.abs(dem.elev(x, z + 30) - dem.elev(x, z - 30));
    if (sl > 70) continue; // cliffs
    if (fbm(x * 0.0025, z * 0.0025, 21) < 0.38) continue; // clearings
    pts.push({ x, y: (e - o.base) * (o.vScale ?? 1) - 0.5, z, s: 0.8 + r() * 0.7 });
  }
  return pts;
};

/** Instanced copies of the first mesh(es) of a GLB (trees, bushes, sandbags...). */
export const InstancedGlb: React.FC<{ file: string; points: { x: number; y: number; z: number; s: number }[]; scale?: number; seed?: number; tint?: string }> = ({
  file,
  points,
  scale = 1,
  seed = 5,
  tint,
}) => {
  const gltf = useGltf(file);
  const meshes = useMemo(() => {
    const parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).clone() as THREE.MeshStandardMaterial;
      if (tint && mat.color) mat.color.multiply(new THREE.Color(tint));
      parts.push({ geo, mat });
    });
    const r = rng(seed);
    const o = new THREE.Object3D();
    const mats = points.map((p) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, r() * Math.PI * 2, 0);
      o.scale.setScalar(p.s * scale);
      o.updateMatrix();
      return o.matrix.clone();
    });
    return parts.map(({ geo, mat }) => {
      const im = new THREE.InstancedMesh(geo, mat, points.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = true;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      return im;
    });
  }, [gltf, points, scale, seed, tint]);
  return (
    <group>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
};
