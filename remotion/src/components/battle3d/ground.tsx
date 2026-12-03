// Smooth textured ground for close sets (1 unit = 1 m): height function + per-vertex tint + splat weights.
import React, { useMemo } from "react";
import * as THREE from "three";
import { TexSet, useSplatMaterial } from "./assets";

export type Splat = (x: number, z: number, y: number, slope: number) => [number, number, number];

const GroundMat: React.FC<{ geo: THREE.BufferGeometry; tex: { grass: TexSet; dirt: TexSet; rock: TexSet }; texScale: number }> = ({ geo, tex, texScale }) => {
  const mat = useSplatMaterial(tex, texScale);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow />;
};

export const SplatGround: React.FC<{
  fn: (x: number, z: number) => number;
  size: [number, number];
  center?: [number, number];
  segs: [number, number];
  tint: (x: number, z: number, y: number, slope: number) => THREE.Color;
  splat: Splat;
  tex: { grass: TexSet; dirt: TexSet; rock: TexSet };
  texScale?: number;
}> = ({ fn, size, center = [0, 0], segs, tint, splat, tex, texScale = 1 / 3 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1], segs[0], segs[1]);
    g.rotateX(-Math.PI / 2);
    g.translate(center[0], 0, center[1]);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slope = 1 - n.getY(i);
      const c = tint(x, z, y, slope);
      col.set([c.r, c.g, c.b], i * 3);
      spl.set(splat(x, z, y, slope), i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("splat", new THREE.BufferAttribute(spl, 3));
    return g;
  }, [fn, size, center, segs, tint, splat]);
  return <GroundMat geo={geo} tex={tex} texScale={texScale} />;
};
