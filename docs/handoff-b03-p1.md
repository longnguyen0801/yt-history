# Handoff · b03 Part 1 (Cold open + "The valley"), 4/12/2026

Branch `claude/b03-part1-ce40b6` (worktree `.claude/worktrees/b03-part1-ce40b6`). Not merged, not pushed. Narration segments 1–23
(recorded 4/12, `public/episodes/b03-geneva-1954/narration-1-23.mp3`, 209.457 s); part length 210.5 s (6,315 frames, 1 s tail on the July map).

## Compositions
- `B03Part1Standard` (review renders) / `B03Part1` (high, ONLY after the owner approves all three parts). Prop `only: "<shot id>"` renders one shot.
- `B03P1Shot` (props `id`, `dur`, `quality`): one 3D shot for lab stills / 12-frame runs. `B03P1Lab` (prop `shot`): map lab.
- Render: `npx remotion render out/bundleP1 B03Part1Standard <out.mp4> --gl=angle --concurrency=2 --crf=18` (INBOX: one full-part render on the
  machine at a time, check `ps aux | grep "remotion render"` first). Audio master: measure I with ebur128, then
  `volume=(−14 − I + 0.6)dB,alimiter=limit=0.74:level=false` → −14.0 LUFS / −1.6 dBTP (two-pass `loudnorm` falls back to dynamic).

## Files
| Path | What |
|---|---|
| `remotion/src/episodes/b03/part1/Part1.tsx` | shot table `S` (48 shots, start seconds on spoken words), overlays `OVER`, docs, composition |
| `…/part1/maps.tsx` | all Part 1 maps on the shared `WarRoomMap` (1954 base: no 1972 airfields, no NORTH/SOUTH VIETNAM, extra Copernicus relief) |
| `…/part1/overlays.tsx` | ReconTag (3D label first ~3.5 s of each 3D block), BigDate, LowerLabel (Pearl Harbor B1), CornerDate, ChapterOverlay (B3), TwoAccountsOverlay, PhotoShot, Grain |
| `…/part1/sound.tsx` | 4-layer sound: beds, far battle, accents, music bed ducked ~18 dB under the voice, hush before the 3 big hits |
| `…/part1/timeline.ts` | generated from timeline-1-23.json: segment + word times (absolute) |
| `…/part1/shots/{setsA,shotsA}.tsx` | builder A: cold open + airfield (#1–#11) |
| `…/part1/shots/{setsB,shotsB1,shotsB2}.tsx` | builder B: Castor + march/supply (#16–#19, #21, #25, #26, #29–#32, #47) |
| `…/part1/shots/{setsC,shotsC}.tsx` | builder C: siege inserts (#34, #36–#41, #45) |
| `remotion/src/episodes/b03/lines.ts` | SHARED with Part 3: trench ring, July 1954 zones, parallels, Bến Hải |
| `remotion/scripts/b03_relief_prep.py` | builds `relief_nw.webp` (GLO-90, 100.5–106E 18–22.6N), `relief_dbp.webp` (GLO-30 valley), `relief_eurasia.webp` (NE 1:50m) + `rasters_b03.json` in shared `public/battle3d/map/warroom/` |
| `remotion/scripts/b03_p1_sfx.sh` | stereo SFX (side ≈ 7–13 dB under mid, D1) + 20–100 Hz low layer on the gun and the mine (D2) → `public/episodes/b03-geneva-1954/sfx/` |
| `episodes/b03-geneva-1954/shots-p1.md`, `assets-p1.csv` | shot plan and asset rows (I2 downloaded 4/12 with the owner's OK) |
| `docs/qa-b03-p1-r1.md`, `docs/qa-b03-p1-r2.md` | internal checker reports (R14) |
| `remotion/out/b03p1/` (not in git) | renders r1–r3, `*-final.mp4` (mastered), `*-preview-720p.mp4` |

## Shared-file changes for the coordinator to merge (optional props, defaults unchanged)
- `components/battle3d/map/warRoomMap.tsx`: `rasters` (extra relief images, spans, per-side feather) and `hide` also filters built-in NAMES by text.
- Builders' local workarounds worth promoting (no engine file edited): `Howitzer105` (setsB, 40-segment tyres), `StableSplat` (memoised SplatGround),
  `TrenchSetA` (BaseSet2 trench without the per-frame ground rebuild), soft local burst (setsC), rain with a lens-clear distance (setsC),
  squint-eyes texture (setsA), `PorterBikeRigDown` closed-loop fist on downhill bikes (setsB). Engine bugs they hit: BaseSet2/GunSet2 rebuild ground
  every frame (inline arrays), skyTex vertical seam, square-edged big fire sprites, near-lens muzzle cone, French chest pouches standing off the chest.

## Open issues (not blockers at r2/r3)
- #39 airstripSap: the plate pass between the two men is hidden by the trench wall from this camera.
- #41/#40 A1: real relief is a gentle rise; the hill reads modest.
- #47 dawnColumn, #29 trackTopDown: weaker shots (small subjects / patchy canopy).
- Siege maps: no shaded Việt Minh-held area yet; strongpoint labels are the French names (Vietnamese names come as lower labels).
- vmColumn: soldiers look alike (same seeds).
- Việt Bắc card shows "8 MAY" without the place until W5 (CVCE title) is opened.
- Geneva pull-out: 2–3 slightly soft frames mid-zoom.
- Map props in 3D sets (INBOX 4/12, table/wall maps ≥ 117.5°E with the archipelagos): checked, Part 1 has none. The only bunker shot (#45 p1-bunkerMay7, `AbandonedDugout`) is an exterior with a bare iron table, no paper or maps; `FrenchHQSet` is not used.
- Black first frame on map shots was patched in r1 and fixed in code (2D shots start their clock 1 frame in).

## `high` render (4/12 evening, after the owner approved Part 1)
- `remotion/out/b03p1/b03p1-high-final.mp4` (not in git): 1920×1080, 6,315 frames, 210.50 s, 673 MB (CRF 16, AAC 320k).
  Script `remotion/scripts/b03_p1_render_high.sh`: 6 video segments of 1,200 frames (fresh process each, concurrency 2),
  audio once as WAV, concat + mux. Wall time ≈ 9.5 min (21:42–21:52).
- 300-frame memory test at `high`, concurrency 1, before the full render: p1-a1Column 81 s (≈ 0.27 s/frame),
  p1-himLamNight 32 s (≈ 0.11 s/frame); no per-frame rebuild.
- Audio: −14.0 LUFS, LRA 4.0 LU, true peak −1.6 dBTP. The plain `alimiter` master let true peaks through at `high`
  (+0.1 dBTP); the master now oversamples: `volume=G dB,aresample=192000,alimiter=limit=0.74:attack=1:level=false,aresample=48000`.
- `flash_check.py` PASSES (at most 1 flash per second). `pacing_check.py` PASSES: 100 % of windows, first minute 100 %.
  Median luma 111.7, p10 88.9 (standard r3: 112.8 / 89.8).
- The `high` level adds extra figures (crowd 1 vs 0.6), trees and a finer DEM, so framing differs slightly from standard
  at the same frame. Stills at 15/50/85 % of every 3D shot were checked against the approved r3: no new problems.
  The bursts in eastAssault sit where they do in r3, behind the line.

## Credits used in the high render (Part 1 only; checked against the code paths of every shot, 4/12)
Attribution required:
- Photo: "Palais des Nations, Geneva, 2 May 1954" (aerial), Werner Friedli, ETH-Bibliothek Zürich, Bildarchiv (LBS_H1-016181), CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File:ETH-BIB-Genf_=_Genève,_Palais_des_Nations,_UNO-LBS_H1-016181.tif (shot #13; caption on screen)
- 3D model: banana tree, Poly by Google, CC BY 3.0, https://poly.pizza/m/d0WJSiuOz6o (forest-road scenes, #25–#32)
- Terrain: Copernicus DEM GLO-30 and GLO-90, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS
  by the European Union and ESA, https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model (3D valley terrain; map relief)
- Rivers and strongpoint/route positions: © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright (maps)
- Place coordinates (Điện Biên Phủ, Lai Châu, Tuần Giáo): GeoNames, CC BY 4.0, https://www.geonames.org (maps)
NOT in Part 1: tent_military (CC BY 3.0; the trench set is a copy without the base tents), the Giáp 2008 photo, the Eisenhower photo.
No attribution needed (listed for disputes): Natural Earth (relief, coast, borders, places; public domain) · FRUS 1952–1954 vol. XIII d454 and d845, retyped
(US government, public domain) · Quaternius models and characters (CC0) · Poly Haven textures and HDRIs (CC0) · music "Singularity", The Grey Room /
Density & Time (YouTube Audio Library, attribution not required) · sound effects self-synthesised · narration ElevenLabs (paid plan).
Open item: `Stage.tsx` engine code adapted from the "animated-shorts" reference skill, licence still unclear (b01 assets.csv row 3: ask the owner before posting).
