// b03 Part 2 · 3D CoastLine shots (shots-p2.md S29, S30, Plan v2 S39): real terrain where a parallel meets the coast.
// Terrain: Copernicus DEM GLO-30 (DSM) crops in public/battle3d/dem/b03p2/ (deongang_hi, tuyhoa_hi, p16_hi). No people.
// The parallel is drawn as a red ribbon from inland to the shoreline (schematic; the frame's ONE red element).
// Places (sources.md M1/M2; positions approximate): Kỳ Anh 18.053 N 106.357 E, Đèo Ngang 17.956 N 106.465 E,
// Tuy Hòa 13.052 N 109.310 E, Đà Nẵng (city centre) ≈ 16.068 N 108.212 E (approximate, OSM-level).
// Sun: late June 1954 at the shot's latitude (solar geometry, approximate; time of day is a lighting choice, not a claim).
// Weather: not sourced → light summer haze. Vegetation and fields: generic late-June look (young summer-autumn rice).
import React from "react";
import { CoastScene, CoastShotCfg } from "./coast/CoastScene";

const DIR = "battle3d/dem/b03p2/";

/** S29 · Đèo Ngang ridge down to the sea at 18°N; ~16:45, sun WNW (az 288°, alt 24°) raking from the right;
 *  looking west from over the sea, slight push. */
export const T18: CoastShotCfg = {
  key: "t18",
  dem: DIR + "deongang_hi.json",
  bbox: [106.3, 17.86, 106.58, 18.12],
  sun: { az: 288, alt: 24, color: "#FFE2BC", intensity: 3.1 },
  hemi: { sky: "#B7C3CF", ground: "#5C5A44", intensity: 0.62 },
  sky: { hor: "#D2D0C8", zen: "#5E86B4", glow: "#FFD6A0", glowK: 0.3 },
  fogDensity: 3.0e-5,
  exposure: 0.7,
  sea: { coastAt: [106.467, 18.0], seaward: 58, swell: [-0.866, 0.5], deep: "#2A4C5C", shallow: "#4D7E7A", lum: 1.0, sheen: 0.8 },
  line: { lat: 18.0, lonWest: 106.305 },
  lineLabel: { text: "18°N", lon: 106.4, dx: 72, dy: 30 },
  pins: [
    { text: "Đèo Ngang (Ngang pass)", lon: 106.465, lat: 17.956, dx: 24, dy: 74, align: "left" },
    { text: "Kỳ Anh", lon: 106.357, lat: 18.053, dy: 50, align: "center" },
  ],
  cam: { from: [106.53, 17.985, 1700], to: [106.521, 17.986, 1610], lookFrom: [106.415, 17.982, 0], lookTo: [106.414, 17.983, 0], fov: 36 },
};

/** S30 · Tuy Hòa coast, ~07:30, sun ENE (az 70°, alt 26°) from the right; looking NNW along the coast toward the Đà Rằng
 *  mouth; the line at 13°N crosses the frame just south of Tuy Hòa. */
export const T13: CoastShotCfg = {
  key: "t13",
  dem: DIR + "tuyhoa_hi.json",
  bbox: [109.18, 12.92, 109.46, 13.2],
  sun: { az: 70, alt: 26, color: "#FFE8CA", intensity: 3.2 },
  hemi: { sky: "#BCCAD6", ground: "#5A5A46", intensity: 0.62 },
  sky: { hor: "#CDD4D8", zen: "#5D85AF", glow: "#FFF0D8", glowK: 0.15 },
  fogDensity: 3.2e-5,
  exposure: 0.57,
  saturation: 0.88,
  sea: { coastAt: [109.3816, 13.0], seaward: 55, swell: [-0.82, 0.57], deep: "#255563", shallow: "#4F8D88", lum: 1.0, sheen: 0.7 },
  line: { lat: 13.0, lonWest: 109.185, widthPx: 8 },
  lineLabel: { text: "13°N", lon: 109.315 },
  pins: [{ text: "Tuy Hòa (Twee Hwah)", lon: 109.31, lat: 13.052, dy: 60, align: "center" }],
  cam: { from: [109.42, 12.975, 620], to: [109.414, 12.982, 580], lookFrom: [109.33, 13.035, 0], lookTo: [109.328, 13.038, 0], fov: 40 },
  bed: { box: [109.18, 13.04, 109.335, 13.13], drop: 1.6, maxE: 10 },
};

/** S39 (Plan v2) · coast south of Đà Nẵng where 16°N meets the sea; ~15:00, high sun WNW (az 287°, alt 47°);
 *  camera from the sea looking WSW. The 13th / 18th are not in frame. */
export const T16: CoastShotCfg = {
  key: "t16",
  dem: DIR + "p16_hi.json",
  bbox: [108.02, 15.86, 108.4, 16.2],
  sun: { az: 287, alt: 47, color: "#FFF0DC", intensity: 3.3 },
  hemi: { sky: "#BACADA", ground: "#5A5A46", intensity: 0.6 },
  sky: { hor: "#CCD4DA", zen: "#5680B0", glow: "#FFF2DD", glowK: 0.2 },
  fogDensity: 3.0e-5,
  exposure: 0.57,
  saturation: 0.84,
  sea: { coastAt: [108.2708, 16.0], seaward: 60, swell: [-0.9, 0.42], deep: "#23515F", shallow: "#4C8B87", lum: 1.0, sheen: 0.7 },
  line: { lat: 16.0, lonWest: 108.025 },
  lineLabel: { text: "16°N", lon: 108.13, dx: -70, dy: 30 },
  pins: [{ text: "Đà Nẵng", lon: 108.212, lat: 16.068, dy: 56, align: "center" }],
  cam: { from: [108.318, 16.034, 1250], to: [108.312, 16.033, 1190], lookFrom: [108.212, 16.0158, 0], lookTo: [108.211, 16.0152, 0], fov: 42 },
};

export const CoastT18: React.FC<{ dur: number }> = ({ dur }) => <CoastScene cfg={T18} dur={dur} />;
export const CoastT13: React.FC<{ dur: number }> = ({ dur }) => <CoastScene cfg={T13} dur={dur} />;
export const CoastT16: React.FC<{ dur: number }> = ({ dur }) => <CoastScene cfg={T16} dur={dur} />;
