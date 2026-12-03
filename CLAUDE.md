# Channel conventions — read before doing anything
Talk to the channel owner in Vietnamese. Scripts are written in English. This file is in English on purpose (owner, 2 Dec 2026); keep new rules in English.

## What this channel is
- **Channel name: The Weaker Hand** (decided 30/11/2026). Channel created 30/11/2026 on the channel's own Gmail account (do not write the address in the public repo), handle **@WeakerHand** (@TheWeakerHand is already taken), youtube.com/@WeakerHand. Planned domain: theweakerhand.com.
  Tagline: *"How small nations negotiate with superpowers, and sometimes win."*
  Write the capitalisation exactly as "The Weaker Hand"; do not translate the channel name into Vietnamese in videos.
- YouTube history channel, **videos in English**, target audience: US, UK, Australia, Canada.
- Topic: Vietnamese and world history, told through negotiations.
- Overarching angle: "How a small nation out-negotiated superpowers".
- The channel owner speaks Vietnamese: talk to the owner in Vietnamese, write scripts in English.

## Content principles
1. **Balance.** Each episode presents the views of the parties involved (Việt Nam Dân chủ Cộng hòa (Democratic Republic of Vietnam),
   Chính phủ Cách mạng Lâm thời (Provisional Revolutionary Government), the US, Việt Nam Cộng hòa (Republic of Vietnam)). No propaganda tone.
2. **Every fact needs a source, at a level that depends on the type of sentence** (revised 30/11/2026). Record it in the episode's `sources.md`, with its level:
   - **Strict (C):** direct quotations; casualty figures or disputed numbers; sentences accusing or disparaging a party;
     stories about living people. Needs **2 independent sources**. Sole exception: a quotation taken from the speaker's own original document
     (FRUS memorandum, a statement they published themselves) may be used with 1 source if the source is stated in the narration or on screen.
     Casualty figures have **no** exception.
   - **Medium (V):** basic undisputed facts: dates, titles, who met whom, where. **1 reliable source** is enough
     (FRUS and government documents, nobelprize.org, Britannica, Universalis, mainstream press, scholarly books).
   - **Light (N):** general background every book covers (e.g. Nixon's visit to Beijing 1972, the battle of Điện Biên Phủ (Dien Bien Phu) 1954). No need
     to source each sentence; it only has to appear in the episode's "Tài liệu đọc thêm" (Further reading) section.
   - A level-C sentence with only 1 source (outside the exception above) **may still be narrated if the source is named** in the narration ("according to TIME magazine"),
     except casualty figures and accusations.
   - A sentence that does not meet its level is marked `[CHƯA KIỂM CHỨNG]` (unverified) and is left out of the recording.
3. **Never invent quotations.** Only use words with a clear origin. If it is a paraphrase, say clearly that it is a paraphrase.
4. **Prefer the original documents of the parties themselves.** Research from many sources, and for each main party
   in the episode, try to find at least one primary source **from that country or side itself**: minutes, cables, official documents, memoirs
   of participants, photos and archival film from their own archives (list of archives in `docs/archives.md`).
   Examples: Paris 1973 uses FRUS (US) together with memoirs and documents from the Vietnamese side; Bạch Đằng (Bach Dang) 1288 compares
   *Đại Việt sử ký toàn thư* (Complete Annals of Đại Việt) with *Nguyên sử* (History of Yuan, the Yuan side).
   - In `sources.md`, state for each source whether it is **primary or secondary** and **which side** it comes from.
   - When the parties tell it differently, present both and say clearly who says what. The discrepancies are often the best material in the episode.
   - Translations must name the translator; for our own translations, show "our translation" on screen.
   - Several news articles copying the same source count as **one** source.
   - Put scans of original documents on screen (pages of minutes, cables, chronicle pages) with a source caption. This is what gives
     the video depth and credibility. The licence of each document must be recorded in `assets.csv`.
5. **Each episode has its own structure.** Do not reuse one script template for every episode
   (YouTube demonetises templated content).

## Visual principles
- Channel style (decided 30/11/2026): **"Archive dossier"** ("Hồ sơ lưu trữ"), one shared palette, with the material changing by period.
  Shared palette, fonts and components live in `remotion/src/components/brand/`; sample frames in `remotion/src/style-tests/`.
  - **Modern era (from about 1900):** cream paper background, black-and-white archival photos (A); declassified file pages, redaction bars
    for closed-door negotiation passages (D), always labelled "reconstruction, not a real document" if it is not a real document.
  - **Medieval and ancient eras:** 2D cut-paper puppet characters in the style of Đông Hồ (Dong Ho) folk prints (thick ink lines, flat colour), always labelled
    "an illustration, not a likeness". Characters are drawn once, split into layers, animated in Remotion; do not redraw each scene with AI.
  - **Chapter cards, logo:** lacquer (black, gold border) (F). **Battle maps:** war-room style (B).
  - Colours: cream `#F2E8D5`, ink `#1E1B18`, red `#B3261E`, slate blue `#3E5C76`, lacquer gold `#C9A45C`.
    **Red is used for only ONE thing, the most important, in each frame.**
  - Fonts: Playfair Display (headings), Inter (captions), Special Elite (typewriter-style dates).
    Special Elite has no Vietnamese diacritics: names with diacritics are always set in Playfair or Inter.
- Real people (Lê Đức Thọ, Kissinger, Nguyễn Thị Bình...): only real archival photos or
  illustrations that are clearly illustrations. **Never create photorealistic AI images/video of real people.**
- AI scenes only for atmosphere (meeting rooms, streets, weather), never to re-enact events as if documentary footage.
- Every image used in a video must have a row in `assets.csv` (source + licence).
- **Editing approach (decided 30/11/2026, after comparing with channels that do this well, see `docs/style-review-2026-11-30.md`):**
  - Every shot is a **full-screen photo or film**, with dissolve transitions; never place a photo in a frame on a paper background
    slide-style. Components: `PhotoSequence` + `TextOverlay` (`remotion/src/components/`).
  - **Little text:** only show text for a person's name on first appearance (with pronunciation if it is a Vietnamese name), dates, numbers, quotations.
    Do not print a sentence the narration has just said. An important date or number: one big word in the centre of the screen.
  - **On-image photo captions only when needed:** the year or place of the photo differs from what is being told; an original document shown as evidence;
    to identify who is who. A repeated photo is captioned only the first time. All other photos are credited in the video description:
    run `tools/credits.py` (CC BY/BY-SA photos credit author and licence individually; public-domain photos are **not** listed in the description,
    only in `credits-full.md` for disputes).
  - **Concise video description (decided 1/12/2026, from episode 02):** opening line and chapters at the top; the sources section lists only the 2–3 main sources,
    the full list lives in the episode's `sources.md`. CC photo credits are always kept (required by the licence).
  - **Background music** sits about 18 dB under the narration, and only rises in long pauses (section transitions, chapter cards).
- **Editing rules from episode 02 (decided 1/12/2026, after 4 rounds of fixes and comparison with 8 competitor videos).** Apply them from the moment
  `shots.md` is drawn up, not after the owner sees a draft:
  - **Picture pace:** ≥ 85% of 10-second windows show a new picture, first minute ≥ 90%, no stretch holds one picture longer than 10–15 seconds
    (competitors measured 80–97%, first minute mostly 100%). Measure with `python3 tools/pacing_check.py out/<file>.mp4 --timeline ...`;
    `tools/episode.py build --render` measures automatically and blocks if it fails. If it fails, do **not** send the draft to the owner.
  - **Photos as background ≥ 90% of the running time.** No full-screen text cards or document pages slide-style. Chapter cards and comparison cards
    (e.g. SIDE COUNT) sit semi-transparent over a photo. Real document pages (scans, retyped FRUS) at most 4 times per episode, ≤ 6 seconds each.
    Maps only where location is needed.
  - **Little, small text on photos:** a quotation shows only its key phrase (≤ 8 words) in the lower third with a small source line; the narration
    says the full sentence. At most about 6 fully printed quotations per episode. Darken a photo by at most about 25%, only with a gradient where the text sits.
  - **Never print the channel's own interpretation in large text** (e.g. "steered from Hanoi"): on-screen text is only sourced words, names, dates, numbers.
  - **No overlapping text at transitions:** a text layer appears after the two photos have finished dissolving and leaves before the scene ends.
  - **Never put a place or date label on a photo taken at another place or time** (e.g. "JAKARTA 1965" on a photo of Amsterdam 1967), even with
    a small caption: if there is no correct photo, use a map.
  - **Prefer wartime and civilian-life photos** (markets, streets, farmers, children, evacuees, shelters) from both North and South over photos of
    politicians. No corpses, no severe injuries; photos of children or people in hardship only when they keep their dignity.
  - **Only material that already has an open licence** (public domain, CC0, CC BY/BY-SA, open government licence): the owner does not buy images
    and does not ask for permission (decided 1/12/2026). News-agency photos are excluded even when Commons tags them PD.
  - **Downloading from Wikimedia Commons is slow:** wait about 10 seconds per image; on a 429 error wait 60 seconds and retry.
  - **Pan/zoom by each scene's length:** new episodes pass `frames` into `SegmentTiming`, see `useSceneFrames()` in
    `remotion/src/components/scene/SpokenTiming.tsx`. End-of-section cards that need a pause: write `episodes/<episode>/pauses.json`.

## 3D battle series (decided 1/12/2026, drawn from the Điện Biên Phủ prototype; details in `docs/battle-3d-style.md`)
The full workflow is in the skill `.claude/skills/battle-3d/SKILL.md`. **Every change to how scenes are built must be recorded in that skill immediately** (and here if it is a general rule).
The owner wants visuals that are **detailed, beautiful, with smooth motion**; "simple low-poly" is not good enough. Engine: `remotion/src/components/battle3d/`.
- **People:** generic figures only (CC0 Quaternius mannequins in `troops.tsx`), **with basic faces** (eyes, eyebrows, nose,
  mouth, ears, hair), not resembling any real person. Real people appear only in archival photos. Bodies are coloured per bone and covered with continuous sleeves
  and trouser legs to hide the mannequin joints; no visible skin gaps.
- **Uniforms, weapons and vehicles must be correct for each side and period**, with a source in `sources.md` (uniforms section) before drawing.
  Details without a source are not drawn. E.g. 1954: French paratroopers in lizard-pattern camouflage, M1 helmet or bush hat; bộ đội (Viet Minh soldiers) in long-sleeved cloth tunics,
  leaf-covered helmets with a plain yellow-star-on-red cap badge (no rice-ear wreath before 1958), rubber sandals; dân công (civilian porters) in brown shirts and conical hats; black-framed cargo bicycles.
- **Actions must match what people actually did:** hauling artillery means a rope over the shoulder, leaning forward, hands gripping the rope in front of the chest
  (not pushing with the hands); pushing a cargo bicycle is pushing; firing is holding the rifle and aiming. Without a ready-made clip, build the pose with `pose` in `troops.tsx`
  (`aimBone`, `armsTo`); do not use a clip of the wrong action just to fill the slot.
- **Motion must be real, no sliding:** walk-clip cadence matches movement speed (no foot sliding); wheels turn according to
  distance travelled; vehicles tilt with the slope; people and what they carry move together as one rigid group (no separately computed positions). Check walking direction with
  **two stills a few dozen frames apart**: people must step towards the way they face, never walk backwards. Hands must touch the right grip point
  (handlebar, rope, rifle stock) using IK (`ikArm`), never wrapping the arm behind the back.
- **Combat scenes** (rifle fire, tracers, shell bursts, falling bombs, dive-bombing aircraft) use `fx.tsx`: fire, smoke, earth and debris; nobody is hit,
  no injuries. Check that burst points and flight paths are **inside the frame** and that bunkers and targets are not hidden by a ridge.
- **Effects:** smoke, dust and fire use soft sprite particles (`sprites.tsx`), never many-faced spheres. Fire, flashes and tracers must
  be bright above threshold so bloom makes them glow. Large explosions in key shots use a Blender layer (Mantaflow, `tools/blender/`) composited with
  `Plate`. Every render with explosion flashes must pass `python3 tools/flash_check.py <video>` (flash safety) before sending.
- **Terrain:** use real DEM (Copernicus, SRTM); never invent terrain for a real battle.
- **Downloaded resources** (models, textures, HDRI, animations, map data): CC0, public domain, CC BY only; no logging in,
  no account creation; one row per file in `assets.csv`; stored in `remotion/public/battle3d/` (outside git).
- **Narration:** short script in the episode's `script.md`, every sentence with a source code; **the owner approves before recording** (it costs credits).
  **Narration is almost continuous** (owner, 2/12/2026): every scene has explanation or storytelling; never more than ~4 s of only picture
  and sound effects, except deliberate pauses ≤ 3 s around a big explosion or a chapter card. Write the script from the shot list, and measure each
  sentence's length against its scene's length before recording.
  **Narration never stops (owner, 2/12/2026):** when the voice is not telling history, it describes what the picture shows: what is
  happening in the 3D scene, who is where, what comes next. **Every moving map is narrated with directions** (e.g. "the bombers come in
  from the northwest, over the Tam Đảo ridge, turn left over the city and leave to the southwest"): name the direction, the landmarks
  passed and the turn, so the map adds detail instead of running silent. Directions on maps must come from a source (route maps, after-action
  accounts) or be labelled approximate.
- **Episode length and production (owner, 2/12/2026):** 3D episodes run **18–20 minutes**, built and reviewed as **3–4 parts of ~5 minutes**
  each (own composition, render and review), fixed part by part, then joined into one video.
  Export loudness normalised to −14 LUFS (`ffmpeg loudnorm`). Sound effects are self-synthesised (`tools/battle_sfx.py`).
- **Check stills before rendering, at the start, middle and end of every scene, plus one close-up of a figure** (composition `TroopLineup`). Bugs already met,
  to check every time:
  - camera below ground: set camera height = terrain height at the camera position + the desired clearance;
  - trees, bushes, grass right against the lens: remove vegetation from the area the camera passes through (both start and end points);
  - interpolated colour exceeding 1 produces strange colours: always clamp the `lerp` factor to [0, 1];
  - a poor noise hash creates horizontal bands: use a hash that mixes both axes (`tex.ts`);
  - functions passed to geometry builders (`modElev`, `cleared`...) must be wrapped in `useMemo`/`useCallback`, otherwise the mesh is rebuilt every frame;
  - mist and smoke too thick, covering the whole frame: mist layer ≤ 0.15; check the frame right after artillery fires;
  - AO at multi-kilometre distances causes dark noise: turn AO off (`ao: 0`) for shots seen from very high up;
  - the fill plane under the DEM (to fill the frame edges) must sit **below** the valley floor;
  - viewing a single scene (`only`) has a black fade-in over the first few frames; do not mistake it for a bug;
  - stills do not catch errors that accumulate across frames (a figure somersaulting while seated at 0:55 in the 2/12/2026 version): every scene with people must also be viewed as
    **a run of consecutive frames** (render a segment, view a grid every 10 frames) before rendering the whole video.
- Always show the label "3D reconstruction · generic figures · not to scale" for the **first 3–4 seconds of each 3D scene**, then fade it out (owner's choice, 2/12/2026),
  and "Schematic map · positions approximate" on maps (for the whole scene). Every map has a side legend in the top-left corner.
- **Maps use the shared war-room map** (owner 3/12/2026: flat navy + one river + a dot "too basic"): `remotion/src/components/battle3d/map/warRoomMap.tsx`
  (`WarRoomMap`: shaded relief from real DEM, sea depth tone, coast, modern borders labelled, rivers, Hồ Tây, railways, roads, airfields, towns,
  grain, vignette, slow push, optional tilt). No new hand-drawn navy maps; see SKILL "Shared war-room map". Lab: composition `MapLab`.
- **Sea and archipelago names on every map (owner, 3/12/2026; same rule in "Channel safety"):** "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)"; never "South China Sea". The shared `warRoomMap.tsx` already does this; check map stills for the labels before sending a draft.
- Render at both `high` and `standard` levels, record time and file size in `docs/battle-3d-style.md`; send the owner a 720p preview.

### Mistakes that came back (owner, 2/12/2026: "many earlier errors were repeated") — check EVERY one before sending anything
These were already known (rules above, SKILL error log) and still reappeared in the b02 air demo. Treat each as a hard gate.
| # | Repeated mistake | Where it came back | Rule it broke | Gate before sending |
|---|---|---|---|---|
| R1 | Hands not on the object (hovering, grabbing air) | b02 radar crew on the handwheels | SKILL error #9, "Hands must touch the right grip point" | IK `reach` to an anchor ON the object; close-up still from the scene's own camera |
| R2 | Wrong period/side dress reused from another episode | 1954 field kit (sleeveless, webbing, barefoot) on 1972 radar crew | "Uniforms … correct for each side and period" | dress per episode/period written in sources before drawing; never reuse another episode's look by default |
| R3 | Frames too dark, subject a few pixels | 12/29 shots unreadable; median luma 35/255 vs competitors 94–128 | owner's "detailed, beautiful" bar | every shot readable in 1 s; subject ≥ 4% of frame width; measure median luma (aim ~75–90 for night) |
| R4 | More than one red thing in a frame | MiG close-up: insignia + red number + orange flame | "Red only for ONE thing per frame" | desaturate markings; check each close-up still for red |
| R5 | Smoke/trails as separate blobs or beads | burning B-52 smoke as a string of dots; flak as black dirt puffs | "never many-faced spheres", soft sprites | continuous emission (sub-frame), soft growing particles; 12-frame sequence check |
| R6 | Light/trails drawn as hard lines | contrails and searchlights looked like laser beams | — | soft, widening, fading volumes; compare against a reference photo |
| R7 | Empty or flat ground, permanently lit | SAM launch on a bare orange plane | "Terrain: real", detailed bar | real landscape (paddies, dikes, villages, trees); flashes light the ground only briefly |
| R8 | Checking stills only | builders signed off from stills; flicker, popping, slow-feeling motion found later | "view a run of consecutive frames" | every moving shot: a 12-frame sequence + a low-res full-shot preview before the final render |
| R9 | Drawing things with no source | B-52 nav lights on, searchlights, flare colours | "Details without a source are not drawn" | unsourced props default OFF until sourced |
| R10 | Shots that look alike / feel slow | ~15 near-identical cloud shots; fighters flying straight; owner: "feels slow" | pacing rule (≥ 85% new picture per 10 s), SKILL "Air war scenes" | vary angle and lighting each cut; combat cuts 2–4 s; manoeuvres, vortices, speed cues |
| R11 | Missing labels | compressed-altitude shots without "not to scale" | label rule above | label every shot that compresses scale or time |
| R12 | Sound mix upside down | background drone louder than the key event | 4-layer sound in SKILL | beds ≥ 8 dB under accents; measure per shot with ffmpeg |
| R13 | Briefing agents without the history | builder/director briefs did not force reading the error log | "record lessons in the skill" | every brief to a 3D builder/director names: this table, SKILL error log, SKILL "Air war scenes"; the agent confirms each gate in its report |
| R14 | Sending to the owner before an internal check | v1 demo went out before QA | owner's rule: internal QA + competitor comparison first | checker agent reviews every render against this table and competitors BEFORE the owner sees it |
| R15 | Same shot or same angle reused; cutaways that repeat earlier pictures | Part 2: radar scope, launcher getting ready, B-52 shots reused many times from the same angle (owner, 2/12/2026) | owner: "nothing fresh" | keep a shot log per part: no clip reused; a recurring subject (scope, launcher, cell) must come back with a NEW angle, lens, lighting or moment; cutaways added for pacing must be new pictures |
| R16 | Combat that does not read as combat | fighters flying side by side like wingmen; tail gunner firing at nothing (Part 2, 4:00–4:10) | "Actions must match what people actually did" | adversarial geometry: attacker behind/closing on the target, defender turning into the threat, head-on passes; any gun or missile fire shows what it is fired at (target in frame or in the reverse shot); disputed hits still not shown |
| R17 | Bombing shown only from above | bomb string falls, then cloud flashes (Part 2, 4:36) | owner: cut to the ground | after bombs fall, cut to the ground target (airfield, rail yard) at night: the bomb string walking across it, fires, dust; no people, no bodies |
| R18 | Shots where aircraft "just fly" and ground shots where nothing happens | many b02 air shots were a plane crossing the sky; city/ground shots empty (owner, 3/12/2026: "không hay lắm") | "Actions must match what people actually did" | every shot shows a sourced ACTION or detail tied to its narration line (crew at work, bomb doors, chaff, refuelling, jamming, SAM reload, AA crews firing, shelters, rescue without bodies, repairs at dawn); a pure "plane crossing" shot only as a ≤ 2 s bridge |

## Channel safety (monetisation, copyright, reports)
War-history channels are prone to limited ads, copyright claims and mass reporting. Every episode must comply:
- **No mass-produced content.** Do not use "automatic video maker" tools; each episode has its own structure and an angle directed by the owner.
  YouTube demonetises **the whole channel** when it judges content to be unoriginal.
- **Copyright:** only use material that already has a row in `assets.csv` with a clear licence. Prefer public-domain material
  (NARA, FRUS, CIA Reading Room). Newsreels and news-agency photos (AP, Getty, British Pathé, TTXVN (Vietnam News Agency)...) are copyrighted by default.
  Background music only from the YouTube Audio Library or sources with a stated licence. 3 copyright strikes means losing the channel.
- **Violent imagery:** no corpses or injuries on thumbnails or in the first 30 seconds. If truly necessary, blur it,
  with educational narration.
- **Symbols and propaganda material** (flags, slogans, posters, propaganda films of any side) always come with narration
  and a context caption, never shown bare.
- **AI label:** turn on the "altered or synthetic content" label at upload if the video has realistic-looking AI scenes.
- **Sea and archipelago names on every map, card, description and subtitle (owner, 3/12/2026, all episodes):** write **"East Sea"** (Biển Đông),
  **never** "South China Sea"; draw and label **"Hoàng Sa (Vietnam)"** and **"Trường Sa (Vietnam)"**. This is the owner's decision and overrides,
  for these names and these two archipelagos only, the line below about not presenting disputed territorial claims as one side's fact.
  The shared map component `warRoomMap.tsx` already does this; check these labels before sending a draft.
- **Sensitive topics** (the 1979 border war, Biển Đông (East Sea), Việt Nam Cộng hòa, relations with Russia after 2022): prone to reports and comment attacks
  from several sides. Only do them once the channel is established, with careful review by fact-checker and balance-reviewer, and never present
  disputed territorial claims as one side's fact.
- **Keep evidence:** keep the final export, `script.md`, `sources.md`, `assets.csv` of every video for appeals against claims.
- **Comments:** turn on comment filtering and a blocked-keyword list before publishing the first video.
- YouTube policies change often: re-read the monetisation policies and community guidelines before applying to YPP
  and every few months.

## Technical principles
- Do not commit heavy files (video, audio, original images) — see `.gitignore`.
- Never write an API key into any file in the repo. Keys live in `.env`.
- Shared Remotion components go in `remotion/src/components/`; each episode has its own composition.

## Narration voice (decided 30/11/2026)
- **ElevenLabs, voice "Daniel Santorro"**, Voice ID `IaLlv9y79vTKyEF4AyAV` (https://elevenlabs.io/voices/IaLlv9y79vTKyEF4AyAV).
  Deep British-English male voice, Narrative Story category, few users (about 368 when chosen). Used for every episode.
- The ElevenLabs plan must be paid (Starter or above) for commercial rights. Files made on the free plan must **not** be used in videos.
- Starting settings: the highest-quality model on the plan (do not use Flash for real recordings), Stability about 50–60%,
  low Style (0–15%). Goal: calm, even documentary pacing; not dramatic, no trailer voice.
  Lock the exact settings after the first real recording and record them here.
- Vietnamese proper names: add them to the ElevenLabs pronunciation dictionary, or respell them phonetically in the text sent for narration
  (e.g. "Le Duc Tho" / "Lay Dook Taw"), see `episodes/01-le-duc-tho-nobel/voice-test.md`.
- Risk: community-library voices can be removed by their owner or have their terms changed. Keep each episode's recordings; if the voice
  is removed, pick the closest replacement and record from which episode the voice changed.
- Do not clone the voice of any other real person.

## Script voice (English)
- Short sentences, written to be read aloud. Open with a question or a paradox within the first 15 seconds.
- Explain Vietnamese proper names at their first appearance, with approximate pronunciation if needed.
- Avoid evaluative words ("heroic", "evil"); let the facts speak.
