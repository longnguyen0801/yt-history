// b03 Part 2 · anonymous generic delegates for the GenevaRoom set (opt-in: GenevaRoom `opts.delegates`).
// Men in 1954 suits (sources-pending-route19.md U-G-1: Bundesarchiv 183-25615-0056, Berlin 24/7/1954: dark and grey suits,
// white shirts, plain ties): charcoal / navy / black, a few mid and light grey; white shirt front + collar, plain dark tie,
// dark leather shoes, short hair, ~1 in 6 with thin dark spectacles. No headsets, microphones, flags, emblems, women (U-G-2).
// Faces are generic (faces.tsx seeds via civDress -> upgradeFace), resembling no real person; no nameplate has text, so no
// figure sits at a named seat (U-G-3).
// Seated on the shared `Sitting_Idle_Loop` clip with the troops.tsx work poses ("write" with a pencil, "table" = palms on the
// table / on the thighs), hands IK'd to anchors ON the papers / table edge (palm lands ~5 cm beyond its anchor: anchors are
// set 5 cm short, SKILL Part 1 interior lesson "palmFix"). Head turns / lean move slowly (no pose snap, R8, error #51/#73).
// This file imports nothing from shotsRoom (Part 3 reuses it).
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { Trooper, piece, wpos, attachWorld, DressOpts } from "../../../../components/battle3d/troops";
import { civLook, civDress, clothFront } from "../../../../components/battle3d/civilians";
import { rng } from "../../../../components/battle3d/tex";
import { V3 } from "../../../../components/battle3d/Stage";

export type DelegateOpts = {
  /** share of seats taken, 0..1 (default 0.8) */
  fill?: number;
  /** seat indices kept empty (e.g. the two pulled-back chairs in RoomH) */
  emptySeats?: number[];
  /** reshuffles who sits where, suits and actions */
  seed?: number;
  /** false = everyone simply sits with hands on the table (no writing / turning / leaning); default true */
  actions?: boolean;
};
/** a chair a delegate can sit on (world): `table` = a place setting in front of it (seatPoint valid) */
export type DSeat = { i: number; x: number; z: number; rotY: number; table: boolean };
export type SeatPointFn = (s: DSeat, u: number, v: number, y?: number) => V3;

// ---------------------------------------------------------------- dress (U-G-1)
const SUITS = ["#2A2C30", "#232936", "#1C1C1E", "#34363A", "#2A2C30", "#232936", "#5E5F5D", "#7E7D78"];
const TIES = ["#22262E", "#2C2A28", "#3A3A3C", "#1E2430", "#33302C"];
const dressCache = new Map<number, DressOpts>();
const biasCache = new Map<string, THREE.MeshStandardMaterial>();
const biasMat = (c: string) => {
  let m = biasCache.get(c);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 });
    biasCache.set(c, m);
  }
  return m;
};
/** dress options for a suited delegate (cached per seed: Trooper wants a constant object) */
export const suitDress = (seed: number): DressOpts => {
  const hit = dressCache.get(seed);
  if (hit) return hit;
  const r = rng(seed * 29 + 11);
  const suit = SUITS[Math.floor(r() * SUITS.length) % SUITS.length];
  const tie = TIES[Math.floor(r() * TIES.length) % TIES.length];
  const specs = r() < 0.17;
  // hip-length work-jacket cut (no extras of its own), recoloured as a suit, man, bare head; lapels, collar, buttons, shirt
  // and tie are added below ON the chest bones only (the long medic coat's placket hung off the pelvis and floated in front
  // of the thighs once seated)
  const base = civLook("worker", seed, "bare");
  const L = { ...base, female: false, jacket: suit, trousers: suit, neck: null, headgear: "bare" as const };
  const more = (o: THREE.Object3D) => {
    o.updateMatrixWorld(true);
    const zAt = (x: number, y: number) => clothFront(o, x, y) ?? 0.13;
    // everything is measured from the figure's own neck base (bind pose)
    const n0 = wpos(o, "neck_01");
    const ny = n0 ? n0.y : 1.5, nz = n0 ? n0.z : 0.0;
    const yTop = ny + 0.05, yBot = ny - 0.16;
    const zB = zAt(0, yBot + 0.015);
    // shirt and tie are drawn with a depth bias over the jacket (the padded cloth's upper chest swallowed the V top)
    const front = (geo: THREE.BufferGeometry, c: string, at: THREE.Vector3, rot: [number, number, number], bone = "spine_03") => {
      const m = new THREE.Mesh(geo, biasMat(c));
      m.castShadow = true;
      m.position.copy(at);
      m.rotation.set(...rot);
      attachWorld(o, bone, m);
    };
    // the V conforms to the dressed chest: a grid whose every vertex sits on the cloth surface (max of a small neighbourhood,
    // bridging dips) + 6 mm, narrowing to a point at the bottom (a flat plane cut through the curved chest)
    const strip = (w0: number, y0: number, y1: number, taper: boolean, lift: number) => {
    const vg = new THREE.PlaneGeometry(w0, y0 - y1, 6, 10);
    const vp = vg.attributes.position;
    const cz = (x: number, y: number) => {
      let z = -1;
      for (const dx of [-0.012, 0, 0.012]) for (const dy of [-0.012, 0, 0.012]) {
        const q = clothFront(o, x + dx, y + dy);
        if (q !== null && q > z) z = q;
      }
      return z;
    };
    let lastZ = zB;
    for (let j = 10; j >= 0; j--) {
      for (let i = 0; i <= 6; i++) {
        const k = j * 7 + i;
        const y = vp.getY(k) + (y0 + y1) / 2;
        const w = taper ? Math.max(0, (y - y1) / (y0 - y1)) : 1;
        const x = vp.getX(k) * w;
        const z = cz(x, y);
        const zz = z > 0 ? z + lift : lastZ;
        if (i === 3) lastZ = zz;
        vp.setXYZ(k, x, y, zz);
      }
    }
    vg.computeVertexNormals();
    return vg;
    };
    front(strip(0.115, yTop, yBot, true, 0.006), "#E6E4DE", new THREE.Vector3(0, 0, 0), [0, 0, 0]);
    // plain dark tie lying on the shirt (blade a little wider at the bottom is not drawn: plain strip)
    front(strip(0.03, ny + 0.045, yBot + 0.035, false, 0.011), tie, new THREE.Vector3(0, 0, 0), [0, 0, 0]);
    // white shirt collar round the neck
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.06, 0.04, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#E8E6E0", roughness: 0.8, side: THREE.DoubleSide }));
    col.castShadow = true;
    col.position.set(0, ny + 0.012, nz + 0.004);
    col.rotation.x = 0.18;
    col.scale.set(1.05, 1, 1.12);
    attachWorld(o, "neck_01", col);
    // two dark buttons below the V
    for (const [y, b] of [[1.255, "spine_02"], [1.15, "spine_02"]] as [number, string][]) piece(o, b, new THREE.SphereGeometry(0.008, 8, 6), "#151413", new THREE.Vector3(0, y, zAt(0, y) + 0.004), [0, 0, 0], 0.5);
    if (specs) {
      // thin dark spectacles in front of the painted eyes (eye centres read from the eye mesh in the bind pose)
      const eyes: THREE.Vector3[] = [new THREE.Vector3(), new THREE.Vector3()];
      const n = [0, 0];
      o.traverse((m) => {
        const sm = m as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;
        const mt = Array.isArray(sm.material) ? sm.material[0] : sm.material;
        if (!/eye/i.test(mt.name)) return;
        const p = sm.geometry.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(sm.matrixWorld);
          const k = v.x > 0 ? 0 : 1;
          eyes[k].add(v);
          n[k]++;
        }
      });
      if (n[0] && n[1]) {
        eyes[0].divideScalar(n[0]);
        eyes[1].divideScalar(n[1]);
        const frame = new THREE.MeshStandardMaterial({ color: "#1A1816", roughness: 0.4, metalness: 0.3 });
        const g = new THREE.Group();
        for (const e of eyes) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0017, 6, 24), frame);
          ring.scale.set(1.15, 0.85, 1);
          ring.position.set(e.x, e.y, e.z + 0.022);
          g.add(ring);
        }
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(eyes[0].x - eyes[1].x) - 0.04, 0.003, 0.003), frame);
        bridge.position.set((eyes[0].x + eyes[1].x) / 2, (eyes[0].y + eyes[1].y) / 2 + 0.004, (eyes[0].z + eyes[1].z) / 2 + 0.022);
        g.add(bridge);
        for (const e of eyes) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.09), frame);
          arm.position.set(e.x + Math.sign(e.x) * 0.024, e.y + 0.003, e.z - 0.024);
          g.add(arm);
        }
        attachWorld(o, "Head", g);
      }
    }
  };
  const d: DressOpts = { ...civDress(L, seed, more), boots: "#1A1714" };
  dressCache.set(seed, d);
  return d;
};

// ---------------------------------------------------------------- who sits where, doing what
export type DAct = "write" | "read" | "listen" | "whisper" | "rest";
type Spec = { seat: DSeat; seed: number; act: DAct; ph: number; side: 1 | -1 };
/** pelvis offset of the seated clip on these chairs (cushion top ~0.53 m) and how far forward of the chair centre */
export const SIT = { dy: 0.1, fwd: 0.14 };

export const pickDelegates = (seats: DSeat[], o: DelegateOpts): Spec[] => {
  const fill = o.fill ?? 0.8, empty = o.emptySeats ?? [], base = o.seed ?? 1;
  const out: Spec[] = [];
  for (const s of seats) {
    if (empty.includes(s.i)) continue;
    const r = rng(base * 977 + s.i * 31 + 5);
    if (r() > fill) continue;
    const x = r();
    const act: DAct = o.actions === false ? "rest" : !s.table ? (x < 0.6 ? "listen" : "rest") : x < 0.3 ? "write" : x < 0.62 ? "read" : x < 0.86 ? "listen" : "whisper";
    out.push({ seat: s, seed: 200 + ((s.i * 7 + base * 13) % 97), act, ph: r() * 10, side: r() < 0.5 ? 1 : -1 });
  }
  return out;
};

const sm01 = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const Delegate: React.FC<{ s: Spec; t: number; seatPoint: SeatPointFn; topY: number; listenAt: V3 }> = ({ s, t, seatPoint, topY, listenAt }) => {
  const lRef = useRef<THREE.Group>(null), rRef = useRef<THREE.Group>(null);
  const reach = useMemo(() => ({ l: lRef, r: rRef }), []);
  const st = s.seat;
  const f: [number, number] = [-Math.sin(st.rotY), -Math.cos(st.rotY)];
  const rv: [number, number] = [Math.cos(st.rotY), -Math.sin(st.rotY)]; // sitter's right
  const tt = t + s.ph;
  const BT = topY + 0.008;
  // anchors (world) for each action; palm lands ~5 cm beyond the anchor toward the object (palmFix): v is set 5 cm short
  let l: V3, r: V3, look: V3 | undefined, lookK = 0.5, lean = 0.36;
  const pose: "write" | "table" = s.act === "write" ? "write" : "table";
  if (!st.table) {
    // advisers' row: palms on the thighs
    const at = (u: number): V3 => [st.x + f[0] * 0.24 + rv[0] * u, 0.64, st.z + f[1] * 0.24 + rv[1] * u];
    l = at(-0.1);
    r = at(0.1);
    lean = 0.12;
    look = s.act === "listen" ? listenAt : undefined;
    lookK = 0.45 + 0.15 * Math.sin(tt * 0.3);
  } else if (s.act === "write") {
    // small strokes along a line of the pad, then a new line (pencil point ~2 cm ahead of the palm anchor)
    const line = Math.floor((tt * 0.12) / 0.1) % 5, along = ((tt * 0.12) % 0.1) - 0.05;
    r = seatPoint(st, 0.05 + along, 0.12 + line * 0.012, BT + 0.012);
    r[1] += Math.abs(Math.sin(tt * 7)) * 0.004;
    l = seatPoint(st, -0.16, 0.08, BT);
    look = seatPoint(st, 0.06, 0.2, BT);
    lookK = 0.65;
    lean = 0.44;
  } else if (s.act === "read") {
    // both hands either side of the papers, head down; now and then the right hand slides a sheet aside
    const slide = sm01(0.0, 0.35, Math.sin(tt * 0.35)) * 0.06;
    l = seatPoint(st, -0.12 - slide, 0.08, BT);
    r = seatPoint(st, 0.24, 0.1, BT);
    look = seatPoint(st, 0.3, 0.28, BT);
    lookK = 0.6;
    lean = 0.4;
  } else if (s.act === "whisper") {
    // leans toward the neighbour on one side, head turned to him
    const k = 0.5 + 0.5 * Math.sin(tt * 0.25);
    l = seatPoint(st, -0.2, 0.06, BT);
    r = seatPoint(st, 0.18, 0.06, BT);
    const nb: V3 = [st.x + rv[0] * 0.8 * s.side, 1.15, st.z + rv[1] * 0.8 * s.side];
    look = nb;
    lookK = 0.4 + 0.35 * k;
    lean = 0.3 + 0.08 * k;
  } else {
    // listening: hands on the table, head turned toward the far end (slowly drifting)
    l = seatPoint(st, -0.18, 0.06, BT);
    r = seatPoint(st, 0.17, 0.05, BT);
    look = s.act === "listen" ? listenAt : undefined;
    lookK = 0.55 + 0.15 * Math.sin(tt * 0.3);
    lean = 0.3 + 0.03 * Math.sin(tt * 0.5);
  }
  if (look === listenAt) {
    // a speaker behind this delegate's back would twist the neck: look across the table instead
    const dx = listenAt[0] - st.x, dz = listenAt[2] - st.z, d = Math.hypot(dx, dz) || 1;
    if ((dx * f[0] + dz * f[1]) / d < 0.2) look = [st.x + f[0] * 4 + rv[0] * s.side, 1.2, st.z + f[1] * 4 + rv[1] * s.side];
  }
  const pos: V3 = [st.x + f[0] * SIT.fwd, SIT.dy, st.z + f[1] * SIT.fwd];
  return (
    <group>
      <group ref={lRef} position={l} />
      <group ref={rRef} position={r} />
      <Trooper
        side="pavn"
        pos={pos}
        rotY={st.rotY + Math.PI}
        clip="Sitting_Idle_Loop"
        t={tt}
        seed={s.seed}
        hat={false}
        kit={false}
        pose={pose}
        holds={s.act === "write" ? "pencil" : undefined}
        reach={reach}
        look={look}
        lookK={lookK}
        lean={lean}
        dressOpts={suitDress(s.seed)}
      />
    </group>
  );
};

/** all delegates for a room; `seats` and `seatPoint` come from the set (stable module values) */
export const Delegates: React.FC<{ t: number; seats: DSeat[]; opts: DelegateOpts; seatPoint: SeatPointFn; topY: number; listenAt: V3 }> = ({ t, seats, opts, seatPoint, topY, listenAt }) => {
  const key = `${opts.fill ?? 0.8}|${(opts.emptySeats ?? []).join(",")}|${opts.seed ?? 1}|${opts.actions !== false}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const specs = useMemo(() => pickDelegates(seats, opts), [seats, key]);
  return (
    <group>
      {specs.map((s) => (
        <Delegate key={s.seat.i} s={s} t={t} seatPoint={seatPoint} topY={topY} listenAt={listenAt} />
      ))}
    </group>
  );
};
