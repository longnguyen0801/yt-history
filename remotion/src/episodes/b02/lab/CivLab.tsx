// Lab (dev check only): generic Hà Nội civilians and 1972 militia (civilians.tsx), visual-spec §8.
// shot: "lineup" (sourced presets), "extras" (actions + unverified medic/worker), "crowd" (walking to a shelter),
// "walk" (side view for the 12-frame gait check), "close" (faces and collars). view: front / back / three4. light: dusk / night.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stage, Look, CamKeys, V3 } from "../../../components/battle3d/Stage";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { skyTex } from "../../../components/battle3d/tex";
import { Civilian, CivBike, CivPreset, CivAction, Headgear, civLook, civDress, CREW_COLORS } from "../../../components/battle3d/civilians";
import { Trooper } from "../../../components/battle3d/troops";

const BUN_DRESS = civDress(civLook("woman", 31, "bun"), 31);
// USAF crew kits (shot "crew"): gloved aircrew uses the gloves option
const GLOVED = civDress({ ...civLook("aircrew", 83), gloves: CREW_COLORS.gloves }, 83);

type Light = "dusk" | "night" | "noon" | "dawnBack" | "lamp" | "lampRaw" | "strong";
const lookFor = (light: Light): Look =>
  light === "strong"
    ? {
        // Part 3 r2-type flood: strong cool fill all round (hemi 3.5) + key; the wrapper adds brightness 1.4
        bg: "#0B0F18",
        fog: "#141A24",
        fogDensity: 0.002,
        near: 0.05,
        far: 600,
        sun: { pos: [6, 8, -5], color: "#C8D4EA", intensity: 1.6, shadow: 10, target: [0, 0.9, 0] },
        hemi: { sky: "#5A6E96", ground: "#2A3040", intensity: 3.5 },
        exposure: 1.9,
        focus: 3,
        aperture: 0.02,
        ink: 0.15,
        inkFade: [3, 30],
        ao: 0.3,
        vignette: 0.4,
        saturation: 0.85,
      }
    : light === "lamp" || light === "lampRaw"
    ? {
        // interior at night under one shadow-casting lamp (Stage lampShadow check; lampRaw = three.js defaults)
        bg: "#0E0C0A",
        fog: "#0E0C0A",
        fogDensity: 0.02,
        near: 0.05,
        far: 200,
        sun: { pos: [-2, 3, 3], color: "#8090B0", intensity: 0.05, shadow: 6, target: [0, 0.8, 0] },
        hemi: { sky: "#6A6458", ground: "#5A4E40", intensity: 0.3 },
        exposure: 2.0,
        focus: 3,
        aperture: 0.02,
        ink: 0.15,
        inkFade: [3, 20],
        ao: 0.35,
        vignette: 0.4,
        saturation: 0.85,
        lampShadow: light === "lampRaw" ? false : undefined,
      }
    : light === "noon" || light === "dawnBack"
    ? {
        // noon: sun high in front (brim shadow across the face); dawnBack: low sun behind the figures (faces in shade)
        sky: skyTex("#6E86A8", "#B9C2C8", "#D8D2C2"),
        fog: "#A8A49A",
        fogDensity: 0.0012,
        near: 0.05,
        far: 600,
        sun: light === "noon" ? { pos: [8, 60, 18], color: "#FFF2DC", intensity: 3.0, shadow: 12, target: [0, 0, 0] } : { pos: [-10, 9, -40], color: "#FFC890", intensity: 2.6, shadow: 12, target: [0, 0, 0] },
        hemi: { sky: "#A8B4C8", ground: "#5A4E40", intensity: light === "noon" ? 0.7 : 0.6 },
        exposure: 1.0,
        focus: 3,
        aperture: 0.03,
        ink: 0.2,
        inkFade: [6, 40],
        ao: 0.4,
        vignette: 0.35,
        saturation: 0.85,
      }
    : light === "dusk"
    ? {
        sky: skyTex("#4A5878", "#B98E72", "#E3B48A"),
        fog: "#8E8178",
        fogDensity: 0.0015,
        near: 0.05,
        far: 600,
        sun: { pos: [-45, 10, 40], color: "#FFB27A", intensity: 2.2, shadow: 20, target: [0, 0, 0] },
        hemi: { sky: "#8C94AE", ground: "#4A3E34", intensity: 0.75 },
        exposure: 1.05,
        focus: 6,
        aperture: 0.05,
        ink: 0.2,
        inkFade: [6, 40],
        ao: 0.4,
        vignette: 0.4,
        saturation: 0.85,
      }
    : {
        bg: "#0B0F18", // skyTex paints pale clouds: no sky texture at night
        fog: "#141A24",
        fogDensity: 0.002,
        near: 0.05,
        far: 600,
        sun: { pos: [30, 40, 35], color: "#9CB0D2", intensity: 0.55, shadow: 20, target: [0, 0, 0] },
        hemi: { sky: "#3A4C6A", ground: "#151820", intensity: 0.55 },
        exposure: 1.9,
        focus: 6,
        aperture: 0.05,
        ink: 0.15,
        inkFade: [6, 40],
        ao: 0.3,
        vignette: 0.5,
        saturation: 0.85,
        bloom: 0.5,
      };

const LINEUP: { preset: CivPreset; seed: number; headgear?: Headgear }[] = [
  { preset: "man", seed: 1, headgear: "bare" },
  { preset: "man", seed: 4, headgear: "pith" },
  { preset: "daican", seed: 2, headgear: "beret" },
  { preset: "sweater", seed: 3, headgear: "cap" },
  { preset: "woman", seed: 6, headgear: "scarf" },
  { preset: "woman", seed: 7 },
  { preset: "militia", seed: 5 },
  { preset: "militia", seed: 9 },
];
const EXTRAS: { preset: CivPreset; seed: number; action: CivAction; rifle?: boolean }[] = [
  { preset: "man", seed: 11, action: "carry" },
  { preset: "woman", seed: 12, action: "carry" },
  { preset: "militia", seed: 14, action: "dig" },
  { preset: "militia", seed: 13, action: "lookUp", rifle: true },
  { preset: "medic", seed: 16, action: "stand" },
  { preset: "worker", seed: 17, action: "stand" },
];

/** a low earth-covered shelter mound with a dark doorway (lab prop only, not sourced) */
const Shelter: React.FC<{ pos: V3 }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0, 0]} scale={[3.2, 1.1, 2.2]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#5A4C3C" roughness={1} />
    </mesh>
    <mesh position={[0, 0.55, 2.0]}>
      <boxGeometry args={[0.9, 1.1, 0.6]} />
      <meshStandardMaterial color="#0B0A09" roughness={1} />
    </mesh>
  </group>
);

// aircrew flying suit check (shot "suit"): one standing + one walking aircrew, close; kit "p3" = Part 3's sage suit colour
const SUIT_DRESS = civDress(civLook("aircrew", 81), 81);
const SUIT_DRESS_P3 = civDress({ ...civLook("aircrew", 81), jacket: "#5C6650", trousers: "#5C6650" }, 81);

export const CivLab: React.FC<{ shot?: "lineup" | "extras" | "crowd" | "walk" | "close" | "act" | "bun" | "brim" | "crew" | "suit"; view?: "front" | "back" | "three4" | "pocket" | "seat"; light?: Light; kit?: "" | "p3" }> = ({ shot = "lineup", view = "front", light = "dusk", kit = "" }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const yaw = view === "front" ? 0 : view === "back" ? Math.PI : Math.PI / 4;
  const look = lookFor(light);
  let cam: CamKeys;
  let body: React.ReactNode;
  if (shot === "lineup" || shot === "extras") {
    const list = shot === "lineup" ? LINEUP : EXTRAS;
    const gap = shot === "lineup" ? 0.82 : 1.25;
    const x0 = (-(list.length - 1) * gap) / 2;
    cam = { from: [0, 1.3, shot === "lineup" ? 5.6 : 6.6], to: [0, 1.3, shot === "lineup" ? 5.6 : 6.6], lookFrom: [0, 0.95, 0], fov: 50, sway: 0 };
    body = (
      <>
        {list.map((c, i) => (
          <Civilian key={i} preset={c.preset} seed={c.seed} headgear={"headgear" in c ? (c as { headgear?: Headgear }).headgear : undefined} pos={[x0 + i * gap, 0, 0]} rotY={yaw} action={"action" in c ? (c as { action: CivAction }).action : "stand"} rifle={"rifle" in c ? (c as { rifle?: boolean }).rifle : false} t={t + i * 0.4} dist={t * 1.1} />
        ))}
        {shot === "extras" ? <CivBike preset="man" seed={21} pos={[0.6, 0, -2.2]} rotY={yaw} dist={0.3 + t * 1.0} /> : null}
      </>
    );
  } else if (shot === "act") {
    // hands on objects (R1): carry, dig, bike, seen close from the given view
    cam = { from: [0, 1.35, 3.4], to: [0, 1.35, 3.4], lookFrom: [0, 0.95, 0], fov: 44, sway: 0 };
    body = (
      <group rotation={[0, yaw, 0]}>
        <Civilian preset="woman" seed={12} pos={[-1.1, 0, 0]} action="carry" t={t} dist={t * 1.0} />
        <Civilian preset="militia" seed={14} pos={[0.05, 0, -0.2]} action="dig" t={t} />
        <CivBike preset="man" seed={21} pos={[0.9, 0, -0.6]} dist={0.3 + t * 1.0} />
      </group>
    );
  } else if (shot === "bun") {
    // hair bun on leaning / turning heads (Part 3 QA r2 #4): seated at a table leaning in, head turned, and looking up
    // view front = side profile from the right, back = from behind-left, three4 = three-quarter rear
    const cf: V3 = view === "back" ? [-0.6, 1.45, -2.4] : view === "three4" ? [1.9, 1.5, -1.6] : [2.5, 1.4, 0.2];
    cam = { from: cf, to: cf, lookFrom: [0, 1.25, 0], fov: 36, sway: 0 };
    const sw = Math.sin(t * 1.6);
    body = (
      <group>
        <Trooper side="pavn" pos={[-0.55, 0, 0]} rotY={0.4} clip="Sitting_Idle_Loop" t={t * 0.5} seed={31} pose="table" lean={0.38} hat={false} kit={false} scale={0.95} dressOpts={BUN_DRESS} look={[-0.55 + sw * 0.8, 0.9, 0.9]} lookK={0.6} />
        <Civilian preset="woman" seed={61} headgear="bun" pos={[0.45, 0, -0.1]} rotY={-0.5 + sw * 0.3} action="lookUp" lean={0.25 + 0.2 * sw} t={t} />
        <Civilian preset="militia" seed={5} headgear="pith" pos={[0.2, 0, -1.0]} rotY={-0.5} action="lookUp" t={t} />
      </group>
    );
  } else if (shot === "crew") {
    // USAF aircrew (flying suit) and ground crew (OG-107 utilities): loose cloth, collar, zip, pockets, boots; no insignia
    cam = { from: [0, 1.25, 4.4], to: [0, 1.25, 4.4], lookFrom: [0, 0.95, 0], fov: 42, sway: 0 };
    body = (
      <>
        <Civilian preset="aircrew" seed={81} pos={[-1.35, 0, 0]} rotY={yaw} action="stand" t={t} />
        <Trooper side="pavn" pos={[-0.45, 0, 0]} rotY={yaw} clip="Idle_Loop" t={t + 0.7} seed={83} hat={false} kit={false} dressOpts={GLOVED} />
        <Civilian preset="aircrew" seed={82} pos={[0.45, 0, 0]} rotY={yaw} action="walk" t={t} dist={t * 1.1} />
        <Civilian preset="groundcrew" seed={84} pos={[1.35, 0, 0]} rotY={yaw} action="stand" t={t + 1.4} />
      </>
    );
  } else if (shot === "suit") {
    // (3/12 suit QA) seat, crotch, back of the knees and the thigh pockets of the flying suit: standing figure at the
    // origin facing +z, walking figure behind-left. view back / three4 (3/4 rear) / pocket (close on the left thigh) / seat
    const cf: V3 = view === "back" ? [0.0, 1.05, -2.3] : view === "three4" ? [1.5, 1.15, -1.75] : view === "pocket" ? [0.3, 0.95, 1.1] : view === "seat" ? [0.35, 0.85, -1.05] : [0.0, 1.1, 2.4];
    const lk: V3 = view === "pocket" ? [0.11, 0.72, 0.05] : view === "seat" ? [0.0, 0.78, 0] : [0, 0.85, 0];
    cam = { from: cf, to: cf, lookFrom: lk, fov: view === "pocket" ? 22 : view === "seat" ? 40 : 40, sway: 0 };
    const D = kit === "p3" ? SUIT_DRESS_P3 : SUIT_DRESS;
    body = (
      <>
        <Trooper side="pavn" pos={[0, 0, 0]} rotY={0} clip="Idle_Loop" t={t + 0.7} seed={81} hat={false} kit={false} dressOpts={D} />
        {view === "pocket" || view === "seat" ? null : <Trooper side="pavn" pos={[-0.9, 0, 0.5]} rotY={0} clip="Walk_Loop" t={t} seed={81} hat={false} kit={false} dressOpts={D} />}
      </>
    );
  } else if (shot === "brim") {
    // faces under a hat brim / helmet (Part 3 QA r2 #6 / coordinator #2): head-and-shoulders, face luma must stay >= ~50
    cam = { from: [0, 1.66, 1.75], to: [0, 1.66, 1.75], lookFrom: [0, 1.6, 0], fov: 30, sway: 0 };
    body = (
      <>
        <Civilian preset="man" seed={4} headgear="pith" pos={[-0.42, 0, 0]} rotY={yaw + 0.2} action="stand" t={t} />
        <Civilian preset="worker" seed={17} headgear="pith" pos={[0.05, 0, -0.15]} rotY={yaw} action="stand" t={t + 0.5} />
        <Civilian preset="sweater" seed={3} headgear="cap" pos={[0.5, 0, 0]} rotY={yaw - 0.2} action="stand" t={t + 1} />
      </>
    );
  } else if (shot === "close") {
    cam = { from: [0, 1.62, 2.6], to: [0, 1.62, 2.6], lookFrom: [0, 1.45, 0], fov: 32, sway: 0 };
    body = (
      <>
        <Civilian preset="man" seed={4} headgear="pith" pos={[-0.62, 0, 0]} rotY={yaw + 0.25} action="stand" t={t} />
        <Civilian preset="woman" seed={6} headgear="scarf" pos={[0, 0, 0.1]} rotY={yaw} action="stand" t={t + 0.5} />
        <Civilian preset="militia" seed={9} pos={[0.62, 0, 0]} rotY={yaw - 0.25} action="stand" t={t + 1} />
      </>
    );
  } else if (shot === "walk") {
    // side view, figures walk along +x at 1.1 and 1.25 m/s; camera fixed
    cam = { from: [1.5, 1.0, 5.2], to: [1.5, 1.0, 5.2], lookFrom: [1.5, 0.8, 0], fov: 40, sway: 0 };
    body = (
      <>
        <Civilian preset="man" seed={1} headgear="pith" pos={[-1 + t * 1.1, 0, 0]} rotY={Math.PI / 2} action="walk" t={t} dist={t * 1.1} />
        <Civilian preset="woman" seed={12} pos={[-0.2 + t * 1.0, 0, -1.2]} rotY={Math.PI / 2} action="carry" t={t} dist={t * 1.0} />
        {/* ground marks every 0.25 m: feet must stay put on them while planted */}
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh key={i} position={[-1.5 + i * 0.25, 0.002, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.02, 0.3]} />
            <meshBasicMaterial color="#D8D0C0" />
          </mesh>
        ))}
      </>
    );
  } else {
    // crowd walking to a shelter at the far end of a lane (toward -z), militia at the entrance looking up, one digging
    cam = { from: [4.5, 2.2, 9], to: [3.6, 2.0, 7.6], lookFrom: [0, 1.0, -3], lookTo: [0, 1.0, -4], fov: 42, sway: 0.02 };
    const walkers: { preset: CivPreset; seed: number; x: number; z0: number; v: number; action?: CivAction }[] = [
      { preset: "woman", seed: 31, x: -0.6, z0: 4, v: 1.15 },
      { preset: "man", seed: 32, x: 0.3, z0: 4.6, v: 1.2 },
      { preset: "woman", seed: 33, x: 0.9, z0: 6.0, v: 1.05, action: "carry" },
      { preset: "sweater", seed: 34, x: -1.2, z0: 6.5, v: 1.25 },
      { preset: "daican", seed: 35, x: -0.2, z0: 7.4, v: 1.1 },
      { preset: "woman", seed: 36, x: 0.5, z0: 8.4, v: 1.0 },
      { preset: "man", seed: 37, x: -0.9, z0: 9.0, v: 1.3, action: "carry" },
      { preset: "woman", seed: 38, x: 1.3, z0: 2.8, v: 1.1 },
    ];
    body = (
      <>
        <Shelter pos={[0, 0, -9]} />
        {walkers.map((w, i) => {
          const d = w.v * t;
          return <Civilian key={i} preset={w.preset} seed={w.seed} pos={[w.x, 0, w.z0 - d]} rotY={Math.PI} action={w.action ?? "walk"} t={t} dist={d} />;
        })}
        <CivBike preset="man" seed={39} pos={[2.2, 0, 5]} rotY={Math.PI} dist={t * 1.0} />
        <Civilian preset="militia" seed={41} pos={[1.3, 0, -6.2]} rotY={0.3} action="lookUp" t={t} />
        <Civilian preset="militia" seed={42} pos={[-2.6, 0, -5.5]} rotY={0.9} action="dig" t={t} />
      </>
    );
  }
  return (
    <QualityContext.Provider value={QUALITY.standard}>
      <AbsoluteFill style={{ background: "#000", filter: light === "strong" ? "brightness(1.4) contrast(0.9)" : undefined }}>
        <Stage look={look} cam={cam} dur={150}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial color={light === "night" || light === "lamp" || light === "lampRaw" ? "#3A3630" : "#6E604E"} roughness={1} />
          </mesh>
          {light === "night" ? <pointLight position={[3, 3.5, 3]} color="#FFB070" intensity={18} distance={14} decay={1.6} /> : null}
          {light === "lamp" || light === "lampRaw" ? <pointLight position={[0.9, 2.1, 1.6]} color="#FFD49A" intensity={9} distance={6} decay={2} castShadow /> : null}
          {body}
        </Stage>
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
