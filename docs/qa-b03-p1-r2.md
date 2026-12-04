# QA b03 Phần 1, vòng 2 (checker R14, 4/12/2026)

Video: `remotion/out/b03p1/b03p1-standard-r2-final.mp4` (1080p standard, 210.5 s). Same rules and method as r1 (`docs/qa-b03-p1-r1.md`):
1 fps contact sheets, full-res stills, consecutive-frame runs, per-frame luma scan, per-shot median luma and red blobs, momentary loudness (ebur128).
Shot start times are unchanged from r1.

## 0. Đo lại
| Check | Result |
|---|---|
| Per-frame luma scan | **no dips** (the r1 blink at 201.47 s is gone). Geneva pull-out: diffs 13–16 for 4 frames (30.67–30.77), down from 30 frames of 13–40 |
| Median luma per shot | all ≥ 60 except **himLamNight 58.8 (min 40)**. Night A1 shots are too bright for night: a1Far 97.7, a1Column 98.5 (night target 75–90). flakFar 112.9, trenchChutes 116.4 (r1: ~161) |
| Red blobs | maps: pin/ring/zone edge + legend swatch only; bunkerMay7 now 0 (r1: 9–13) |
| R12, 134–158 s | quiet stretches between lines sit at −34 to −39 LUFS (momentary); rifle and gun accents peak at −8 to −14 → ≥ 20 dB over the bed. PASS |
| Coordinator's numbers (pacing 100 %, flash PASS, −14.0 LUFS / −1.6 dBTP, no black frames except the end fade) | not re-run; consistent with my scan |

## 1. Hàng r1: đã sửa / chưa sửa / hỏng thêm

| r1 # | Shot | Status | Note |
|---|---|---|---|
| 1 | haulCrest, gunRoadDusk ropes | **fixed** | The rope now runs from the gun's trail through the fists and over the shoulder; checked full-res at 127.5 and 100.5. New side angle; the haulers' faces are hidden under the helmets (error #28), NICE |
| 2 | mapToGeneva pull-out | **mostly fixed** | Continuous now, no empty navy. 2–3 blurred frames remain as the raster switches (30.55, 30.85 s). FIX (low) |
| 3 | july54 blink + legend cut off | **fixed** | No dip; the legend is fully in frame |
| 4 | a1Far / a1Column | **partly fixed** | Soft flash, continuous dust column. Still: a spray of round black spheres around the column top (reads as beads/pepper, error #16); A1 ground is sand-bright at night (luma 98, R7); a1Far's lower quarter is an empty flat olive band and the flare is gone (smoke trail only). FIX (high) |
| 5 | eastReverse aim + laser tracer | **fixed** | The defender aims down the slope at the attackers; no tracer |
| 6 | eastAssault bursts in the line, grass | **fixed** | Bursts well away from the men; grass is low; defenders visible on the crest |
| 7 | dawnColumn subject size | **fixed** | The porters push their bikes (correct action), each ~5 % of frame width; no disc or smoke pillar. Haze is flat and there are zig-zag outline artefacts around the tree crowns, NICE |
| 8 | mapSaigon East Sea | **fixed** | "East Sea" in frame |
| 9 | bunkerMay7 | **partly fixed** | No person, phone, cotton dust or red. Still: an empty French dugout at dusk sits under "letter from President Eisenhower … passed to President Coty" (Paris), so the picture does not match the line (A9). The sandbags still read as woven cheese wheels across the whole frame (error #33). FIX |
| 10 | mapMay8 | **fixed** | No big HÀ NỘI; the route draws itself. "Điện Biên Phủ" label still clipped at the left edge ("ện Biên Phủ"), NICE |
| 11 | roadWiden | **fixed** | Two men roll a felled log off the new shelf, stumps and the old edge visible |
| 12 | trackTopDown | **fixed** | Narrow path under a closed canopy (median luma 68, readable) |
| 13 | may7Rise | **fixed** | Wind-drawn smoke streaks and small fires; the streaks fade correctly into the map. The valley floor shows a square plot quilt (A32), NICE |
| 14 | gunSide | **partly fixed** | Dust is about 30 %; a crewman works at the ammo box. His face is NOT visible (head bowed under the helmet), as the fix note claimed it would be. NICE |
| 15 | crewFace eyes | **not fixed** | At 5.9 s the eyes still render as blank grey sockets (full-res still). FIX (high): this is the first face of the video |
| 16 | himLamNight | **regressed** (see N1) | Slope ground still flat cream; median luma 58.8 < 60. The new cut to the strongpoint creates a BLOCKER |
| 17 | airstripSap | **partly fixed** | Rain is clear of the lens. The trench is still a smooth straight canal with a mirror floor; the man in it only stands. FIX |
| 18 | flak / trenchChutes exposure | **fixed** | Skies darker, flak puffs dark grey soft. The white muzzle-smoke cloud from the AA gun drifts up into the chute line at 8.9 s (reads close to the parachutes), NICE |
| 19 | relief seams | **fixed** | No patch edge on indochinaNW (49 s) or mapLaos (73 s) |
| 20 | ringRed legend | **fixed** | VIỆT MINH / FRENCH UNION FORCES / Siege trenches |
| 21 | siege maps: VM area, French-only pin names | not addressed | FIX (unchanged) |
| 22 | combat sound | **fixed** | See §0 |
| 23 | vmColumn clones / body suits | not addressed | FIX (unchanged) |
| 24–30 | NICE rows | not addressed | "no open-licence photo" sub-line on Navarre still shown (#26); clipped DBP labels (#27); others unchanged |

## 2. Lượt mới (new findings)

| # | Time (s) | Shot | Rule | What is wrong | Severity |
|---|---|---|---|---|---|
| N1 | 136.3–137.7 | p1-himLamNight (new strongpoint cut) | Channel safety ("nobody is hit"), CLAUDE "Combat scenes … nobody is hit", R5 | From 136.5 a shell burst with flame, sparks and smoke goes off **on the second French rifleman at the parapet** and keeps him engulfed until the cut. It reads as a defender being hit. The debris are hard faceted polyhedra (dodecahedra), not soft sprites. A white "brick" tracer (A17) crosses at 136.3. | **BLOCKER** |
| N2 | 136.3–137.7 | p1-himLamNight | R16, error #33 | The front defender's rifle and muzzle flash point up into the sky over the lens, not down the slope at the attackers (the line is "the strongpoint was taken"). The sandbags read as woven cheese wheels. | FIX |
| N3 | 134.5–137.7 | p1-himLamNight | R3 / A2 | Median luma 58.8 (min 40), below the ≥ 60 gate and the 75–90 night target. The cream slope plus a very dark sky gives high contrast but a dim frame. | FIX |
| N4 | 162.3–169.8 | a1Far → a1Column | continuity | a1Far is dusk-blue with a dark, unlit hill. The cut to a1Column jumps to a bright sandy ground lit from the front, with a flare reappearing. The two shots of the same moment do not match. | FIX |
| N5 | 187.1–191.7 | p1-bunkerMay7 | R18 | Nothing moves except haze; this is the "place only sits there" case for 4.6 s. | FIX (with r1 #9) |

Rechecked and still passing: no NORTH/SOUTH VIETNAM labels; East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) on july54 and East Sea on mapSaigon; 3D labels at each block start; map footers; no text crossing a cut; Vietnamese spelling on screen; documents ≤ 6 s; porters' and PSP carriers' hands; period dress.

## 3. BLOCKER còn lại
1. **N1**, himLamNight strongpoint cut at 136.5–137.7: a burst on a firing defender reads as a man being hit; faceted debris. Move the burst well clear of the men (≥ 15 m, behind the parapet line or off frame), use soft dust sprites, soften the tracer.

## 4. FIX tiếp (theo thứ tự)
1. crewFace eyes (r1 #15, not fixed).
2. A1 sequence: drop the black sphere spray, dark night ground lit only ~1 s by the flash, match the light of a1Far and a1Column (r1 #4, N4).
3. himLamNight: defender aiming down the slope, night exposure to 75–90 (N2, N3).
4. bunkerMay7: a picture tied to the Paris line, or at least real sandbag texture and one movement (r1 #9, N5).
5. airstripSap trench walls and an action for the man in the trench (r1 #17).
6. Siege maps: VM area overlay and Vietnamese names on the pins (r1 #21); vmColumn clones (r1 #23).
7. Geneva raster switch blur frames (r1 #2).

---

## Round 3 (render `b03p1-standard-r3-final.mp4`, 4/12/2026)

Scope: only the shots changed since r2, plus a 1 fps whole-video diff against r2 to catch regressions.
Method: consecutive-frame runs (himLamNight 134.5–139.3 every 3rd frame, A1 162.3–174.8 every 5th frame), full-res stills, median luma on a 64×36 grey proxy.

| r2 row | Shot | Status | Note |
|---|---|---|---|
| N1 BLOCKER | himLamNight strongpoint 136.3–137.7 | **fixed** | The burst is now behind the parapet, clear of every defender; soft smoke and a few faint sparks; no faceted debris, no tracer bricks |
| N2 | himLamNight aim | **fixed** | All three defenders hold their rifles level over the parapet toward the slope; muzzle flashes point forward, not at the sky |
| N3 | himLamNight luma | **fixed** | Median ~75, min 60 (night target 75–90). The slope is still sand-cream, NICE |
| r1 #4 / N4 | a1Far / a1Column | **fixed** | Flare back in a1Far and it lights the hill crest; column continuous, no bead spray; dark night ground lit only near the flash (a1Column median ~84). a1Far's lower quarter is still an empty flat band, NICE |
| r1 #9 / N5 | bunkerMay7 | **partly fixed** | Sandbags now read as real grey-brown bags (error #33 OK); light dust drifting. Still an empty French dugout under the Paris/Eisenhower line (A9): picture loosely tied to the line. FIX (low), not a blocker |
| r1 #17 | airstripSap | **fixed** | Muddy trench floor with puddles, two men working in it, one prying the PSP plate; rain clear of the lens |
| r1 #15 | crewFace | **fixed** | Eyes open and squinting, hands over the ears; reads well |
| r1 #14 | gunSide | **fixed** | The crewman stands by the ammo box, face visible, hands at the ears as the gun fires |
| r1 #26 | Navarre lower label 80–84 | **fixed** | The "no open-licence photo" sub-line is gone |
| r1 #27 | mapMay8 DBP label | **fixed** | "Điện Biên Phủ" fully inside the frame |

Whole-video scan (r3 vs r2, 1 fps, mean grey difference > 3): only 16, 135–137, 158–161, 166–169, 187–197 s change, i.e. the shots listed above. Also 155 s (eastAssault): the bursts are softer and still far from the men (shared effect change), not a regression. No luma dips in the per-frame scan; no new red, label or text issues seen.

**Remaining BLOCKERs: none.**
Open FIX items (not blocking): bunkerMay7 picture vs the Paris line; siege maps lack a shaded Việt Minh area and Vietnamese pin names (r1 #21); clone soldiers in vmColumn (r1 #23); Geneva raster-switch blur frames (r1 #2).

**Verdict: can go to the owner** (send the 720p preview), noting the open FIX items above.
