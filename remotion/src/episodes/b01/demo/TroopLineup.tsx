// Dev check only: the three kinds of generic figures side by side, close up (faces, uniforms, kit).
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stage } from "../../../components/battle3d/Stage";
import { Trooper } from "../../../components/battle3d/troops";
import { C47 } from "../../../components/battle3d/kit";
import { HaulBike } from "../../../components/battle3d/kit2";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { lookClose } from "./DbpDemo";

export const TroopLineup: React.FC<{ close?: boolean; plane?: boolean; poses?: boolean; bike?: boolean }> = ({ close, plane, poses, bike }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const gripRef = useRef<THREE.Object3D>(null);
  const sackRef = useRef<THREE.Object3D>(null);
  const reach = useMemo(() => ({ l: gripRef, r: sackRef }), []);
  return (
    <QualityContext.Provider value={QUALITY.high}>
      <AbsoluteFill style={{ background: "#ccc" }}>
        <Stage look={lookClose({ fogDensity: 0.001, focus: 4, aperture: 0.1 })} cam={bike ? { from: [1.9, 1.35, 1.4], to: [1.9, 1.35, 1.4], lookFrom: [0.3, 0.95, 0.15], fov: 34, sway: 0 } : plane ? { from: [14, 1.2, 20], to: [14, 1.2, 20], lookFrom: [0, 4, 0], fov: 45, sway: 0 } : close ? { from: [0.55, 1.68, 1.0], to: [0.55, 1.68, 1.0], lookFrom: [0.2, 1.62, 0], fov: 30, sway: 0 } : { from: [0, 1.45, 4.2], to: [0, 1.45, 4.2], lookFrom: [0, 1.15, 0], fov: 32, sway: 0 }} dur={60}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <meshStandardMaterial color="#8A7A5E" />
          </mesh>
          {plane ? <C47 pos={[0, 6, 0]} rotY={0.7} prop={t * 40} /> : null}
          {bike ? (
            <group>
              <HaulBike dist={t} gripRef={gripRef} sackRef={sackRef} />
              <mesh position={[0.24, 0.66, -0.12]} rotation={[Math.PI / 2, 0, 0.07]} scale={[0.8, 1, 1.1]}>
                <capsuleGeometry args={[0.16, 0.48, 6, 12]} />
                <meshStandardMaterial color="#CDBE96" />
              </mesh>
              <Trooper reach={reach} side="porter" pos={[0.5, 0, 0.1]} clip="Walk_Loop" t={t / 1.1} seed={2} pose="bike" lean={0.34} />
            </group>
          ) : poses ? (
            <>
              <Trooper side="pavn" pos={[-1.6, 0, 0]} rotY={0.6} clip="Walk_Loop" t={t * 0.5} seed={3} pose="pull" lean={0.38} />
              <Trooper side="pavn" pos={[-0.55, 0, 0]} rotY={0.9} clip="Walk_Loop" t={t * 0.5 + 0.4} seed={5} pose="pull" lean={0.38} />
              <Trooper side="french" pos={[0.55, 0, 0]} rotY={-0.6} clip="Crouch_Idle_Loop" t={t} seed={1} pose="aim" shootEvery={0.5} />
              <Trooper side="pavn" pos={[1.6, 0, 0]} rotY={-0.9} clip="Idle_Loop" t={t} seed={7} pose="aim" shootEvery={0.4} />
            </>
          ) : (
            <>
              <Trooper side="french" pos={[-1.6, 0, 0]} clip="Idle_Loop" t={t} seed={1} />
              <Trooper side="french" pos={[-0.55, 0, 0]} clip="Idle_Loop" t={t + 0.5} seed={2} />
              <Trooper side="pavn" pos={[0.55, 0, 0]} clip="Idle_Loop" t={t + 1} seed={3} />
              <Trooper side="porter" pos={[1.6, 0, 0]} clip="Idle_Loop" t={t + 1.5} seed={4} />
            </>
          )}
        </Stage>
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
