# QA b03 Part 2 "The table", render r2 (checker R14, 4/12/2026)

Video: `remotion/out/b03p2-final-r2.mp4` (commits 660af29 + 4f769be). Same method as r1 (`docs/qa-b03-p2-r1.md`): 1 still/s and 17 contact
sheets, full-res stills at the r1 problem points, frame runs in S34 (close) and S36, luma per second (720p). The rules were re-read, including the new
INBOX rows from Part 1 (19:55: relief seam, eyes shut, bursts near figures, props need a source). Upstream numbers not re-measured: pacing 94 %,
flash PASS, −13.9 LUFS.

## r1 findings: status
| r1 | status | evidence |
|---|---|---|
| B1 S37 Liuzhou land as sea, label cut | FIXED | span 22: relief covers southern China, "CHINA", Liuzhou well inside, legend, East Sea + Hoàng Sa (Vietnam) shown; no inset rectangle or seam |
| B2 S39b no Hoàng Sa / East Sea, 18°N cut | FIXED | Hoàng Sa dots + label, East Sea, 18°N and 13°N fully in frame, legend with the 16th marked "per Asselin" |
| B3 Route 19 below bar | PARTLY | see "Route 19" below |
| B4 S34 unarmed push-up soldiers | PARTLY | close-up now an MG team aiming at the road (prone, elbows down, eyes open). Far angle (≈217 s): 4 men prone but empty-handed, hands raised before their faces as if holding rifles that aren't there; the one rifle points at the sky |
| B5 S09b date on 2 May photo | FIXED | strip removed |
| B6 S47 New York date on Geneva photo | FIXED | now over a generic 3D room |
| F1 S08 / S21b plates | FIXED | S08 on 3D room; S21b on blurred Paris map, no statue |
| F2 offer cards | PARTLY | DRV phrase now in at ~92 s, header no longer wraps; still ~38 s of the same 3 cards (S15+S17), State of Vietnam card blank ~103–108 s while it is being described |
| F3 China section | PARTLY | each of the 6 shots now has a different room plate; still one card design used 7 times for 60 s |
| F4 repeated aerial | FIXED | S23 is now the Bellevue lakeside photo (Geneva, Sept 1954, uncaptioned: same place and year, so a caption is optional) |
| F5 name tags on empty aerials | NOT CHANGED (coordinator's choice) | still reads as "this is him"; owner to judge |
| F6 S30 Tuy Hòa | FIXED | label boxed and legible, line clear |
| F7 legends / edge labels | MOSTLY | legends on S18, S31, S39b, S37. S18 "East Sea" still touches the right edge (< 140 px) |
| F8 dark shots | FIXED | S02 78–79, S14 84–87, S21 88, S24 107–111, S38 104–106 |
| F9 card ratio | MEASURED, below | — |
| NITs N1–N5 | open | unchanged (gold on cream S06, small calendar digits, S16 framing, S05 caption, S33 detail) |

## Route 19 (S32–S36), against the owner's bar "detailed, beautiful, smooth"
Better than r1: continuous dust trails and a rising smoke column (R5 mostly fixed), shaded rolling ground, closer Turn camera (S35 vehicles now
~6–8 % of frame), a towed gun visible behind a truck in S35, a real MG team in the S34 close-up.
Still clearly below Yarnhub/MadeUnseen level:
- **S32 (208–213 s)**: still a near-empty green plain with scattered bush blobs; the column is a row of specks (< 2 % width). It reads as a game prototype, not a Highlands valley.
- **S34 far (216–219 s)**: soldiers hold nothing (see B4). R1/R16 still fail in this shot.
- **S34 close**: the MG is a flat black box-and-tube with no detail; the gunner is frozen for ~2.5 s (no recoil, no breathing).
- **S36 (225.6–228.9 s)**: lollipop tree clumps on bare hills, a flat painted ridge behind; vehicles ~1 % width; shooters never visible (the tracers come from off-frame). Smoke column reads as a smooth cylinder.
- No hero vehicle shot (INBOX A6). Half-tracks are not readable at these distances.
Honest verdict: acceptable as a 20-second "schematic" interlude in a negotiation episode only if the owner is told; not at the battle-series bar.

## New in r2
- Nothing new broken found: no text overlap at cuts, no new red conflicts (one red item per frame), no flags, no casualties, no faces with closed eyes,
  no bursts near people (S36 has no visible people), China wording unchanged and neutral.

## Card ratio (F9) for this render (shot-list times, checked against the stills)
- Shots where a card, diagram or document is the main subject: **≈ 177 s of 328 s (54 %)**.
  - Cards covering more than about half the frame (S02, S06, S13, S15, S17, S27, S41, S43, S45): **≈ 96 s (29 %)**.
  - Smaller boxes or text over a 3D room, photo or map plate (S08, S21b, S22, S24, S38, S40, S42, S44, S46, S47, S49): **≈ 82 s (25 %)**.
- Maps without a card: ≈ 35 s (11 %). Photos and 3D with at most a caption or tag: ≈ 116 s (35 %).

## R1–R18 (changes from r1 in bold)
R1 FAIL (S34 far, empty hands) · R2 PARTIAL · **R3 PASS except R19 specks (S32, S36)** · R4 PASS · **R5 PASS-ish (continuous; S36 column smooth)** ·
R6 PASS · R7 FAIL (R19 terrain) · R8 PARTIAL · R9 PARTIAL · R10 PARTIAL (S17, China) · R11 PASS · R12 NOT CHECKED · R13 PASS ·
R15 **PARTIAL** (China plates now differ; one card design ×7) · R16 FAIL (S34 far; S36 shooters unseen) · R17 N/A · R18 PARTIAL (S32)

## INBOX
Sea labels **PASS** (S18 East Sea edge NIT) · labels ≥ 140 px **mostly PASS** (S18) · date/place cards on other-date photos **PASS** ·
statue/figure under a name **PASS** · relief rectangle/seam **PASS** (S37) · prone push-ups **PASS in close, FAIL far (empty hands)** ·
eyes shut PASS · bursts near people PASS · map frame 0 PASS · props need a source: MG type generic (U-R19-10 "súng máy"), OK.

## Verdict
No 2D blockers left. One remaining blocker-class item: **S34 far angle, soldiers aiming with empty hands** (R1/R16, a quick fix: give them rifles
or cut to the close-up earlier). With that fixed, it can go to the owner **with the known weaknesses listed**: Route 19 below the battle-series bar
(S32 empty plain, S36 lollipop trees and tiny vehicles, crude MG, no hero vehicle), 54 % of running time card-led (29 % large cards),
S17 and the China section feel long, F5 name tags on empty aerials, S18 East Sea at the edge.
