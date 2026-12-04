# QA b03 Phần 1, vòng 1 (checker R14, 4/12/2026)

Video: `remotion/out/b03p1/b03p1-standard-final.mp4` (1080p standard, 210.5 s, 30 fps).
Reviewed against: CLAUDE.md (R1–R18, episode-02 editing rules, 3D battle series, channel safety, East Sea), SKILL battle-3d (error log,
"Lessons from review 1/12", "Every shot has an action", Pearl Harbor A2–A8/B1/B3/C1–C4/D1–D2, render memory leak), INBOX rules-sync-b03.md,
competitor docs (study 2/12, variety b02-p2, Pearl Harbor 3/12).
Note: `Part1.tsx` and `maps.tsx` have uncommitted changes in the worktree; this review covers the rendered file only.

## 0. Đo lại (re-verified)

| Check | Result |
|---|---|
| Pacing (`tools/pacing_check.py`) | 100 %, first minute 100 % — PASS |
| Flash (`tools/flash_check.py`) | PASS (max 1 flash/s; sudden ≥25 % changes at 89.80, 93.97, 181.10, 187.10 = cuts to/from document pages) |
| Loudness (ebur128) | −14.0 LUFS, LRA 4.0 LU, true peak −1.6 dBFS — PASS |
| Silence (−45 dB, ≥0.8 s) | none — PASS |
| Black frames (blackdetect) | none besides the end fade — but see the 201.47 s dip below |
| Median luma per shot | all ≥ 70 (lowest: july54 70.5, bunkerMay7 71.1, trackTopDown 74.3). Over-exposed against A2 (day 85–110): flakFar 161.8, trenchChutes 160.7 |
| Per-frame luma scan | **dip at 201.47 s** (85 → 25 → fade back over ~0.5 s, after 3 normal frames of the new map) and **popping run 30.6–31.6 s** (frame-to-frame diffs 13–40 for 30 frames) |
| Red blobs per frame (r>120, r−g>60) | maps: ring/pin + legend swatch (OK); bunkerMay7 9–13 blobs (rust-red lizard-camo streaks + orange bags); july54 zone edges (one element) |

## 1. Bảng lỗi (problem table)

Time = seconds on the Part 1 timeline. Severity: **BLOCKER** = must fix before the owner sees it (hard gate R-table / channel safety / broken picture);
**FIX** = fix this round; **NICE** = when time allows.

| # | Time (s) | Shot | Rule | What is wrong | Severity |
|---|---|---|---|---|---|
| 1 | 126.3–129.55 (and 98.2–102.55) | p1-haulCrest (and p1-gunRoadDusk) | R1, error log #8/#40/#64, SKILL "Every build must have a hand close-up" | The haul ropes run from the fists DOWN IN FRONT of the men to the ground (toward the camera) instead of back over the shoulder to the gun. Every hauler reads as leaning on a cane / dragging a loose rope; the gun behind is a tiny dark box. Same `LiveRope` tail on the lead hauler in gunRoadDusk (rope end lies on the road ahead of him). This is the part's hero gate (A6 "P1 the 105 mm howitzer"). | **BLOCKER** |
| 2 | 30.45–31.7 | p1-mapToGeneva | R8 (popping), INBOX "black first frame" row, SKILL "Shared war-room map" | The "pull out from the valley to Eurasia" is broken: the camera first zooms IN on blurred relief (30.6–30.9), dissolves into featureless grey mush, then ~0.5 s of plain navy (no land) while "GENEVA" types on empty blue, then pops to a Central-Asia frame and pulls out. Reads as a loading glitch. | **BLOCKER** |
| 3 | 201.35–201.9 | p1-july54 | R8, INBOX "black first frame on map scenes" (gate: frame 0 luma > 0, no fade from black) | First 3 frames show the full map (luma 70), then the frame drops to luma 25 and fades back over ~15 frames = visible blink at the final map. The legend's top two lines are also cut off at the top edge during the first second ("…sate)", "…prox.)"). | **BLOCKER** |
| 4 | 166.0–169.8 (and 165.2) | p1-a1Column, p1-a1Far | R5, error log #16 ("black dandelion"), SKILL "Lessons from Parts 1/3/4" (SmokeColumn beads), Pearl Harbor A8 | The mine column under A1 is a column of separate dark dots (beads) above a cotton-ball ring; the flash in a1Far is a hard white half-dome. The ground is lit like sand in daylight at night (R7 "flashes light the ground only briefly"). The flare is a white pill shape. This is the part's biggest explosion. | **BLOCKER** |
| 5 | 156.1–158.2 | p1-eastReverse | R16, R6, error log #45, SKILL "Firing" (MAS-36 single shots) | The defender's rifle points up at the sky, yet a hard white "laser" tracer leaves him diagonally to the upper right (156.6) and later down-left across the attackers (157.5). Shooter does not aim at what he shoots; tracer is a solid beam; a bolt-action single-shot with a tracer is unsourced (R9). | **BLOCKER** |
| 6 | 153.55–156.1 | p1-eastAssault | Channel safety ("nobody is hit"), shot list "nổ ở xa người", R16, error log #4 | Three bursts land IN the advancing line (white burst on the left group at 154.7–155.2, another on the right group at 155.6–156.0): reads as soldiers being hit. Foreground grass blades a metre from the lens cover ~50 % of the frame (error #4). The defenders on the crest are 1–2 % of frame width. | **BLOCKER** |
| 7 | 197.6–201.35 | p1-dawnColumn | R3 ("subject ≥ 4 % of frame width") | The porters + soldiers are ~1–2 % of frame width in the bottom-right corner; 80 % of the frame is an empty green slope with a row of lollipop trees; a semi-transparent white pillar (cooking smoke) and a pale disc "sun" read as artefacts (R5). The line it sits under is "the soldiers and the civilian porters". | **BLOCKER** |
| 8 | 79.6–84.45 | p1-mapSaigon | CLAUDE channel safety (East Sea on every map), INBOX row 2 and checklist (6) | Map shows ~35 % open sea off southern Vietnam with no sea name. The shot list itself required "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)" in frame (span to 112–115°E); the render stops at ~111°E. | **BLOCKER** |
| 9 | 187.1–191.7 | p1-bunkerMay7 | A9 (picture contradicts the line), INBOX row 3 (de Castries: no face), error log #68, #34, #33, R4 | Line: "At six that evening [Paris] … letter from President Eisenhower … passed to President Coty." Picture: a French officer on a field phone in the Điện Biên Phủ command bunker. 18:00 Paris = after the command post had fallen (T10: "late that afternoon" local), so the picture shows a CP still working at a time when it no longer existed; a lone officer on the phone in the HQ bunker on 7 May will be read as de Castries. Also: handset held across the mouth like a stick, then rotated (error #68); falling dust = white glowing dots (error #34 "cotton"); sandbags look like woven cheese wheels (error #33); lizard streaks read rust-red (R4, 9–13 red blobs). | FIX (high) |
| 10 | 191.7–197.6 | p1-mapMay8 | A9, R18 | Line: Hồ Chí Minh wrote to the soldiers and porters on 8 May. Picture: northern Vietnam with the biggest label "HÀ NỘI" (Playfair, emphasised) — implies he wrote from Hà Nội, which was French-held. Nothing happens for 5.9 s (old supply route line, slow pan). "Điện Biên Phủ" label clipped at the left edge ("Biên Phủ"). Planned "Việt Bắc" highlight is missing. | FIX (high) |
| 11 | 120.0–122.55 | p1-roadWiden | R18, A9 | Line "It had to be widened for trucks": soldiers just walk toward camera on an already-cut road; nobody digs/hoes. Same composition as vmColumn (93.95) and haulCrest (126.3): bộ đội column walking toward the lens 3/4 (R15). | FIX |
| 12 | 114.6–120.0 | p1-trackTopDown | A9, R18 | "a horse track": the track is a wide bare clearing ~45 % of frame width, not a narrow track; figures seen from above all hold one fist raised at shoulder height (odd pose); dark wooden object bottom right unexplained. | FIX |
| 13 | 25.9–30.45 | p1-may7Rise | R5, R18, SKILL "Lessons from review 1/12" (valley detail) | Line "the French command post was taken": top-down valley is a blurred camo blob with five round white puffs (separate blobs), no strongpoints, trenches or airstrip detail; the dissolve into the map leaves the grey puffs sitting on the map (28–29.5 s). | FIX |
| 14 | 15.5–17.4 | p1-gunSide | SKILL "mist ≤ 0.15; check the frame right after artillery fires", R3, error #7 | After the shot at 16.06 a beige dust wall covers ~70 % of the frame for the rest of the shot (luma dip at 16.2); the only crewman is crouched with his head hidden behind the slanting camouflage plank (reads headless); barrel shows no recoil; gun is a plain tube. | FIX |
| 15 | 4.7–6.69 | p1-crewFace | error #7, R3, SKILL "Faces" | Eyes-shut state renders as blank grey sockets (zombie look) — the first face of the video. Big dark gap between collar and neck; leaf camouflage on the helmet = 2–3 green blocks. | FIX |
| 16 | 134.5–137.7 | p1-himLamNight | R7 / A7, R16, A17 | Night slope lit flat cream like snow; no French defender visible (fire comes from off-frame); the incoming tracers at 135.3–135.4 are short white bricks (A17). | FIX |
| 17 | 158.2–162.3 | p1-airstripSap | R6, R7, R18 | Rain streaks are long hard white lines, several crossing right in front of the lens; trench is a straight smooth canal with a mirror floor (reads as a road); the man in the trench only stands (the one prying the PSP plate is good — make him the subject). | FIX |
| 18 | 6.69–9.6, 22.25–25.9 | p1-flakFar, p1-trenchChutes | Pearl Harbor A2 (day YAVG 85–110), R5 (flak "black dirt puffs") | Both shots median luma ~161 (washed sky). Flak bursts are opaque brown clumps (exactly R5's "flak as black dirt puffs" example). The burst under the C-47 at 8.6 has an orange core next to the chute line (reads close to a hit). | FIX |
| 19 | 44.55–52.25, 65.47–74.4 | p1-indochinaNW, p1-mapLaos | SKILL "Shared war-room map", R7 | Hard rectangular seam where the high-res relief patch ends (horizontal line ~y 760 and vertical ~x 1300 at 49 s; vertical seam on the left third of mapLaos). Also a soft disc seam around the valley layer on lastStretch (113 s). | FIX |
| 20 | 39.45–44.55 | p1-ringRed | error log #25, SKILL "Side legend and flags on maps" | Legend shows only the red "Siege trenches (schematic)" swatch; no side names; strongpoints are neutral white squares. First map of the battle should introduce VIỆT MINH / FRENCH UNION FORCES. Date box "7 MAY 1954" under a spring-1954 ring is confusing (narration is the general question). | FIX |
| 21 | 129.55–177.5 | siege maps | SKILL "Side legend" (VM area 15–22 % yellow overlay from 28/3), balance | Fallen positions turn into yellow dots but no VM-held area overlay; pins carry only the French names (BÉATRICE, GABRIELLE, ANNE-MARIE, ÉLIANE) while the narration leads with Him Lam / Độc Lập / Bản Kéo / A1. Shot list's legend flags (129.7–133.3) do not appear. | FIX |
| 22 | 153.55–158.2, 134.5–137.7 | combat block | R12, D2, SKILL "4-layer sound" | Accents are not ≥ 8 dB over the bed: momentary loudness at the 154.6 gun_far accent (−18.2 LUFS) is LOWER than the bed+voice before it (−14.1); rifles at 135.3 only +4 dB. Visible bursts with no sound: himLamNight crest blast, three eastAssault bursts, eastReverse tracer. Wheel touchdown at 20.32 uses a "whoosh", no tyre/thud. | FIX |
| 23 | 93.95–98.2 | p1-vmColumn | error #5/#6, R15 | Ten identical clones; uniforms read as skin-tight body suits with no cloth; H-webbing (vertical straps) has no U-row source (R9). | FIX |
| 24 | 61.45–65.47 | p1-pspLay | R18 / A9 | Good hands, but the shot sits under "Why there? The French gave more than one answer" and shows a runway already 40 % covered on day 1 (W1+: "avant aménagement" on 20/11; PSP from 25/11). Either move it or keep the laid area small. | NICE |
| 25 | 84.45–87.6 | p1-mapLaiChau | R18, "a map never stands still > 6 s" (OK) | 3 s of label-less relief before the Lai Châu pin; nothing moves except a slow push. | NICE |
| 26 | 79.6–84.45 | p1-mapSaigon | CLAUDE "on-screen text is only sourced words, names, dates, numbers" | Sub-line "… · no open-licence photo" is a production note shown to viewers. | NICE |
| 27 | 30.45–33.6, 103 | p1-mapToGeneva, p1-routeMap | layout | "Điện Biên Phủ" label clipped at the right/left frame edge ("Điện Biên Ph", "ện Biên Phủ"). INBOX: labels ≥ 140 px inside the edge. | NICE |
| 28 | 102.55–111.2 | p1-routeMap | SKILL legend style | Legend mixes cases ("Việt Minh supply route" / "FRENCH UNION FORCES"); route ends near Lũng Lô/Sơn La without the "Sơn La"/"Tuần Giáo" labels the shot list promised (Tuần Giáo appears only in the next shot). | NICE |
| 29 | 201.35–210.5 | p1-july54 | layout | Southern zone ellipses run under the "JULY 1954" date box; Trường Sa dots partly below the frame edge. | NICE |
| 30 | 0–2.55, 52.25–55.6 | p1-gunBreech, p1-castorFleet | A6, shot-list intent | gunBreech is a side view past a crouching gunner, not "low behind the breech looking down the barrel"; the howitzer is low-poly (box shield, flat tyre). castorFleet: the "20 NOV 1953" date sits on top of the formation. | NICE |

### Không thấy lỗi (passed)
- **Casualties:** no bodies, no wounded, no aircraft hit (but see #6, #18 for near-hit readings).
- **"NORTH/SOUTH VIETNAM" labels:** not present on any 1953–54 map (only "VIETNAM"). PASS.
- **East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam):** correct on july54 (201–210). Never "South China Sea". "Gulf of Tonkin" on indochinaNW/routeMap (acceptable). Missing on mapSaigon (#8).
- **3D label** "3D reconstruction · generic figures · not to scale" at the start of every 3D block (0.1, 52.4, 74.5, 94.1, 114.7, 134.6, 147.4, 187.2, 197.7) and gone after ~4 s. PASS.
- **Map footer** "Schematic map · positions approximate" on every map incl. Geneva/Paris/July. PASS.
- **Text at cuts:** every overlay is inside its own Sequence; no text crosses a cut. PASS. Text is names/dates/numbers/source words only (except #26).
- **Document pages:** 2 (docHeath 4.15 s, docDillon 6.0 s), ≤ 6 s, verified fragments with "…", sources on the page. PASS.
- **Photo:** Palais des Nations with place/date/licence caption; no date label contradiction. PASS.
- **Spelling on screen:** Điện Biên Phủ, Hà Nội, Sài Gòn, Lai Châu (Lie Chow), Lạng Sơn, Thái Nguyên, Tuyên Quang, Yên Bái, Lũng Lô pass, Tuần Giáo, Him Lam, Độc Lập, Bản Kéo, Hồ Chí Minh, Võ Nguyên Giáp, Nhân Dân, Béatrice, Anne-Marie, Éliane 2 — all correct with diacritics; Special Elite only used on dates/"56 DAYS"/"GENEVA…"/"PARIS…" (no diacritics). PASS.
- **R1 porters' hands** (portersFront 124.5): hands on handlebar and bar — PASS. **PSP carriers** (pspLay): hands on the plate edges — PASS.
- **R2 dress:** French paras lizard camo + M1/bush hat; bộ đội leaf helmet + plain star-on-red badge, long sleeves, sandals; dân công brown shirt, conical hat, black cargo bikes — PASS (webbing unsourced, #23).

## 2. Kiểm theo từng mục được yêu cầu

- **R1 hands on objects:** FAIL on haulCrest/gunRoadDusk rope (#1); bunker handset (#9); pass on porters and PSP.
- **R2 period dress:** pass (see above); bunker officer fine; VM webbing needs a source row.
- **R3 readability:** FAIL dawnColumn (#7); gunSide headless crewman + dust wall (#14); a1Far/a1Column subject fine; defenders on eastAssault crest 1–2 %. Median luma all ≥ 70.
- **R4 one red:** maps pass (pin/ring/zone edge + its own legend swatch); crewFace star allowed; bunkerMay7 rust-red camo streaks (#9) — desaturate.
- **R5/R6 smoke and lines:** FAIL a1Column beads (#4), flak clumps (#18), may7Rise puffs (#13), dawnColumn smoke pillar (#7), eastReverse laser tracer (#5), airstripSap rain lines (#17), himLamNight tracer bricks (#16).
- **R8 popping/jerks:** FAIL mapToGeneva (#2), july54 blink (#3); bunker handset rotates mid-shot (#9).
- **R9 unsourced details:** tracer on MAS-36 (#5); VM H-webbing (#23); radio set on a para's back in digIn (needs a U row); "U.S. Embassy" pin (fine, FRUS d454 is from Saigon).
- **R11 labels:** pass.
- **R15 repeats:** three "column walking toward the lens" shots (vmColumn, roadWiden, haulCrest) (#11); three valley-from-above daylight shots in the first minute (himLamTele, ringFlashes, castorFleet) are different enough. Not checked against the b01 prototype renders (not in this worktree).
- **R16:** FAIL eastReverse (#5), eastAssault (#6), himLamNight defenders off-frame (#16). flakFar passes (aircraft in frame, bursts beside it).
- **R18 action tied to the line:** weak/failing on may7Rise, pspLay, trackTopDown, roadWiden, mapLaiChau (first 3 s), mapMay8, bunkerMay7 (wrong action for the line).
- **Picture contradicts narration:** bunkerMay7 (#9), mapMay8 (#10); milder: trackTopDown "horse track" (#12), roadWiden (#11).
- **Text overlapping at cuts:** none.
- **Casualties:** none shown; near-hit readings #6, #18.
- **NORTH/SOUTH VIETNAM:** none.
- **East Sea / Hoàng Sa / Trường Sa:** july54 pass; mapSaigon missing (#8).
- **Vietnamese names on screen:** all correct (clipped DBP labels #27).

## 3. So với đối thủ (Yarnhub / MadeUnseen / Pearl Harbor reference)

| # | Point | Them | Us (Part 1) | Single change that closes the gap |
|---|---|---|---|---|
| 1 | Hero object | PH: Arizona close, lattice mast, rust, crew on deck, low camera looking up | 105 mm howitzer is a box shield + plain tube + flat tyres; never seen close and low | Build ONE detailed howitzer (shield rivets, breech block, recoil sled, tread tyres, crew loading) and give it a low close camera in the cold open (A6) |
| 2 | Explosions | PH: fireball + debris + spreading ring + long reflection | A1 mine = column of dots + cotton ring; flak = brown clumps; bursts land in the infantry | Replace with soft dust column + brief fireball + ground ring + falling earth (fx sprites, error #16/#17), keep bursts ≥ 15 m from people |
| 3 | Light and exposure | PH YAVG 75–117, directional key, readable in 1 s | Night shots lit flat cream (himLam, A1); two day shots at 161 (washed); many flat overcast frames with no shadows | Per-shot key: night = dark ground + flare as a moving point light only; day = raking sun with shadows; YAVG target per shot (A2) |
| 4 | Combat geometry | Yarnhub/PH: shooter → target in one frame or reverse shot | eastReverse rifle points at the sky, tracer elsewhere; himLam defenders off-frame | Over-the-shoulder reverse shot with muzzle on the attackers and a soft tracer from the muzzle (R16, A17) |
| 5 | People | Yarnhub: stylised but clothed figures, varied builds, faces with expression, cut to people after ≤ 2 wides | Clone columns in skin-tight suits; blank eye sockets on the first face; gunner reads headless | Cloth wrinkles/normal map + build/height variation per figure; fix `setEyesShut` (closed lids, not empty sockets) |
| 6 | Maps | Ops Room/Historigraph: side colours, helmet glyphs, shaded control areas, maps never seam | Several maps have no side legend, siege maps show only dots (no VM area), DEM patch seams, one broken zoom | SideLegend + VM area overlay on every battle map; feather the hi-res relief patch; replace the Geneva zoom with a cut or a clean two-stage fly-out |
| 7 | Sound | PH: heavy 20–100 Hz layer, hush before the hit, every visible event has a sound | Accents in the 153–158 s fight are under the bed+voice; visible bursts are silent | A blast/rifle accent for every visible event, ≥ 8 dB over the bed, bed ducks harder under voice (R12, D2) |
| 8 | Shot variety | Yarnhub: wide → medium → face → detail per scene, foreground crossing every 20–30 s | One angle per shot; three near-identical "column toward lens"; foreground grass parked in front of the lens instead of crossing | Re-cut roadWiden as a hoe/earth close-up and vmColumn as a side tracking shot with a figure crossing the lens (A5) |

## 4. Top 10 fixes (ranked by impact on "detailed, beautiful, smooth")

1. **Haul rope fix** (haulCrest + gunRoadDusk): rope from fists up over the shoulder and back to the gun's trail; gun visible behind the lead hauler; close-up check from the scene's own camera (#1).
2. **mapToGeneva fly-out** rebuilt (no zoom-in into blur, no blank navy, no pop) and **july54 blink** removed (start clock at frame −1, no fade from black, legend fully in frame) (#2, #3).
3. **A1 mine explosion** redone: soft dust column + fireball + ground ring + falling earth, dark night ground lit only ~1 s, flare as a soft light not a pill (#4).
4. **Combat block 153–158 s**: bursts away from people, defenders readable on the crest, reverse shot aiming at the attackers with a soft muzzle tracer, foreground grass out of the lens path; add matching sound accents ≥ 8 dB (#5, #6, #22).
5. **dawnColumn** reframed: long lens on the column so people are ≥ 4 % of width, smoke as a thin wind-bent column, no disc (#7).
6. **bunkerMay7 / mapMay8 against their lines**: put a Paris/Élysée or cabinet-room picture (or the planned Eisenhower photo) under 187–191.7, and Việt Bắc highlighted (Hà Nội not emphasised) with an action under 191.7–197.6 (#9, #10).
7. **East Sea label on mapSaigon** (widen to 112–115°E or add the label in frame) and a SideLegend on ringRed; VM area overlay on siege maps (#8, #20, #21).
8. **Hero howitzer + cold-open gun shots**: detailed model, low camera behind the breech as planned, visible recoil, dust under 0.15 so the crew stays visible; fix eye-shut faces (#14, #15, #30).
9. **Smoke/light lines**: flak puffs soft and grey, may7Rise valley with strongpoints/trenches and continuous thin smoke, rain streaks soft and away from the lens, tracer bricks softened (#13, #16, #17, #18); bring flakFar/trenchChutes down to YAVG ≤ 110.
10. **Action under every line**: roadWiden with hoes and falling earth, trackTopDown as a narrow track, pspLay moved or reduced, relief-patch seams feathered on indochinaNW/mapLaos (#11, #12, #19, #24).
