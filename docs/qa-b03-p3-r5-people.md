# QA b03 Part 3 r5: people scenes (checker, 4/12/2026)

Render: `remotion/out/b03p3/b03p3-standard-r5.mp4` (1080p30). Frames: `/private/tmp/claude-501/s/381599999453/scratchpad/qa5/`
(sheets every 0.5 s, 12-frame runs, crops). Read before checking: CLAUDE.md R1–R18, SKILL error log, U-P3-1…22, build note.

**Verdict: FIX FIRST** (2 blockers, 6 fixes). No pops or flicker in any 12-frame run. No feet sliding seen. Nobody walks backwards.
No red apart from the tiny PAVN badge. Labels are present on every shot checked.

## BLOCKER
- **B1 · 184.3–184.6 · threeWash (BankLife v1), right-hand hoer.** At the top of the swing the hoe is seen edge-on: a vertical handle
  with a horizontal blade, so for about 3–4 frames per swing it reads as a **cross held up**. Religious symbols are excluded (U-P3-4),
  and this is the 1954–55 migration context, so the risk is high. **Fix:** turn the hoer about 30–45° so the blade is seen from the side,
  or keep the raise below head height. Check a 12-frame run at the top of the swing.
- **B2 · 128.35–132.2 · dongQuote.** The only close figure (right of the lamp, half-turned, in sharp focus) sits under
  *"often think of the people in the South" / Phạm Văn Đồng, letter*. This reads as a picture of Phạm Văn Đồng (real-people rule).
  The same figure also shows the neck/collar artefact (F1). **Fix:** remove the near delegate from this shot, or push all
  delegates into the far, defocused rows so that no single figure is paired with the named quote.

## FIX
- **F1 · all room shots with delegates (datedNight 3.5, dongQuote, mfaVn 225.85–231, usCard).** On every delegate a skin-coloured
  smear spreads from the neck over the jacket shoulders, and the white collar/shirt triangle has jagged, paper-shard edges. It is very
  visible in the mfaVn row and in close-ups. **Fix:** stop the neck skin bleeding through the jacket (collar mesh/offset, or neck
  material without soft blending) and clean up the shirt-front geometry. Re-check a close-up from each shot's own camera.
- **F2 · boardNorth 138.2 vs boardSouth 156.3 · balance.** Both scenes are 4.3 s long, but the framing is not equal. North is a far,
  side-on shot of about 16 fighters, each about 1.5 % of frame width (R3 asks for at least 4 %), with about 12 people seeing them off.
  South is a closer 3/4 shot of about 35 evacuees plus 2 sailors, with figures 2–3× larger. **Fix:** match subject scale and head
  count (for example, move North's camera in so the jetty file fills the same share of the frame, or trim South's crowd to a similar number).
- **F3 · boardNorth and boardSouth crowds · mannequin look.** The waiting crowds stand in one shared idle pose: wide-legged, arms held
  away from the body, all still. In South, the shirts bulge at the back and belly like padding (the `seatCurtain`/flare looks like a
  nappy from behind). **Fix:** vary the idle poses (weight shift, arms down or holding a load, small turns of the head), keep stance
  width at most hip width, and reduce the back flare.
- **F4 · 239.25–241.85 · saigonNever (BankLife v2), near pole carrier.** From directly behind, the carrying pole points up the frame
  and reads as **vertical**. The front basket shows between his legs, so the two baskets look stacked. A conical hat from the walker
  ahead hovers just above his bare head. The torso is the same tone as the arms, so he reads as shirtless and body-hugging. Both
  hands swing free. **Fix:** turn the camera to a 3/4 rear-side angle so the pole reads as horizontal; put his hat on or open up the
  spacing; separate the brown shirt from the skin tone; put one hand on the front of the pole (R1).
- **F5 · 106.45–111.9 · ic50.** A large, stiff, splayed mannequin hand comes in from the top edge above the blotter. **Fix:** curl the
  fingers or frame it out.
- **F6 · boarding hulls (minor).** North's ship ends in a flat vertical box at the bow, so it reads as a barge. South's LST bow is a
  flat box with one door panel swung open, not the clamshell doors of U-P3-1. **Fix if time allows:** a shaped bow on North; two
  visible open bow doors on South.

## Notes (no action needed)
- mfaVn: about 12 delegates in near-identical writing poses read as clones. Vary 3–4 of them.
- Median luma (480×270): North 106, South 107, neverHeld 109, saigonNever 110, finalSession 126, ic50 127, mfaVn 103, usCard 84,
  nine 75, threeWash 67 (dimmed under the card), datedNight 68 (night), dongQuote 73, france 71. All shots are readable;
  threeWash, dongQuote and france sit at the low end.
- Labels: "3D reconstruction · generic figures · not to scale" appears on boarding and bank shots (stays the whole 4.3–5 s, fine).
  "3D illustration · generic figures · not the real conference room" appears on all room shots. No text overlaps at dissolves.
  In dongQuote the room label is partly dimmed by the quote gradient but still legible.
- Sourcing: North kit matches U-P3-21 (tunic, leaf helmet, pack, no rifle). The see-off crowd wears plain dark clothes with no
  flags, banners or gestures (U-P3-9/10/18). South dress and loads match U-P3-1/2. Sailors have white caps and khaki, no badges. Bank
  villagers wear the porter look (U-P3-22). No ferry, banners, hull numbers or flags appear.
- R1: hoes are held with both hands in threeWash/neverHeld, the neverHeld carrier has his hand on the pole, and South bags are held
  by the neck. The only failure is F4.
