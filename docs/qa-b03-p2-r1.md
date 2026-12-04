# QA b03 Part 2 "The table", render r1 (checker R14, 4/12/2026)

Video: `remotion/out/b03p2-final-r1.mp4` (1080p, 328.2 s). Method: 1 frame/s (328 stills, 17 contact sheets), full-res stills at ~36 cue points,
frame runs inside S33, S34, S36 and the Liuzhou map, per-second and per-frame luma (signalstats, 720p copy), first-frame luma of every map shot.
Read: CLAUDE.md (canonical), SKILL battle-3d (error log, variety rules, Every shot has an action, Lessons), INBOX rules-sync-b03.md (all rows,
incl. coordinator's 20:30 checks), shots-p2.md §1 and §7, timeline-24-56.json, sources.md W7 + sources-pending-route19.md, competitor docs.
Not checked this round: per-shot sound mix (R12), audio cue alignment beyond spot checks.

Already measured upstream and not contradicted here: pacing 97 % (1st min 100 %), flash_check PASS, −13.9 LUFS. No black first frame on any map
shot (frame-0 luma 87–98). No flags seen anywhere (Palais Bourbon crop has no roof flag). No casualties. China section adds no interpretation.

## Findings

| id | time (s) | shot | sev | what I saw | rule | suggested fix |
|---|---|---|---|---|---|---|
| B1 | 228.9–233.6 | S37 Liuzhou map | BLOCKER | Relief raster ends in a hard straight rectangle at about 23.3°N and 111°E; all land north and east of it (southern China, incl. Liuzhou) is painted sea-blue. The Liuzhou pin sits in the "sea" and its label is cut by the top edge. | INBOX 20:30 (a) inset edge; label ≥ 140 px from edge; maps must show real terrain | Use relief that covers ≥ 25°N (or widen the shared raster's extent/feather), re-frame so Liuzhou is ≥ 140 px inside; consider a small "CHINA" label |
| B2 | 245.6–248.5 | S39b 16° line map | BLOCKER | Frame covers ~103–112°E, 13.4–18.2°N: Hoàng Sa (Pattle/Triton ≈ 111.2–111.6°E, 15.8–16.5°N) is in view but no dots, no "Hoàng Sa (Vietnam)", no "East Sea". "18°N" label and line half-cut at the top edge. No legend. | CLAUDE.md East Sea rule; INBOX row 2; coordinator check (2) | Turn the built-in sea/archipelago names back on (or draw them), push the cam so 18°N is inside or drop it, add the legend |
| B3 | 208.2–228.9 | S32–S36 Route 19 | BLOCKER (owner bar) | S32: flat pea-green "golf course" with pancake bushes, vehicles are specks (< 2 % width). S35: mountains carry a crackle/tile texture, vehicles small, just driving. S36: lollipop tree clumps on bare rolling grass, dust bursts are static brown balls, one black smoke ball, vehicles ~1 % width, no shooters visible. Column has only trucks + 1 jeep: no half-tracks, M8s or towed 105s (sourced U-R19-2/3). No hero vehicle shot (INBOX A6: P2 hero = GM 100 column vehicle). Ambush ground does not read as the hills north of the road (U-R19-9). | R3, R5, R7, R18, INBOX A6, SKILL "no nursery-row trees", variety rule 7 (subject ≥ 8 %) | Real DEM An Khê–Đắk Pơ with forest/brush cover and the north ridge; growing soft dust/smoke sprites; add sourced half-tracks/M8/towed 105; one low hero shot of a vehicle; get the column ≥ 8 % of frame in at least 2 of 5 shots |
| B4 | 216.0–221.4 | S34 ambushers | BLOCKER | No weapons at all. Far figures seen from behind read as kneeling / push-up, not prone. Close-up: hand claws air above the ground, eyes down, nobody aims at the column; figures static for 5 s. | INBOX "prone = push-ups" gate; R1; R16; "Actions must match" | Prone pose (chest and elbows down, head up), rifles/LMG in hands via IK, aimed at the road, small breathing/adjust motion; side still check |
| B5 | 45.6–50.1 | S09b | BLOCKER | Sharp "20 JUNE - 17 JULY" strip on the Cornavin aerial dated 2 May 1954. | CLAUDE.md "never put a date label on a photo of another time"; INBOX 20:30 (c) (Part 3 checker made the same case a BLOCKER) | Put the strip on a generic 3D room or map, or drop it (dates are spoken) |
| B6 | 308.4–315.8 | S47 Dulles card | BLOCKER | "29 MARCH 1954 · NEW YORK" over the Geneva Bellevue photo of 3 Sept 1954 (blurred) — exactly the Part 3 BLOCKER case. | same as B5 | Plain lacquer/paper plate or generic 3D room |
| F1 | 34.3–40.4; 133.3–140.0 | S08, S21b | FIX | S08 "3 MAY" on Geneva 2 May photo (blurred plate). S21b "PARIS · 17 JUNE" on the 1935 Palais Bourbon plate, and the blurred seated statue sits right under "Pierre Mendès France" — viewer saw it sharp 2 s earlier, so it reads as him. | B5 rule; INBOX statue row | Figure-free plate (generic room / plain paper) for both |
| F2 | 76.8–120.4 | S15, S17 offer cards | FIX | ~38 s of the same three cream cards (S17 alone 31 s). DRV card is centred and empty for ~9 s (≈ 90–100 s) while the voice lists the DRV's points (leftover of removed "8 POINTS"). Header "STATE OF VIETNAM · 12 / MAY" wraps. | R10; variety rules; "little text"; photo ≥ 90 % | Split S17 with 2 new cutaways (3D papers/room angle not used yet); bring the DRV phrase in at ~93 s; shorten header or widen card |
| F3 | 248.5–308.4 | S40–S46 ThreeAccounts | FIX | 60 s, one design used 7× on the same RoomF plate; the four wides look alike at a glance. Content is neutral, no flags. | R10, R15; SKILL variety rule 1 (≤ 2 uses) and 2 (≥ 8 new designs/min) | Keep the 3 close-ups, replace 2–3 wides with new neutral pictures (e.g. new 3D archive/table angles, the 1954 line map), no 1979 imagery |
| F4 | 11.6–17.6 vs 149.4–155.6 | S03 / S23 | FIX | Six 2 May 1954 Geneva aerials (S01 S03 S07 S09a S09b S23); S03 and S23 are nearly the same view (harbour + Jet d'eau). | R15 | Replace S23 with a new picture |
| F5 | 30.1–34.3; 40.4–45.6 | S07, S09a | FIX | Lower-third name tags "John Foster Dulles", "Walter Bedell Smith" on aerial views with nobody in them — a lower third implies the person is in frame. | name-card practice (INBOX statue row spirit) | Card treatment over plate, or a PD U.S. government photo if one is sourced |
| F6 | 193.6–199.9 | S30 13°N coast | FIX | "Tuy Hòa (Twee Hwah)" label tiny, low contrast in haze; red line thin; sea fills most of frame, nothing happens. | R3, R18 | Bigger label with backing, thicker line, closer/lower camera on the river mouth |
| F7 | 120.4–123.2; 199.9–208.2 | S18, S31 maps | FIX | No top-left legend (S18, S31). S18: "East Sea" touches right edge, "Gulf of Tonkin" cut at top. S31: "Tuy Hòa" collides with the measure-bar tick. | "Every map has a side legend"; INBOX 140 px row | Add legend, pull labels inside 140 px, nudge label |
| F8 | 2.8–11.6; 130.8–133.3 | S02, S21 | FIX (verify) | Luma 57 (S02) and 71 (S21) in this render; lift already in source. | R3 / A2 (day 85–110) | Re-measure after re-render |
| F9 | whole part | — | FIX (tell owner) | By eye ~170 s of 328 s (≈ 52 %) is a card/diagram covering most of the frame (S02 S06 S08 S13 S15 S17 S21b S22 S24 S38 S40–S47 S49). The plan counts cards over a 3D plate as "3D background"; the viewer sees text cards. Far denser text than the competitor references. | Editing rules ep02 ("no full-screen text cards", photo ≥ 90 %) | F2 + F3 cut most of it; state the ratio honestly to the owner |
| N1 | 25–30 | S06 | NIT | "CO-CHAIRS, IN TURN" gold on cream, low contrast. | readability | Ink or slate |
| N2 | 140–149; 321–328 | S22, S49 | NIT | Calendar day numbers ~10 px, unreadable; "JUNE JULY" crowd in S49. | small text | Larger digits or fewer days |
| N3 | 84.0–89.2 | S16 | NIT | Left ~40 % of frame is dark empty table; coast line weight uneven (south heavy, north faint); lamp reads as a spiral. Hoàng Sa is outside the sheet, OK. | — | Reframe/lighting |
| N4 | 20.7–24.4 | S05 | NIT | Caption "Molotov arrives …" but only the car and building are visible. | caption accuracy | "Soviet embassy, Berlin, 25 Jan 1954 (Molotov's arrival)" |
| N5 | 213–216 | S33 | NIT | One truck only; driver hands too small to verify; foreground grass in even rows on bare sand. | R1 (unverifiable), nursery rows | — |

## R1–R18
| R | result | note |
|---|---|---|
| R1 | FAIL | S34 hand on nothing, no weapon |
| R2 | PARTIAL | black dress matches U-R19-12 (pending file, unticked); column vehicles incomplete vs U-R19-2/3 |
| R3 | PARTIAL | S02 57, S21 71; R19 vehicles specks |
| R4 | PASS | one red per frame (dots, circles, lines) |
| R5 | FAIL | S36 dust/smoke as static balls |
| R6 | PASS | tracers short soft dashes |
| R7 | FAIL | R19 terrain flat/empty |
| R8 | PARTIAL | runs viewed: no flicker/popping; S34 figures frozen |
| R9 | PARTIAL | FX types within U-R19-10; U rows not merged |
| R10 | FAIL | S17, China section |
| R11 | PASS | 3D, coast and map labels present |
| R12 | NOT CHECKED | — |
| R13 | PASS | brief named table, SKILL, INBOX |
| R14 | this report | — |
| R15 | FAIL | aerials, ThreeAccounts ×7, NameStack ×3, RoomE plate ×2 |
| R16 | FAIL | S34 no weapons; S36 shooters unseen (target in frame) |
| R17 | N/A | no bombing |
| R18 | PARTIAL | S32/S35 "just driving"; rooms empty by design |

## INBOX rows
| row | result |
|---|---|
| narration recorded, no re-record | PASS |
| maps: East Sea / HS / TS; one red | FAIL (S39b; S37 frame) |
| no casualties / flags; real people only archive photos | PASS (statue issue F1) |
| apply all newest rules | PARTIAL (3D detail items fail) |
| no NORTH/SOUTH VIETNAM, no 1972 airfields | PASS |
| Pearl Harbor A–D | PARTIAL (A6 hero vehicle missing; A2 mostly OK) |
| no letterbox | PASS |
| one line geometry (lines.ts) | NOT VERIFIED (lines look plausible) |
| water/terrain lessons | PASS (no sea blotches on coast shots) |
| labels ≥ 140 px from edge | FAIL (S37, S39b, S18) |
| OOM / segment render / Commons thumbnails | N/A |
| char_start absolute | PASS (spot: names/dates land on their words) |
| name card not on statue/figure | FAIL (S21b) |
| Van de Poll flag crop | PASS |
| geometry rebuild | N/A (render finished) |
| pacing three tones / "fix cause not meter" | PARTIAL (S17, China pass meter only by moving the same cards) |
| prone quirks / prone push-ups | FAIL (S34) |
| map black blink | PASS (frame-0 luma 87–98) |
| 20:30 (a) inset rectangle | FAIL on S37 (land cut, sea colour); not seen on S18/S28/S31/S39b |
| 20:30 (b) tilt hides labels | no tilt used; labels missing on S39b anyway |
| 20:30 (c) date/place card on other-date photo | FAIL (S09b, S47; also S08, S21b) |

## Verdict
**Not ready for the owner.** Six BLOCKERs: two map errors the owner has flagged before (S37 land as sea, S39b missing Hoàng Sa/East Sea), date
cards on other-date photos (S09b, S47), and the Route 19 sequence (S32–S36), which is well below the owner's "detailed, beautiful" bar
(flat terrain, speck vehicles, ball smoke, unarmed push-up soldiers). After the BLOCKERs and F1–F3 are fixed, re-render and re-check; the photo
and map parts are otherwise clean (captions true, no flags, no casualties, neutral China wording).
