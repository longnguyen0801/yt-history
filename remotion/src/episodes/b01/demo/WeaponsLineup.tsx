// Dev check only: period small arms (weapons.tsx) side by side with a 1 m scale bar, plus close views.
// npx remotion still out/bundle-weapons WeaponsLineup out/stills/wpn-side.png --frame=0 --gl=angle --props='{"view":"side"}'
// views: side (right side, all three) | left | three (3/4 high) | mas36 | m44 | mat49 (3/4 close on the action)
// alt: true -> M44 bayonet fixed, MAT-49 housing folded + stock collapsed
import React from "react";
import { AbsoluteFill } from "remotion";
import { CamKeys, Stage } from "../../../components/battle3d/Stage";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { Rifle } from "../../../components/battle3d/weapons";
import { lookClose } from "./DbpDemo";

const ROWS = { mas36: 1.25, m44: 0.95, mat49: 0.65 } as const;

const Scale: React.FC = () => (
  <group position={[0, 0.42, -0.4]}>
    {Array.from({ length: 10 }, (_, i) => (
      <mesh key={i} position={[0, 0, i * 0.1 + 0.05]}>
        <boxGeometry args={[0.01, 0.02, 0.1]} />
        <meshStandardMaterial color={i % 2 ? "#F2E8D5" : "#1E1B18"} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

export const WeaponsLineup: React.FC<{ view?: "side" | "left" | "three" | "mas36" | "m44" | "mat49"; alt?: boolean }> = ({ view = "side", alt = false }) => {
  const close = (y: number): CamKeys => ({ from: [0.42, y + 0.16, 0.32], to: [0.42, y + 0.16, 0.32], lookFrom: [0, y - 0.02, 0.05], fov: 34, sway: 0, focus: 0.55, aperture: 0.02 });
  const cam: CamKeys =
    view === "left"
      ? { from: [-2.3, 0.95, 0.15], to: [-2.3, 0.95, 0.15], lookFrom: [0, 0.92, 0.15], fov: 30, sway: 0, focus: 2.3, aperture: 0.01 }
      : view === "three"
        ? { from: [1.5, 1.9, 1.4], to: [1.5, 1.9, 1.4], lookFrom: [0, 0.95, 0.12], fov: 34, sway: 0, focus: 2.2, aperture: 0.01 }
        : view === "mas36" || view === "m44" || view === "mat49"
          ? close(ROWS[view])
          : { from: [2.3, 0.95, 0.15], to: [2.3, 0.95, 0.15], lookFrom: [0, 0.92, 0.15], fov: 30, sway: 0, focus: 2.3, aperture: 0.01 };
  return (
    <QualityContext.Provider value={QUALITY.high}>
      <AbsoluteFill style={{ background: "#ccc" }}>
        <Stage look={lookClose({ fogDensity: 0.0005, focus: 2.3, aperture: 0.01, ink: 0.15 })} cam={cam} dur={30}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <meshStandardMaterial color="#8A7A5E" />
          </mesh>
          <Rifle kind="mas36" position={[0, ROWS.mas36, 0]} />
          <Rifle kind="m44" position={[0, ROWS.m44, 0]} bayonet={alt ? "fixed" : "folded"} />
          <Rifle kind="mat49" position={[0, ROWS.mat49, 0]} magazine={alt ? "folded" : "fitted"} stock={alt ? "collapsed" : "extended"} />
          <Scale />
        </Stage>
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
