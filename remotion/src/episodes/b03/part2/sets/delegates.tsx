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
/** shirt V + collar band + tie, painted in bind-pose world metres (vObj = the body's bind position, from troops.tsx) */
const SUIT_GLSL = /* glsl */ `
{
  vec3 bw = (uSuitBind * vec4(vObj, 1.0)).xyz;
  float dx = abs(bw.x - uSuitNeck.x);
  float frontK = smoothstep(uSuitNeck.z - 0.02, uSuitNeck.z + 0.01, bw.z);
  float yTop = uSuitNeck.y + 0.006, yBot = uSuitNeck.y - 0.165;
  float t = clamp((bw.y - yBot) / (yTop - yBot), 0.0, 1.0);
  float hw = 0.056 * t;
  float aaX = fwidth(dx) * 1.5 + 0.0012;
  float aaY = fwidth(bw.y) * 1.5 + 0.0012;
  float inV = (1.0 - smoothstep(hw - aaX, hw + aaX, dx)) * smoothstep(yBot - aaY, yBot + aaY, bw.y) * frontK;
  // shirt collar: a band round the neck base (all round the neck)
  float rad = length(vec2(bw.x - uSuitNeck.x, (bw.z - uSuitNeck.z) * 0.9));
  float inCol = smoothstep(uSuitNeck.y - 0.004 - aaY, uSuitNeck.y - 0.004 + aaY, bw.y) * (1.0 - smoothstep(uSuitNeck.y + 0.02 - aaY, uSuitNeck.y + 0.02 + aaY, bw.y)) * (1.0 - smoothstep(0.072, 0.078, rad));
  float shirt = max(inV * step(bw.y, yTop + 0.001), inCol);
  diffuseColor.rgb = mix(diffuseColor.rgb, uSuitShirt, shirt);
  // collar edge: a fine shadow line under the fold
  float edge = 1.0 - smoothstep(0.0, aaY * 2.0, abs(bw.y - (uSuitNeck.y + 0.02)));
  diffuseColor.rgb *= 1.0 - 0.25 * edge * inCol;
  // tie: knot under the collar, blade widening a little down the V, centred
  float tw = mix(0.0165, 0.012, t);
  float inTie = (1.0 - smoothstep(tw - aaX, tw + aaX, dx)) * smoothstep(yBot + 0.045 - aaY, yBot + 0.045 + aaY, bw.y) * (1.0 - smoothstep(uSuitNeck.y + 0.012 - aaY, uSuitNeck.y + 0.012 + aaY, bw.y)) * frontK;
  diffuseColor.rgb = mix(diffuseColor.rgb, uSuitTie, inTie);
  // knot: slightly darker
  float knot = inTie * smoothstep(uSuitNeck.y - 0.005, uSuitNeck.y + 0.005, bw.y);
  diffuseColor.rgb *= 1.0 - 0.15 * knot;
}
`;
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
    // (QA r5 F1) the shirt V, the tie and the shirt collar are PAINTED in the body's own cloth shader in bind-pose metres
    // (analytic shapes, anti-aliased with fwidth): no separate meshes, so no paper-shard edges or z-fighting with the jacket,
    // clean at 3–5 m and in close-ups. And the neck's skin colour no longer bleeds over the shoulders: below the collar line
    // every non-hand, non-head vertex of the chest/shoulders is repainted the jacket colour (the dress paint mixes colours by
    // skin weight, so the neck bone's share smeared skin over the lapels).
    let body: THREE.SkinnedMesh | null = null;
    o.traverse((m) => {
      const sm = m as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh && sm.geometry.attributes.inflate && !body) body = sm;
    });
    if (body) {
      const sm = body as THREE.SkinnedMesh;
      const g = sm.geometry, ps = g.attributes.position, colA = g.attributes.color as THREE.BufferAttribute | undefined;
      const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const bones = sm.skeleton.bones.map((b) => b.name);
      const mw = sm.matrixWorld.clone(), v = new THREE.Vector3();
      if (colA) {
        // jacket colour: a vertex fully on spine_03
        let jc: [number, number, number] | null = null;
        for (let i = 0; i < ps.count && !jc; i++) if (bones[si.getComponent(i, 0)] === "spine_03" && sw.getComponent(i, 0) > 0.995) jc = [colA.getX(i), colA.getY(i), colA.getZ(i)];
        if (jc) {
          for (let i = 0; i < ps.count; i++) {
            v.fromBufferAttribute(ps, i).applyMatrix4(mw);
            if (v.y > ny + 0.05 || v.y < ny - 0.4) continue;
            let skinW = 0;
            for (let q = 0; q < 4; q++) {
              const bn = bones[si.getComponent(i, q)] ?? "";
              if (bn === "Head" || /^(hand|index|middle|pinky|ring|thumb)_/.test(bn)) skinW += sw.getComponent(i, q);
            }
            if (skinW > 0.15) continue;
            const rad = Math.hypot(v.x, (v.z - nz) * 0.9);
            if (v.y < ny || rad > 0.075) colA.setXYZ(i, jc[0], jc[1], jc[2]);
          }
          colA.needsUpdate = true;
        }
      }
      const tieC = new THREE.Color(tie), shirtC = new THREE.Color("#E4E2DC");
      for (const mm of Array.isArray(sm.material) ? sm.material : [sm.material]) {
        const prev = mm.onBeforeCompile, prevKey = mm.customProgramCacheKey.bind(mm);
        mm.onBeforeCompile = (sh, rr) => {
          prev.call(mm, sh, rr);
          sh.uniforms.uSuitBind = { value: mw };
          sh.uniforms.uSuitNeck = { value: new THREE.Vector3(0, ny, nz) };
          sh.uniforms.uSuitShirt = { value: shirtC };
          sh.uniforms.uSuitTie = { value: tieC };
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform mat4 uSuitBind;\nuniform vec3 uSuitNeck, uSuitShirt, uSuitTie;")
            .replace("#include <color_fragment>", "#include <color_fragment>\n" + SUIT_GLSL);
        };
        mm.customProgramCacheKey = () => prevKey() + "|suitV";
      }
    }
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
export type DAct = "write" | "read" | "listen" | "whisper" | "lap" | "rest";
/** per-person variety (QA r5 F1.3 "rows look cloned"): lean, head yaw/pitch offsets, hand spread, speed of the idle */
type Spec = { seat: DSeat; seed: number; act: DAct; ph: number; side: 1 | -1; lean: number; yaw: number; pitch: number; spread: number; speed: number };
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
    const TABLE_ACTS: DAct[] = ["write", "read", "listen", "lap", "whisper", "read", "write", "listen"];
    let act: DAct = o.actions === false ? "rest" : !s.table ? (x < 0.6 ? "listen" : "rest") : TABLE_ACTS[Math.floor(x * TABLE_ACTS.length) % TABLE_ACTS.length];
    // no two neighbours (consecutive seats of one row) in the same action
    const prev = out[out.length - 1];
    if (prev && prev.seat.i === s.i - 1 && prev.act === act && o.actions !== false) {
      const k = TABLE_ACTS.indexOf(act);
      act = s.table ? TABLE_ACTS[(k + 1 + Math.floor(r() * 3)) % TABLE_ACTS.length] : act === "listen" ? "rest" : "listen";
      if (act === prev.act) act = act === "read" ? "lap" : "read";
    }
    out.push({
      seat: s, seed: 200 + ((s.i * 7 + base * 13) % 97), act, ph: r() * 10, side: r() < 0.5 ? 1 : -1,
      lean: (r() - 0.4) * 0.2, yaw: (r() - 0.5) * 0.9, pitch: (r() - 0.5) * 0.3, spread: (r() - 0.5) * 0.08, speed: 0.75 + r() * 0.5,
    });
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
  const tt = t * s.speed + s.ph;
  const BT = topY + 0.008;
  // anchors (world) for each action; palm lands ~5 cm beyond the anchor toward the object (palmFix): v is set 5 cm short
  let l: V3, r: V3, look: V3 | undefined, lookK = 0.5, lean = 0.36;
  const pose: "write" | "table" = s.act === "write" ? "write" : "table";
  if (!st.table) {
    // advisers' row: palms on the thighs
    // advisers' row: hands on the thighs or on the chair arms (armrest top 0.70 m, 0.25 m either side), varied per person
    const at = (u: number): V3 => [st.x + f[0] * 0.24 + rv[0] * u, 0.64, st.z + f[1] * 0.24 + rv[1] * u];
    const arm = (sx: number): V3 => [st.x + f[0] * 0.02 + rv[0] * 0.25 * sx, 0.705, st.z + f[1] * 0.02 + rv[1] * 0.25 * sx];
    const v = s.seed % 3;
    l = v === 2 ? arm(-1) : at(-0.1);
    r = v === 0 ? at(0.1) : arm(1);
    lean = v === 0 ? 0.14 : 0.04;
    // "rest" still looks somewhere: across the table, offset per person (yaw/pitch below)
    look = s.act === "listen" ? listenAt : [st.x + f[0] * 4, 1.1, st.z + f[1] * 4];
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
    look = s.act === "listen" ? listenAt : [st.x + f[0] * 4, 1.15, st.z + f[1] * 4];
    lookK = 0.55 + 0.15 * Math.sin(tt * 0.3);
    lean = 0.3 + 0.03 * Math.sin(tt * 0.5);
  }
  if (s.act === "lap" && st.table) {
    // one hand on the table edge, the other resting on the thigh; head turned toward the speaker
    l = [st.x + f[0] * 0.3 - rv[0] * 0.1, 0.65, st.z + f[1] * 0.3 - rv[1] * 0.1];
    r = seatPoint(st, 0.16, 0.05, BT);
    look = listenAt;
    lookK = 0.5 + 0.1 * Math.sin(tt * 0.3);
    lean = 0.18;
  }
  // per-person variety: lean, hand spread, and a head yaw/pitch offset applied to the look target
  lean += s.lean;
  if (st.table && s.act !== "write") {
    l = [l[0] - rv[0] * s.spread, l[1], l[2] - rv[1] * s.spread];
    r = [r[0] + rv[0] * s.spread * 0.6, r[1], r[2] + rv[1] * s.spread * 0.6];
  }
  if (look === listenAt) {
    // a speaker behind this delegate's back would twist the neck: look across the table instead
    const dx = listenAt[0] - st.x, dz = listenAt[2] - st.z, d = Math.hypot(dx, dz) || 1;
    if ((dx * f[0] + dz * f[1]) / d < 0.2) look = [st.x + f[0] * 4 + rv[0] * s.side, 1.2, st.z + f[1] * 4 + rv[1] * s.side];
  }
  if (look) look = [look[0] + rv[0] * s.yaw, look[1] + s.pitch, look[2] + rv[1] * s.yaw];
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
