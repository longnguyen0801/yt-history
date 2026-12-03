// Quality levels for the battle 3D engine. "high" = demo / best this machine renders in reasonable time;
// "standard" = lighter level for regular episodes. Measured render times live in docs/battle-3d-style.md.
import React from "react";
import { useVideoConfig } from "remotion";

export type QualityName = "high" | "standard";
export type Quality = {
  name: QualityName;
  ss: number; // supersampling of the internal render targets
  shadow: number; // shadow map size
  demSegs: number; // terrain grid (cells per side)
  trees: number; // multiplier on tree / bush counts
  ao: number; // ambient-occlusion samples in the ink pass (0 = off)
  dof: number; // depth-of-field taps
  crowd: number; // multiplier on extra soldiers / porters
};

export const QUALITY: Record<QualityName, Quality> = {
  high: { name: "high", ss: 1.5, shadow: 4096, demSegs: 511, trees: 1, ao: 12, dof: 32, crowd: 1 },
  standard: { name: "standard", ss: 1.0, shadow: 2048, demSegs: 255, trees: 0.5, ao: 0, dof: 16, crowd: 0.6 },
};

export const QualityContext = React.createContext<Quality>(QUALITY.high);
export const useQuality = () => React.useContext(QualityContext);

/** (3/12/2026, Part 1 QA) the CLIP length in frames. Inside a part composition a lab/map sits in a <Sequence>, where
 *  useVideoConfig().durationInFrames is the WHOLE video: anything timed by it froze/crawled. Labs/maps take an explicit
 *  `dur` and provide it here; components read useClipDur() (falls back to durationInFrames when no clip length is set). */
export const ClipDurContext = React.createContext<number | null>(null);
export const useClipDur = () => {
  const c = React.useContext(ClipDurContext);
  const { durationInFrames } = useVideoConfig();
  return c ?? durationInFrames;
};
