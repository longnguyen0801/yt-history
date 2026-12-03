// Dev: face-improvement comparison (2/12/2026). Current face vs upgraded face (components/battle3d/faces.tsx),
// front and three-quarter, French and PAVN, warm interior lamp or daylight. Not for publication.
// variant = "<side>-<light>[-hat]", side: fr | vm, light: warm | day; or "close-<side>-<light>" (one upgraded face, big).
import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { AbsoluteFill } from "remotion";
import { Stage, Look } from "../../../components/battle3d/Stage";
import { Trooper } from "../../../components/battle3d/troops";
import { upgradeFace, FaceOpts } from "../../../components/battle3d/faces";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { lookClose } from "./DbpDemo";
import { lookInterior } from "./sets3d4";

/** applies the face upgrade to every character inside, once, before the first render */
const Upgrade: React.FC<{ seed: number; on: boolean; opts?: Partial<FaceOpts>; children: React.ReactNode }> = ({ seed, on, opts, children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!on || !ref.current) return;
    if (!ref.current.userData.faceUpgraded) upgradeFace(ref.current, { seed, ...opts });
  }, -3);
  return <group ref={ref}>{children}</group>;
};

export const FaceLab: React.FC<{ variant?: string }> = ({ variant = "fr-warm" }) => {
  const parts = variant.split("-");
  const close = parts[0] === "close";
  const [sideK, light] = close ? [parts[1], parts[2]] : [parts[0], parts[1]];
  const hat = parts.includes("hat");
  const side = sideK === "vm" ? "pavn" : "french";
  const warm = light !== "day";
  const look: Look = warm
    ? lookInterior({ exposure: 1.25, bg: "#3A3128", sun: { pos: [2, 6, -9], color: "#F4E6CC", intensity: 0.5, shadow: 4, target: [0, 1, 0] }, focus: close ? 0.9 : 1.9, aperture: 0.05 })
    : lookClose({ fogDensity: 0.001, focus: close ? 0.9 : 1.9, aperture: 0.05, bg: "#A9A08C" });
  const seed = side === "french" ? 2 : 3;
  // 2 x 2 grid of separate stages (each rendered full size, shown at half size): rows front / three-quarter, columns current / new
  const cells = [
    { rot: 0, up: false, label: "current · front" },
    { rot: 0, up: true, label: "new · front" },
    { rot: 0.65, up: false, label: "current · 3/4" },
    { rot: 0.65, up: true, label: "new · 3/4" },
  ];
  const cam = { from: [0.0, close ? 1.5 : 1.52, close ? 0.55 : 0.95] as [number, number, number], lookFrom: [0, close ? 1.58 : 1.57, 0] as [number, number, number], fov: close ? 30 : 26, sway: 0 };
  const scene = (rot: number, up: boolean) => (
    <Stage look={look} cam={{ ...cam, to: cam.from }} dur={30}>
      {warm ? <pointLight position={[0.35, 2.2, 0.8]} intensity={4} distance={0} decay={2} color="#FFC27A" /> : null}
      <Upgrade seed={seed} on={up} opts={{ paint: !parts.includes("nopaint"), lids: !parts.includes("nolid"), hair: !parts.includes("nohair") }}>
        <Trooper side={side} pos={[0, 0, 0]} rotY={rot} clip="Idle_Loop" t={0} seed={seed} hat={hat} kit={false} />
      </Upgrade>
    </Stage>
  );
  return (
    <QualityContext.Provider value={QUALITY.high}>
      <AbsoluteFill style={{ background: "#333" }}>
        {close
          ? scene(0.3, true)
          : cells.map((c, i) => (
              <div key={i} style={{ position: "absolute", left: (i % 2) * 960, top: Math.floor(i / 2) * 540, width: 1920, height: 1080, transform: "scale(0.5)", transformOrigin: "0 0" }}>
                {scene(c.rot, c.up)}
                <div style={{ position: "absolute", top: 30, left: 30, padding: "6px 16px", background: "rgba(0,0,0,0.55)", color: "#fff", fontFamily: "Inter, sans-serif", fontSize: 44 }}>
                  {c.label} · {variant}
                </div>
              </div>
            ))}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
