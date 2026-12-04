// Route 19 ambush figures. Generic only, no real person.
// Việt Minh infantry (U-R19-12/-13): dark long-sleeved clothes (French accounts: "black-clad", Fall p. 198), woven bamboo / palm-leaf
// hat with a cloth edge (Bảo tàng Lịch sử Quốc gia 2014), rubber sandals. NOT drawn (unsourced for Liên khu 5): cap star, leaf
// camouflage, webbing, the weapon type (hands rest in the grass; U-R19-10). No soldier1954 kit (that is the b01 ĐBP look, R2).
import React, { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Trooper, DressOpts, hang, ikArm, turnHead, curlFingers, orientHand } from "../../../../components/battle3d/troops";
import { V3 } from "../../../../components/battle3d/Stage";

const hatTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    // split-bamboo / palm weave: diagonal over-under strips, neutral (the material colour carries the hue: A26)
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#d8d8d8";
    g.fillRect(0, 0, 256, 256);
    const S = 16;
    for (let y = 0; y < 256; y += S)
      for (let x = 0; x < 256; x += S) {
        const odd = ((x + y) / S) % 2 === 0;
        g.fillStyle = odd ? "#ffffff" : "#b4b4b4";
        g.fillRect(x + 1, y + 1, S - 2, S - 2);
        g.strokeStyle = "rgba(60,60,60,0.55)";
        g.lineWidth = 1.2;
        g.beginPath();
        if (odd) for (let k = 4; k < S; k += 4) (g.moveTo(x + k, y + 1), g.lineTo(x + k, y + S - 1));
        else for (let k = 4; k < S; k += 4) (g.moveTo(x + 1, y + k), g.lineTo(x + S - 1, y + k));
        g.stroke();
      }
    t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
})();
/** woven hat: low dome (Lathe, not a hemisphere: upgradeFace hides 0.45π–0.6π spheres as old hair) + cloth-bound brim edge */
export const wovenHat = (seed: number) => {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    // brim edge → crown: radius 0.205 → 0, height 0 → 0.115, a gentle dome
    const rr = 0.158 * Math.cos(u * Math.PI * 0.5);
    const y = 0.135 * Math.sin(u * Math.PI * 0.5) * (1 - 0.1 * u);
    prof.push(new THREE.Vector2(Math.max(0.0005, rr), y));
  }
  const tone = ["#7B7452", "#736C4C", "#82795A"][seed % 3];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({ color: tone, map: hatTex(), roughness: 0.9, side: THREE.DoubleSide }));
  dome.scale.set(1, 1, 1.08);
  dome.castShadow = true;
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.011, 6, 40), new THREE.MeshStandardMaterial({ color: "#2E2C27", roughness: 0.95 }));
  edge.rotation.x = Math.PI / 2;
  edge.scale.set(1, 1.08, 1);
  edge.position.y = 0.004;
  g.add(dome, edge);
  return g;
};

const vmDress = (seed: number): DressOpts => ({
  kit: "civilian",
  jacket: ["#2C2B27", "#302E29", "#272824"][seed % 3],
  trousers: ["#292824", "#2D2B26", "#262522"][(seed + 1) % 3],
  collar: false,
  hold: true,
  // smoothed, slightly loose cloth over a slimmer body (Civilian dress lesson: no "wetsuit", no superhero build)
  garment: { slim: 0.9, extras: (o) => hang(o, "Head", wovenHat(seed), [0, 0.118, -0.012]) },
});
const DRESS_CACHE = new Map<number, DressOpts>();
const dressFor = (seed: number) => {
  let d = DRESS_CACHE.get(seed);
  if (!d) {
    d = vmDress(seed);
    DRESS_CACHE.set(seed, d);
  }
  return d;
};

/** bend the upper back BACKWARDS (chest up off the ground) by `ang` rad about the figure's own lateral axis; absolute each frame
 *  (Model restores the clip pose before `pose`, error #73) */
const ARCH_LIE: [string, number][] = [["spine_03", 0.35], ["neck_01", 0.65]];
const archBack = (o: THREE.Object3D, ang: number, parts: [string, number][] = ARCH_LIE) => {
  o.updateWorldMatrix(true, true);
  const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
  for (const [bn, f] of parts) {
    const b = o.getObjectByName(bn);
    if (!b || !b.parent) continue;
    const qw = new THREE.Quaternion().setFromAxisAngle(axis, -ang * f).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw));
    b.updateWorldMatrix(false, true);
  }
};

// ---------------------------------------------------------------------------------------------------------------
/** A GENERIC light machine gun on a bipod (U-R19-10: "súng máy" / Fall "two machine guns"; the model is unsourced, so no
 *  maker-specific magazine, sights or cooling jacket). Gun frame: +z muzzle, +y up, origin at the butt end. Anchors (named
 *  children): "grip" (pistol grip, right hand), "butt" (top of the butt, left hand), "sight" (eye ~7 cm behind). Bipod legs
 *  "legL"/"legR" are scaled each frame to reach the ground. Dull steel and dark wood (matte: error #57). */
export const buildMG = () => {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#2E2F2C", roughness: 0.75, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ color: "#3E3024", roughness: 0.85 });
  const box = (s: V3, p: V3, m: THREE.Material, rx = 0) => {
    const me = new THREE.Mesh(new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(0.012, Math.min(...s) / 2 - 0.001)), m);
    me.position.set(...p);
    me.rotation.x = rx;
    me.castShadow = true;
    g.add(me);
    return me;
  };
  box([0.042, 0.1, 0.3], [0, -0.005, 0.15], wood); // butt stock
  box([0.045, 0.035, 0.12], [0, 0.04, 0.32], wood); // comb
  box([0.052, 0.082, 0.36], [0, 0.03, 0.55], steel); // receiver
  box([0.035, 0.11, 0.045], [0, -0.06, 0.44], wood, -0.35); // pistol grip
  box([0.012, 0.04, 0.07], [0, -0.03, 0.5], steel); // trigger guard
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 10), steel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.035, 1.05);
  g.add(barrel);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.06, 10), steel);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.035, 1.38);
  g.add(muzzle);
  box([0.04, 0.02, 0.18], [0, 0.085, 0.6], steel); // top rail / carrying bar
  for (const sd of [1, -1]) {
    const leg = new THREE.Group();
    leg.name = sd > 0 ? "legL" : "legR";
    leg.position.set(sd * 0.012, 0.01, 1.12);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), steel);
    m.position.y = -0.5;
    leg.add(m);
    leg.rotation.z = sd * 0.35;
    g.add(leg);
  }
  const anchor = (name: string, p: V3) => {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(...p);
    g.add(o);
  };
  anchor("grip", [0, -0.07, 0.44]);
  anchor("butt", [0, 0.05, 0.2]);
  anchor("sight", [0, 0.1, 0.42]);
  return g;
};
/**
 * A soldier lying prone in the grass on his elbows, looking down at the road. The standing figure is laid face down by a group
 * rotation (head towards local +z of `rotY`), chest lifted by arching the back, forearms flat on the ground ahead of the shoulders
 * (IK to ground points), head turned towards `look` (world) with weight `lookK`. Breathing comes from the Idle clip (slowed).
 */
export const ProneSoldier: React.FC<{ pos: V3; rotY: number; t: number; seed: number; look: V3; lookK?: number; ground: (x: number, z: number) => number; mg?: V3 }> = ({
  pos,
  rotY,
  t,
  seed,
  look,
  lookK = 0.8,
  ground,
  mg,
}) => {
  // gunner: the gun is a world-space object placed every frame FROM HIS OWN SHOULDER (after the pose), aimed at `mg`; his hands are
  // then IK'd onto the gun's anchors (R1), cheek down to the sight
  const gun = useMemo(() => (mg ? buildMG() : null), [!!mg]); // eslint-disable-line react-hooks/exhaustive-deps
  const mgRef = useRef<V3 | undefined>(mg);
  mgRef.current = mg;
  const customPose = useCallback(
    (o: THREE.Object3D, tt: number) => {
      // truly prone (coordinator fix 1): chest and belly on the ground, only the upper chest and neck lift so the head looks
      // down the slope; T-pose base keeps the legs straight and flat; breathing = a tiny rise of the upper back
      archBack(o, (gun ? 0.4 : 0.3) + 0.012 * Math.sin(tt * 1.6));
      o.updateWorldMatrix(true, true);
      const aim = mgRef.current;
      if (gun && aim) {
        const qo = o.getWorldQuaternion(new THREE.Quaternion());
        const inv = qo.clone().invert();
        const shR = o.getObjectByName("upperarm_r")!.getWorldPosition(new THREE.Vector3());
        const shL = o.getObjectByName("upperarm_l")!.getWorldPosition(new THREE.Vector3());
        const fwdB = new THREE.Vector3(0, 1, 0).applyQuaternion(qo).setY(0).normalize();
        // head first (towards the aim point), then the gun is laid so its sight line runs ~8 cm in front of and just under his
        // right eye (cheek on the stock); the butt then sits at the cheek / shoulder
        turnHead(o, aim, 0.9);
        o.updateWorldMatrix(true, true);
        const hb = o.getObjectByName("Head")!;
        const lmEye = (o.userData.work?.lm as Record<string, THREE.Vector3> | undefined)?.eye;
        const eye = lmEye ? hb.localToWorld(lmEye.clone()) : hb.getWorldPosition(new THREE.Vector3());
        const dir = new THREE.Vector3(...aim).sub(eye).normalize();
        gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0)));
        const sightLocal = new THREE.Vector3(0, 0.1, 0.42).applyQuaternion(gun.quaternion);
        const want = eye.clone().addScaledVector(dir, 0.08).add(new THREE.Vector3(0, -0.035, 0));
        gun.position.copy(want.sub(sightLocal));
        gun.updateMatrixWorld(true);
        void fwdB;
        // bipod legs reach the ground
        for (const nm of ["legL", "legR"]) {
          const leg = gun.getObjectByName(nm)!;
          const top = leg.getWorldPosition(new THREE.Vector3());
          leg.scale.y = Math.max(0.05, (top.y - ground(top.x, top.z)) / Math.cos(0.35) + 0.02);
        }
        gun.updateMatrixWorld(true);
        const W = (nm: string) => gun.getObjectByName(nm)!.getWorldPosition(new THREE.Vector3());
        const gq = gun.getWorldQuaternion(new THREE.Quaternion());
        const gUp = new THREE.Vector3(0, 1, 0).applyQuaternion(gq), gF = new THREE.Vector3(0, 0, 1).applyQuaternion(gq);
        const gLeft = new THREE.Vector3(1, 0, 0).applyQuaternion(gq);
        const toL = (v: THREE.Vector3) => o.worldToLocal(v.clone()).toArray() as V3;
        const toD = (v: THREE.Vector3) => v.clone().applyQuaternion(inv).normalize();
        // right hand: fist round the pistol grip (wrist behind and above it), fingers wrapping to the gun's left
        const grip = W("grip");
        const wristR = grip.clone().addScaledVector(gF, -0.05).addScaledVector(gUp, 0.04).addScaledVector(gLeft, -0.03);
        ikArm(o, "r", toL(wristR), toL(shR.clone().addScaledVector(gLeft, -0.35).add(new THREE.Vector3(0, -0.4, 0))), 0);
        orientHand(o, "r", toD(gF.clone().multiplyScalar(0.5).addScaledVector(gUp, -1)), toD(gLeft));
        curlFingers(o, "r", 0.95);
        // left hand: palm on top of the butt, pressing it into the shoulder (a common prone LMG hold)
        const bt = W("butt");
        const wristL = bt.clone().addScaledVector(gUp, 0.06).addScaledVector(gF, -0.06).addScaledVector(gLeft, 0.02);
        ikArm(o, "l", toL(wristL), toL(shL.clone().addScaledVector(gLeft, 0.35).add(new THREE.Vector3(0, -0.4, 0))), 0);
        orientHand(o, "l", toD(gF.clone().addScaledVector(gLeft, -0.3)), toD(gUp.clone().negate()));
        curlFingers(o, "l", 0.45);
        o.updateWorldMatrix(true, true);
        return;
      }
      const q = o.getWorldQuaternion(new THREE.Quaternion());
      // world directions of the body: head-ward (character +y), lateral (character +x = his left)
      const fwd = new THREE.Vector3(0, 1, 0).applyQuaternion(q).setY(0).normalize();
      const lat = new THREE.Vector3(1, 0, 0).applyQuaternion(q).setY(0).normalize();
      for (const side of ["l", "r"] as const) {
        const sh = o.getObjectByName(`upperarm_${side}`)!.getWorldPosition(new THREE.Vector3());
        const sg = side === "l" ? 1 : -1;
        // forearms flat on the ground: elbow on the ground just ahead of and outside the shoulder, hand further ahead and a
        // little inward (a V in front of the face); the target is close enough that the elbow must bend DOWN onto the ground
        const hand = sh.clone().addScaledVector(fwd, 0.4).addScaledVector(lat, -sg * 0.06);
        hand.y = ground(hand.x, hand.z) + 0.045;
        const elbowHint = sh.clone().addScaledVector(lat, sg * 0.28).addScaledVector(fwd, 0.12);
        elbowHint.y = ground(elbowHint.x, elbowHint.z) - 0.6;
        ikArm(o, side, o.worldToLocal(hand.clone()).toArray() as V3, o.worldToLocal(elbowHint).toArray() as V3, 0);
        orientHand(o, side, o.worldToLocal(hand.clone().addScaledVector(fwd, 1)).sub(o.worldToLocal(hand.clone())).normalize(), o.worldToLocal(hand.clone().add(new THREE.Vector3(0, -1, 0))).sub(o.worldToLocal(hand.clone())).normalize());
        curlFingers(o, side, 0.35);
      }
      turnHead(o, look, lookK);
      o.updateWorldMatrix(true, true);
    },
    [look, lookK, ground, gun],
  );
  // body lies face down: rotate the standing figure +90° about its lateral axis (feet at pos, head towards +z of rotY), pitched
  // to the slope under it (feet → head), lifted only by the chest's depth so the chest rests on the ground
  const hx = pos[0] + Math.sin(rotY) * 1.6, hz = pos[2] + Math.cos(rotY) * 1.6;
  const pitch = Math.atan2(pos[1] - ground(hx, hz), 1.6);
  return (
    <>
    {gun ? <primitive object={gun} /> : null}
    <group position={[pos[0], pos[1] + 0.1, pos[2]]} rotation={[0, rotY, 0]}>
      <group rotation={[Math.PI / 2 + pitch, 0, 0]}>
        <Trooper side="pavn" pos={[0, 0, 0]} rotY={0} clip="A_TPose" t={t + seed * 1.3} seed={seed} hat={false} kit={false} dressOpts={dressFor(seed)} customPose={customPose} />
      </group>
    </group>
    </>
  );
};
