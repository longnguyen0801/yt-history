---
name: battle-3d
description: >-
  Build 3D battle scenes for The Weaker Hand channel (Remotion + three.js): real DEM terrain, generic figures with
  faces and side-correct uniforms, IK poses, smoke, fire and explosions, animated maps, narration and sound, still-frame
  checks, high/standard renders. Use when the channel owner says "làm cảnh 3D" (make a 3D scene), "trận ... 3D" (3D battle),
  "thêm cảnh chiến đấu" (add a combat scene), "sửa nhân vật/hiệu ứng" (fix characters/effects), "render bản trình diễn"
  (render the demo), or when editing any file in remotion/src/components/battle3d/ or remotion/src/episodes/b*/.
---

# 3D battle series

Talk to the channel owner in Vietnamese; this file is in English on purpose (owner, 2/12/2026).

Read `CLAUDE.md` first (section "3D battle series" and the rules on sources, real people, copyright). Technical details and
measurements are in `docs/battle-3d-style.md`. Reference prototype: Điện Biên Phủ, `remotion/src/episodes/b01/demo/` (compositions
`DbpDemo`, `DbpDemoStandard`, character check `TroopLineup`).

**Rule of this skill:** after EVERY change to how scenes are built (a new bug, a new technique, a new request from the owner),
update this skill right away (and `CLAUDE.md` if it is a general rule) in the same working turn. Do not leave lessons only in
the conversation. New entries to this skill are written in English.

**Before building or sending anything:** go through the table "Mistakes that came back" (R1–R14) in `CLAUDE.md`, section
"3D battle series". Every brief to a builder/director agent must tell it to read that table and this error log, and to confirm each gate in its report.

## Owner's quality requirements (cumulative)
- Visuals **detailed, beautiful, smooth motion**; simple low-poly is not good enough. Reference style: Yarnhub-like 3D
  documentaries, but do not copy anyone's interface, characters or framing.
- People: **basic faces** (eyes, eyebrows, nose, mouth, ears, hair), not resembling any real person; body **seamless**, no
  visible mannequin joints, no "sleeves stuck on"; arms and legs move naturally, not stiffly.
- **Actions match the real task**: hauling artillery = rope over the shoulder, leaning, hands gripping the rope in front of the
  chest; pushing a cargo bicycle uphill = walk on the left of the bike, lean forward, **one hand wrapped across the handlebar, one
  hand resting on the rice sack**; shooting = rifle shouldered, aiming, stock recoils.
- **Uniforms, weapons, vehicles correct for each side and period**, sourced (recorded in `sources.md` section U) before drawing.
- Combat scenes: rifle fire, tracers, artillery explosions, dive-bombing aircraft dropping bombs. No casualties, no wounds.
- Narration, sound effects, background music. The owner approves narration before recording (costs credits).
- Animated map scenes (war-room style): arrows, strongpoints appearing one by one, encirclement, date box, real archival photo cards.
- Send the owner a 720p preview after every render (`SendUserFile`, status proactive, display render).
- **Cold open = action** (owner 4/12/2026, b03): every episode opens with 2–3 s cuts of a SOURCED combat action from that episode
  (artillery opening fire, a paradrop through flak, a launch), no casualties in the first 30 s, with the paradox/question narrated over it
  within 15 s. Pick a different action from the previous episode's opening (b02 opened on B-52s, b03 on the 13 March artillery).

## Engine parts (`remotion/src/components/battle3d/`)
| File | Used for |
|---|---|
| `Stage.tsx` | One scene = one Stage. Pipeline: scene → normals → ink outline + AO → 2-level bloom + sun rays → DOF + colour grading + grain. Camera glides `from→to` (`CamKeys`), `camPose()` projects a 3D point to 2D. |
| `quality.ts` | `high` / `standard` levels (supersampling, shadows, DEM mesh, tree/people density, AO, DOF). |
| `assets.tsx` | `Model` (GLB, per-frame animation clip, `animFile` takes a clip from another file with the same skeleton, `attach`, `pose`), `PbrMat`, blended terrain-texture materials. |
| `dem.tsx` | Real DEM terrain (`useDem`, `DemTerrain` with `modElev` to flatten the part replaced by the near scene), `InstancedGlb`. |
| `ground.tsx` | Near-scene ground with blended textures (`SplatGround`). |
| `troops.tsx` | Characters: one-piece body `BASE_BODY` (Quaternius Universal Base Characters, CC0, same 65 bones as the UAL mannequin so every clip runs unchanged; clips taken from `MANNEQUIN` via `animFile`), clothes painted by bone and **inflated along normals** (`inflate`) to read as cloth, keeps the model's own eyes/eyebrows, adds short hair; `Trooper` (side french/pavn/porter), `dress` (paint by bone, camouflage, face, gear), poses `pose` ("pull", "aim", "bike"), two-bone IK `ikArm` with palm offset, `reach` = pin the hand to a real object (ref), wrist turned palm-down when holding a horizontal bar. |
| `kit.tsx`, `kit2.tsx` | Props: sandbags, tents, dugouts, artillery, C-47, parachutes, gun smoke; cargo bicycle `HaulBike` (wheels turn with distance, anchors `gripRef`, `sackRef`), rope `RopePath`. |
| `fx.tsx` | `Blast` (flash, fireball, embers, earth and debris, smoke and dust, scorched crater), `Tracer`, `Bomb`, `Fighter`, `SmokeColumn`. |
| `sprites.tsx` | Soft sprite particles for smoke/dust/fire (textures drawn in code). |
| `plate.tsx` | Composites Blender explosion layers (transparent PNG) anchored to a projected 3D point. |
| `map/` | Animated maps: `mapKit.tsx`, `PhotoCard.tsx` (real archival photos with licences), `dbpGeo.ts`. |
| `air/` (b02, 2/12/2026) | Air war, Hà Nội Dec 1972. Conventions: metres, nose +Z, up +Y. `flight.ts` (`flightPose` with coordinated-turn bank, sign checked; `keyPath`, `linePath`); `b52.tsx` (`B52` D/G, `B52_SPEC`, `camoSeed`, bomb bay + `bombRelease` with drag, `damage` fire trail, `ChaffCloud`, `B52Cell` staggered 3-ship cell, `TailGunFire`); `fighters.tsx` (`MiG21` metal/green, `F4`, `FIGHTER_SPEC`, `Afterburner`, `AirMissile`/`simulateMissile`, `GunBurst`, `Vortices`); `sam.tsx` (`V750`, `SM63Launcher`, `FanSong`, `SamSite`, `samTrajectory` incl. `fuze:false` miss, `SamLaunch`, `SamBurst`, `AAABurst`, `RadarCabin`/`RadarScope`); `sky.tsx` (`AIR_LOOK`, `NightSkyAir`, raymarched `CloudDeck` with local `LightEvent`s, `Contrail`, `Streaks`, `Searchlight`, `MOON_1972`); `hanoi.tsx` (`HanoiNight` from OSM outlines (ODbL credit in header), `GroundView` rooftop); `camera.ts` (`chaseCam`, `orbitCam`, `fromGroundLookingAt`, `<PoseCam>`). Labs: composition `AirLab` (`part` b52/fighters/sam/sky, `shot`). Spec: `episodes/b02-hanoi-1972/visual-spec.md`. |

Sound: `tools/battle_sfx.py` (self-synthesised, many layers: sharp crack + deep falling boom + roar + valley reverb via `afir`
with a self-made impulse response + hill echo; bombs add falling earth and debris; each shot varies `rate` 0.85–1.15 so none
repeats exactly; the owner called the simple sounds "not good yet" ("chưa hay"); music ducks 18 dB under narration (0.42 → 0.05)
and is filtered below 120 Hz so it does not mask the voice; the hill echo takes ONLY the low-passed bass part, never echo the
whole sharp crack: echoing the whole sound makes two "crack crack" sounds after each shot, like a shotgun; check by measuring
high-frequency energy after 300 ms), `tools/temp_music.py` (temporary music), cue table in `episodes/b01/demo/sound.tsx`.
Narration: `episodes/<episode>/script.md` → `python3 tools/tts.py episodes/<episode>` (preview, then `--yes` once the owner approves).
Blender explosion layers: `tools/blender/explosion_vfx.py --preset bomb|shell --out <dir> --cache <dir> --render` (Mantaflow + EEVEE,
transparent background, bomb ~24 min, shell ~8 min), `measure_plates.py` writes `README.json`, `contact_sheet.sh` to review.
Composite with `<Plate plate={PLATES.bomb|shell} at={blast point} startFrame cam dur scale/>` placed RIGHT AFTER the scene's `<Stage>`;
when using a plate, pass `plate` to `Blast` to drop the sprite smoke/fire (keeps flash, debris, scorch crater). The Blender cache is
very heavy (2.8 GB): keep it in the scratchpad, delete when done. Mantaflow writes `waveletNoiseTile.bin` into the working
directory: run it inside the cache directory.

## Workflow for a new scene
1. Sources first: positions, dates, uniforms, weapons of each side are in `sources.md` (at the right level C/V/N).
2. Build the setting (real DEM as the base if it is a real battle), place the camera **with height computed from the terrain**,
   remove trees from the camera path.
3. Characters: use `Trooper`; for actions with no ready clip, build them with `pose` + IK; for hands holding a real object use
   `reach` with an anchor on the object. People and what they carry move as one rigid group; walk-clip rate matches movement
   speed; wheels turn with distance travelled.
4. Effects: sprites for smoke/fire; flashes, fire, tracers brighter than the threshold so bloom catches them; big explosions in
   main scenes use the Blender layer.
5. Still-frame check (mandatory, see below), fix, then render.
6. Record new assets in `episodes/<episode>/assets.csv`, update `docs/battle-3d-style.md` and **this skill**.

## Still-frame check before rendering (bugs already seen, check every time)
- **Step rate = walking speed.** In-place clips have their own speed (measure with `node out/gait.mjs <glb> <clip...>`: Walk_Loop
  0.923 m/s, Push_Loop 0.252, Crouch_Fwd_Loop 0.712). Always use `gaitTime(clip, distance)` for moving people; never let a
  standing person "walk in place" (use Idle). Wrong rate makes feet slide, which the owner sees as "jerky". Check with a
  sequence of 12 consecutive frames:
  `npx remotion render out/bundle DbpDemo out/seq --sequence --frames=180-191 --image-format=jpeg --props='{"only":"porters",...}'`.
- Vehicle tilt on slopes is averaged over ~3 m, not every bump (shaking).
- **Path height must be continuous.** Do not take the height of the nearest sample point (the path becomes steps, people and
  bike jump 20 cm every metre: the owner saw it as "very jerky"); interpolate along the nearest segment. Check numerically: the
  second derivative of y per frame must be < ~1 mm (measured: 0.199 m → 0.0006 m after the fix). Do not judge "no more jerk"
  from still frames alone.
- **Leaning = bending the back (spine_01..03) in `pose`, NOT tilting the whole group around the feet** (makes the front foot
  stab through the ground, the owner saw it as "fake"). Each person's feet are placed at the ground height where that person
  stands, not the height of the bike/object beside them.
- A hand resting on an object must have the object visible under it from the camera: the sack on the walker's side is raised
  (sack top ~0.98 m, above the frame's top tube) and the `sackRef` anchor sits exactly on the sack's top surface; also check from
  the close-up camera (`only: "hands"`).
- Hand gripping a horizontal bar: wrist target slightly below the anchor (−4.5 cm), person standing close to the bike (0.5 m
  to the side, level with the handlebar) so the hand can reach.
- Body: do not use the segmented mannequin and do not stick sleeves over joints (looks glued on). Use the one-piece `BASE_BODY`.
  The free version only has a muscular build: `slimBody` (table `SLIM` in `troops.tsx`) slims chest, back, shoulders, arms to a
  normal build directly on the original mesh (skeleton unchanged); clothes inflate (`inflate`) so muscles do not show like paint
  on skin. The owner wants a **normal build**, not muscular.
```bash
cd remotion && out/dst.sh high p1:150:porters h1:120:haul      # name:frame:scene, output out/stills/sheet.png
npx remotion still out/bundle TroopLineup out/stills/x.png --frame=10 --gl=angle --props='{"close":true}'   # face close-up
#   {"poses":true} poses, {"bike":true} person + cargo bicycle, {"plane":true} aircraft
```
- Start, middle, end of each scene + one close-up of a person.
- **Walking direction:** compare two stills a few dozen frames apart; people must step toward where their face points (they
  once walked backwards).
- **Grip:** look at a close-up; hands must touch the right object (handlebar, sack, rope, rifle stock), not grab air, not wrap
  behind the back.
- Camera not under the ground; no leaves or bamboo stems blocking right at the lens (at both start and end of the camera path).
- Interpolated colours clamped to [0,1] (once produced a strange red); noise hash mixes both axes (once produced horizontal bands).
- Functions passed to geometry builders are wrapped in `useMemo`/`useCallback` (otherwise the mesh rebuilds every frame, very slow).
- Fog ≤ 0.15; check the frame right after artillery fires and after bombs explode (smoke must not cover the whole frame).
- Blast points and aircraft flight paths are inside the frame; targets are not hidden behind a ridge.
- Scenes seen from very high: turn AO off (`ao: 0`); the patch under the DEM must sit lower than the valley floor.
- Viewing a single scene (`only`) has a black fade-in over the first few frames: not a bug.


## Error log (every bug the owner or a checker has caught; read BEFORE building a new scene, check each row before rendering)
| # | Bug seen | Cause | How to avoid, how to check |
|---|---|---|---|
| 1 | Fog whitens the whole scene | fog layer too thick | fog ≤ 0.15; look at stills |
| 2 | Giant trees, trees lined up in bands | wrong scale; hash multiplying floats overflows | correct scale in metres; `Math.imul` hash |
| 3 | Strange colour (red) on hills | `lerp` > 1 | clamp factor to [0,1] |
| 4 | Camera under the ground, trees blocking the lens | camera not computed from terrain | camera y = terrain + height; remove trees from camera path |
| 5 | People look like mannequins, exposed joints, stuck-on sleeves | segmented mannequin | one-piece body `BASE_BODY`; clothes painted by bone |
| 6 | Muscular people | "superhero" base body | `slimBody` to a normal build |
| 7 | Blank face / face not visible | no face; camera high or behind | model's own face; camera at 1.2–1.5 m, angled in front of the face |
| 8 | Artillery hauled by pushing with hands | wrong clip used | rope over the shoulder, leaning |
| 9 | **Hands not holding the rope / handlebar / sack** (many times) | hand target guessed from fixed coordinates | pin the hand with IK to an anchor (`reach`) placed EXACTLY on the object (rope: a point on the rope line; bike: `gripRef`, `sackRef`); check a close-up from that scene's own camera |
| 10 | Object under the hand hidden, hand seems to float | sack lower than the bike frame | place the object high, visible |
| 11 | People walking backwards | wrong facing | compare two stills a few dozen frames apart |
| 12 | **Jerky movement** (many times) | (a) step rate does not match speed → feet slide; (b) path height taken from nearest sample → 20 cm steps | `gaitTime`; interpolate height; MEASURE second derivative of y < 1 mm/frame, do not only look at stills |
| 13 | Feet stabbing through the ground | whole body tilted around the feet | lean = bend the back; feet at local ground height |
| 14 | Soldiers turn transparent at scene transitions | crossfade between two 3D scenes with people | hard cut (`cut: true`) |
| 15 | Muzzle flash is a sharp-edged polygon block | rigid mesh | soft sprite along the barrel direction |
| 16 | Explosion looks like a "black dandelion", like a toy | Blender layer not suited to the scene; spheres | fire sprites + brown dust; use the Blender plate only where it fits |
| 17 | **Explosion has no effect on trees or ground** | effect is only flying particles | trees near the blast must bend, shake, get scorched, break or fall; ground keeps a scorch crater |
| 18 | **Scene "standing still"** (trench) | all clips standing/sitting in place | every scene has at least one action: walking, shooting, carrying, reacting to a blast (startle, ducking), falling dust |
| 19 | Two "crack crack" sounds after an artillery shot | echo repeats the whole sharp crack | echo only the filtered bass part |
| 20 | Music masks the voice | not ducked enough, too much bass | −18 dB under narration; filter < 120 Hz |
| 21 | Tracers doubled, flashes break into blocks | 60 fps interpolation via `minterpolate` | deliver at 30 fps |
| 22 | Hills as "floating islands", jagged river, unnamed pins | mesh edge exposed; straight lines between OSM points | fog hides the edge; curve through the vertices; add names |
| 23 | Slide-style screen of text with a photo | the owner dislikes it | do not use |
| 24 | New render round before the checker reviewed | wrong process | review → report to owner → fix → render |
| 25 | Map hard to read: unclear which colour is which side | no legend | `SideLegend` top-left on every map (small flag the first time, then colour swatch) |
| 27 | People in the communication trench "sink into the ground" in close shots | camera higher than the ground around the trench, ground edge hides the lower half of people | camera in the trench always **below ground level** (y < 0), at people's eye level |
| 28 | Face close-up of a leaning person (porter, gun hauler) shows only the top of the helmet/hair or the back | person bent forward, face pointing down | camera lower than the face, in front of the person LEADING the line (no one in the way), check stills; if the face is not visible, drop the face close-up and use a detail close-up |
| 29 | The owner wanted an "AK-47 rifle" | AK-47 is wrong for 1954 (Chinese Type 56 only from 1956) | correct rifle for each side, sourced (`weapons.tsx`); explain to the owner |
| 30 | Hand gripping the haul rope lies horizontal, looks fake (owner raised it many times) | wrist placed horizontally by default | grip **along the rope** (rope runs through the fist, thumb pointing along the rope); check a close-up every time |
| 26 | Side text boxes cover map labels ("ROUTE 41") | box fixed in the right corner | troop numbers go into a sub-line of the legend (`extra`), drop `SideCaption` |
| 31 | Crossed arms (anchor on the wrong side) | hand anchor set from guessed world coordinates | a character facing +z has the LEFT hand at +x; set anchors in the character's frame (`rel(pos, rotY, [x,y,z])`) |
| 32 | Hand cannot reach the anchor | anchor > 0.5 m from the shoulder | person stands 0.1–0.2 m from the table edge, anchor ≤ 0.45 m in front, `lean` 0.45–0.6 when leaning on the table |
| 33 | Box sandbags look like cardboard in close-ups | box shape | soft pillow bags packed tight (`BagWall`, sets3d4) |
| 34 | Falling dust turns into "cotton wool" | large smoke sprites | 1–3 cm particles, most of them sharp |
| 35 | Dugout lamp flickers fast | cos 40 rad/s: violates flash safety | only a single smooth dimming when a shell hits |
| 36 | Việt Minh uniform turns skin-coloured under warm light | #8A8658 too bright | darker `dressOpts` + collar; warm white pressure lamp |
| 37 | Glossy black object next to a lamp gets a glowing rim (bloom) | low roughness | roughness ≥ 0.8 for black objects near lamps |
| 38 | Default hair looks like a wool cap in face close-ups | crude `face` hairOnly | wear a hat in face close-ups for now; hair needs redoing |
| 39 | Left hand rests on top of the handguard instead of supporting it from below | `gripL` anchor at the centre of the wood | wrist target 5 cm below the anchor, palm up |
| 40 | Hands grip the rope at waist height, rope sags between two people | grip point given before the lean is applied | grip point in front of the CHEST in the upright frame, then lean (`toWorld`); rope hangs down the chest, the two fists stacked |
| 41 | Hand cannot reach the table (15 cm short) | short mannequin arm: shoulder→wrist only 0.53–0.57 m | stand 0.1–0.2 m from the table edge, `lean` ≥ 0.55 for a 0.75 m table; if still out of reach, use a pointer stick or point with the index finger |
| 42 | Right arm always shorter than the left | Idle clip raises the right shoulder 6–10 cm | put the right-hand anchor closer, check by measuring wrist position (≤ 2 cm from anchor) |
| 43 | Gunner "picks up" air | `PickUp_Table` clip has no object | do not use `PickUp_Table` if the hand holds nothing; kneel by the ammo crate (`Fixing_Kneeling` within 0.95–4.05 s via `kneelT`, object 0.15–0.2 m below the hands) |
| 44 | Assaulting soldier empty-handed | running clip has no rifle | `port` pose (rifle across the chest, both hands on the rifle) |
| 45 | Tracers hit people's backs, muzzle flash behind a comrade's back | bullet path does not avoid people | `tracerClear` (drop tracers within 1.8 m of a body), `lineBlocked` (stop firing when a comrade is in front of the muzzle) |
| 46 | Rifle pokes into the sandbag ledge | ledge higher than the shooter's shoulder | open a loophole with a sandbag rest |
| 47 | People walk through others in the trench | path ignores standing people | have the walker stop or pass along the edge, move standers against the wall; check the middle of the scene too |
| 48 | Jagged white halo around people against a bright sky | DOF of FAR samples (sky) spreads over the sharp person in front | in `finalFrag` (Stage.tsx): samples behind the pixel (d2 > d0·1.05) spread only up to the pixel's own blur (`min(c2, c0)`) |
| 49 | Person walks in then "spins" in place (Mường Phăng hut 0:55) | direction and clip changed in one frame, backpack disappears at the same moment | turn smoothly over 0.7 s while still walking, keep gear on; every change of direction/pose needs a transition |
| 50 | Officer "bobs", head snaps up when a shell hits (French dugout 2:15) | look target changed in one frame; Idle clip breathing fast while hands are pinned on the table | blend the look target over time (0.6 s up, ~1 s down); Idle clip at 0.5× speed when hands rest on the table |
| 51 | Sudden sitting/standing (trench 2:22) ("ngồi đứng bất chợt") | instant Idle ↔ Crouch clip switch | blend the two clips (`clipB`/`blend`) over ~0.35 s |
| 52 | MAT-49 fires single shots like a rifle (2:25) | `shootEvery` one round | submachine gun fires bursts of 3–6 rounds at ~10 rounds/s; MAS-36 rifle fires single shots; one gunshot sound per round |
| 53 | Sandal standing upright behind the heel, sandal toe through the toes | one rigid plate attached to `foot_*`; when the heel lifts the foot bone tilts ~50° while the toes stay flat | two-part sandal (heel on `foot_*`, toe on `ball_*`, 3 cm overlap) built from the sole outline of the mesh itself; check `handsFeet` frames 10/25/40 |
| 54 | Chest strap sticks out in front of the belly when leaning | 0.4 m bar rigidly attached to `spine_03` | multi-segment strap over the convex hull of the shirt, each segment attached to the spine bone at its height |
| 55 | Phone mouthpiece under the chin | mouth anchor estimated from the `Head` bone (5 cm low) | face anchors measured on the mesh, stored in the `Head` bone frame (`lm` in bindWork, `headPt`) |
| 56 | Eye higher than the sight, cheek not on the stock | only the head rotated | bend the neck to bring the eye 7 cm behind `sight`, remainder raises the rifle ≤ 3 cm |
| 57 | White dot at the muzzle | glossy steel bayonet lug reflects the sky | matte steel on hand-held weapons (`dullBright`) |
| 58 | Crossed fingers when hugging the ammo box | thumb curled across the palm | keep the thumb straight (`curlFingers(..., ["thumb"])`) |
| 59 | Back cloth bundle floating; strap over the shoulder forms a handle above the shoulder | placed by bones, rigid strap not following the collarbone | bundle placed on the mesh's back surface; strap loops around the chest under the armpits, knot in front of the chest |
| 60 | Hand "flat" is still a fist, "pointing" index finger still curled | `curlFingers` stacked on the clip's fingers (`Idle_Loop` already a fist) | finger curl always computed from the BIND pose (`fromBind`), not from the clip |
| 61 | Cargo-bike hands do not adjust the wrist | `bindWork` only runs for poses with `wrist` | every hand-placing pose calls `bindWork` + `orientHand` + `curlFingers` |
| 62 | Rope runs along the edge of the fingers | `fistCentre` placed on finger joint 1 | fist centre = the fist hole: between `middle_01` and `middle_03` (pulled 15% toward the wrist) |
| 63 | Fist pulling the rope at the chin / waist | anchor set in the scene, lean faked by rotating around the hip | compute the anchor in the pose from real bones (`chestFrame`: up axis = `spine_02`→`neck_01`), shoulder rope knot read from bones (`shoulderTop`) |
| 64 | Rope cuts across the face at low angles | shoulder knot near the neck, fists offset toward the middle of the chest | shoulder knot 85% toward the shoulder joint; fists just below the right shoulder, in the same vertical plane |
| 65 | Hand on the rifle misplaced, fist on the handguard | hand direction constant in the body frame | hand direction in the RIFLE frame (rifle quaternion); shooter's right = barrel × up (not +X) |
| 66 | Rifle held mirrored (bolt on the left) | `weapons.tsx` builds the bolt at +X; a person facing +z has their right at −X | hand-held/slung rifles mirrored with `scale.x = -1`; fix the source in weapons.tsx later |
| 67 | Left hand cannot reach the handguard | `gripL` too far from the shoulder (IK fully straight, slides off the wood) | anchor ≤ arm reach (MAS-36 z 0.21); check shoulder → anchor distance |
| 68 | Phone handset held like a stick | handset axis along the fingers | handset axis = knuckle line (little → index, earpiece on the index side); hand frame derived from the handset: fingers = face × axis, palm toward the face |
| 69 | Slung rifle cuts through the helmet | angle ±0.55, tight to the back | ±0.28, 0.34 m behind `spine_03` |
| 70 | Rifle held while running crouched points at the ground | uses the torso's "up" direction while bent over | place the rifle in the chest plane (X + chest up axis), sight end pointing outward + world up |
| 71 | Cannot read the console when rendering stills | Remotion still does not print browser logs | use `DEV_MARKS` colour dots (ShotsCheck `handsRopeMarks`) to see anchors |
| 72 | Hand close-ups cannot be checked | camera behind the person, off angle | one DevShots close-up per hand type (rope, cargo bike, table, phone, rifle, MAT-49, port); look at a zoomed crop, compare with the previous crop |
| 73 | Seated writer flips round the hips in the video (0:55), stills look right | three.js mixer does not rewrite bones when the clip is still, `lean` accumulates every frame | `Model` restores the post-clip state every frame; check with a sequence of consecutive frames, not only stills |
| A1 | Huge black coil drawn over aircraft (ANGLE) | mesh using the injected skin shader lacked the `apos` attribute → stale buffer | every mesh with the injected shader carries `apos` |
| A2 | Afterburner/beam cone vanishes seen down its axis | alpha depended only on view angle | add a core/disc term that stays visible end-on |
| A3 | Motion-blur/pan lag smears wrong way on moving cameras | lag computed in world space | compute relative to the camera |
| A4 | Cloud deck shows vertical streaks/spikes, straight seams to the horizon | anisotropic noise, big raymarch steps, aligned noise tiles | isotropic 3D fbm + height profile, jittered steps, rotate/offset each octave |
| A5 | River from altitude renders as white checkered band | fine ripple detail aliasing at distance | drop ripple detail with distance; dark water + soft moon sheen |
| A6 | Contrails read as light beams | additive bright ribbon | `Contrail` from sky.tsx: soft, widens and fades with age, moonlit |
| A7 | SAM launch on an empty orange plane | no terrain, ground lit permanently | dark paddies/dikes/water, flash lights the ground ~1 s only |
| A8 | Same footage twice under two shot ids (`climbC`/`deckPunch`, `climbWideC`/`climbWide`) | cutaway entries pointed at an already-used component, same clock | rule 8 above: new camera variant or a different moment |
| A9 | Picture contradicts the narration ("first missile" over three trails) | pacing cutaway picked for looks, not for the line | rule 9 above; read the line before choosing a cutaway |
| A10 | Missile cut off at the frame edge, cell three dots (`climbWide`) | camera 90 m behind a steeply climbing missile | camera 170 m back, aim between missile and cell |
| A11 | Water-filled craters rendered as black pits / white discs | lathe profile drawn inside→out (normals down); water with metalness and no env map | profile outside→in; water as emissive grey sky colour |
| A13 | MiG firing an R-3S at an F-4 under "a whole air force works to keep them alive" (`roll-chase`), dawn band in a night part | lab staging reused for a line it contradicts; no illustration label | escort shot (`escortsA`); any fighter-vs-fighter firing only inside the labelled illustration beat |
| A14 | Fire point + smoke column in the Phù Lỗ fields | `PhuLoFields` default `glow=1` | `glow={0}`: a burning spot answers the disputed, unmatched claim (balance review) |
| A15 | Digital silence / missing bomb-rack sound in Part 2 | the SFX cue sheet (`demo/sound.tsx`) is keyed on demo shot ids; renamed/replaced shots drop whole beds | alias table in `Part2.tsx`; after any shot rename, check `silencedetect` and the cue ids |
| A12 | Long-lens chase of two jets (`splitY` tightened) loses both aircraft in 2 s | 250 m/s jets leave a narrow frame | for subject size use a chase camera (`break`), keep wide shots for the Y |
| A16 | B-52 water-injection black smoke on take-off is now SOURCED for the B-52D (Rock p. 52: "Black smoke belched out the tailpipes as water augmentation was added to increase takeoff thrust"; first roll at Andersen 18 Dec 14:51 was a D). visual-spec §1.2 still marks it unverified → update the spec; draw it on D take-offs (soft continuous sprites) | from Part 1 (rules-sync INBOX, 2/12) | see lesson |
| A17 | **Long lens + tracers next to the lens = white bricks.** Rounds a few metres from a long-lens camera fill the frame. Gate: `GunBurst` `nearFade` (m) + `camAt` (the shot's camera fn) to fade rounds near the lens, `segs` ≥ 4 for head-bright/tail-fading streaks, `glowW` ≤ 2.5, `core` ≈ 2.6; streak length ~100 m so the stream reads as lines, not dashes | from Part 2 (fighters) (rules-sync INBOX, 2/12) | see lesson |
| A18 | **Subject size on a fixed lens shrinks as the jet leaves** (migClimb: 1.5 s of empty sky; gunner-target MiG 3%). Gate: for a jet moving away/closing, compute fov from range so its span stays ~10% wide: `vfov = 2·atan(C/(d·1.778))`, C ≈ span/(2·0.1) (MiG ≈ 32–40), clamp; look AT the jet (no lerp toward another point on a long lens, or it leaves the frame) | from Part 2 (fighters) (rules-sync INBOX, 2/12) | see lesson |
| A19 | **Head-on passes need a long lens over the shoulder** (fov 15–16, camera 70–80 m behind the near jet): the opponent is then legible ≥ 0.5 s; a 44–54° lens 20 m behind shows it for 1 frame. Far jet = small `PointGlint` (shotsCombat.tsx), never `Glints` (6 m glow blooms into a disc on a long lens). Whip-pan widens the fov; no near `CloudWisps` in a pan (cotton balls) | from Part 2 (fighters) (rules-sync INBOX, 2/12) | see lesson |
| A20 | **Contrails seen end-on = searchlight cone (R6)** when the camera sits in the bomber's contrail plane. Gate: keep the camera ≥ ~100 m below/beside the contrail plane (attacker path lower), world-frame camera offsets (an attacker's roll must not swing the camera into the plane) | from Part 2 (fighters) (rules-sync INBOX, 2/12) | see lesson |
| A21 | **R4 MiG roundel**: `FIGHTER_SPEC.mig21.insignia` muted again to red `#6E5652` / yellow `#AFA27E` (grey-brown): with afterburner or tracers in frame the roundel must not read as a second red | from Part 2 (fighters) (rules-sync INBOX, 2/12) | see lesson |
| A22 | **Unlit smoke in front of lit dust = dark holes (R5).** The SA-2 rail exhaust was slate (`boostSmoke × night amb`) inside the ignition-lit dust, so it read as a string of dark blue spheres. Gate: smoke emitted in the same place as lit dust gets the SAME light term (ignition glow by distance to the blast point); emit puffs evenly in time (sub-frame slots), not a few random ones | from Part 2 (SAM) (rules-sync INBOX, 2/12) | see lesson |
| A23 | **Discrete puffs along a fast trail = beads.** At 500 m/s the 1/30 s samples are 15–30 m apart; puffs on them read as dots even when the ribbon is continuous. Gate: only emit trail puffs where the sample spacing is < ~0.35× puff size (`SamLaunch` does this now); at speed the ribbon alone carries the trail | from Part 2 (SAM) (rules-sync INBOX, 2/12) | see lesson |
| A24 | **Screen direction of a launch = camera side.** Bombers come from the north (+Z): a camera EAST of the site looking west sees the SA-2 go LEFT, one WEST/south-west sees it go RIGHT. Keep every launch shot of one missile on the same side (launch-near and samLaunch now both from the SW). Far missile on a long lens: hide the sub-pixel body (`body={false}` beyond ~1.5 km, it twinkles), `glowMinPx` ≥ 6, `trailWidth` ~1.8 | from Part 2 (SAM) (rules-sync INBOX, 2/12) | see lesson |
| A25 | **Procedural screens under a macro lens show square pixels.** `floor(uv*N)` noise magnifies into blocks. Gate: screen-space grain (`gl_FragCoord`) + smooth value noise whose cell follows `fwidth` (~2 px at any lens); a macro camera must be aimed at the content (scope macro was framed on the rim, not on the returns) | from Part 2 (SAM) (rules-sync INBOX, 2/12) | see lesson |
| A26 | Code-drawn detail map drawn in colour X on a material whose colour is also X → colour squared, near-black cloth/ceiling/tape. Gate: canvas detail maps are drawn neutral (white base + modulation), the material colour carries the hue; grep `color: X … map: tex(X` | from Part 1 interior builder (rules-sync INBOX, 2/12) | see lesson |
| A27 | Interior ceilings lit only by the hemi ground colour went muddy. Gate: hemi ground = floor-bounce colour (~#8C7A62, ~0.85) in interiors; check ceiling luma on the wide still | from Part 1 interior builder (rules-sync INBOX, 2/12) | see lesson |
| A28 | Horn loudspeaker filmed from below reads as a street lamp (dark bell). Gate: film horns side-on; check the still reads as "loudspeaker" | from Part 1 interior builder (rules-sync INBOX, 2/12) | see lesson |
| A29 | Cockpit glazing read as a "broken cage with fire inside": frames were stroke rings floating 3 cm off the skin + shiny (caught the moon as pale bars), stepped side sills, warm orange point light 3 → frames = whole window band minus panes, flush (0.009 m), matte; one straight sill per side; dials dim amber (panel 0.35), crew flood faint cool (0.55); check a full-res crop of the glazing from the shot's own camera | from b52/ground fixer (P2 items 4,7,12,13) (rules-sync INBOX, 2/12) | see lesson |
| A30 | A "late" SAM fuze bursts ~0.2 s × 800 m/s past the aim = 400–600 m from the bomber: impossible to frame both readably → for a framed miss use a shot-local trajectory (same launcher/time) with `fuze:"proximity"` and an aim ~150 m behind; ride the camera with the bomber and cap the look's angle from it (≤ 24°, averaged over 0.5 s) so the bomber never leaves frame | from b52/ground fixer (rules-sync INBOX, 2/12) | see lesson |
| A31 | Extra smoke sprites with `selfLit` at a mid-grey (#4A4C52) rendered as a PALE DISC over 1–2 s (looked like a lingering flash); stills at the burst frame did not reveal it, the 12-frame run did → selfLit smoke at night must be at SamBurst's level (~#25262A, alpha ≤ 0.7); any long-lived glow/disc after a burst is a bug | from b52/ground fixer (rules-sync INBOX, 2/12) | see lesson |
| A32 | Ground "programmer art": one paddy tile repeated every 240 m reads as a square grid at every distance; big contrasting plots read as a quilt → targets.tsx `deltaFloor`: one macro canvas over the whole floor (blocks of narrow strips at their own angles, close dun tones, few flooded/crop plots, canals, roads, village mounds) × fine grain in the shader + 3D villages (bamboo hedge, dense trees, roofs); keep target sets' own ground small (a 1800×900 m dark apron filled half of every wide frame) | from b52/ground fixer (rules-sync INBOX, 2/12) | see lesson |
| A33 | A glossy (roughness 0.2) water ditch threw a long white specular smear of each bomb flash toward the camera → night water near flashes: matte + weak emissive sky tone (A11 extended) | from b52/ground fixer (rules-sync INBOX, 2/12) | see lesson |
| A34 | `Villages` default prop `clear = []` would rebuild the instanced set every frame → module-constant default (same rule as useMemo'd builder functions) | from b02 P2 note (rules-sync INBOX, 2/12) | see lesson |

## Render memory leak (b03 Part 3, 4/12/2026)
- **Inline array/object literals as props feeding `useMemo` deps rebuild geometry every frame** and never dispose it: `<DayDem off={[cx, cz]}>`
  rebuilt a 2.9 M-vertex DEM patch per frame (~4 s/frame, then "Array buffer allocation failed" after ~9 min even at concurrency 2); same for
  `PaddyPatch segs={[..]}` and a per-render look object that re-created the water `Reflector`.
- Gate: module-level constants or `useMemo` for array/object props; memo deps by value (`cx, cz`, not the array); create Reflectors/render targets once
  and `dispose()` on unmount; before a full render, time a 300-frame segment of the heaviest shot and watch max RSS (should stay flat).
- Coordination: one full-part render on the machine at a time, `--concurrency=2`.

## Lessons from b03 (episode 4, 4/12/2026), pulled from the part handoffs and QA reports
- **`high` renders:** render in fresh-process segments of ~1,200 frames (concurrency 2), audio once as WAV, then concat + mux
  (`remotion/scripts/b03_p1_render_high.sh` on branch `claude/b03-part1-ce40b6`); before that a 300-frame `high` test of the heaviest
  shot at concurrency 1. `high` adds crowd, trees and finer DEM, so re-check stills at 15/50/85 % of every 3D shot against the approved standard.
- **Audio master:** see CLAUDE.md (measured gain + oversampled `alimiter`); the plain `alimiter` let true peaks through at `high` (+0.1 dBTP).
- **Shared war-room map:** a rectangular high-res DEM patch shows as a hard-edged sharper/differently toned block on mid-scale northern maps
  (Red River delta, Điện Biên): feather the patch edge and match its tone, or frame it out. `warRoomMap.tsx` props `rasters` (extra relief, per-side
  feather) and `hide` (also filters built-in names) live on `claude/b03-part1-ce40b6` until merged.
- **Legend = what is visible:** a legend row whose feature is not in frame (red demarcation line in P3 `buu`) is an error; build the legend per shot.
- **Map props in 3D sets** (table/wall maps) follow R20: archipelagos and East Sea labelled (P2 `genevaRoom` table map 1:24).
- **Water seen from low angles reads as asphalt or snow** (P3 `icc`, `ic50Quote`): use the `Reflector` water of `river3d.tsx` + glint, or change angle.
- **Generic people in rooms and on quays** (P2 `sets/delegates.tsx`, P3 `people/folk.tsx`): every row varied (seed, pose, garment); no skin-coloured
  streaks at collar/shoulder, no saw-tooth shirt hems; keep the seat nearest the lens empty under an on-screen quotation (no half figure under text).
- **Dark cards:** cards count for R3 too: median luma ≥ 60 (P3 `giapCount` 52).
- **From the b03 INBOX (`rules-sync-b03.md`, merged 4/12/2026 from the m01 session):**
  - `warRoomMap.tsx` defaults are 1972: built-in names print "NORTH VIETNAM"/"SOUTH VIETNAM" and `airfields="auto"` draws 1972 airfields. Any map
    before 1972 passes `airfields={false}` and hides those names (`hide` by text, branch part1); `names={false}` also drops East Sea/Hoàng Sa/Trường Sa,
    so then draw them yourself whenever in frame (R20). Check every map still for anachronistic labels.
  - Word timelines: `timeline-*.json` `char_start`/`char_end` are ABSOLUTE part times; never add the segment `start` again; check one cue by ear.
  - Water/terrain (`part3/river3d.tsx`): a flat sea plane z-fights the 0–1 m coastal plain of a DSM → paint and flatten sea cells inside the DEM mesh;
    hand-built ribbons need correct winding or `DoubleSide`; no no-depth-test ribbons under Stage; ~5 m fine DEM patch where the camera lands.
  - Prone figures: chest/belly and elbows on the ground, head slightly raised (a pitched standing pose reads as push-ups); use A_TPose + pose, not
    the Idle clip; far km-wide terrain `castShadow` off (shadow acne); canvas road masks `flipY = false`.
  - Faces: no `setEyesShut` (renders as empty sockets at 1080p); reaction faces = eyes open + squint.
  - Bursts ≥ 15–20 m from every person AND not overlapping anyone on screen from the shot's camera; with people in frame use soft dust bursts,
    not the hard-polyhedra `Blast` debris (QA blocker twice: reads as a hit).
  - Props placed for atmosphere need a source like any detail (a "radio on the table" contradicted FRUS: radios destroyed); otherwise leave it empty.
  - Garments painted by bone weight: check neck/collar crops at 3–5 m and close-up (skin bled over jacket shoulders); paint shirt V/collar in the
    cloth shader instead of separate depth-biased meshes.
- Reusable pieces on the part branches (merge before reuse): `components/cards/CountdownCard.tsx`, `b03/part2/sets/genevaRoom.tsx`,
  `b03/part2/sets/delegates.tsx`, `b03/part3/people/{folk,vessels,harbour}.tsx`, `b03/lines.ts`, additive exports in `troops.tsx`/`civilians.tsx`.

## 3D miniatures on a 2D map sheet (Mongol series m01, 4/12/2026)
Owner: maps stay 2D/2.5D; when the camera pushes into a battle the armies are 3D painted miniatures standing on the map sheet
("vẽ bản đồ 2 2.5D nhưng quân đội 3d map"). Engine: `remotion/src/components/histmap/mini3d/` (`MiniBattle.tsx`, `parts.ts`, `cam.ts`), driven by
`histmap/battle.tsx` units `{side, kind, count, cols, at, path:[{f, at, facing, bend}], f0, f1, label}` with `mode: "3d"`, `f3d`, `cam3d`.
- Hand-off: the 2D map pushes to battle zoom; at `f3d` a three.js scene takes over with a top-down camera at exactly the 2D scale, its ground = the
  same painted ground baked ONCE into a texture, so the switch is invisible; then tilt/descend/orbit. Arrows, markers, labels and the one red are
  projected through the 3D camera so they stay pinned to the ground.
- Figurines are procedural (painted wood: flat colours, inverted-hull ink outline, no faces, never red). The outline only holds its thickness on
  UNSCALED parts: build parts at final size instead of scaling meshes.
- Gait cycle from distance travelled (incl. stepping back when a line bends): no sliding; units rest when still and face their next move; wading units sink
  slightly with ripples.
- Build geometry once per battle, move per frame; memo deps by value (same rule as "Render memory leak"). Check: 360-frame half-size render of the lab shot
  without slowdown.
- Open issues (m01 r2): 2D arrows drawn over figurines hide the vanguard → draw arrows under units or offset; ranks too sparse for "in great numbers";
  elephants without trunks; tower-ship roofs read as black blobs; first 1.5–2 s a slow push on a static map (R23).

## Black first frame on map scenes (b03 Parts 1–3, 4/12/2026)
- Every cut to a war-room map dipped to black and faded back over ~8–10 frames (map faded in from black, its clock started at the cut).
  Gate: maps do not fade in from black; start each map's clock one frame early; measure the luma of frame 0 of every map scene (b03: 77–92).

## Lessons from review 1/12/2026 (`docs/3d-prototype-review-2026-12-01.md` in the main checkout)
- Open with a strong 3–5 second moment (artillery firing with flash, shake, smoke), the map comes after.
- Scenes with running people: low camera, 3/4 side angle to see helmets and faces in profile; do not film straight from behind
  (soldiers look "headless").
- Transition between two 3D scenes with people: CUT (`cut: true` in `DEMO_SHOTS`), no crossfade (people turn transparent).
- Wide valley view: rice paddies (integer hash, no overflowing float multiplication), Nậm Rốm river, airstrip, strongpoint pins
  matching the map (`valleyFeatures.tsx`); ribbons on the DEM must be `side={DoubleSide}` and raised ~14 m (the DEM is the canopy surface).
- Airfield: thin fog (fogDensity ≤ 0.0002) so the DEM mountains show in the background; aircraft fly close and low.
- Trench: actually dug (floor −1.3 m, plank walls with stakes, floor boards, sandbags on both lips); camera sits in the trench
  (eye below ground level).
- Gun hauling: 105 mm howitzer on pneumatic tyres (procedural `Howitzer`), not a spoked-wheel gun; varied heights of people.
- Add faceless close-ups ~5–6 s (hands on the handlebar, rice sack) to change the rhythm.
- Maps (`map/symbols.tsx`, `MapScenes.tsx`): fill the 16:9 frame; NATO-style unit symbols (X infantry, dot artillery) in channel
  colours, unit names only when sourced; hand-drawn arrows, red only for the arrow/strongpoint being narrated (`console.warn` if
  >1 red thing); date box advances through sourced milestones; transition into 3D with a soft circular mask. `MapForces`: only
  figures at level C (≈15,000 / more than 50,000); artillery, casualties, prisoners not yet at C are left out.
- **The owner does not want slide-style screens of text with a photo** (commander cards, photo cards on the map): removed from
  the demo (1/12/2026). Do not put them back unless the owner asks. The code is kept for possible later use.
- Commander cards (`cards/CommanderCard.tsx`): real photos with open licences, same layout for every side; a side without a
  photo gets a "photo not yet licensed" frame. Quotes only when every side has one (balance); Giáp's quote is held in
  `commanders-notes.md`.

- **Fix process:** the owner wants the checker to review FIRST (agent reviews the video, writes `docs/3d-demo-review-N.md`),
  report the list of suggestions to the owner, and only then fix and render. Do not render a new round before review.

- Review 2 (`docs/3d-demo-review-2.md`) fixed: faces visible (camera low at 1.2–1.5 m, angled in front of the face); Việt Minh
  uniform with two-tone shirt/trousers; muzzle flash as a soft sprite along the barrel; explosions in the assault scene as brown
  dust sprites (the Blender `shell` layer looked like a "black dandelion" in this scene: do not use); smoke columns low and wide
  (not like a tornado); bombing scene: camera ~30 m high, fog 0.0011 so hill edges fade into the background (no "floating
  islands"), dive-bombers close to the camera; river drawn as a curve through the OSM vertices (not straight segments);
  strongpoint pins named (`PinLabels`); French camouflage with VERTICAL streaks; one scene in slanting sunlight (`SUNNY`, godRays 0.45).
- **Do not interpolate to 60 fps with minterpolate** for video with tracers or explosion flashes: it creates double images and
  block artefacts. Deliver at 30 fps.

## Camera cuts within a scene (2/12/2026, competitor study)
- `CamKeys.cuts: [{ at, cam }]` in `Stage.tsx`: hard cut to another camera mid-scene, the scene keeps one clock (continuous
  action). Each camera can have its own `focus`/`aperture`. `resume(main, at, dur)` (DbpDemo) returns to the main camera path at
  the right point.
- Each scene 3–5 angles of 3–6 s: wide (establishing) → medium → face/reaction close-up → detail; ≥1 angle with foreground
  covering 10–30% of the frame.
- Face close-ups: check stills that the face is visible (see bugs 27, 28). Hands holding objects must be clearly visible and
  oriented correctly (bug 30).
- **Rope in hands: use `LiveRope` (`kit2.tsx`)**: the rope is rebuilt every frame AFTER the person is posed (useFrame -1, after
  pose -2), passing through the real fist centre (`fistCentre`: between joints `middle_01` and `middle_02`). IK only shapes the
  hand; the rope follows the hand, the hand does not guess where the rope is. The `pull` pose has its own `wrist`: fist upright,
  thumb along the rope (not flat like gripping a handlebar).
  Check with `DevShots` (`ShotsCheck.tsx`): `handsRope`/`handsRopeSide`/`handsRopeFront`, `handsBike`/`handsBikeSack`,
  `handsTable`, `handsPhone`, `handsRifleR`/`handsRifleL`, `handsMat49`, `handsPort`. **Every time characters change: render all
  these close-ups and have the checker review them before rendering video** (owner 2/12/2026: "be careful with hand detail ...
  let the checker check thoroughly" ("làm chi tiết tay cẩn thận ... để checker check kĩ càng")).
- **Grips (owner reminder 2/12/2026): polish the grip on everything** — rifles (right hand on the wrist of the stock, left hand
  on the handguard, stock against the shoulder), rope (grip along the rope), handlebar (grip across), rice sack (palm resting on
  it). Every build must have a hand close-up.

## Infantry weapons (2/12/2026, `weapons.tsx`, proposed sources `sources-pending-weapons.md` U5–U10)
- **No AK-47 in 1954 scenes** (Chinese Type 56 only from 1956). The owner once asked for an AK-47: explain and use the correct rifle.
- French: **MAS-36** (main rifle), MAT-49 for NCOs (level V, Small Arms Review 2002, ECPAD photo captions).
- Việt Minh: MAS-36/MAT-49 **captured from the French** (level V). Mosin M44/K44 is built but **not yet sourced**: do not put it on screen.
- API: `<Rifle kind="mas36"|"m44"|"mat49" />` or `buildWeapon(kind)`; origin at the trigger, barrel along +Z, top +Y, bolt
  handle +X. Anchors: `gripR` (stock wrist, trigger hand), `gripL` (handguard), `butt` (against the shoulder), `muzzle` (muzzle
  flash, tracers), `sight` (eye 6–8 cm behind). Right hand IK to `gripR`, left hand to `gripL`, stock against the shoulder;
  muzzle flash uses the `fx.tsx` sprite at `muzzle`.
- Rifle slings not drawn yet (not sourced). Check with the `WeaponsLineup` composition (1 m ruler).
- `weapons.tsx` builds the bolt at +X (the LEFT of a shooter facing +z): rifles in `troops.tsx` are mirrored with `scale.x = -1`.
  Anyone placing a `<Rifle>` directly in a scene must also mirror it (or fix the source in `weapons.tsx` and drop the mirroring in troops).

## 3D scene label
- "3D reconstruction · generic figures · not to scale" bottom right, **only for the first 3–4 seconds of each 3D scene**, then
  fades (`ReconTag` in `DbpDemo.tsx`: appears frames 4–14, holds until 105, gone at 125; frames counted from the scene's
  Sequence). The owner found the label showing for the whole scene distracting (2/12/2026). Do not remove it entirely: the label
  says the scene is reconstructed, the figures generic, not to scale (channel safety).

## Side legend and flags on maps (2/12/2026, after competitor study `docs/competitor-study-2026-12-02.md`)
- Every map frame has `SideLegend` (`map/mapKit.tsx`) in the **top-left corner**: side colour swatch + side name (Inter, name
  ≥ 22 px at 1080p). Date at bottom centre, map notes bottom right; no other text box in the top corners.
- Side names: "VIỆT MINH / People's Army of Vietnam"; "FRENCH UNION FORCES" (do not write "French" for the whole force: it
  included the Foreign Legion, North Africans, Vietnamese, Thái; sources F3, U4).
- **Flags only in the legend, once in the whole video**: on the Indochina map (mapA) when the legend appears, ~5 s, drawn in code
  (`MiniFlag`, 1945–55 star with fat points, muted colours), with the line "Flags: Democratic Republic of Vietnam · French
  Republic, 1954". **The flag counts as the frame's red thing**: while the flag shows, the ĐBP pin turns cream, and only turns
  red afterwards (mapA's `reds` counter includes the flag). No flags on unit symbols.
- Legend: side name 26 px, sub-line 20 px (at 1080p); the two sub-lines in the same style: "People's Army of Vietnam" / "French
  Far East Expeditionary Corps & allied units". No troop numbers in the legend (already in `MapForces`). Footer 20 px, brighter.
- Unit symbols have a **helmet shape** (`HelmetGlyph`, `symbols.tsx`): leaf-covered helmet for the Việt Minh (U2), M1-style
  steel helmet for the French (U1).
- Side label next to a force block the first time ("FRENCH UNION GARRISON", "VIỆT MINH DIVISIONS") ~3 s, pinned to map coordinates.
- Việt Minh-held area gets a 15–22% yellow overlay from 28/3 (SVG mask, not evenodd: two overlapping rings would be filled
  twice), below rivers, roads, symbols, text.
- A map never stands still more than 6 s (measured by script: mapB's longest still stretch is 0.3 s). Text in the bottom band
  (date, DAY N OF 56, footer) has a solid background box.
- A bigger legend means rechecking every label at high latitudes in every frame; choose arrow curvature so the arrowhead comes
  from the side without labels.
- 3D scenes: flags appear only as sourced objects (e.g. the flag on de Castries' bunker 7/5/1954), with a caption.
- Other checkable rules from the competitor study (not done yet, ordered by impact): cut each 3D scene into 3–5 camera angles of
  3–6 s; one face close-up with a 2–3 s reaction per chapter; foreground covering 10–30% of the frame; weather following the real
  calendar (flare-lit nights, April rain); continuous map blocks ≤ 25 s, never still > 6 s; one commander interior scene per
  side; 4-layer sound, silence ≥ 0.5 s before a big blast.
  Counter-lesson: 3D with correct terrain but all flycam, few people, one colour tone does not hold viewers.

## Shared war-room map (3/12/2026, owner: the b02 maps "look too basic and lack detail")

**Names (owner, 3/12/2026, every episode):** the sea is "East Sea" (never "South China Sea"); Hoàng Sa and Trường Sa are drawn and
labelled "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)" (`warRoomMap.tsx` NAMES, commit f204b0b). Check these labels on a still of every
map whose view reaches east of ~110°E before any draft goes out.
- **One component for every map from b02 on:** `remotion/src/components/battle3d/map/warRoomMap.tsx` (`WarRoomMap`). Parts in other
  worktrees **copy the file verbatim** (it only imports `brand/theme`, `map/mapKit` `useStaticJson`, `air/hanoi` `WEST_LAKE/LAT0/LON0`);
  the data is in the shared `public/battle3d/map/warroom/` (symlinked into every worktree). Usage note at the top of the file; the
  four part maps redrawn in it are in `episodes/b02/lab/MapLab.tsx` (composition `MapLab`, prop `shot: p1|p2|p3|p4`) — copy from there.
- **What it draws:** colour-mapped shaded relief (Copernicus GLO-90 around the delta 104.0–107.4E 20.0–22.6N, Natural Earth 1:10m relief
  for Indochina, 1:50m for the western Pacific; cross-faded by zoom), sea depth tone, coast, modern borders, OSM main rivers (Sông Hồng
  drawn ~0.6 km wide when zoomed in), Hồ Tây, NE railways (ink line + cream dashes) and main roads, airfields of 1972 (Nội Bài/Phúc Yên,
  Gia Lâm, Kép, Hòa Lạc, Yên Bái, Kiến An), towns, country/sea/terrain names (Tam Đảo range, Red River), graticule, vignette, grain.
  Footer is automatic: "Schematic map · positions approximate · borders: modern outlines · relief: … · rivers © OpenStreetMap contributors".
- **Layers API:** `cam` (preset `"hanoi-city" | "hanoi-region" | "tonkin-gulf" | "indochina" | "w-pacific"`, `{lon,lat,span}`, or keys
  `[{t,lon,lat,span}]` in seconds), `push` (fraction zoom over the clip, negative = pull out), `drift`, `tilt` (degrees, 8–12 reads as
  a gentle table tilt; 0 for maps with many labels), `routes` (t0/t1 seconds, smoothed, moving head), `markers` (target/base/airstrip/
  dot/city), `rings` (km radius: SAM belt, distance arc, refuelling area), `highlight` (the ONE red item), `labels`, `legend`, `date`,
  `towns`/`airfields` ("auto" | ids | false), `hide` (ids of built-in places your own marker sits on), `extra` (custom SVG in map space).
  All coordinates `[lon, lat]`. Drive t0/t1 from the voice cues (the words that name each direction).
- **Rules it enforces / you must keep:** only `highlight` is red; date in Special Elite (no diacritics), names in Inter/Playfair;
  the capital is never dropped by the label de-clutter (decided once per clip at the widest camera, so labels never pop in a push);
  labels fade before the frame edge; legend top-left, date bottom centre, footer box bottom right (keep the date ≤ ~26 characters).
  Rail and roads are MODERN geometry (NE) and borders are modern outlines: fine for 1972 at this scale, never claim them as 1972 data.
  Hòa Bình reservoir and other post-1972 lakes are NOT drawn (water polygons are only Hồ Tây and NE lakes); the DEM is modern.
- **Brightness:** land ~112, sea ~60–65 median luma (MapLab: p1 62–65, p2–p4 112), above the ≥ 60 gate without washing the war-room look.
- **Checked (MapLab):** stills at frames 30/150/290 of each shot (`scripts/maplab-stills.mjs`), a 12-frame run and a 25-frame-step
  grid of p2 (smooth arrows, no popping); `tsc` clean. Data rebuild: `remotion/scripts/warroom_map_prep.py` (header has the commands
  and download URLs; Overpass may answer 502 at busy times: retry after 30–60 s).
- Licence: the Copernicus DEM notice (Art. 6b wording, see `assets.csv`) goes in the video description; NE is public domain; OSM rivers
  need "© OpenStreetMap contributors" on screen (automatic in the footer when rivers or Hồ Tây are visible).

## Night, rain, anti-aircraft fire (2/12/2026, `weather.tsx`, `ShotsNight.tsx`, proposed sources `sources-pending-night.md` W1–W3)
- `Flare` (parachute flare: white core above the bloom threshold, a real point light lighting ground and people, ramps up over
  0.8 s, flickers ±8%, no flashing); `Rain` (rain streaks following the camera, one draw call, `DoubleSide`),
  `Puddle`/`WetFilm`/`RainRipples`; `FlakBurst`, `Embers`, `Blaze` (`fx.tsx`).
- At night wrap the scene in `SpriteLightContext` (inside `<Stage>`): smoke is not self-lit, otherwise smoke glows grey against
  the dark sky.
- Bugs seen: flare light at 11000 turned night into day (use ~2600, place flares low, in frame); tracers passing through the
  lens and debris flying into the close-up camera (drop tracers passing < 3.5 m from the camera, keep blasts away from close-up
  cameras); invisible rain (quads culled → `DoubleSide`); wet floor too glossy, reflecting the white sky like snow; aircraft
  flying into flak smoke looking hit (burst beside/above/below the flight path).
- Do not draw (b01 Điện Biên Phủ): moon and stars, aircraft dropping flares, numbers of aircraft shot down, aircraft being hit (not sourced / needs level C).
  b02 (Hà Nội 1972) differs: B-52 losses are documented by both sides and the moon is sourced (full moon 20/12/1972), so a B-52 hit by a SAM may be shown (see "Air war" section).
  Paradrop aircraft fly at ~55 m (really ≥ 2,000 m): the "not to scale" label already covers it.

## Air war scenes (b02, 2/12/2026; balance review `episodes/b02-hanoi-1972/balance-outline-1.md`)
- **No "kill reel".** Bombing → hit → burning fall without narration reads as a war game and invites mass reports/demonetisation. Demos
  without narration are internal only, never published.
- Cut from bombs falling straight to the ground consequence (city, flashes under the cloud) before any hit on a bomber.
- A sourced hit: wide, distant, no slow motion, no lingering on debris, no music swell; end on smoke and distant parachutes; show the
  bomber crew as people (generic) before it.
- **Disputed kills** (tail gunner vs MiG, MiG vs B-52): show the firing only, never the target hit; picture must not answer a disputed claim.
- One camera language for both sides (no heroic low angles for either); no unit names on hit shots; no score cards ("3 B-52 DOWN");
  counts only as a sourced side-by-side card with each side's own word ("lost" / "shot down"); civilian deaths never on the same card.
- Markings: fictional bort numbers/tail codes, no kill stars, no squadron badges; red insignia desaturated (one-red rule).
- Scale: bombers fly ~10.5 km; any shot compressing altitude carries "3D reconstruction · not to scale".
- **Owner on demo v2 (2/12/2026):** "too few tense scenes, fighters don't manoeuvre, no wing vortices, feels slow". Air combat needs:
  hard manoeuvres (roll first then pull; break turns, scissors, split-S, head-on passes with whip-pans), wingtip vortices and wing vapour
  under g, speed cues (cloud wisps/particles rushing past at true relative speed, low passes over cloud tops, camera shake ∝ g),
  combat cuts of 2–4 s. Smoke trails from moving aircraft must be continuous (sub-frame emission), never a string of beads.
- **Owner on demo v3 (2/12/2026):** "aircraft must ALWAYS have wind streaks; I see them sometimes and sometimes not" → every flying
  aircraft in every shot carries a consistent, always-on airflow cue (B-52: contrails at altitude; fighters: faint wingtip streaks at all
  times, stronger vortices + wing vapour under g). Continuity: the same aircraft keeps the same cues from shot to shot.
  "The missile miss does not look real" → a SAM miss must follow the real sequence: guided climb with small corrections, closes on the
  target, passes/overshoots, proximity fuze or self-destruct burst at a believable distance (big flash, expanding fireball, fragment
  sparks, dark smoke cloud that stays in world space), the target flies on through/past the smoke.
- **Owner on Part 2 (2/12/2026):** repeated radar/launcher/B-52 shots from the same angle feel stale (R15); fighters side by side
  "like teammates" and a tail gunner "firing at nobody" don't read as combat (R16); after bombs release, cut to the ground target and
  show the bomb string exploding across it (R17). See CLAUDE.md table rows R15–R17.
- **Checkable variety rules** (competitor study `docs/competitor-variety-b02-p2.md` §5; measured Part 2: 91 shots but only 44 designs, 52% repeats):
  1. Shot log per part printed from the layout (id → component → camera). A shot design appears ≤ 2 times per part; the 2nd use differs
     in ≥ 2 of 4 (angle, lens, lighting, story moment). Repeats / total ≤ 20%.
  2. ≥ 8 first-time designs per minute.
  3. Pacing cutaways never point to a component already used in the same part — take them from the shot menu (§3 of that doc).
  4. Every shot with a gun or missile firing: its target is in frame or in the very next shot.
  5. Every two-fighter shot: over-the-shoulder pursuit, a head-on crossing, or a reverse shot; opposing aircraft never fly parallel
     in the same direction for more than 1 s.
  6. Every bomb release: ≥ 2 shots at the ground target (before/during/after from the same camera) before returning to the sky.
  7. Every shot: median luma ≥ 60; subject ≥ 8% of frame width except deliberate scale shots.
  8. **Different ids are not different shots.** Two SHOTS entries that point to the same component with the same props and clock
     (Part 2 had `climbC` = `deckPunch`, `climbWideC` = `climbWide`) replay the same footage; the shot log cannot see it. Check the
     SHOTS table for duplicate components before each render; a reuse needs a new camera variant (`v=`) or a different moment.
  9. **The picture must not contradict the line.** "The first missile of the night" over a shot with three trails already in the sky
     (`trailUp`) is wrong; one event shown from two angles must stay one event (same launch, clocks matched: `launch-near` ignition 1.0 s,
     `samLaunch` entered at 4.5 s of its clock).
- **Pacing gate before the full render** (2/12/2026): the channel's `pacing_check.py` samples one 32×18 grey frame every 10 s at
  t = 5, 15, 25 … s and counts a change when the mean difference is > 28. Render only those frames as stills with
  `remotion/scripts/pacing-stills.mjs` (one browser, ~1 min for 36 frames; matched the real video to ±1), diff them, and fix the failing pairs
  before rendering. Dark night shots 10 s apart often fail: what fixes them honestly is a real new picture at that moment (a new angle,
  a ground shot between two sky shots, a bright event such as the launch blast), not a brightness hack. Part 2 went 66% → 89%.
  ```bash
  cd remotion && npx remotion bundle src/index.ts --out-dir build
  node scripts/pacing-stills.mjs build B02Part2Standard <dir> '{}' $(python3 -c "print(','.join(str(150+300*i) for i in range(36)))")
  ```

## Continuous narration (owner 2/12/2026: "always have explanation and storytelling" ("luôn có lời giải thích và kể chuyện"))
- Owner, 2/12/2026 (b02): **the voice never stops**. If not telling history, it narrates what the picture shows. **Moving maps are always
  narrated with directions** (from where, over which landmarks, which way they turn, where they leave), sourced or marked approximate.
- Episodes are 18–20 min, produced as 3–4 parts (~5 min each, own composition/render/review), joined at the end.
- The current demo has only 8 sentences (131 words) for 2:46: many silent stretches with no voice. For real episodes:
  **every scene has narration**; stretches of picture + sound only ≤ ~4 s, except deliberate pauses ≤ 3 s around a big blast or
  a chapter card.
- Process: make a scene table (id, length, what is happening) → write narration per scene (~2.26 words/second incl. line breaths for the Daniel
  Santorro voice (measured on recorded b02 Part 2: 767 words = 339 s; a ~5:30–5:50 part ≈ 700–790 words), leaving 0.5 s at the start/end of each scene) → every sentence has a source code → owner approves → record →
  set `vAt` from the scene start in `sound.tsx`.
- Check before rendering: compute the gaps with no voice from `vAt` + `VOICE_LEN`; a gap > 4 s (other than deliberate pauses) is a bug.
- Action scenes need no description of the picture: the narration says what the picture cannot (why, sourced figures, who
  decided, what the other side thought).

## Firing, pose changes, faces (2/12/2026, fix round 5)
- MAT-49 fires BURSTS (3–6 rounds, 10 rounds/s, pause `shootEvery`); MAS-36 fires single shots ≥ 1.2 s apart, hand working the
  bolt between shots. Sound: one gunshot per time from `shotTimes(trooperGun(side, seed), shootEvery, seed, t0, t1)` (`sound.tsx`).
  The owner tends to call every gun an "AK": explain the real weapon type, but fix exactly what they saw as wrong (firing
  pattern, recoil).
- Pose changes (standing ↔ crouching): `clipB` + `blend` on Trooper/Model, raise `blend` over ~0.35 s; never switch `clip` in 1 frame.
  Turning a person: rotate over ≥ 0.6 s while still walking. Changing look target: blend over time. Do not toggle gear
  (backpack, rifle) on/off mid-scene.
- Faces: `faces.tsx` `upgradeFace(o, { seed })` after `dress` (eyes with whites, iris, pupil, highlight; eyelids; painted
  eyebrows; lips, nostrils; short hair painted on the scalp; warm light in the face's shadows). Call once per body MESH (calling
  twice loses the body). Compare with the `FaceLab` composition (`variant` fr|vm + warm|day, `close-…`). The base model's brow
  ridge still makes the face look a little "worried" under top lighting: softening it needs a geometry change.
- Gear on the body (sandals, straps, bundles) is built from the vertices of the body mesh itself after `slimBody`, not estimated
  from bone positions.
- **Pose accumulating across frames (bug at 0:55, seated writer flipping round the hips).** three.js `AnimationMixer` only
  rewrites a bone when the clip value CHANGES since the last write; a nearly still clip (`Sitting_Idle_Loop`) leaves the bone
  alone, and `lean`/`look` in `pose` (rotations ADDED to the current value) accumulate every frame. `Model` (`assets.tsx`) now
  saves the state right after `setTime` and restores it before the next frame, so every `pose` is computed from a clean clip.
  A still (`remotion still`) builds one fresh frame so it CANNOT see this bug: **check motion with a sequence of consecutive
  frames** (`npx remotion render … --frames=0-185 --concurrency=1`, look at a grid every 10 frames), not only with stills. A new
  `pose` function must set absolute values or rotate from the clip value, and keep no state of its own.

## Fix round 6 (2/12/2026, owner feedback)
- **No sun streaks, no hazy glow:** `godRays: 0`, `bloom ≤ 0.2`, `fogDensity ≤ 0.0015` for daytime scenes with people
  (the porter scene was once "hazy" ("mờ mờ") because of godRays 0.45 + bloom 0.7 + fog 0.005).
- **Bombing:** at least two aircraft passes, each pass a stick of 3 bombs ~0.16 s apart (`PASSES`, `STICK` in `sets3d3.tsx`);
  a single pass of 2 bombs looks "bland". Sound: one dive sound + one whistle per pass, one explosion per bomb.
- **Muzzle flash:** 10×45 cm cone + orange sprite star (`flashStarTex`) always facing the camera, 3 frames for rifles;
  a thin cone seen down the barrel or against a bright sky almost disappears. Check frame by frame around a shot.
- **A person standing above the floor must have a drawn support:** a shooter on the firing step (y −1.1) needs an earth step
  faced with planks; without it the person floats, and when crouching the boots go through the floor boards ("sinking into the
  ground" ("chìm dưới đất")). Do not look down into a narrow trench from its lip: you only see helmets poking out of the ground.
- **Next to firing artillery, people must react:** pose `pose="ears"` + `poseK` (0..1): both hands over the ears from ~0.55 s
  before the shot to 0.8 s after, eyes shut when `poseK > 0.6` (`setEyesShut` in `faces.tsx`). A person sitting idle next to
  the gun is "pointless" ("vô nghĩa").
- **1954 army cap badge:** plain five-pointed yellow star on a round red background, ~3 cm, on the front of the split-bamboo
  helmet (mũ nan) (Sắc lệnh 33/1946; rice-ear wreath only from 1958, do not draw). Medium confidence, source in
  `episodes/b01-dien-bien-phu/sources-pending-badge.md`. This is a small red dot allowed alongside the frame's "one red thing".
  The "Quyết chiến Quyết thắng" flag: no source yet for colour, lettering, size, **not drawn yet**; Karmen's photos and film of
  the flag-raising are a re-enactment with unclear copyright: do not use.

## 4-layer sound (2/12/2026, `sound.tsx`, `tools/battle_sfx.py`)
- Each scene: **bed** (forest / wind / night with crickets / rain / dugout room), **far** (`far_battle.wav`, battle outside the
  frame, continuous rumble), **near** (footsteps `steps.wav`, creaking rope and bikes, phone ring `phone.wav`), **accent**
  (rifles, artillery, bombs, `flak.wav`).
- Bed and far layers **dip ~10 dB in the 0.5 s before a big blast** (`dip: BIG` in `sound.tsx`), then come back with the blast.

## Every shot has an action (owner 3/12/2026, CLAUDE.md R18)
- No shot where an aircraft only flies or a place only sits there. Each shot carries one sourced action or detail tied to the line it
  sits under; catalogue per part in `episodes/b02-hanoi-1972/action-details.md`. A pure crossing shot is allowed only as a ≤ 2 s bridge.

## Render and send
- **Owner, 3/12/2026:** review/QA rounds use ONE render: 1080p `standard` (all measurements + independent checker run on it), then a
  quick ffmpeg downscale to 720p (< 30 MB) for sending. The `high` render is done ONCE per part, only after the owner approves all parts,
  right before the join.
```bash
cd remotion && npx remotion bundle src/index.ts --out-dir=out/bundle --log=error
npx remotion render out/bundle DbpDemo out/dbp-demo-high.mp4 --gl=angle --concurrency=4 --crf=18 --props='{"quality":"high","only":""}'
ffmpeg -i out/dbp-demo-high.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 256k out/dbp-demo-high-final.mp4
python3 ../tools/flash_check.py out/dbp-demo-high-final.mp4        # flash safety: must PASS
ffmpeg -i out/dbp-demo-high-final.mp4 -vf scale=1280:720 -c:v libx264 -crf 24 -c:a aac -b:a 160k out/dbp-demo-preview-720p.mp4
```
Run renders in the background (longer than 2 minutes). If the owner changes requirements midway, stop the old render, then fix.
Record render time and file size in `docs/battle-3d-style.md`.

## Assets
- Only CC0, public domain, CC BY (credit the author). No sign-in, no account creation. One `assets.csv` row per file.
- Heavy files go in `remotion/public/battle3d/` (outside git). Do not commit video, source images, audio.
- External plugins/skills reviewed and **not** used: Motion Reel, agentvfx, parallax-threejs, blender-skills (reasons in
  `docs/battle-3d-style.md`). Only borrow ideas (flash check, self-review loop on stills).

## Air demo (b02, `remotion/src/episodes/b02/demo/`, compositions `AirDemo` / `AirDemoStandard`, 2/12/2026)
- 29 shots of 3.5–7 s, hard cuts, one Stage per shot (`shotsAir.tsx` altitude, `shotsGround.tsx` ground/interior, labs reused as-is
  for SAM launch / trail-up / radar room / MiG shots), `kit.tsx` (airLook, `MoonLights` from the real moon direction, `rel`/`relQ`,
  `Chute`), `sound.tsx` (cue sheet), sounds from `tools/air_sfx.py` (copy-extension of battle_sfx, files `air_*.wav`).
- **`<PoseCam pose={f} />` passes `frame/fps + t0` to `f`:** if the shot clock is `useT(T0)` you MUST pass `t0={T0}`, otherwise the
  camera flies at t≈0 while the aircraft are at T0 (symptom: only contrails, no aircraft in frame).
- HTML overlays over a shot: an `AbsoluteFill` band + an in-flow text div → the absolutely positioned band paints ABOVE the text
  (CSS stacking); give the text `position: relative` (end card looked dim and "behind" the contrails).
- `--scale=0.6667` fails (height 720.036 must be integer): render 1080 and downscale with ffmpeg.
- No searchlights (not sourced, visual-spec), no hit for disputed kills (MiG firing omitted entirely, tail gunner fires at nothing).
- Crude crew interiors (sphere helmets) look worse than none: B-52 crew is implied by a nose close-up with the instrument glow.

## Parallel parts in several worktrees: one rulebook (owner 2/12/2026)
- When parts of an episode are built in separate worktrees, the rules must stay identical everywhere. The ONLY edited copy of
  `CLAUDE.md` and this skill is the coordinator's worktree (`.claude/worktrees/battle-3d-prototype-0c7913`). Other sessions read
  those files by absolute path at the start of every step and append new lessons to the shared INBOX `rules-sync.md` in the session
  notes folder (never edit their own copy). The coordinator merges INBOX rows here and marks them `merged`.

## Lessons from Parts 1/3/4 (INBOX rules-sync.md, merged 3/12/2026)
- (2/12 late, Part 1 day builder) Day airfield shots: three.js fov is VERTICAL (subject width = size/(2·d·tan(fov/2)·16/9)); paved slabs need polygonOffset vs terrain z-fighting at km range; eye-level cameras on terrainH+1.7 with ≥150 m flat apron around pavement; near ground needs grass texture detail + instanced tufts (R7); water-injection smoke must vary per puff and rise, else it reads as a flat ribbon (R5). Details: notes p1-day-builder.md
- (2/12 late, Part 1 day builder) Seen only in 12-frame runs, not stills: terrain just below the water plane z-fights from altitude (popping patches) → sea floor ≥ 15 m below, camera near ≥ 8 m in air shots (R8). Sea beyond a plateau cliff is hidden from eye level (geometry, not a bug): raised vantage + thin haze. Horizon seam: fog colour = sky horizon colour, water plane ≥ 600 km
- (3/12 00:20, Part 1 interior builder) `tree_broadleaf_b.glb` leaves are orange (autumn); a mid-green tint × orange texture stays orange (a dusk Hanoi read as autumn). Gate: December Vietnam foliage = model A with a low-red tint (~#1F9A3A); check tree colour on a crop
- (3/12 00:20, Part 1 interior builder) Saw-tooth hem on curtains = self-shadow of the fold geometry in a low-sun shadow map. Gate: curtains/drapes castShadow=false; check a full-res hem crop
- (2/12 late, Part 3 city builder (shotsCity)) `GroundView` (hanoi.tsx) puts rooftop water tanks at the FRONT block's roof height but over the lower REAR block → tanks float in mid-air in any view from above the roofline (roofsFar). Gate: frame them out until the shared builder places tanks at the rear block height; check every high still for floating cylinders
- (2/12 late, Part 3 city builder) `GroundView`'s night fill has a warm "distant fires" term (`#E08A4A`, 0.4×fill from the SW): at street level it tints concrete pink and turns the GLB street-tree leaves orange-red (R4 second red). Gate: street shots use `fill` ≤ 0.5 + their own cool moon fill; drop `glbTrees` when a near tree catches it
- (2/12 late, Part 3 city builder) Night median luma ≥ 60 at street level needed exposure 3–8 with the moonlit-ground look; the CloudDeck seen from BELOW blows to white long before the roofs read. Gate: raise exposure with `moonK`/`belowK` ≈ 0.2–0.3 on the deck, and lift the ground with hemi/fill, not the sky
- (2/12 late, Part 3 city builder) `SmokeColumn` (fx.tsx, 60 random-phase particles) reads as a dark rope / string of dots at 1–2 km (R5). Gate: thin far smoke with evenly spaced phases (i/N), ≥ 150 particles, size ≥ 3× spacing, low alpha (`ThinSmoke` in part3/shotsCity.tsx)
- (2/12 late, Part 3 city builder) CC0 broadleaf GLB trees at scale ≥ 1.6 have ~1 m trunks that fill the frame at street level. Gate: s ≈ 1.0–1.3 near the camera
- (2/12 23:59, Part 3 (P3Lab)) `Env t={t + offset}` / `CloudDeck t={…}` is ALSO the clock of the light events passed in `lights` (SAM climb lights, flashes). Offsetting it to vary the clouds silently kills every flash (ebonyFar showed no flash; quiltBurst/streamUnder lost their in-cloud missile glow). Gate: when a shot passes `lights`, keep the deck clock equal to the event clock (vary clouds with `seed`, not with a time offset); check one still AT the flash time
- (2/12 23:59, Part 4) Script length: I estimated words by eye (760) and the approved script was 1,229 words (~10 min). Count words with a script before asking for approval, and use the REAL pace of the recorded voice (Part 2: ~2.0 words/s, not 2.4) → gate: word count × 0.5 s ≤ part length
- (2/12 23:59, Part 4) Daytime air: Stage's follow-sky sphere (`look.sky`) showed a large faceted lighter disc when shots move the camera far from `cam.from` → use a high-segment gradient dome of your own (part4/shotsDay `SkyDome`), `look.sky` undefined
- (2/12 23:59, Part 4) DEM terrain: quality "standard" has `demSegs` 255 → ~185 m cells on a 47 km crop (rolling "golf course" hills); pass `segs` explicitly; use a fine crop (~60 m) around the action + a coarse wide crop (sunk 60 m under the fine one) + a fill plane
- (2/12 23:59, Part 4) Splat textures (`tex`) on DEM seen from ≥ 1 km altitude alias into white speckles/blocks → textures only for low shots; vertex colours for high ones
- (2/12 23:59, Part 4) Air-to-air at real ranges (1.5–3 km): fighters are dots at normal lenses. Keep the sourced range and use a very long lens from the shooter's / target's eye line (fov 1.2–2.5°), instead of compressing distances; drop glow "glints" in tele shots (they become halos)
- (2/12 23:59, Part 4) Pacing gate: consecutive cream document pages (and consecutive dark night shots) fail the 28-diff test even with push-ins; alternate tones (microfilm negative page, slate/lacquer quote card, photo) between pages
- (2/12 23:59, Part 4) `bamboo.glb` scaled > 1.5 reads as walls of cylinders; keep ≤ 1.2 or use broadleaf trees
- (3/12 00:40, Part 1) 2D shots that "continue after a cutaway" freeze if their animation is keyed to the segment length (eased page camera reaches t=1): the pacing gate measured diff 0.0 between two samples 10 s apart → never continue a 2D/document clip; use a new camera variant
- (3/12 00:40, Part 1) Name tags on archive photos landed on the wrong man twice (Thiệu tag on Nixon, Thọ tag on a delegate) because crops were set without looking → always view the full photo first, note each person's x/y, check the tagged crop as a still; low-res photos (a01 is 500 px) cannot be zoomed past ~1.15
- (3/12 00:40, Part 1) Retyped document pages must show ONLY verified words with "…" between fragments; a convenience line like "Dear Mr. President:" is fabrication → if nothing verified fits, leave the page empty or use a photo
- (3/12 00:40, Part 1) Single-pass `loudnorm=I=-14` landed at −15.0 LUFS on a voice-led part → use two-pass loudnorm (measure, then apply measured_* values) or re-measure and add the difference; check I with ebur128
- (3/12 00:40, Part 3) Pacing sampled every 10 s fails between two different NIGHT shots of similar brightness (diff 14–24 < 28), and between two cream document pages. Fix with a real new picture at the sample: alternate night 3D with cream paper cards (date, big number, quote of a named person) or a dark war-room map; plan it before rendering with a sample→shot list (`remotion/scripts/p3-samples.ts`). Also: when a shot continues across lines, carry its clock across lines (Part 3 `script.ts` `used[id]`), otherwise the continuation restarts the clip = reuse
- (3/12 00:55, Part 1) A "later moment" of the same lab clip (`<Sequence from={-150}>` on a slow push-in) still reads as the same footage (QA BLOCKER, R15) → rule 8 needs a genuinely new camera, not a time offset, for slow-moving set shots
- (3/12 00:30, Part 4) zsh: `$M:linear=true` is read as the `:l` (lowercase) modifier → loudnorm option garbled; write `${M}:linear=true` in two-pass loudnorm
- (3/12 00:50, Part 4) Pacing measured on stills before render (87%) dropped to 82% on the real video (cut points shifted vs the sampled seconds): re-measure on the rendered file before claiming the gate
- (3/12 01:40, Part 4) Pacing plans that "alternate tones" failed on paper: I assumed the two-counts card was cream, but `CountCard` with no child shot renders near-black, so a "dark → cream" alternation was really dark → dark. Gate: before planning tone alternation, render one still of every 2D card at its sample second and read its real tone; then check each sample pair with `remotion/scripts/pacing-diff.py` (Part 4 worktree)
- (3/12 02:10, Part 1) B-52 contrails start `onset` 1.4 s (~330 m) behind the aircraft (`B52_SPEC.trails`): any close/top-down shot framing < 300 m behind shows NO contrail (QA FIX 10 `sky-top`). Gate: for close shots pass `<B52 contrails={{ onset: 0.25 }} />` (the `B52Contrails` export renders null; contrails live inside `B52`), check a still that every flying B-52 shows its trail
- (3/12 02:10, Part 1) `HanoiNight` seen from below the cloud deck at ~2 km reads as a flat street grid with black disc lakes (programmer art) — it is built for views from above the deck. Gate: don't use it for low/medium-altitude city views; use a ground set
- (3/12 02:10, Part 1) Runs of cream document pages: cap at 2 in a row; alternate with a lacquer QuoteCard / PointsCard (summary, labelled "Summary, not a quotation") or a microfilm-negative page (`DocShot neg`) — Part 1 cards.tsx
- (3/12 00:48, Part 4 lake builder) Night pond read as "white paper" whenever a far flash fired: the flash term was added to the whole water surface × exposure 4 (a flat 0.3 lift). Gate: flash light on water ≤ ~0.03 × fresnel on the reflected-sky part only; check one still AT the flash peak, not only between flashes. Real reflections: three.js `Reflector` (layer 0 only, skip it when `scene.overrideMaterial` is set = Stage normal pass) + a reflection-only sky dome toggled visible inside its onBeforeRender (part4/lake/pond.tsx)
- (3/12 00:48, Part 4 lake builder) fbm bumps (±0.12 m) on a ground mesh poked through a flat brick lane laid 3 cm above it → dark "mounds" on the path in the foreground. Gate: flatten the terrain under every paved strip (x/z box + 1.5 m margin) below the paving; check the nearest foreground still for blobs
- (3/12 00:48, Part 4 lake builder) InstancedMesh `setColorAt` MULTIPLIES the material colour: a green material + green instance colours = colour squared (floating leaves came out black). Gate: instanced-colour meshes use a white material; the instance colour carries the hue (same rule as canvas detail maps) — shared-component risk wherever setColorAt is used
- (3/12 03:10, Part 3 air builder) SHARED `B52FireTrail` (b52.tsx): the black smoke still reads as a string of separate puffs (quiltBurst 160) even at 2 m emission spacing, because each puff gets a random size (0.85–1.15) and a per-puff random billow offset → lumps every few tens of metres. Gate: offsets SMOOTH in emission time (neighbours move together), uniform size, per-puff alpha ∝ spacing/size; new optional prop `smoke={false}` (default true, old behaviour kept) lets a shot draw its own plume (`SootTrail` in part3/shotsAirP3.tsx); 12-frame crop of the plume
- (3/12 03:10, Part 3 air builder) SHARED `SamLaunch` (sam.tsx): its `TrailRibbon` has no width prop and reads as a hard white line at km range (R6). Gate: `ceiling={-1000}` hides the ribbon; draw the trail as a wide `Contrail` (w0 7–26, spread 10–26) + a small `Glows` head (minPx ≥ 7) for the missile
- (3/12 03:10, Part 3 air builder) SHARED `CloudDeck`: smoke sprites placed INSIDE the slab (below the deck top) are composited in front of / behind the whole deck → a dark vertical band with hard straight edges (ebonyAfter v1). Gate: in views from above, keep sprite smoke ≥ ~300 m above the deck top; end a falling smoke trail at the tops
- (3/12 03:10, Part 3 air builder) Target ≥ 8 % AND the missile's climb in one frame: a lens perpendicular to the missile's track sees the missile only ~0.3 s before the pass (the track spans > 70°). Gate: ride behind-above the target looking down the approach (≤ 30° off it), and compute (tsx script) every missile path's minimum distance to the lens over the shot (≥ 1 km) so no trail passes the lens end-on (A20)
- (3/12 03:10, Part 3 air builder) Sea plane 6 m over a land plane z-fights in stripes from 10 km (seaExit). Gate: water ≥ 40 m over the land plane + `near` 20 m in high-altitude shots
- (3/12 late, Part 1 interior builder) GLB bicycle (`bicycle.glb`) frame texture is red: a dark multiply tint (#5A5A58) still reads as a red bike at street distance (R4 second red). Gate: no bicycle GLB in a frame that already has its red, or leave bikes out (Hanoi street now has none)
- (3/12 late, Part 1 interior builder) Overcast day streets: a directional "sun" ≥ 1.0 draws hard-edged building/balcony shadows on the road that contradict the grey sky. Gate: overcast = sun ≤ 0.55 + hemi ≈ 1.8; asphalt repair patches drawn as soft radial gradients (hard ellipses read as polka dots)
- (3/12 late, Part 1 interior builder) A-frame desk calendar: if the two legs' bases are closer than 2·sin(tilt)·height they cross and the back leg covers the top of the page (header and first week hidden). Gate: base half-spacing = sin(tilt)·height; check a close-up still
- (3/12 late, Part 1 interior builder) `npx remotion bundle --out-dir build-xxx` in remotion/ is NOT gitignored; bundle into `out/…` (ignored) so a lab bundle can't be committed
- (3/12 (day), Part 1 day builder) Daylight contrails with sky.tsx `Contrail`: its colour = colour × moon term, so in daylight pass a sun-strength moon (`moon: {phase 0.5, brightness ≈ 4}`, opacity ~0.3) or the trail is a dark smear; onset ~0.3 s for close shots; camera ≥ 100 m above both trail planes. Parked-row shots: "horizon in the upper third" cannot be won by tilting a distant camera down (it only adds empty apron); get close or use a long lens (~10°) from the row end so the stacked aircraft fill the width
- (3/12 02:10, Part 3 ground builder) Contrails seen FROM THE GROUND at 13–18 km: `Contrail`'s 70 m puff noise reads as a checker/rope, and its renderOrder 5 draws the trail OVER a CloudDeck below it (cloud at 3 km in front of a 10.6 km trail). → new optional props `grain` (~10 from the ground) and `order={1}` (deck then covers the trail); w0 ≥ 40 m, spread ~18 so it widens with age. Also: a macro delta canvas over 7–12 km is 2–3 m/px, blurry from a dike-top or 40 m drone camera → draw the SAME layout again on a near canvas (only the view window changes, lineWidths in metres via px()) and lay it over with a radial alpha fade: no seam, 0.34 m/px near
- (3/12 02:40, Part 3) Night fields read as a square quilt with black lines → `PhuLoFields` (air/fields.tsx) repeats its 240 m `paddyTex` tile + dark near-bund boxes → gate: `PhuLoFields floor={false}` over a delta floor (Part 3 `DeltaFloor` in part3/shotsGroundP3.tsx, port of Part 2 deltaFloor; A32)
- (3/12 02:40, Part 3) Trees in night fields read as autumn → `PhuLoFields` uses `tree_broadleaf_b` (orange leaves) for half its trees → gate: pass `leaf="#1A7432"` (model A, low-red tint)
- (3/12 01:05, Part 4 night builder) `PoseCam` clocks `pose(t)` with frame/fps + its own `t0`, NOT the shot's `useT(offset)`: duskCellB (useT(5.1)) put the camera 5.1 s (1.15 km) behind the bombers, so stills showed contrails and no aircraft. → gate: any shot whose aircraft use `useT(k)` passes `<PoseCam t0={k}>`; check one still where the subject should be centred (applies to every part using PoseCam)
- (3/12 01:05, Part 4 night builder) "Fit all aircraft in frame" by the angle to the look axis treats the vertical fov as if it were horizontal → the near bomber sat above the top edge. → gate: fit fov in the camera basis, both axes (`fitFov` in part4/shotsNight.tsx: tan_y and tan_x/aspect), and a three-ship in-trail cell (≈2 km spacing) can only be ≥ 8 % for ONE aircraft: frame from above-behind the trailing ship (stack over the deck) or ahead-low on a long lens (silhouettes on the afterglow)
- (3/12 01:05, Part 4 night builder) Moon on the Linebacker II nights: last quarter 27 Dec 10:27 UT (Espenak, astropixels.com); Hà Nội moonrise 00:10 on 28 Dec, 01:01 on 29 Dec (timeanddate.com/moon/vietnam/hanoi?month=12&year=1972) → during the evening raids of 27–29 Dec NO moon was up: no moon disc in any part's shots of those nights (part4 `MOON_27` alt 9° is wrong; shotsLake still imports it). Light with a high soft key that is never drawn (`NIGHT_KEY` in part4/night/moon.ts)
- (3/12 01:05, Part 4 night builder) A CloudDeck lit by a high key and seen from BELOW forward-scatters into a bright round glow = reads as a moon/sun behind the cloud (thieuTakeoff climb-out) → gate: under-deck views take the deck key from behind the camera (opposite azimuth); check the last still of every climb-into-cloud shot
- (3/12 01:03, Part 4 day builder) **Stock F4 cockpit is solid**: the F4 fuselage loft top runs through the cockpit at y 0.58–0.77 (spine), so any crew placed in the stock canopy shows only helmets poking out of the skin, and the stock glazing (tube frames lifted 12 mm) reads as floating arcs. Gate (shared component, affects every F-4 close-up in every part): close cockpit shots draw a dark cockpit tub just above the fuselage top + flush band frames on the canopy loft + generic crew (part4/day/cockpit.tsx: `TandemCanopy`, `F4Crew`, `hideStockCanopy`); traverse-hide must be scoped to the F4 group only or it hides your own glass too
- (3/12 01:03, Part 4 day builder) **Missile lead course leaves the over-the-shoulder frame**: an R-3S fired at a breaking F-4 flies ~12° off the line of sight (simulateMissile lead), so a long lens locked on the target never shows the smoke (QA "missile goes elsewhere"). Gate: after launch, look between target and missile head and set the lens from their angular separation (`missileAt`); check with a wide debug lens (fov 40) where the trail really goes before tuning
- (3/12 01:03, Part 4 day builder) **Sky/ground seam = fog colour ≠ rendered dome horizon**: fully fogged far terrain renders ~18 levels brighter than the SkyDome horizon (dome writes c·c, fog goes through the material pipeline) → hard line at the horizon. Gate: sample both in a still and set `look.fog` so they match (part4 day: #A8B5BC); never hide it with a per-shot fog colour
- (3/12 01:03, Part 4 day builder) **Pacing in daylight air**: sky at ~8° elevation (~117 luma) and terrain seen from 2.4 km (~115) are the SAME grey for the 32×18 test (diff 25). Alternate by composition: look up 15–20° (darker zenith, ~85–90, still ≥ 60 median) vs looking down at terrain vs a ridge-top wide with low sky; steep zenith views (> 30°) drop to luma 45 (fails R3)
- (3/12 01:03, Part 4 day builder) Vertex-coloured DEM seen from altitude reads as camo blobs (60 m cells); add world-space detail in the shader (plot strips with dikes, canopy speckle, limestone streaks) faded by `fwidth` (A25) and hash cell indices mod 512 (float precision at km coordinates); classify fields by LOCAL relief (min elevation within ~450 m), not absolute height — inner karst valleys sit at 80–150 m (part4/day/terrain.tsx `DayDem`)
- (3/12 03:20, Part 1) Two-pass loudnorm `linear=true` silently falls back to DYNAMIC when the needed gain would push true peak over TP (P1: input −20.6 LUFS, TP −1.15 → output −14.8, not −14). Gate: read `normalization_type` in pass-2 JSON; if "dynamic", use `volume=<−14 − input_i>dB,alimiter=limit=0.74` (≈ −2.6 dBFS) then AAC, and re-measure with ebur128 (P1: −14.2 LUFS, peak −1.6)
- (3/12 03:20, Part 1) Rule 7 (median luma ≥ 60) is easy to miss on photos/interiors after the grade (P1: Oval photo 41, Kissinger portrait 49, Paris papers 50). Gate: measure median luma per segment on the render (mid-frame) before QA; lift with a per-shot `brightness()` on the shot wrapper, check the still is not washed
- (3/12 03:40, Part 3) Night-8 (26 Dec, raid ~22:05–22:50 Hanoi) shots used MOON_1972 (alt 60): a moon glow through the cloud (ebonyFar, streamUnder) though the moon rose ~23:19 (sky.tsx note; Part 4 moon row) → gate: for every night, check moonrise vs the raid time before using MOON_1972; sky-facing shots with no moon use a sky moon below the horizon (no disc/halo) and, if needed for R3, a deck fill from behind the camera (part3 `SKY_N8`/`DECK_N8`). Also: a flash with intensity 5, decay 2.6 s saturates the cloud for 4+ s = lingering bright patch (A31) → decay ≤ ~1.2 s, intensity ≤ ~3.5 for a far flash
- (3/12 03:45, Part 1) Night shots reusing `demo/kit` `MOON`/`airLook` silently get the 18 Dec moon (alt 60°) — wrong for 26 Dec ~22:30–23:15 (moon rises ~23:19, sky.tsx). Gate: every night shot states its date/time and passes its own MoonOpts to airLook/NightSkyAir/CloudDeck; moonless = `brightness: 0`, alt < −2, readability from a faint overhead skyglow MoonOpts on the deck only (no disc) + exposure ~2.9 (P1 luma 56–59)
- (3/12 01:35, Part 4) Confirmed Part 1 loudnorm row: Part 4 pass 2 also fell back to "dynamic" (input −20.5 LUFS, TP −1.8) and gave −14.8. Fixed with `volume=+7.15dB,alimiter=limit=0.74:level=false` → −14.2 LUFS, peak −1.5 dBFS. Gate: always grep normalization_type in pass 2; if dynamic, use volume = (−14 − input_i + ~0.6 dB limiter loss) + alimiter, re-measure with ebur128
- (3/12 02:20, Part 3 QA1) B52 contrails across a CamKeys.cuts internal cut: a hooked white "wire" wraps the tail ~1.3 s after the cut + onset gap (quiltRun→quiltBurst ~1:14) → trail history not reset at the cut; 12-frame run around EVERY internal cut
- (3/12 02:20, Part 3 QA1) CloudDeck seen from above ends in a hard straight far edge / dark band at the horizon (quiltBurst, convergeLow, ebonyAfter, nightLeave) → fog the far edge into the sky colour; check the horizon on one still per sky shot
- (3/12 02:20, Part 3 QA1) Map footer ("Schematic map …") overlaps place labels/coast near the bottom (map-feetwet "Gulf of Tonkin") → keep labels out of the footer band or give the footer a solid box
- (3/12 02:20, Part 3 QA1) Cards with unsourced specifics: clock cards with exact local times (Hanoi 19:00/22:00) and a number card adding "over the whole campaign" → every time/qualifier on a card needs its source row, or drop it

## Civilian and militia dress (b02 Hà Nội 12/1972, 3/12/2026, R2)
`Trooper` used to add the 1954 soldier kit (belt, canteen, chest pockets, webbing, pack, slung rifle) to EVERY figure, so a
civilian crowd broke R2 even from behind. Now:
- `troops.tsx`: `DressOpts.kit` = `"soldier1954"` (default, unchanged) | `"civilian"` | `"militia1972"` | `"medic"` | `"worker"`;
  any non-soldier kit skips belt/canteen/pockets/webbing/porter bundle AND Trooper's pack + slung rifle. `DressOpts.garment`
  hooks: `region` (repaint by bind-pose position: jacket hem below the waist, cuffs), `inflate` (cloth thickness), `smooth`
  (Taubin smoothing of the cloth in the bind pose: hides the base body's pecs/shoulder blades/buttocks; skin untouched, seams
  welded), `quilt` (stitched channels of a padded jacket, shader only), `extras` (collar, placket, pockets, headgear).
  `Trooper.customPose(o, t)` runs your own IK after the clip and `lean`; the IK helpers (`ikArm`, `orientHand`, `curlFingers`,
  `turnHead`, `boneLocal`, `hang`, `attachWorld`, `piece`, `torsoZ`...) are exported.
- `civilians.tsx`: `<Civilian preset seed pos rotY action t dist? headgear? rifle? look?/>` and `<CivBike preset seed pos rotY dist/>`.
  Presets (visual-spec §8): `man` (padded áo bông, mostly faded indigo, stand collar, 6 buttons, quilted), `daican` (cast-off
  olive/khaki 4-pocket jacket, no insignia), `sweater` (grey-dyed shirt with the hand-knit sweater at the neck), `woman` (padded
  jacket, black trousers, square headscarf tied under the chin, or hair bun), `militia` (civilian clothes + plain mũ cối, no
  badge/leaves/armband; every 3rd seed a woman). `medic` (white coat) and `worker` (dark blue/olive + mũ cối) are **unverified
  (§8.5): options only, never default**. `rifle` (militia, slung) uses the m44 as a stand-in: the 1972 militia rifle type is
  unsourced → keep it OFF in the edit. Headgear: bare, cap, beret, scarf, bun, pith. Seed varies colours ±10%, hats, neck scarf.
  Palette = §8.6 (olive, indigo, earth brown, faded black, khaki, grey); **no red**; no light-khaki trousers (read as bare legs).
- Actions: `walk` (pass `dist` = metres walked: clip time = `gaitTime(dist / figureScale)`, feet do not slide; checked on a
  12-frame run against ground ticks), `carry` (bundle hugged at the chest, both palms IK'd on its sides; bundle on spine_03),
  `dig` (2.6 s cycle; the shovel is posed FROM the real right fist (`fistCentre`), the left hand grips the shaft at the
  point nearest its shoulder, blade tip into the ground), `lookUp` (head turned up, slight lean back), `stand`; `CivBike` = the
  1954 porter bike rig (`HaulBike` + pose "bike", hands on `gripRef`/`sackRef`).
- Coordinator review 3/12 (no "wetsuit", no superhero): civilians get `garment.slim` 0.86 (thinner body under the clothes),
  `smooth` 24 Taubin passes on the cloth, wider trouser inflate (`Cut.wide`, women 1.45), padded jacket over the hips with a
  flared hem and a back `drape` (back of the seat only: pushing the hip sides made frills), subtle quilting (seam −16%).
  Women always wear the square headscarf (dark hair tail at the nape below it). Faces vary per seed: Head bone proportions,
  stubble, iris; ~28% are older (`hairColor` grey in `faces.tsx`, slight stoop). Free hands are relaxed (`curlFingers` ~0.5
  every frame: the Idle/Walk clips clench fists).
- Head pieces must avoid `SphereGeometry` with thetaLength in (0.45π, 0.6π): `upgradeFace` hides those as the old hair dome.
  A dark tight headscarf reads as a bob haircut: keep scarf colours lighter than hair and draw the half-ring under the chin.
- Lab: composition `CivLab` (`shot` lineup | extras | act | close | crowd | walk, `view` front | back | three4, `light` dusk | night).
- **Parts 1/3/4: copy these files VERBATIM from the coordinator worktree** (do not edit them in a part worktree; send fixes to
  the INBOX): `remotion/src/components/battle3d/troops.tsx`, `remotion/src/components/battle3d/civilians.tsx` and
  `remotion/src/components/battle3d/faces.tsx` (new `hairColor`)
  (optionally `remotion/src/episodes/b02/lab/CivLab.tsx` + its `<Composition id="CivLab">` line in `Root.tsx`). Example:
  `git -C <part worktree> checkout claude/battle-3d-prototype-0c7913 -- remotion/src/components/battle3d/troops.tsx remotion/src/components/battle3d/civilians.tsx remotion/src/components/battle3d/faces.tsx`.
  Default figures (soldiers, porters) render exactly as before; only figures given a non-soldier `kit` change.
- (3/12 01:54, Part 4 lake builder) A ground night shot with median 80–90 after the Part 4 grade (brightness 2.05, contrast 0.86) reads as overcast afternoon: evenly lit ground and houses, grey sky. Gate: graded median 60–75 between flashes, hemi ≤ 0.65, CloudDeck belowK ≈ 0.12 + flashK ≈ 0.4 (the deck flash otherwise blows the sky white), night wall tone ×0.6, light only as small pools (dim lamp point lights, distance ≤ 9 m); measure the graded median on B02Part4Standard stills, not lab stills
- (3/12 04:40, Part 1) The FIRST frame of a 3D lab shot (Stage, DEM/GLB sets) can come out pure black in the full video render (P1: 10412 utapao-dusk, 8152 hanoi-morning) while `remotion still` of the same frame is fine → a 1-frame blink on the cut. Gate: after every render scan all frames (16×9 grey, mean < 10) outside fades/dark cards; re-render the bad frames as stills and overlay them (`overlay=enable='eq(n,N)'`, crf 17), then re-scan
- (3/12 02:40, Part 4 night builder) Fighter tip streaks read as long hard straight lines (QA R6): `TipStreaks` length = `speed`·0.06·(0.7+0.8g) in the aircraft frame, so passing the true airspeed (300–330) on `MiG21`/`F4` gives ~20 m rigid lines. `speed` on those components drives ONLY the streak length → pass ~70 (and g ≈ 0 unless pulling) for short soft streaks; shared component, every part
- (3/12 02:40, Part 4 night builder) CloudDeck flash `lights` from bombs under a deck: the events sit on the ground, so `radius` must reach the cloud BASE (deck base 2.2 km → radius ≥ ~1.3 km); 26 overlapping events at intensity 1.6 / radius 2.6 km whitened the whole deck for seconds (flash-safety risk, A31), 0.32 / 750 m was invisible from 7 km. Gate: tune on one still mid-string (lastRaid: 0.85 / 1300 m / dur 0.7 reads as a walking glow), then a 12-frame run
- (3/12 02:40, Part 4 night builder) Ground canvas (A32 delta floor) seen from 1.4 m on a long lens collapses to flat grey (mipmapped at grazing angle) → eye ≥ ~5 m (a bund/embankment) or a near canvas + 3D bunds; check that plots read in the still
- (3/12 02:06, Part 4 day builder) **Open cockpit without editing the shared F4**: crew inside the stock body only show helmets (row 97). Cut the body with per-instance clipping planes in the aircraft frame (`clipIntersection`, 5 planes = box inside the canopy, `gl.localClippingEnabled`), updated every frame in a useFrame at priority −1, plus a deep dark tub (sill → floor, closed ends) — part4/day/cockpit.tsx `cutCockpit`, `TandemCanopy open`, `F4Crew open`. Safe only because skinMat makes NEW materials per F4 instance; never do it on cached/shared materials (it would clip every later shot)
- (3/12 02:06, Part 4 day builder) **Over-the-shoulder long lens can't show a lead-pursuit missile** (row 98 was a workaround that made everything tiny): for an IR missile (R-3S) fly ONE shot-wide trajectory as pure pursuit with the reference run's speed profile scaled (bisection) to arrive at the same T_HIT — then the smoke runs up the frame into the target from behind the shooter, and every shot (launch, tele, wide hit) uses the same sim (rule 9)
- (3/12 02:06, Part 4 day builder) Subject width from straight behind = SPAN, not length: an F-4 chase at 85 m with fov 44 was 7 % wide (QA saw "a dot"). Gate: chase cameras sit beside-behind (≥ 30° off the tail) or within ~40 m; compute width with the span when the view is along the axis
- (3/12 02:06, Part 4 day builder) A camera placed with world offsets along a vector that changes sign mid-shot (dirToMissile × up) flips sides (belly → top view) inside a 2 s shot. Gate: fix the side from the shot-start attitude; 12-frame run across the whole shot
- (3/12 02:06, Part 4 day builder) Limestone from a 30 m DEM: a per-vertex rock weight interpolates into a large flat grey "smear"; threshold it in the shader with two noise scales (ragged patches), dark grey with vertical streaks at 3–4 m, and let tree clumps grow on steep slopes too
- (3/12 04:30, Part 3 fixer) The "internal cut + hooked wire" in quiltBurst was NOT a CamKeys cut: Q_PATH switched from straight to a 2.4 km circle in one step, so `flightPose` (bank from lateral acceleration) snapped 0 → 40° in ~3 frames and swung the engine/vortex trail history into a hook. → gate: every FlightPath that turns must ramp its turn rate (roll-in ≥ 2 s; integrate heading on a fine grid); 12-frame run across every turn entry, not only across camera cuts
- (3/12 04:30, Part 3 fixer) SHARED `CloudDeck` plane (180 km) ends ~5° below the horizon from 10 km: hard straight far edge + dark band of below-horizon sky. → new OPTIONAL prop `extent` (default 180000 = old); pass ~1.2e6 in views from above / ground views with low horizon
- (3/12 04:30, Part 3 fixer) Water/plot planes laid 3–7 cm over a floor that has `polygonOffset −2` vanish beyond ~40 m at eye level (the offset wins the depth test at grazing angles). → gate: anything lying on such a floor sits ≥ 0.15 m above it; check a still at the far end of the field
- (3/12 04:30, Part 3 fixer) Sprite smoke `col` is unlit × exposure: in a high-exposure night shot (kepYard exposure 9.6) a mid-grey ThinSmoke (#5C5C60) rendered as white blobs. → gate: sprite colour ≈ target linear / exposure (kepYard: #26262A); check a crop
- (3/12 04:30, Part 3 fixer) A flash LightEvent placed INSIDE the deck slab saturates the voxels around it and leaves a small bright disc for seconds even with a short decay. → gate: far flashes sit above (or below) the slab, tau ≤ 0.4–0.5 s; check a still 1.5 s after the peak
- (3/12 04:30, Part 3 fixer) SHARED `PhuLoFields`: new OPTIONAL props `bambooMax` (scale cap) and `bambooClear` [x,z,r] (drop clumps near the lens, RNG sequence unchanged); a capped clump at 40 m still reads as cylinders → clear it
- (3/12 02:38, Part 3 R18 site) A per-frame useFrame edit that ADDS to a geometry attribute (extra cloth `inflate` on Trooper bodies) accumulated every frame: figures ballooned within ~10 frames although the code was "guarded" by a geometry.userData key; stills looked right, only the 12-frame run showed it (R8, like #73). Gate: anything a useFrame writes into geometry/bones must be an ABSOLUTE value (recompute from a stored original), never += ; check every new per-frame dressing hook with a 12-frame run
- (3/12 02:38, Part 3 R18 site) Engine SM63Launcher at elev 0 puts the missile joint at 3.27 m (PIVOT 2.55 + 0.72): no hand on the ground can reach it, and the transloader cradle sits at 2.05 m. Gate for loading scenes: sink the launcher in its pit (visual-spec 4.2) by −1.36 so rail ≈ cradle height, put hands on the LOWER wings' upper faces (tips ~1.4 m), men facing the missile axis (reach ≤ 0.5 m from the shoulder); the engine transloader's own V750 points nose-to-cab, so hide it (traverse, position 0/2.05/−5.6) and draw the moving missile yourself
- (3/12 02:38, Part 3 R18 site) A 2.4 m revetment berm hides the whole launcher from any camera outside the bowl below ~4 m (first tzmReload camera saw only earth). Gate: revetted launchers are filmed from inside the bowl or from ≥ 4 m on/over the berm; the outward view over the berm shows the delta (dike, villages) only from ≥ 3 m
- (3/12 02:38, Part 3 R18 site) Own SkyDome with radius > look.far is clipped by the far plane: pale wedges in the frame corners (crewBoard). Gate: dome radius ≤ 0.7 × far
- (3/12 02:38, Part 3 R18 site) No climbing clip: a ladder climb works with local two-bone leg IK (thigh/calf/foot, foot keeps the clip's world orientation) + table pose hands on rung anchors (palm down, fingers closed) + body height = min(two foot heights) so it rises only on the stepping foot (shotsR18Site.tsx `legIK`, `CLIMB`). Candidate for troops.tsx `customPose`
- (3/12 02:43, Part 3 R18 air) SHARED `B52Cockpit`/`kitPilot` (b52.tsx): the gloves never show: hands render in skin tone although kitPilot repaints the hand vertices (probably faces.tsx skin shading keyed at upgradeFace time); with Trooper seed % 5 ≠ 4 the "french" lizard camo also paints the suit. Gate: crop the hands of every cockpit shot; do not claim gloves on screen; use seeds 4/9/14/19/24 for non-camo figures
- (3/12 02:43, Part 3 R18 air) Night B-52 cockpit interiors stay at median 30–45 at any exposure/hemi (dark shell #26282A, white helmets clip first). Gate: lift on the shot wrapper (`filter: brightness(1.25–1.4) contrast(0.9)`), then check helmets and the moonlit deck outside are not clipped; keep the cool crew flood off the roof (a point light at 1.78 m made a hot spot on the ceiling)
- (3/12 02:43, Part 3 R18 air) `ChaffCloud`: a corridor laid at the camera's height collapses into one bright band on the horizon; fresh bundles (2 m radius, 12/s) flicker bright at the dispenser in a 12-frame run. Gate: camera ≥ 100 m above the corridor looking down; new optional props `wind` (sideways drift, AD21) and `r0` (start radius, 9 m kills the flicker), defaults keep old behaviour
- (3/12 02:43, Part 3 R18 air) Upward views of a B-52 belly at night (bay doors, bomb string) sit at median ~25 (black sky). Gate: fill ≥ 60 % of the frame with the lit belly (camera ~20 m under it on the moon line, fov ~44) + wrapper lift; the moon line makes bombs read as silhouettes
- (3/12 02:43, Part 3 R18 air) CloudDeck holes (dark gaps) read as small dark aircraft silhouettes in views from above-behind a cell (beaconsOff, chaffLay looked like extra planes). Gate: check stills for dark blobs near the subjects; raise coverage (≥ 0.85) or change seed
- (3/12 02:43, Part 3 R18 air) B-52 navigators sit on the windowless lower deck: a "navigator's table with flashes outside the window" is physically wrong → stage the checklist on the flight deck (co-pilot's kneeboard) or show the nav station without windows
- (3/12 06:30, Part 3 R18 city) Bomb flashes on a far horizon drawn as `Glows` (any size) read as round discs / half-domes cut by the roofline ("moons", QA1), and a 12-bomb string lighting a CloudDeck with radius ≥ 1500 m keeps the whole sky white for 4+ s (looks like day). → gate: far impacts = tiny hot point (size ≤ 8 m, decay ≤ 0.1 s) + an irregular burst of `kind="fire"` sprites for ≤ 0.45 s; deck LightEvents for a string: intensity ≤ 0.7, dur ≤ 0.3 s, radius ≤ 600 m so each flash lights its own patch; check a crop of 4 consecutive frames after the first impact
- (3/12 06:30, Part 3 R18 city) SHARED `GroundView` (hanoi.tsx): its far skyline ring (radius·0.95 … +800 m, random angles) puts a big dark block right in front of any camera standing 250–1050 m from the set centre (powerDawn v3: 80 % of the frame black). → gate: use GroundView only with the camera inside its radius; for a background street elsewhere build local facades. New optional props (defaults = old set): `tanks`, `terrace`, `streaks`, `lamp` (floating tanks, faceted pots, streaked walls, the unsourced lit window)
- (3/12 06:30, Part 3 R18 city) Lever / crowbar work: anchors on a bar whose handle drops below ~0.9 m leave standing figures' hands in mid-air (IK can't bend the back enough) → gate: raise the fulcrum so the handles move between chest and waist (bachMaiDig: block 0.42 m, bar 0.95→0.72 rad), check a full-res crop at the first and last frame of the push
- (3/12 06:30, Part 3 R18 city) Civilian presets under warm interior light: khaki đại cán and earth-brown women's jackets read as bare skin (bunkerOR). → gate: indoors under lamps pick indigo/olive/black seeds (civLook seeds listed with `npx tsx` before staging), never khaki/brown near a warm lamp
- (3/12 06:30, Part 3 R18 city) Canvas ground textures with big soft blots tiled at ≥ 10 m per tile read as polka dots; lathe UVs swirl a crater texture into rings → gate: tile ≤ 4 m, blot alpha ≤ 0.06; planar (x/z) UVs on lathe craters
- (3/12 04:50, Part 4) A map that continues after a cutaway (`[map, cutaway, map cont]`) keeps its OWN clock (continuation offset = first segment length), but voice cues are line-relative → every cue after the cutaway fired late by the cutaway length; the MiG route never appeared (QA p4-3). Gate: convert line cues to the clip clock (subtract cutaway length; cues inside the cutaway land just after it resumes) and check one still per cue. Also: WarRoomMap fades in from black (`fadeIn` ≥ 1 frame, opacity 0 at its frame 0) → a black blink after a bright shot; start its clock 1 frame in (`<Sequence from={-1}>`, fadeIn 1)
- (3/12 08:31, Part 4 day builder) **One event across 3 shots must have monotonic windows**: migFire/missileTele/hitWide replayed overlapping seconds of the same missile (QA p4-3 BLOCKER: arrival shown, then "still approaching"). Gate: write each shot's [start,end] on the event clock and check end(n) ≤ start(n+1); size the time of flight to the shot lengths + sound cue offsets (export them, e.g. `DESOTO_T`), and end the trajectory AT the burst (nothing drawn past the target)
- (3/12 08:31, Part 4 day builder) Shared `AirMissile` ribbon (width 0.25+1.7√age, u-striped noise) reads as a huge striped tube on a long lens; and `simulateMissile` without a reached fuse flies on past the target. For a sourced hit use a shot-family trajectory that ends at the target and soft sprite smoke only while the motor burns (part4/day/missile.tsx `R3S`, `ProximityBurst`: fire sprites ≤ 0.45 s, no Glows disc)
- (3/12 08:31, Part 4 day builder) Far DEM "flicker every other frame" = the fill plane 30 m under a 4 m delta z-fighting at 40+ km with near 0.3 m. Gate: fill plane ≥ 200 m below the lowest terrain, wide crop sunk ≥ 120 m under the fine one, near ≥ 1 m in air shots; 12-frame run looking at the far horizon
- (3/12 08:31, Part 4 day builder) Rock streaks from a coordinate built on the interpolated normal × km world positions (dot(p, across)) make moiré "contour lines"; blend RESULTS of two planar noises (triplanar weights), never coordinates
- (3/12 08:31, Part 4 day builder) One wrong-camera frame at a Sequence's first frame: set the PoseCam pose synchronously in a useLayoutEffect as well (part4 shotsDay `Cam`); sprite clouds can still be empty on that first frame (lab first still), so keep smoke-heavy moments off a shot's first frame
- (3/12 late, Part 1 interior builder) Anonymous hands-only inserts (R18, real people not depicted): a side/low camera always caught the dark suit torso. Gate: put the out-of-frame body BEHIND the lens: steep top-down insert (≥ 50–65° down, camera over the object on the far side) or a camera between the body and the object looking away from it; check a wide still with the body visible to confirm it is outside the shot camera's frustum
- (3/12 late, Part 1 interior builder) Work pose "table"/"write" (base body): the palm lands ~5 cm BEYOND its anchor (toward the object) and a few mm high; a held pencil's point lands only ~2 cm ahead of the palm anchor and ~3 cm above the paper (not 17 cm along the fingers). Reach from a standing figure is ≤ ~0.3 m in from the table edge even with lean 0.7. Gate: `palmFix` (part1/sets/hands.tsx) + a "<shot>@check" camera with DEV_MARKS for every hand shot; measure pencil/finger vs target on the top view before trusting stills
- (3/12 late, Part 1 interior builder) Props laid "on the table" at TABLE.h + 2 mm vanished under the cloth (cloth top = TABLE.h + 6 mm); the visible page was another stack. Gate: anything on a cloth-covered table sits ≥ cloth top + 0.5 mm; when an action prop overlaps a seat's props, clear that seat (`clearSeat`)
- (3/12 09:40, Part 3 air fix2) Far flash "glow lasts 2.5 s" although tau was 0.4 s (ebonyFar, EB_FLASH2 3.4 / r 5200): the filmic tone curve is ~log at high values, so an exp decay from a SATURATING peak falls LINEARLY on screen (frame mean 63→91, back at 65 only after 2.2 s). → gate: far deck flashes peak below saturation (ebonyFar 1.5 / tau 0.2 / r 3800: mean 63→81, back ≤ +1 after 1.0 s); measure the frame-mean curve on a run every 3 frames, not one still
- (3/12 09:40, Part 3 air fix2) Missile trails drawn with sky.tsx `Contrail` read as a hard straight line (climbCloud, even w0 16) or twisted rope (streamUnder: its 70–260 m puff noise) — R6 not fixed by widening. → gate: SA-2 smoke as sprite puffs on an EMISSION-time grid (3 age tiers 4/8/16 ms, spacing ≤ 0.35× puff size at 1 km/s, size s0 + k√age, smooth billow, alpha ∝ spacing/size, warm only for ~0.2 s behind the motor): `PuffTrail` (part3/shotsAirP3.tsx, exported); SamLaunch ribbon hidden with `ceiling={-1000}` (paddyLaunch)
- (3/12 09:40, Part 3 air fix2) chaffLay: from above-behind the bomber the F-4s were sub-1 % and dot chaff read as snow; long lens behind the F-4s shows NO chaff (the corridor runs under the lens); low behind/abeam collapses it (INBOX 136). → gate: camera AHEAD-above the dispensing F-4 (≈ +70 m up, +45 m ahead, fov 44) looking back down the track: F-4 ~10 % wide, streams run away up the frame with the wind drift; chaff = `ChaffCloud strand` (new OPTIONAL prop, default 0 = old dots: thin tumbling strips that glint) + one soft haze sprite per bundle whose alpha is HIGH while young (near overlap is low) and low when old
- (3/12 09:40, Part 3 air fix2) Site crews in part-local `Redress` (repaint base body by bone, hide gear under feet) = wetsuit + bare feet + bare heads (QA2 BLOCKER). Minimal swap until the coordinator's crew kit: `civDress({...civLook("worker", seed, "pith"), jacket/trousers olive}, seed)` as Trooper dressOpts (module constants), side "pavn" keeps the rubber sandals; Redress only for finger grip (`paint={false}`). Missile-crew dress row still UNVERIFIED
- (3/12 09:40, Part 3 air fix2) Net poles placed on the launcher's local axis (x = 0) run through the loaded missile; rope tail nodes "0.6 of the way" to a point = rope ending in mid-air. → gate: supports of a net over a loaded launcher stand outside the wing span (x ±2.7), cut to the net height there; every rope ends ON something (net edge, fist, ground); check the top/side still for props through the payload
- (3/12 09:40, Part 3 air fix2) kepYard "rectangular-block quilt" survived A32 because every STRIP had its own random tone. → gate: one base tone per block, strips ±4 % around it, faint hairline bunds, plus a blurred low-frequency mottle across block edges; night 7 at exposure 9.5 gives median 61–64 between flashes
- (3/12 09:40, Part 3 air fix2) Hands on a sliding object (tzmReload): grips 0.5 m apart on the chord were within reach at mid-slide but not at the END (hand in mid-air beside the wing). → gate: grip span ≤ 0.35 m, figure ≤ 1.0 m from the axis; DEV marks + full-res crop at the first, middle and last frame of the motion
- (3/12 late, coordinator, Part 3 QA) SHARED aircrew kit: from behind / 3/4 rear at < 1.5 m a big bare nape showed between a plain-dome helmet and a collarless suit; under hemi 3–4 × lift 1.4 the suit went white and the gloves skin-tone (and plain `civLook("aircrew")` had no gloves at all). Fixed in the shared files: flying suit collar worn UP (`suitCollar`, civilians.tsx, low at the throat, high at the nape, rolled edge) + dark undershirt neck layer painted on the neck and under-jaw/nape skin (`DressOpts.neck`, `CREW_COLORS.neck`); HGU-2/P-type shell (b52.tsx `buildHelmet`: back edge lower than the brow, skirt over the nape flaring off the neck, rubber edge trim, nape liner, domed ear cups, chin strap), matte olive `COCKPIT.helmet #40483A`; gloves near-black `#141312`, on by default for the aircrew preset; crew cloth and every crew piece (collar, pockets, harness, helmet) use `holdHue` (troops.tsx `HUE_HOLD_GLSL`: lit colour pulled to the albedo hue, soft roll-off above ~1.5× a normal key) via `DressOpts.hold` (on for both crew presets). A caller's WHITE helmet (`kitColors.helmet` light grey) still clips under exposure 4.4 × lift 1.4: that is lighting, keep it ≤ the r3 levels. Gate: `AirLab` b52 `crewkit-<back|r34|side|front|hands>-<soft|strong>[-p3]`: no skin between helmet and collar, suit olive, gloves dark
- (3/12 evening, coordinator, Part 3 QA r4) SHARED cockpit + aircrew kit, round 2: (1) the B-52 cabin read warm brown like wood: the neutral-dark shell took the amber instrument flood's hue. Now `metalMat` (b52.tsx): cool dark grey painted metal, slight sheen, riveted panel seams (triplanar relief), grey quilted insulation on the side walls between console and sill and on the aft bulkhead; every cabin material is `holdHue` so light can brighten it but never re-tint it. (2) Light-grey HGU helmet read as a plain dome: shape must show by CONTRAST — thick near-black rolled trim, raised seam with a dark line, visor housing running back along both sides with dark lips and side knobs, ear cups with dark rings, bayonet receivers, dark straps, chin strap and hose collars. (3) Yokes "a bent iron bar": hub housing + face plate (trim rocker, buttons), arms, thick swept rubber grips with finger ridges and thumb buttons, boxy column, corrugated floor boot (`sweep()` helper). (4) Flight suit "skin-tight leotard" from behind: `Garment.shape` (bind-pose reshape before smoothing: `seatCurtain` hangs the seat as one curtain and fills the cleft), dropped crotch (inner-thigh swell), looser thighs, `Garment.folds` creases (knee/ankle concertina, seat sag, crotch V) drawn in the cloth shader; thigh pockets are PAINTED into the cloth (`Garment.pockets`: panel, stitch groove, zip tape + pull) — the rigid thigh-bone patches floated off the leg in any pose and let the cloth poke through as black blotches. Gate: AirLab b52 `crewkit-<shoulder|rear|helm|yoke|wall>-<soft|strong>[-p3]`, CivLab `shot:"suit"` view back/three4/pocket/seat, light dusk + strong (kit p3): no brown cabin surface, grips + hub read, no seat cleft/crease line, no dark dots on pockets. Still open: a WHITE helmet (#ACABA4) under exposure 4.4 × brightness 1.4 clips to white on the lit side — the dark fittings carry the shape; keep crew lighting ≤ r3 levels.

## Lessons from the Pearl Harbor reference video (owner sent it 3/12/2026; `docs/competitor-review-pearl-harbor-2026-12-03.md`)
The owner called it "very high quality". What makes it look expensive, and the gate for us (backlog A–D in the doc):
- Bright, readable frames (exposure per shot: day YAVG 85–110, night 75–90); strong DOF only on close-ups; lens drops/dust only at
  water/ground level, flare only when backlit; a foreground element crossing near the lens every 20–30 s; one high-detail hero object per part,
  low close camera; volumetric lit clouds and wind-bent smoke; blasts with a spreading ring and long reflections.
- Minimal, systematic text: two-line lower label (caps + small time/date), title cards 2–2.5 s.
- Structure: may open on the climax and return to it (circular); after ≤ 2 wides cut to people; every shot an action; ~1 s hush before a big hit.
- Sound: wide stereo SFX (side ~8–12 dB under mid), a 20–100 Hz low layer on guns and blasts.
- Do NOT copy: no narration (we narrate continuously), lens drops on aerial shots, still shots > 3 s, no 3D label, no sources, one side only.
- Owner decided 4/12/2026: **no letterbox, keep 16:9 full frame** (A1; mobile viewers, full-frame maps, no aspect jumps between 3D and archive);
  Blender Eevee (F1) not in b03, one hero-shot trial side by side after b03 is approved.

## Skill changelog
- 4/12/2026: "Render memory leak" section (b03 Part 3 DEM/Reflector rebuilt per frame).
- 4/12/2026: section "Lessons from the Pearl Harbor reference video" (applied to b03 parts via rules-sync-b03.md).
- 4/12/2026: cold open = action (owner, b03); b03 parts sync file `rules-sync-b03.md` (coordinator on `main`).
- 3/12/2026: civilian and 1972 militia dress (`DressOpts.kit`/`garment`, `Trooper.customPose`, `civilians.tsx`, `CivLab`);
  section "Civilian and militia dress" (INBOX Part 4 R2 row).
- 3/12/2026: shared war-room map `map/warRoomMap.tsx` + data prep `scripts/warroom_map_prep.py` + `MapLab` (4 part maps redrawn);
  section "Shared war-room map"; CLAUDE.md map rule.
- 2/12/2026 (late): Part 2 continued from `docs/handoff-b02.md`: `uyno-morning` built (overcast morning, strings of water-filled
  craters `Craters`/`UYNO_STRINGS` in `air/fields.tsx`, no people, no smoke); GCI placeholder dropped for `migClimb`; new night angles
  `ShotSamSlew` v5 (Fan Song radar) / v6 (missile on the raised rail), `ShotSide` v2 (one B-52 alone), LabSam `launch-near`;
  `cellBelow` and `climbWide` reframed (subject ≥ 8%); `splitY` replaced by `break`; pacing gate with `scripts/pacing-stills.mjs`; rules 8–9, A8–A12.
- 1/12/2026: skill created from the Điện Biên Phủ prototype (engine, DEM, animated maps, characters with faces and side-specific
  uniforms, IK, gun hauling with shoulder ropes, assault, bombing, smoke/fire sprites, bloom, Blender plate, flash check). Fixed:
  porters (dân công) walk on the left of the bike, lean, left hand gripping across the handlebar, right hand on the rice sack
  (hands pinned to anchors on the bike); dropped stuck-on sleeves, switched to a one-piece body (Quaternius Universal Base
  Characters, same skeleton as the animation set); clothes inflated along normals; dropped the extra painted face, used the
  model's own face and added hair. Slimmed the muscular build to a normal one (`slimBody`). Fixed jerk: step rate from measured
  speed (`GAIT`, `gaitTime`); redid gunshots and bombs as multi-layer sounds with reverb (owner: "better now" ("đã tốt hơn")).
  Leaning by bending the back instead of tilting the whole body (no more feet through the ground); 60 fps export via motion interpolation.
- 2/12/2026: side legend `SideLegend` with a small flag (first time only) on every map; troop numbers moved into the legend;
  dropped `SideCaption`; added the "Side legend and flags" section and bugs 25–26 to the error log; summarised competitor-study rules.
- 2/12/2026: 3D label only shows for the first 3–4 s of each scene then fades (`ReconTag`); also recorded in CLAUDE.md.
- 2/12/2026: `CamKeys.cuts` (multiple camera angles in one scene), face close-ups and foregrounds; bugs 27–30 (sinking in the
  trench, face close-up of a bent person, period-wrong AK-47, rope grip).
- 2/12/2026: `LiveRope` + `fistCentre` (rope through the real fist), per-pose `wrist` in `IK_POSES`, `DevShots` composition +
  `ShotsCheck.tsx` to inspect grips.
- 2/12/2026: map upgrade (helmets in symbols, side labels, area overlay, flag once in mapA, bigger text, fixed overlapping text).
- 2/12/2026: period-correct weapons `weapons.tsx` (MAS-36, MAT-49; M44 not sourced), bug 29 AK-47.
- 2/12/2026: night/rain/anti-aircraft scenes added to DbpDemo; 4-layer sound + silence before blasts; force map moved before the
  gun-hauling scene (map block ≤ 25 s).
- 2/12/2026: interiors `sets3d4.tsx`/`ShotsInterior.tsx` (French dugout, Mường Phăng hut, sand table), poses
  table/point/phone/write, rifles in hand by anchors `gripR`/`gripL`/`butt`; bugs 31–40; new sources copied into sources.md.
- 2/12/2026: hand fixes from review 4 (27 items, 3 parallel agents A core / B interiors / C outdoors): finger curl from bind pose,
  cargo-bike hands, rope through the fist hole, rifle in the rifle frame, phone handset, `port` pose; bugs 41–60.
- 2/12/2026: continuous-narration rule (also in CLAUDE.md); motion bugs: spinning in place, head snapping, instant clip
  switches, MAT-49 bursts.
- 2/12/2026 (round 5): two-part sandals, chest strap following the back, handset from face anchors, cheek weld, MAT-49 bursts +
  per-round sound, `clipB`/`blend`, new faces `faces.tsx`; soft crouching in the trench.
- 2/12/2026: b02 air war (Hà Nội 1972): `air/` module (B-52, MiG-21, F-4, SA-2, sky/clouds/Hanoi, cameras), `AirLab`, "Air war scenes"
  rules from the balance review (no kill reel, disputed kills firing only), error-log rows A1–A7.
- 2/12/2026: b02 `AirDemo` (internal review demo, night 1 air battle), `tools/air_sfx.py`, air-demo lessons (PoseCam t0, overlay stacking).
- 4/12/2026: "Lessons from b03" section (high render in segments, audio master, DEM patch seam, legend per shot, map props R20, low-angle water, generic people rows, dark cards, reusable pieces); CLAUDE.md R19–R23.
- 4/12/2026: "3D miniatures on a 2D map sheet" section (histmap mini3d hand-off, outline on unscaled parts, gait from distance, open issues).
