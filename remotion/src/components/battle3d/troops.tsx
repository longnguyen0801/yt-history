// Generic, faceless soldiers and porters built on the CC0 Quaternius "Universal Animation Library" mannequin
// (see assets.csv). Uniform colours are applied in code; helmets / hats / packs are hung on the bones here.
// Never a real person: no faces, no names, no insignia.
import React, { useCallback } from "react";
import * as THREE from "three";
import { Model } from "./assets";
import { V3 } from "./Stage";
import { rng, shade, lizardTex } from "./tex";

export const MANNEQUIN = "battle3d/models/char_ual_mannequin.glb";
/** continuous-skin body on the same skeleton (Quaternius Universal Base Characters, CC0); null = use the mannequin */
export const BASE_BODY: string | null = "battle3d/models/char_base_male.glb";

export type Side = "french" | "pavn" | "porter";
const SKIN = ["#A77E5C", "#9A7352", "#B38966", "#8E6849"];

const mat = (c: string, rough = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });

/** Hang an object on a bone so that, in the bind pose, it sits at `offset` (world metres) from the bone, upright. */
const hang = (root: THREE.Object3D, boneName: string, obj: THREE.Object3D, offset: V3) => {
  root.updateMatrixWorld(true);
  const bone = root.getObjectByName(boneName);
  if (!bone) return;
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  bone.matrixWorld.decompose(wp, wq, ws);
  const holder = new THREE.Group();
  holder.quaternion.copy(wq).invert();
  holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
  holder.position.copy(new THREE.Vector3(...offset).applyQuaternion(wq.clone().invert()).divide(ws));
  holder.add(obj);
  bone.add(holder);
};

// ---------- uniforms: rigid cloth pieces fitted bone-to-bone in the bind pose, so they follow every animation ----------
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const cm = (c: string, rough = 0.95) => {
  const k = c + rough;
  if (!matCache.has(k)) matCache.set(k, mat(c, rough));
  return matCache.get(k)!;
};
const wpos = (root: THREE.Object3D, name: string) => {
  const b = root.getObjectByName(name);
  return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld) : null;
};
/** parent `obj` (built in world metres, bind pose) to a bone without moving it */
const attachWorld = (root: THREE.Object3D, boneName: string, obj: THREE.Object3D) => {
  const bone = root.getObjectByName(boneName);
  if (!bone) return;
  obj.updateMatrix();
  const m = new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(obj.matrix);
  const holder = new THREE.Group();
  m.decompose(holder.position, holder.quaternion, holder.scale);
  holder.add(obj);
  obj.position.set(0, 0, 0);
  obj.quaternion.identity();
  obj.scale.set(1, 1, 1);
  bone.add(holder);
};
type Seg = { bone: string; to: string; r: number; color: string; from?: number; till?: number; sx?: number; sz?: number; rough?: number; camo?: boolean };
let camoMat: THREE.MeshStandardMaterial | null = null;
const camoMaterial = () => {
  if (!camoMat) {
    const t = lizardTex().clone();
    t.needsUpdate = true;
    t.repeat.set(1.6, 1.6);
    camoMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }
  return camoMat;
};
/** capsule (or flattened capsule) along bone -> child, between fractions from..till of the segment */
const segment = (root: THREE.Object3D, s: Seg) => {
  const a = wpos(root, s.bone), b = wpos(root, s.to);
  if (!a || !b) return;
  const dir = b.clone().sub(a);
  const p0 = a.clone().addScaledVector(dir, s.from ?? 0), p1 = a.clone().addScaledVector(dir, s.till ?? 1);
  const len = Math.max(0.01, p0.distanceTo(p1));
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(s.r, len, 6, 14), s.camo ? camoMaterial() : cm(s.color, s.rough));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.scale.set(s.sx ?? 1, 1, s.sz ?? 1);
  // orient: capsule axis = segment; keep its local x roughly along world x (sideways), z = front
  const up = p1.clone().sub(p0).normalize();
  const side = new THREE.Vector3(1, 0, 0).sub(up.clone().multiplyScalar(up.x)).normalize();
  const front = new THREE.Vector3().crossVectors(side, up).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, front));
  g.position.copy(p0).add(p1).multiplyScalar(0.5);
  g.add(mesh);
  attachWorld(root, s.bone, g);
};
const piece = (root: THREE.Object3D, bone: string, geo: THREE.BufferGeometry, color: string, at: THREE.Vector3, rot: [number, number, number] = [0, 0, 0], rough = 0.95) => {
  const m = new THREE.Mesh(geo, cm(color, rough));
  m.castShadow = true;
  m.position.copy(at);
  m.rotation.set(...rot);
  attachWorld(root, bone, m);
};

const UNIFORM: Record<Side, { jacket: string; trousers: string; boots: string; belt: string; sleeve: number; trouserTill: number; boot: "boot" | "sandal" }> = {
  french: { jacket: "#56593F", trousers: "#4F5239", boots: "#2B241C", belt: "#3A3224", sleeve: 0.92, trouserTill: 0.92, boot: "boot" },
  pavn: { jacket: "#77744E", trousers: "#6C6945", boots: "#1C1B19", belt: "#4A3F2C", sleeve: 0.9, trouserTill: 0.97, boot: "sandal" },
  porter: { jacket: "#5E4330", trousers: "#1F1D1B", boots: "#25221E", belt: "#5A4A32", sleeve: 0.5, trouserTill: 0.55, boot: "sandal" },
};

/**
 * The free base body is a "superhero" build. Bring it to an ordinary build in the bind pose (the skeleton is untouched, so
 * every clip still fits): thinner chest and back, narrower deltoids, slimmer upper arms and neck.
 * Each vertex moves towards its bones' axis, weighted by its skin weights.
 */
const SLIM: Record<string, { to: string; k: number; kz?: number }> = {
  spine_01: { to: "spine_02", k: 0.93, kz: 0.92 },
  spine_02: { to: "spine_03", k: 0.82, kz: 0.78 },
  spine_03: { to: "neck_01", k: 0.8, kz: 0.72 },
  clavicle_l: { to: "upperarm_l", k: 0.72 },
  clavicle_r: { to: "upperarm_r", k: 0.72 },
  upperarm_l: { to: "lowerarm_l", k: 0.76 },
  upperarm_r: { to: "lowerarm_r", k: 0.76 },
  lowerarm_l: { to: "hand_l", k: 0.86 },
  lowerarm_r: { to: "hand_r", k: 0.86 },
  neck_01: { to: "Head", k: 0.88 },
  thigh_l: { to: "calf_l", k: 0.94 },
  thigh_r: { to: "calf_r", k: 0.94 },
};
const slimBody = (root: THREE.Object3D, sm: THREE.SkinnedMesh, g: THREE.BufferGeometry) => {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(sm.matrixWorld).invert();
  const local = (name: string) => {
    const b = root.getObjectByName(name);
    return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv) : null;
  };
  const axes = new Map<number, { a: THREE.Vector3; d: THREE.Vector3; k: number; kz: number }>();
  sm.skeleton.bones.forEach((b, idx) => {
    const S = SLIM[b.name];
    if (!S) return;
    const a = local(b.name), c = local(S.to);
    if (!a || !c) return;
    axes.set(idx, { a, d: c.clone().sub(a).normalize(), k: S.k, kz: S.kz ?? S.k });
  });
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const p = new THREE.Vector3(), out = new THREE.Vector3(), off = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    out.copy(p);
    for (let q = 0; q < 4; q++) {
      const w = sw.getComponent(i, q);
      const ax = axes.get(si.getComponent(i, q));
      if (!ax || w <= 0) continue;
      // offset from the bone axis, shrunk (front-back shrunk more on the torso: pectorals and back)
      off.copy(p).sub(ax.a);
      off.addScaledVector(ax.d, -off.dot(ax.d));
      const dz = off.z * (1 - ax.kz), dxy = new THREE.Vector3(off.x, off.y, 0).multiplyScalar(1 - ax.k);
      out.x -= w * dxy.x;
      out.y -= w * dxy.y;
      out.z -= w * dz;
    }
    pos.setXYZ(i, out.x, out.y, out.z);
  }
  pos.needsUpdate = true;
};

/** Simple, generic face (no likeness): eyes, brows, nose, mouth, ears, hair, fitted to the head of this mesh. */
const face = (o: THREE.Object3D, seed: number, skin: THREE.Color, hairOnly = false) => {
  const r = rng(seed * 31 + 7);
  const min = new THREE.Vector3(1e9, 1e9, 1e9), max = new THREE.Vector3(-1e9, -1e9, -1e9), v = new THREE.Vector3();
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    if (/eye|hair|brow/i.test((Array.isArray(sm.material) ? sm.material[0] : sm.material).name)) return;
    const pos = sm.geometry.attributes.position, si = sm.geometry.attributes.skinIndex, sw = sm.geometry.attributes.skinWeight;
    for (let i = 0; i < pos.count; i++) {
      const b = sm.skeleton.bones[si.getComponent(i, 0)];
      if (!b || b.name !== "Head" || sw.getComponent(i, 0) < 0.6) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(sm.matrixWorld);
      min.min(v);
      max.max(v);
    }
  });
  if (min.x > max.x) return;
  const c = min.clone().add(max).multiplyScalar(0.5), size = max.clone().sub(min);
  const fz = max.z, ey = c.y - size.y * 0.04, ex = size.x * 0.19;
  const dark = "#1B1714", hair = ["#15120F", "#221B15", "#0F0D0B"][seed % 3];
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  if (hairOnly) {
    // short cropped hair on a body whose face is already modelled
    const capG = new THREE.SphereGeometry(Math.max(size.x, size.z) * 0.53, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    capG.scale(size.x / Math.max(size.x, size.z), (size.y * 0.5) / (Math.max(size.x, size.z) * 0.53), size.z / Math.max(size.x, size.z));
    piece(o, "Head", capG, hair, at(c.x, c.y + size.y * 0.12, c.z - size.z * 0.05), [-0.3, 0, 0]);
    return;
  }
  for (const sx of [-1, 1]) {
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.06, 12, 8), "#E9E2D2", at(c.x + sx * ex, ey, fz - size.z * 0.04), [0, 0, 0], 0.4);
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.036, 10, 6), dark, at(c.x + sx * ex, ey, fz - size.z * 0.004), [0, 0, 0], 0.3);
    piece(o, "Head", new THREE.BoxGeometry(size.x * 0.2, size.y * 0.03, size.z * 0.05), hair, at(c.x + sx * ex, ey + size.y * 0.1, fz - size.z * 0.03), [0, 0, -sx * (0.04 + r() * 0.06)]);
    piece(o, "Head", new THREE.SphereGeometry(size.x * 0.11, 10, 8), skin.getStyle(), at(c.x + sx * size.x * 0.5, c.y, c.z), [0, 0, 0]);
  }
  const nose = new THREE.SphereGeometry(size.x * 0.07, 10, 8);
  nose.scale(0.85, 1.25, 1.1);
  piece(o, "Head", nose, shade(skin.getStyle(), 0.92).getStyle(), at(c.x, c.y - size.y * 0.14, fz - size.z * 0.01));
  const lips = new THREE.CapsuleGeometry(size.y * 0.014, size.x * 0.18, 4, 8);
  lips.rotateZ(Math.PI / 2);
  piece(o, "Head", lips, "#7A4436", at(c.x, c.y - size.y * 0.24, fz - size.z * 0.035), [0, 0, (r() - 0.5) * 0.08]);
  // hair: a cap on the top and back of the head
  const capG = new THREE.SphereGeometry(Math.max(size.x, size.z) * 0.54, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  capG.scale(size.x / Math.max(size.x, size.z), (size.y * 0.55) / (Math.max(size.x, size.z) * 0.54), size.z / Math.max(size.x, size.z));
  piece(o, "Head", capG, hair, at(c.x, c.y + size.y * 0.08, c.z - size.z * 0.04), [-0.25, 0, 0]);
};

export const dress = (o: THREE.Object3D, side: Side, seed: number, smoothBody = false) => {
  const r = rng(seed * 13 + 5);
  const U = UNIFORM[side];
  const J = shade(U.jacket, 0.9 + r() * 0.2).getStyle(), T = shade(U.trousers, 0.9 + r() * 0.2).getStyle();
  o.updateMatrixWorld(true);
  const camoOn = side === "french" && seed % 5 !== 4;
  // paint the body itself by bone: skin on head and hands, jacket on torso and arms, trousers on legs, boots on feet
  const skin = new THREE.Color(SKIN[seed % SKIN.length]);
  const cJ = new THREE.Color(J), cT = new THREE.Color(T), cB = new THREE.Color(U.boots);
  const regionColor = (bone: string): THREE.Color => {
    if (bone === "Head" || bone === "neck_01" || /^(hand|index|middle|pinky|ring|thumb)_/.test(bone)) return skin;
    if (bone.startsWith("lowerarm")) return side === "porter" ? skin : cJ;
    if (bone.startsWith("upperarm") || bone.startsWith("clavicle") || bone.startsWith("spine")) return cJ;
    if (bone.startsWith("calf")) return side === "porter" ? skin : cT;
    if (bone.startsWith("foot") || bone.startsWith("ball")) return U.boot === "boot" ? cB : skin;
    return cT; // pelvis, thighs, root
  };
  o.traverse((m) => {
    const sm = m as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const mname = (Array.isArray(sm.material) ? sm.material[0] : sm.material).name;
    if (/eye|hair|brow/i.test(mname)) return; // modelled eyes and eyebrows keep their own colours
    const g = sm.geometry.clone();
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (smoothBody) slimBody(o, sm, g);
    const col = new Float32Array(si.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < si.count; i++) {
      c.setRGB(0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (w <= 0) continue;
        const b = sm.skeleton.bones[si.getComponent(i, k)];
        c.add(regionColor(b ? b.name : "").clone().multiplyScalar(w));
      }
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    // camouflage mask: 1 where the cloth is (jacket / trousers), for French paratroopers' lizard pattern
    const cam = new Float32Array(si.count);
    if (camoOn) {
      for (let i = 0; i < si.count; i++) {
        const b = sm.skeleton.bones[si.getComponent(i, 0)];
        const rc = regionColor(b ? b.name : "");
        cam[i] = rc === cJ || rc === cT ? 1 : 0;
      }
    }
    g.setAttribute("camo", new THREE.BufferAttribute(cam, 1));
    // cloth thickness: push jacket and trousers out along the normal so they read as fabric over the body,
    // not paint on the muscles (more on the torso, where the base body is most sculpted)
    const inf = new Float32Array(si.count);
    for (let i = 0; i < si.count; i++) {
      let k = 0, torso = 0;
      for (let q = 0; q < 4; q++) {
        const w = sw.getComponent(i, q);
        if (w <= 0) continue;
        const b = sm.skeleton.bones[si.getComponent(i, q)];
        const rc = regionColor(b ? b.name : "");
        if (rc === cJ || rc === cT) k += w;
        if (b && /spine|clavicle|pelvis/.test(b.name)) torso += w;
      }
      inf[i] = smoothBody ? k * (0.012 + 0.016 * torso) : 0;
    }
    g.setAttribute("inflate", new THREE.BufferAttribute(inf, 1));
    g.computeBoundingBox();
    const hgt = g.boundingBox ? g.boundingBox.max.y - g.boundingBox.min.y : 1;
    sm.geometry = g;
    const tex = camoOn ? lizardTex() : null;
    for (const mm of Array.isArray(sm.material) ? sm.material : [sm.material]) {
      mm.onBeforeCompile = (sh) => {
        sh.uniforms.tCamo = { value: tex };
        sh.uniforms.camoScale = { value: 3.2 / hgt };
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float camo;\nattribute float inflate;\nvarying float vCamo;\nvarying vec3 vObj;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += objectNormal * inflate;\nvCamo = camo;\nvObj = position;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D tCamo;\nuniform float camoScale;\nvarying float vCamo;\nvarying vec3 vObj;")
          .replace(
            "#include <color_fragment>",
            camoOn ? "#include <color_fragment>\nif (vCamo > 0.5) { vec2 cu = vec2(vObj.x + vObj.z * 0.7, vObj.y) * camoScale; diffuseColor.rgb = texture2D(tCamo, cu).rgb; }" : "#include <color_fragment>",
          );
      };
      mm.customProgramCacheKey = () => (camoOn ? "cloth-lizard" : "cloth");
    }
    const mats = Array.isArray(sm.material) ? sm.material : [sm.material];
    for (const mm of mats) {
      const sm2 = mm as THREE.MeshStandardMaterial;
      sm2.vertexColors = true;
      sm2.color.set("#ffffff");
      sm2.roughness = 0.92;
      sm2.needsUpdate = true;
    }
  });
  // cloth over the mannequin's ball joints: continuous sleeves, trouser legs and jacket, same colours as the body paint
  // (only needed on the segmented mannequin; a continuous-skin body is painted and needs no pads)
  const cloth = (sg: Omit<Seg, "color"> & { color: string }) => (smoothBody ? undefined : segment(o, { ...sg, camo: camoOn && sg.color !== U.boots && sg.color !== skin.getStyle() }));
  cloth({ bone: "spine_01", to: "spine_02", r: 0.13, color: J, sx: 1.12, sz: 0.95, from: -0.3, till: 1.3 });
  cloth({ bone: "spine_02", to: "spine_03", r: 0.138, color: J, sx: 1.14, sz: 0.98, from: -0.2, till: 1.25 });
  cloth({ bone: "spine_03", to: "neck_01", r: 0.135, color: J, sx: 1.16, sz: 0.95, till: 0.6 });
  cloth({ bone: "pelvis", to: "spine_01", r: 0.115, color: T, sx: 1.18, sz: 0.85, from: -0.3, till: 0.9 });
  for (const s of ["l", "r"]) {
    cloth({ bone: `upperarm_${s}`, to: `lowerarm_${s}`, r: 0.054, color: J, from: -0.05, till: 1.08 });
    if (side !== "porter") cloth({ bone: `lowerarm_${s}`, to: `hand_${s}`, r: 0.047, color: J, from: -0.08, till: 0.86 });
    cloth({ bone: `thigh_${s}`, to: `calf_${s}`, r: 0.078, color: T, from: 0.05, till: 1.08 });
    if (side !== "porter") cloth({ bone: `calf_${s}`, to: `foot_${s}`, r: 0.06, color: T, from: -0.08, till: U.boot === "boot" ? 0.75 : 0.95 });
  }
  face(o, seed, skin, smoothBody);
  for (const s of ["l", "r"]) {
    // trouser seams at the knee, rolled cuffs for porters
    if (side === "porter") {
      segment(o, { bone: `calf_${s}`, to: `foot_${s}`, r: 0.07, color: T, from: -0.05, till: 0.12 });
      segment(o, { bone: `lowerarm_${s}`, to: `hand_${s}`, r: 0.055, color: J, from: -0.05, till: 0.08 });
    }
    // footwear
    const f = wpos(o, `foot_${s}`), b = wpos(o, `ball_${s}`);
    if (f && b) {
      const mid = f.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(0.035, mid.y - 0.04);
      const yaw = Math.atan2(b.x - f.x, b.z - f.z);
      if (U.boot === "boot") {
        segment(o, { bone: `calf_${s}`, to: `foot_${s}`, r: 0.066, color: U.boots, from: 0.7, till: 1.0, rough: 0.6 });
      } else {
        piece(o, `foot_${s}`, new THREE.BoxGeometry(0.1, 0.02, 0.26), U.boots, mid.clone().setY(0.012), [0, yaw, 0]);
      }
    }
  }
  // belt, pouches, canteen
  const sp = wpos(o, "spine_01"), pv = wpos(o, "pelvis"), ch = wpos(o, "spine_03"), nk = wpos(o, "neck_01");
  if (sp && pv) {
    const bp = sp.clone().lerp(pv, 0.35);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 6, 20), cm(U.belt, 0.7));
    belt.scale.set(1.2, 0.86, 1);
    belt.rotation.x = Math.PI / 2;
    const g = new THREE.Group();
    g.position.copy(bp);
    g.add(belt);
    attachWorld(o, "spine_01", g);
    if (side !== "porter") {
      for (const dx of [-0.09, 0.09]) piece(o, "spine_01", new THREE.BoxGeometry(0.075, 0.08, 0.04), shade(U.belt, 1.15).getStyle(), bp.clone().add(new THREE.Vector3(dx, -0.005, 0.14)));
      const cant = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), cm(side === "french" ? "#4A4D3A" : "#5B5A44", 0.6));
      cant.position.copy(bp.clone().add(new THREE.Vector3(0.19, -0.08, -0.04)));
      cant.castShadow = true;
      attachWorld(o, "pelvis", cant);
    }
  }
  if (ch && nk) {
    // collar (only needed on the mannequin, the base body has a neck)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 16), cm(J));
    collar.rotation.x = Math.PI / 2;
    const g = new THREE.Group();
    g.position.copy(ch.clone().lerp(nk, 0.85));
    g.add(collar);
    if (!smoothBody) attachWorld(o, "spine_03", g);
    if (side !== "porter") {
      // chest pockets and webbing straps
      for (const dx of [-0.075, 0.075]) piece(o, "spine_03", new THREE.BoxGeometry(0.09, 0.1, 0.03), shade(J, 0.85).getStyle(), ch.clone().add(new THREE.Vector3(dx, -0.02, 0.13)));
      for (const dx of [-0.075, 0.075]) piece(o, "spine_03", new THREE.BoxGeometry(0.03, 0.4, 0.012), U.belt, ch.clone().add(new THREE.Vector3(dx, -0.12, 0.155)), [0.08, 0, 0], 0.7);
    } else {
      // porter: a cloth bundle tied across the back
      piece(o, "spine_03", new THREE.BoxGeometry(0.26, 0.18, 0.12), "#7A6A4E", ch.clone().add(new THREE.Vector3(0, -0.06, -0.17)));
    }
  }
};

// US-pattern M1 steel helmet (deep dome, small lip) with a net; or the soft "chapeau de brousse" bush hat
const helmetFrench = (c: string) => {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.75));
  dome.scale.set(1, 1.02, 1.1);
  dome.position.y = -0.03;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.143, 0.012, 6, 20), mat(shade(c, 0.85).getStyle(), 0.7));
  lip.rotation.x = Math.PI / 2;
  lip.scale.set(1, 1.1, 1);
  lip.position.y = -0.03;
  const net = new THREE.Mesh(new THREE.SphereGeometry(0.146, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#3A3B2C", wireframe: true }));
  net.scale.set(1, 1.02, 1.1);
  net.position.y = -0.03;
  g.add(dome, lip, net);
  return g;
};
const bushHat = (c: string) => {
  const g = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 14), mat(c));
  crown.position.y = 0.01;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(c));
  top.scale.set(1, 0.35, 1);
  top.position.y = 0.06;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.012, 18), mat(shade(c, 0.95).getStyle()));
  brim.position.y = -0.035;
  brim.rotation.z = 0.06;
  g.add(crown, top, brim);
  return g;
};
const headscarf = () => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), mat("#1E1C1A"));
  m.scale.set(1.08, 1.05, 1.15);
  m.position.y = -0.04;
  return m;
};
const helmetPavn = (c: string, seed: number) => {
  const r = rng(seed);
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(c));
  dome.scale.set(1, 0.62, 1.1);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.015, 14), mat(c));
  g.add(dome, brim);
  // camouflage leaves
  for (let i = 0; i < 18; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035 + r() * 0.02, 5, 3), mat(shade("#5E7044", 0.8 + r() * 0.4).getStyle()));
    const a = r() * Math.PI * 2, rr = 0.05 + r() * 0.1;
    leaf.position.set(Math.cos(a) * rr, 0.06 + r() * 0.03, Math.sin(a) * rr);
    leaf.scale.set(1.6, 0.35, 0.8);
    leaf.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6);
    g.add(leaf);
  }
  return g;
};
const conicalHat = () => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.17, 24, 3, true), mat("#BFAF80"));
  m.material.side = THREE.DoubleSide;
  m.position.y = 0.06;
  return m;
};
const pack = (c: string, w = 0.3, h = 0.36, d = 0.16) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));

// ---------- poses layered on top of the animation clips ----------
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
/** rotate `bone` (in world space) so that its child points at a world target */
const aimBone = (root: THREE.Object3D, bone: string, child: string, target: THREE.Vector3) => {
  const b = root.getObjectByName(bone), c = root.getObjectByName(child);
  if (!b || !c || !b.parent) return;
  b.updateWorldMatrix(true, true);
  const bp = _v1.setFromMatrixPosition(b.matrixWorld);
  const cur = _v2.setFromMatrixPosition(c.matrixWorld).sub(bp).normalize();
  const want = target.clone().sub(bp).normalize();
  _q1.setFromUnitVectors(cur, want);
  b.getWorldQuaternion(_q2);
  b.parent.getWorldQuaternion(_q3);
  b.quaternion.copy(_q3.invert().multiply(_q1.multiply(_q2)));
  b.updateWorldMatrix(false, true);
};
const boneLocal = (root: THREE.Object3D, name: string) => {
  const b = root.getObjectByName(name);
  if (!b) return new THREE.Vector3();
  return root.worldToLocal(new THREE.Vector3().setFromMatrixPosition(b.matrixWorld));
};
/** arms placed by targets given in the character's own space (metres, facing +z) relative to each shoulder */
const armsTo = (root: THREE.Object3D, targets: { l: { elbow: V3; hand: V3 }; r: { elbow: V3; hand: V3 } }) => {
  root.updateWorldMatrix(true, true);
  for (const s of ["l", "r"] as const) {
    const sh = boneLocal(root, `upperarm_${s}`);
    const T = targets[s];
    aimBone(root, `upperarm_${s}`, `lowerarm_${s}`, root.localToWorld(sh.clone().add(new THREE.Vector3(...T.elbow))));
    aimBone(root, `lowerarm_${s}`, `hand_${s}`, root.localToWorld(sh.clone().add(new THREE.Vector3(...T.hand))));
  }
};
/** two-bone IK: put the hand at `target` (character space), elbow bending towards `pole` (character space) */
const ikArm = (root: THREE.Object3D, side: "l" | "r", target: V3, pole: V3, palm = 0) => {
  root.updateWorldMatrix(true, true);
  const S = boneLocal(root, `upperarm_${side}`), E0 = boneLocal(root, `lowerarm_${side}`), H0 = boneLocal(root, `hand_${side}`);
  const a = S.distanceTo(E0), b = E0.distanceTo(H0);
  const T = new THREE.Vector3(...target);
  // the hand bone is the wrist: stop the wrist short of the grip point by the palm length
  if (palm > 0) T.addScaledVector(T.clone().sub(S).normalize(), -palm);
  const toT = T.clone().sub(S);
  const d = Math.min(toT.length(), (a + b) * 0.999);
  const dir = toT.normalize();
  const T2 = S.clone().addScaledVector(dir, d);
  // elbow position from the law of cosines, in the plane towards the pole hint
  const x = (a * a - b * b + d * d) / (2 * d);
  const hgt = Math.sqrt(Math.max(0, a * a - x * x));
  const P = new THREE.Vector3(...pole).sub(S);
  const perp = P.sub(dir.clone().multiplyScalar(P.dot(dir))).normalize();
  const E = S.clone().addScaledVector(dir, x).addScaledVector(perp, hgt);
  aimBone(root, `upperarm_${side}`, `lowerarm_${side}`, root.localToWorld(E));
  aimBone(root, `lowerarm_${side}`, `hand_${side}`, root.localToWorld(T2));
};
export type PoseName = "pull" | "aim" | "bike";
/** hand targets in the character's own space (metres, facing +z, right side = -x) for IK poses */
const IK_POSES: Partial<Record<PoseName, { l: { hand: V3; pole: V3 }; r: { hand: V3; pole: V3 } }>> = {
  // walking on the LEFT of a loaded bicycle: left hand on the near handlebar grip, right hand on the saddle
  // targets are in the UNleaned frame (the bike does not lean with the man): left hand round the handlebar grip,
  // right hand resting on the rice sack hung on the near side of the bike
  bike: { l: { hand: [-0.04, 1.0, 0.66], pole: [0.45, 0.8, 0.2] }, r: { hand: [-0.2, 0.86, 0.12], pole: [0.05, 1.0, -0.3] } },
};
// hands gripping a rope that runs over the right shoulder, in front of the chest
export const PULL_HAND: V3 = [0.0, 1.28, 0.24];
const POSES: Record<"pull" | "aim", Parameters<typeof armsTo>[1]> = {
  // character faces +z, so its right side is -x: "towards the centre" is +x for the right arm, -x for the left
  pull: { r: { elbow: [0.02, -0.27, 0.12], hand: [0.16, -0.12, 0.28] }, l: { elbow: [-0.02, -0.27, 0.15], hand: [-0.12, -0.08, 0.33] } },
  aim: { r: { elbow: [0.0, -0.25, 0.06], hand: [0.08, -0.08, 0.25] }, l: { elbow: [-0.15, -0.3, 0.3], hand: [-0.28, -0.06, 0.58] } },
};

export const Trooper: React.FC<{
  side: Side;
  pos: V3;
  rotY?: number;
  clip: string;
  t: number;
  seed?: number;
  hat?: boolean;
  scale?: number;
  pose?: PoseName;
  /** forward lean (rad) about the feet, e.g. straining on a rope */
  lean?: number;
  /** when aiming: seconds between shots (muzzle flash on the rifle in the hands) */
  shootEvery?: number;
  /** world-space anchors the hands must hold (e.g. a handlebar grip): overrides the pose's built-in targets */
  reach?: { l?: React.RefObject<THREE.Object3D | null>; r?: React.RefObject<THREE.Object3D | null> };
}> = ({ side, pos, rotY = 0, clip, t, seed = 1, hat = true, scale = 1, pose, lean = 0, shootEvery, reach }) => {
  const r = rng(seed * 7 + 3);
  const cloth = SKIN[seed % SKIN.length]; // the mannequin is the body; the uniform is dressed on top
  const joints = shade(cloth, 0.92).getStyle();
  const recolor = useCallback((m: string) => (m === "M_Main" ? cloth : m === "M_Joints" ? joints : undefined), [cloth, joints]);
  const attach = useCallback(
    (o: THREE.Object3D) => {
      // remember each hand's bind-pose orientation (palm down) in the character's own space
      o.updateMatrixWorld(true);
      const bindHand: Record<string, THREE.Quaternion> = {};
      for (const s2 of ["l", "r"]) {
        const h = o.getObjectByName(`hand_${s2}`);
        if (h) bindHand[s2] = h.getWorldQuaternion(new THREE.Quaternion());
      }
      o.userData.bindHand = bindHand;
      dress(o, side, seed, !!BASE_BODY);
      if (hat) {
        const h =
          side === "french"
            ? seed % 2
              ? helmetFrench(shade("#4A4E38", 0.9 + r() * 0.2).getStyle())
              : bushHat(shade("#8C8760", 0.85 + r() * 0.25).getStyle())
            : side === "pavn"
              ? helmetPavn("#8E8A5E", seed)
              : seed % 4 === 1
                ? headscarf()
                : conicalHat();
        hang(o, "Head", h, [0, side === "french" && !(seed % 2) ? 0.19 : side === "pavn" ? 0.155 : 0.17, -0.005]);
      }
      if (pose === "aim") {
        // rifle carried in the hands: positioned each frame from the right shoulder
        const rifle = new THREE.Group();
        rifle.name = "handRifle";
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.5), mat("#5A4128", 0.8));
        stock.position.z = 0.05;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.55, 6), mat("#25241F", 0.5));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.02, 0.55);
        const flash = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFE2A0").multiplyScalar(8), transparent: true, opacity: 0.95, toneMapped: false }));
        flash.name = "muzzle";
        flash.rotation.x = Math.PI / 2;
        flash.position.set(0, 0.02, 0.98);
        flash.visible = false;
        flash.layers.set(2);
        rifle.add(stock, barrel, flash);
        o.add(rifle);
      }
      if (side !== "porter") {
        const p = pack(shade(side === "french" ? "#4B4E3A" : "#6F6A48", 0.9 + r() * 0.2).getStyle());
        hang(o, "spine_03", p, [0, 0.02, -0.17]);
        const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), mat(side === "french" ? "#5C5A45" : "#8A8466"));
        roll.rotation.z = Math.PI / 2;
        hang(o, "spine_03", roll, [0, 0.22, -0.18]);
        if (side === "pavn") {
          // camouflage sprigs tucked into the pack
          for (let i = 0; i < 6; i++) {
            const leaf = new THREE.Mesh(new THREE.TetrahedronGeometry(0.07, 0), mat(shade("#5E7044", 0.8 + r() * 0.4).getStyle()));
            leaf.rotation.set(r() * 3, r() * 3, r() * 3);
            hang(o, "spine_03", leaf, [(r() - 0.5) * 0.25, 0.15 + r() * 0.2, -0.22 - r() * 0.05]);
          }
        }
        // rifle slung diagonally across the back: wooden stock + dark barrel
        const rifle = new THREE.Group();
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.07), mat("#5A4128", 0.8));
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), mat("#25241F", 0.5));
        barrel.position.y = 0.52;
        rifle.add(stock, barrel);
        rifle.rotation.z = side === "french" ? 0.55 : -0.55;
        if (pose !== "aim") hang(o, "spine_03", rifle, [0, -0.05, -0.27]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [side, seed, hat, pose],
  );
  const poseFn = useCallback(
    (o: THREE.Object3D, tt: number) => {
      if (!pose) return;
      if (lean) {
        // lean = bend at the hips and back only; legs stay on the ground (tilting the whole body pushed the front foot into the earth)
        o.updateWorldMatrix(true, true);
        const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        for (const [bn, f] of [["spine_01", 0.3], ["spine_02", 0.35], ["spine_03", 0.35]] as const) {
          const b = o.getObjectByName(bn);
          if (!b || !b.parent) continue;
          const qw = new THREE.Quaternion().setFromAxisAngle(axis, lean * f).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
          b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw));
          b.updateWorldMatrix(false, true);
        }
      }
      const ik = IK_POSES[pose];
      if (ik) {
        // small sway with the walk so the arms are never frozen
        const sw = Math.sin(tt * 5.2 + seed) * 0.015;
        // targets are given before the body lean: rotate them into the leaned body frame
        const L = (v: V3): V3 => v; // targets are in the character's (upright) frame
        const anchor = (ref?: React.RefObject<THREE.Object3D | null>): V3 | null => {
          const a = ref?.current;
          if (!a) return null;
          a.updateWorldMatrix(true, false);
          o.updateWorldMatrix(true, false);
          return o.worldToLocal(a.getWorldPosition(new THREE.Vector3())).toArray() as V3;
        };
        // the wrist sits behind and a little above the bar the fist closes round: aim it just under the anchor
        const al = anchor(reach?.l);
        const tl = al ? ([al[0], al[1] - 0.045, al[2]] as V3) : L([ik.l.hand[0], ik.l.hand[1] + sw, ik.l.hand[2]]);
        const ar = anchor(reach?.r);
        const tr = ar ? ([ar[0], ar[1] - 0.02, ar[2]] as V3) : L([ik.r.hand[0], ik.r.hand[1] - sw, ik.r.hand[2]]);
        ikArm(o, "l", tl, L(ik.l.pole), reach?.l ? 0.075 : 0);
        ikArm(o, "r", tr, L(ik.r.pole), reach?.r ? 0.06 : 0);
        // wrists: palm down, fingers forward, so the left hand wraps round the horizontal bar and the right lies flat on the sack
        const bh = o.userData.bindHand as Record<string, THREE.Quaternion> | undefined;
        if (bh) {
          const rootQ = o.getWorldQuaternion(new THREE.Quaternion());
          for (const [s2, yaw, pitch] of [["l", -Math.PI / 2, 0.15], ["r", Math.PI / 2, 0.1]] as const) {
            const h = o.getObjectByName(`hand_${s2}`);
            if (!h || !h.parent || !bh[s2]) continue;
            const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")).multiply(bh[s2]);
            const world = rootQ.clone().multiply(want);
            const parentQ = h.parent.getWorldQuaternion(new THREE.Quaternion());
            h.quaternion.copy(parentQ.invert().multiply(world));
            h.updateWorldMatrix(false, true);
          }
        }
        return;
      }
      if (pose === "pull") {
        // tug on the rope in step with the walk
        const tug = Math.sin(tt * 2 * Math.PI * 0.9 + seed) * 0.04;
        const P = POSES.pull;
        armsTo(o, { l: { elbow: P.l.elbow, hand: [P.l.hand[0], P.l.hand[1] + tug, P.l.hand[2] - tug] }, r: { elbow: P.r.elbow, hand: [P.r.hand[0], P.r.hand[1] + tug, P.r.hand[2] - tug] } });
        return;
      }
      armsTo(o, POSES[pose as "aim"]);
      if (pose === "aim") {
        const rifle = o.getObjectByName("handRifle");
        if (rifle) {
          o.updateWorldMatrix(true, true);
          const sh = boneLocal(o, "upperarm_r");
          const per0 = shootEvery ?? 0;
          const since = per0 > 0 ? (tt + seed * 0.37) % per0 : 1;
          const kick = since < 0.25 ? Math.exp(-since * 22) : 0; // recoil: back and muzzle up, then settle
          rifle.position.set(sh.x + 0.08, sh.y - 0.04 + kick * 0.01, sh.z + 0.02 - kick * 0.06);
          rifle.rotation.set(-0.04 - kick * 0.12, 0, 0);
          const fl = rifle.getObjectByName("muzzle");
          if (fl) {
            const per = shootEvery ?? 0;
            const ph = per > 0 ? (tt + seed * 0.37) % per : 1;
            fl.visible = per > 0 && ph < 0.07;
            fl.scale.setScalar(0.8 + ((seed * 7 + Math.floor(tt * 30)) % 5) * 0.1);
          }
        }
      }
    },
    [pose, shootEvery, seed, lean, reach],
  );
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Model file={BASE_BODY ?? MANNEQUIN} animFile={MANNEQUIN} scale={scale * (0.95 + ((seed * 37) % 10) * 0.01)} clip={clip} t={t} recolor={recolor} attach={attach} pose={pose ? poseFn : undefined} />
    </group>
  );
};

/**
 * Ground speed (m/s) of each in-place clip at playback rate 1, measured from the planted foot (out/gait.mjs).
 * Play a clip at rate = moving speed / GAIT[clip], otherwise the feet slide and the walk looks jerky.
 */
export const GAIT: Record<string, number> = { Walk_Loop: 0.923, Push_Loop: 0.252, Crouch_Fwd_Loop: 0.712 };
/** clip time for a figure that has covered `metres` with clip `clip` */
export const gaitTime = (clip: string, metres: number) => metres / (GAIT[clip] ?? 1);

/** heading (rad, +x forward convention used by makePath) -> rotY for +z-forward models */
export const faceZ = (heading: number) => heading + Math.PI / 2;
