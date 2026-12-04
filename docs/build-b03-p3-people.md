# b03 Part 3 · people scenes (BoardSouth, BoardNorth, BankLife), build note 4/12/2026

Files: `remotion/src/episodes/b03/part3/boarding.tsx` (BoardSouth, BoardNorth), `banklife.tsx` (BankLife),
`people/folk.tsx` (generic 1954 figures, loads, IK poses), `people/vessels.tsx` (lofted LST, generic ship side, Victory ship),
`people/harbour.tsx` (mirror sea, quay, pontoon, beach + swash foam, far shore).
Shared, additive only: `troops.tsx` (`Trooper rifle={false}` = pack without slung rifle; `DressOpts.barefoot`),
`civilians.tsx` (exports `CUTS`, `garmentOf`, `placket`, `foldCollar`, `Cut`), `river3d.tsx` (exports `SkyEnv` (+`bgK`),
`ReadySignal`, `atS`, `S_HL`, `BR`, `SUN_DAY`; `RiverDescent` takes `camPose`, `look`, `clear`, `extra`, children).
Lab ids (`B03P3Lab`): `boardSouthLab`, `boardNorthLab` (129 f = 4.3 s), `bankLifeLab` (135 f = 4.5 s, works at any length).

## What is drawn, from which row
| Detail | Source | Notes |
|---|---|---|
| LST, bow doors fully open, ramp onto a riveted steel pontoon at the water, people walking into the tank deck | U-P3-1 (photo LST-516, Hải Phòng 10/1954) | hull lofted (LST-542 class proportions, general knowledge); NO hull number "516", NO banner, NO guns |
| evacuees: light long-sleeved tops, dark trousers, conical hats (~88 %), mostly barefoot (75 %), some sandals | U-P3-1 | tones neutral (photo is B/W); no colours invented |
| loads: white cloth bags by hand, big bundle on the shoulder, carrying pole with two round baskets, wooden box | U-P3-1, U-P3-2 | |
| two sailors at the ramp: white dixie-cup caps, light khaki shirt and trousers | U-P3-1 | no badges, no officer |
| waiting crowd on the quay | U-P3-1/2 | |
| northbound fighters: 1954 PAVN kit (long-sleeved tunic, leaf-covered helmet w/ plain badge, rubber sandals), pack + bedroll, NO rifle, some bare-headed | U-P3-21 (coordinator ruling, b01 U2) | the badge is the only red, tiny |
| single file on a long timber jetty on piles, up a plank gangway | U-P3-19 (Lạch Hới reference, not shown), U-P3-5 (boats from shore to ships) | ship seen low and close = generic hull, no markings (landing-craft type unsourced) |
| Victory-type ship anchored offshore, silhouette, no name/flag/colours | U-P3-7 | |
| crowd seeing them off on the beach, plain dark clothes, some conical hats, no flags/banners/gestures | U-P3-10, U-P3-9 | two-finger gesture NOT used (Cao Lãnh only, U-P3-18) |
| Bến Hải: real GLO-30 terrain, mirror river, 1952 bridge in the distance | river3d.tsx (existing) | |
| villagers: brown shirt, rolled trousers, conical hat or headscarf (porter look) walking the dike with carrying poles; two hoeing a field of turned earth between bunds | U-P3-22 (b01 U3), U-P3-12 | no ferry (U-P3-17), no crop/season work, no fishing boats (U-P3-14) |

Left off (unsourced, R9): ferry, banners/slogans, hull numbers, ship names, flags, guns, ICC teams (U-P3-11), religious symbols
(U-P3-4), children (in U-P3-1 but generic adult body would read as small adults), Quy Nhơn town/buildings, cargo nets.

## Checks
- Stills (start/mid/end): `remotion/out/ppl/boardSouthLab-{0,64,128}.jpg`, `boardNorthLab-{0,64,128}.jpg`, `bankLifeLab-{0,67,134}.jpg`.
- Close-ups (crops of the scene's own camera): `close-bank-walker.jpg` (right hand on the pole), `close-bank-hoers.jpg`
  (both hands on the hoe), `close-south-walkers.jpg` (fist round the bag neck, box held at the sides).
- 12-frame sequences (f 60–71): `seqS/`, `seqN/`, `seqB/` + sheets `seqS-sheet.jpg` etc.: no flicker, no popping, feet planted.
- Median luma (480×270): South 104, North 97, Bank 108 (target 85–110).
- `npx tsc --noEmit -p remotion`: clean.
- 300-frame BankLife segment (heaviest: DEM patch + Reflector + figures), concurrency 1 while a Part 2 render ran: 124.6 s total incl. startup (~0.4 s/frame), max RSS 1.49 GB, no rebuild leak (`out/ppl/seg300-bank.mp4`, `.log`).

## Gates R1–R18
| # | ✓/✗ | how |
|---|---|---|
| R1 hands on objects | ✓ | IK to anchors on the pole/bundle/box/hoe; bag and hoe follow the real fist (`fistCentre`) |
| R2 period/side dress | ✓ | per-scene dress from U-P3 rows; Hải Phòng dress not reused for Quảng Trị |
| R3 readable | ✓ | median luma 97–108; near figures 8–25 % of frame height |
| R4 one red | ✓ | no red; only the tiny PAVN cap badge (allowed) |
| R5 smoke blobs | n/a | |
| R6 hard light lines | n/a | |
| R7 real ground | ✓ | real DEM at Bến Hải; sand/wet band/foam, concrete with joints, riveted pontoon |
| R8 sequences | ✓ | 12-frame sequences per scene |
| R9 unsourced off | ✓ | see "left off" |
| R10 varied | ✓ | three different sets, lights and lenses |
| R11 labels | ✓ | composition adds "3D reconstruction · generic figures · not to scale" |
| R12 sound | n/a | beds handled in Part3 |
| R13 brief read | ✓ | CLAUDE.md table, SKILL error log, INBOX rows read |
| R14 internal QA | pending | checker before the owner |
| R15 no reuse | ✓ | new sets and angles |
| R16 combat | n/a | |
| R17 bombing | n/a | |
| R18 action | ✓ | boarding in single file; walking a dike with loads; hoeing |
Leak gate (INBOX 4/12 18:05): every array/object prop that feeds a memo is a module constant or keyed by value (`Rope`, `FarShore`,
`Quay` bollards, camera/look constants, `camPose`/`extra` module functions).

## Known weak points (for the checker)
- BoardSouth: from eye height the LST reads as a wall of grey plating with two huge open doors (true to the photo, but the
  ship's length and superstructure are not visible). A higher or more side-on angle would show more ship but loses the faces.
- Figures' light shirts still hug the body a little from behind (garment `SHIRT` loosened once).
- The bank DEM surface is smooth and pale close up; grass tufts and the field carry the foreground.

## Fix round 1 (coordinator, 4/12)
- BoardSouth: camera pulled back/up (31, 7.2, 31) → shows bow doors, hull length, deck rails, superstructure + mast aft, water
  between hull and quay; navy grey (#6A747C) with heavier rust streaks and black boot-top. Shirts greyish-cream with tone
  variation, looser cut (padded 0.5, flare) + `seatCurtain` seat + crease weights (`looseGarment`, folk.tsx). File: fixed
  1.4 m spacing (no per-walker speed), ±0.25 m lateral offsets; crowd ≥ 1.2 m apart and ≥ 2 m from the path, no poles in the crowd.
- BoardNorth: same camera distance/height/lens as South (16, 6.4, 27.4), crowd kept off the path.
- BankLife `v` prop: v1 (`bankLife1Lab`) low 3/4 front on the two hoers, river behind; v2 (`bankLife2Lab`) on the dike behind a
  pole carrier walking toward the bridge, 3 more villagers along the dike (two-way, each on its own side of the crest). ~5 s.
- Median luma: South 106, North 106, Bank v0 108, v1 96, v2 109–110.

## Fix round 2 (checker r5, 4/12)
- B1: hoe swing raised only to chest height, handle forward-up (blade never above the head, never an upright cross); hoers
  turned 0.75/-0.8 rad off the camera. 12-frame swing sheet `out/ppl/seqB1-swing-sheet.jpg`.
- F2: both boarding shots = wide 2 s, then a hard cut (frame 60) to a close 3/4-front on the file at the same lens (40°) and distance
  (~5–9 m); 20 walking + 10 waiting each.
- F3: standing figures get `relaxStand` (folk.tsx): arms hang by IK, stance narrowed, per-figure weight shift and head turn;
  South shirt flare reduced, seat curtain removed.
- F4: v2 camera 3/4 rear-side from the river side; villager shirts dark brown (#3A2C22…) against skin; near carrier bare-headed
  (headscarf seed), right hand on the pole.
- F6: North hull: raked stem + rounded stern; LST bow doors opened 72° so both clamshell leaves show.
- Median luma: South 93–106, North 80–106 (close cut 80–82), Bank v0 108, v1 96, v2 106.

## Fix round 3 (coordinator clothing review, 4/12)
- `hardPaint` (folk.tsx): after dressing, the body colour is repainted with hard stops by bind-pose height (shirt above the hem,
  trousers below; skin only on head/neck, hands past the cuff, bare feet): no skin band at the hip (same idea as P2 delegates ac8c8ae).
- South shirts end at the waist (hem 0.94), lie flat below the waist (`flatHip`: hip band pulled in, no padded inflation): no belly/seat bulge.
- Sailors: light khaki shirt (#C9BC98) over darker khaki trousers (#857452), darker seam at the tuck line (U-P3-1: shirt + light khaki trousers).
- PAVN: b01 U2 tunic built as cloth (`TUNIC` = civilian garment machinery: slimmed, smoothed, inflated), turned-down collar and button
  placket; no extra pockets/insignia (unsourced); kit pack/belt kept, no rifle.
- North exposure 0.47 (`LOOK_N`): close cut median luma 88 (wide 114).
