// Features drawn on the real DEM basin for the wide shots: rice-field patchwork, the Nậm Rốm river, the main airstrip,
// and strongpoint pins that match the war-room map. Coordinates from episodes/b01-dien-bien-phu/dbp-geo.json
// (approximate; see its confidence column). The river course is today's (OSM, ODbL) and may differ from 1954.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Dem } from "../../../components/battle3d/dem";
import { LAYER_FX } from "../../../components/battle3d/Stage";
import { FLOOR } from "./DemValley";

export const RIVER: [number, number][] = [
  [103.0146, 21.4171], [103.011, 21.4044], [103.0134, 21.3814], [102.9997, 21.353], [103.0071, 21.3471],
  [103.0054, 21.3362], [103.0104, 21.3313], [102.999, 21.3166], [103.0035, 21.314], [102.9973, 21.3065], [103.0032, 21.2959],
];
export const AIRSTRIP = { s: [103.0055, 21.3815] as [number, number], n: [103.0028, 21.3915] as [number, number] };
export const POINTS: { name: string; lon: number; lat: number }[] = [
  { name: "GABRIELLE", lon: 103.007, lat: 21.422 },
  { name: "BÉATRICE", lon: 103.0245, lat: 21.4055 },
  { name: "ANNE-MARIE", lon: 102.995, lat: 21.402 },
  { name: "HUGUETTE", lon: 102.998, lat: 21.386 },
  { name: "DOMINIQUE", lon: 103.022, lat: 21.392 },
  { name: "ÉLIANE", lon: 103.021, lat: 21.381 },
  { name: "CLAUDINE", lon: 103.006, lat: 21.375 },
  { name: "ISABELLE", lon: 103.003, lat: 21.339 },
];

const ribbon = (pts: THREE.Vector3[], width: number) => {
  const P: number[] = [], I: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const d = b.clone().sub(a).setY(0).normalize();
    const n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(width / 2);
    P.push(pts[i].x + n.x, pts[i].y, pts[i].z + n.z, pts[i].x - n.x, pts[i].y, pts[i].z - n.z);
    if (i < pts.length - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};

/** River, airstrip and pins on the DEM. Children of the DEM group (local metres, origin = DEM centre). */
export const ValleyFeatures: React.FC<{ dem: Dem; pins?: number; lift?: number }> = ({ dem, pins = 0, lift = 14 }) => {
  const river = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < RIVER.length - 1; i++)
      for (let k = 0; k < 12; k++) {
        const u = k / 12;
        const lon = RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * u, lat = RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * u;
        const [x, z] = dem.toLocal(lon, lat);
        pts.push(new THREE.Vector3(x, dem.elev(x, z) - FLOOR + lift, z));
      }
    return ribbon(new THREE.CatmullRomCurve3(pts).getPoints(pts.length * 2), 90);
  }, [dem, lift]);
  const strip = useMemo(() => {
    const [x0, z0] = dem.toLocal(...AIRSTRIP.s), [x1, z1] = dem.toLocal(...AIRSTRIP.n);
    const pts = [0, 0.25, 0.5, 0.75, 1].map((u) => {
      const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      return new THREE.Vector3(x, dem.elev(x, z) - FLOOR + lift + 1, z);
    });
    return ribbon(pts, 70);
  }, [dem, lift]);
  return (
    <group>
      <mesh geometry={river} renderOrder={2}>
        <meshStandardMaterial color="#5F7E92" roughness={0.35} metalness={0.1} polygonOffset polygonOffsetFactor={-6} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={strip} renderOrder={2}>
        <meshStandardMaterial color="#8E8A80" roughness={0.9} polygonOffset polygonOffsetFactor={-6} side={THREE.DoubleSide} />
      </mesh>
      {pins > 0
        ? POINTS.map((p) => {
            const [x, z] = dem.toLocal(p.lon, p.lat);
            const y = dem.elev(x, z) - FLOOR;
            return (
              <group key={p.name} position={[x, y, z]}>
                <mesh layers={LAYER_FX} position={[0, 220 * pins, 0]}>
                  <cylinderGeometry args={[6, 6, 440 * pins, 8]} />
                  <meshBasicMaterial color="#F2E8D5" transparent opacity={0.8 * pins} depthWrite={false} fog={false} />
                </mesh>
                <mesh layers={LAYER_FX} position={[0, 440 * pins, 0]}>
                  <sphereGeometry args={[28, 16, 10]} />
                  <meshBasicMaterial color={new THREE.Color("#7FC4E8").multiplyScalar(1.6)} transparent opacity={pins} depthWrite={false} fog={false} toneMapped={false} />
                </mesh>
              </group>
            );
          })
        : null}
    </group>
  );
};

/** Rice-field patchwork colour for the valley floor (used as `cleared`-free floor tint). */
export const fieldTint = (x: number, z: number) => {
  const cx = Math.floor((x + 1e5) / 160), cz = Math.floor((z + 1e5) / 110);
  const h = ((cx * 73856093) ^ (cz * 19349663)) >>> 0;
  return [new THREE.Color("#B9B784"), new THREE.Color("#A7AE76"), new THREE.Color("#C6BC8E"), new THREE.Color("#9AA66E")][h % 4];
};
