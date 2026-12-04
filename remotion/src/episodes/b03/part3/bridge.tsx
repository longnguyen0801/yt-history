// b03 Part 3 · the Hiền Lương bridge as rebuilt in 1952 (source W15, owner approved 4/12/2026): 7 spans, 178 m long, reinforced-
// concrete piers, steel girders, pine-plank deck 4 m wide, 1.2 m side rails (Nhân Dân 25/4/2022; Quảng Bình tourism dept.).
// NOT sourced → kept neutral/generic: who built it, paint colours (none drawn: grey concrete, dark steel, raw wood), deck height
// above the water (~5 m assumed), pier shape (plain rectangular), rail design (posts + two rails). No flag, no people, no lamps.
import React, { useMemo } from "react";
import * as THREE from "three";

export const BRIDGE = { spans: 7, length: 178, deckW: 4, rail: 1.2, deckY: 5.2 };

const plankTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 64;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 64; i++) {
      // planks across the deck, ~0.25 m each; tone varies plank to plank (raw pine, weathered)
      const v = 150 + ((i * 2654435761) % 40) - 20;
      g.fillStyle = `rgb(${v},${v - 18},${v - 42})`;
      g.fillRect(i * 8, 0, 7, 64);
      g.fillStyle = "rgba(40,30,20,0.6)";
      g.fillRect(i * 8 + 7, 0, 1, 64);
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
})();

/** Bridge centred at (x, z) in world metres, axis = unit vector (ax, az) along the deck; ground(x, z) = terrain height for the abutments. */
export const HienLuong1952: React.FC<{ x: number; z: number; ax: number; az: number; water: number; ground: (x: number, z: number) => number }> = ({ x, z, ax, az, water, ground }) => {
  const parts = useMemo(() => {
    const { spans, length, deckW, rail, deckY } = BRIDGE;
    const span = length / spans;
    const yDeck = water + deckY;
    const items: { pos: [number, number, number]; size: [number, number, number]; mat: "concrete" | "steel" | "wood" }[] = [];
    // piers (6 between 7 spans) + 2 abutments; local frame: u along the deck, v across
    for (let i = 0; i <= spans; i++) {
      const u = -length / 2 + i * span;
      const end = i === 0 || i === spans;
      const gx = x + ax * u, gz = z + az * u;
      const base = end ? Math.min(ground(gx, gz), yDeck - 1) : water - 3;
      const h = yDeck - 0.9 - base;
      items.push({ pos: [u, base + h / 2, 0], size: [end ? 3 : 1.3, h, end ? deckW + 2 : deckW + 1.6], mat: "concrete" });
      if (!end) items.push({ pos: [u, yDeck - 0.75, 0], size: [1.9, 0.35, deckW + 2.0], mat: "concrete" }); // pier cap
    }
    // two steel I-girders per span (web + flanges), cross-beams every ~3.6 m
    for (const v of [-1.3, 1.3]) {
      items.push({ pos: [0, yDeck - 0.55, v], size: [length, 0.7, 0.03 + 0.05], mat: "steel" });
      items.push({ pos: [0, yDeck - 0.2, v], size: [length, 0.05, 0.32], mat: "steel" });
      items.push({ pos: [0, yDeck - 0.9, v], size: [length, 0.05, 0.32], mat: "steel" });
    }
    for (let u = -length / 2 + 1.8; u < length / 2; u += 3.6) items.push({ pos: [u, yDeck - 0.45, 0], size: [0.18, 0.4, 2.6], mat: "steel" });
    // deck planks (one box, plank texture)
    items.push({ pos: [0, yDeck - 0.06, 0], size: [length, 0.12, deckW], mat: "wood" });
    // rails: posts every 2.5 m + top and mid rails, both sides
    for (const v of [-deckW / 2 + 0.05, deckW / 2 - 0.05]) {
      for (let u = -length / 2; u <= length / 2 + 0.01; u += 2.5) items.push({ pos: [u, yDeck + rail / 2, v], size: [0.12, rail, 0.12], mat: "steel" });
      items.push({ pos: [0, yDeck + rail - 0.04, v], size: [length, 0.08, 0.08], mat: "steel" });
      items.push({ pos: [0, yDeck + rail * 0.5, v], size: [length, 0.05, 0.05], mat: "steel" });
    }
    return items;
  }, [x, z, ax, az, water, ground]);
  const mats = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.9, color: "#C9B79A" });
    wood.map!.repeat.set(BRIDGE.length / 4, 1);
    return {
      concrete: new THREE.MeshStandardMaterial({ color: "#8E8B84", roughness: 0.95 }),
      steel: new THREE.MeshStandardMaterial({ color: "#3A3D40", roughness: 0.8, metalness: 0.2 }),
      wood,
    };
  }, []);
  const rotY = Math.atan2(-az, ax);
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {parts.map((p, i) => (
        <mesh key={i} position={p.pos} material={mats[p.mat]} castShadow receiveShadow>
          <boxGeometry args={p.size} />
        </mesh>
      ))}
    </group>
  );
};
