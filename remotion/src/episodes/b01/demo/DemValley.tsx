// The real Điện Biên Phủ basin from the Copernicus DEM (metres, town centre near the origin).
import React, { useMemo } from "react";
import { DemTerrain, Dem, demTreePoints, useDem } from "../../../components/battle3d/dem";
import { Trees, Mist } from "../../../components/battle3d/terrain";
import { useQuality } from "../../../components/battle3d/quality";
import { TexSet } from "../../../components/battle3d/assets";

export const DEM_INFO = "battle3d/dem/dbp_height.json";
export const FLOOR = 482; // valley floor, m above sea level
export const TOWN = { lon: 103.017, lat: 21.385 };

export const useDbpDem = () => {
  const q = useQuality();
  return useDem(DEM_INFO, q.name === "high" ? 512 : 256);
};

export type Cleared = (x: number, z: number) => number;

export const DemValley: React.FC<{
  dem: Dem;
  cleared?: Cleared;
  tex?: { grass: TexSet; dirt: TexSet; rock: TexSet };
  mist?: number[];
  mistOpacity?: number;
  trees?: number;
  modElev?: (x: number, z: number, e: number) => number;
  children?: React.ReactNode;
}> = ({ dem, cleared, tex, mist = [35, 90], mistOpacity = 0.12, trees = 40000, modElev, children }) => {
  const q = useQuality();
  const pts = useMemo(
    () => demTreePoints(dem, { base: FLOOR, count: Math.round(trees * q.trees), floorElev: FLOOR + 6, cleared: modElev ? (x, z) => Math.max(cleared?.(x, z) ?? 0, modElev(x, z, 1000) < 1000 ? 1 : 0) : cleared, seed: 4, area: [-9000, -12000, 9000, 12000] }),
    [dem, trees, q.trees, cleared, modElev],
  );
  return (
    <group>
      <DemTerrain dem={dem} base={FLOOR} floorElev={FLOOR + 10} cleared={cleared} tex={tex} texScale={1 / 40} modElev={modElev} />
      <Trees points={pts.map((p) => ({ ...p, s: p.s * 16 }))} />
      {mist.map((y, i) => (
        <Mist key={i} y={y} size={Math.max(dem.sizeX, dem.sizeZ) * 1.2} opacity={mistOpacity * (1 - i * 0.25)} speed={0.0003 + i * 0.0002} rep={3 + i} />
      ))}
      {children}
    </group>
  );
};
