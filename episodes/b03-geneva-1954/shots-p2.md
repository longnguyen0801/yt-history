# b03 · Part 2 "The table" · shot list (plan v1, 4/12/2026)

Narration: `remotion/public/episodes/b03-geneva-1954/narration-24-56.mp3`, timeline `timeline-24-56.json` (segments n24–n56, 0–328.2 s, 30 fps).
Recorded and approved: no spoken line changes. Times below are seconds from the start of Part 2. Cut times are taken from the segment
start/end, and cue words inside a segment are estimated from `char_start`. The builder must snap every cut to the real `char_start` of
the cue word given in the row.

Rules this plan is built against: CLAUDE.md (Visual principles, Editing rules from episode 02, 3D battle series, R1–R18, Channel safety),
SKILL battle-3d (error log, Every shot has an action, Shared war-room map, Lessons from Parts 1/3/4), INBOX `rules-sync-b03.md` rows 1–4.

Conventions:
- **Tone** is the expected look of the frame at that moment: **dark** = median luma about 45–80 (lacquer card, night/low-light 3D, navy map),
  **mid** = 90–135 (photos, war-room map land, daylight 3D), **cream** = 170 or more (cream card or page filling most of the frame).
  Before the build, render one still per card at its sample second and read the real tone (SKILL lesson 3/12 01:40, Part 4).
- **Plate** = the photo or 3D background behind a card. Blur it 12–16 px and darken it by at most 25%, with a gradient only where the text sits.
  A plate is never captioned as the event (CLAUDE.md "never put a place/date label on a photo taken at another place or time").
- Text always enters **after** the dissolve has finished (12 frames) and leaves at least 8 frames before the cut.
- Name cards use Inter/Playfair (diacritics). Dates and degree ticks use Special Elite, ASCII only.
- Red: only the item named in the "Red" column. Everything else is cream, gold, slate or ink.
- Pronunciations are the respellings the recorded voice actually used (`speech` field of the timeline).

## 1. Shot table

| id | n | start–end (s) | dur | picture (component) | on-screen text (exact) | source codes | tone @ sample | red | R-gate notes |
|---|---|---|---|---|---|---|---|---|---|
| S01 | 24 | 0.00–2.80 | 2.80 | photo **I2** Palais des Nations, low aerial, slow push 1.00→1.06 (`PhotoSequence`) | caption (small, bottom left): "Palais des Nations, Geneva · 2 May 1954" | N4 · I2 | — | none | The caption is needed because the photo is dated 2 May and the talks opened on 8 May. Do not say "the day the talks opened". |
| S02 | 25–26 | 2.80–11.60 | 8.80 | **NineSeatDiagram D1** (NEW): top-down, dark ink sheet at 70% over plate **I3** (blurred). Nine identical slate seats in the Final Declaration order (N4), six of them still outlines. Seats light up in narration order: DRV at 2.9, FRANCE at 7.9, STATE OF VIETNAM at 9.2. Slow push toward the lit seats. | seat labels: "DEMOCRATIC REPUBLIC OF VIETNAM" · name tag at 3.3–7.4: "Phạm Văn Đồng (Fam Van Dong)" · "FRANCE" · "STATE OF VIETNAM" + sub at 10.0–11.2: "Bảo Đại (Bow Dye)'s government" · footer: "Diagram · not the real seating plan" | N4 N5 N11 | 5 s: **dark** | none | First appearance of Phạm Văn Đồng and Bảo Đại: name with pronunciation, once. No flags, no colours by side. |
| S03 | 26 | 11.60–17.60 | 6.00 | photo **NEW ETH 016175** (Geneva city and lake, 2 May 1954), slow lateral pan | none (the series was captioned in S01) | — | 15 s: **mid** | none | Place-only image, no event label. |
| S04 | 27 | 17.60–20.70 | 3.10 | photo **I5** Zhou Enlai, Stalinallee, medium crop (blur-fill edges: the source is about 800 px) | "Zhou Enlai · Berlin, 24 July 1954" | N5 · I5 | — | none | Cut on "China" (18.1). Caption required (place and date differ). Do not copy the GDR caption wording. |
| S05 | 27 | 20.70–24.40 | 3.70 | photo **I4** Molotov arriving, Berlin | "V. M. Molotov · Berlin, January 1954" | N2 N5 · I4 | — | none | Cut on "Soviet Union" (21.1). Out before "Eden" (25.3). |
| S06 | 27 | 24.40–30.10 | 5.70 | **NineSeatDiagram D2** (second use): 3/4 tilted perspective, cream sheet at 85% over plate **NEW ETH 016171** (blurred). The remaining seats light up together at 24.8. At 25.9 ("took turns in the chair") a gold ring joins SOVIET UNION and BRITAIN. UNITED STATES lights last, at 28.0. | all nine seat labels · at 26.0–29.8: "CO-CHAIRS, IN TURN" · small names under two seats: "Molotov", "Eden" | N2 N4 N5 | 25 s: **cream** | none | Differs from D1 in angle (tilt) and lighting (cream). Eden has no open-licence photo, so he gets a name only (balance with Molotov: name and photo). |
| S07 | 28 | 30.10–34.30 | 4.20 | photo **NEW ETH 016178** (Geneva, 2 May 1954), different district from S03, push in | name card at 32.4–33.9: "John Foster Dulles · U.S. Secretary of State" | N5 N6 | — | none | No face (no traced open-licence photo). |
| S08 | 28 | 34.30–40.40 | 6.10 | **DateCard** (lacquer, 75%) over plate **NEW ETH 016179** (blurred) | at 34.8: "3 MAY" (large, typewriter) · at 36.7: "8 MAY · INDOCHINA TALKS OPEN" | N1 N2 N6 | 35 s: **dark** | none | Only dates and a sourced fact label. No interpretation ("kept his distance" is never printed, N6). |
| S09a | 29 | 40.40–45.60 | 5.20 | photo **NEW ETH 016193** (Jardin botanique and the UN buildings, glass plate) | name card at 42.3–45.2: "Walter Bedell Smith · Under Secretary of State" | N5 N6 | 45 s: **mid** | none | No face (I11 is a 1950 group photo: not used, see open question 6). |
| S09b | 29 | 45.60–50.10 | 4.50 | photo **NEW ETH 016189** (Gare de Cornavin and the UN, 2 May 1954) | strip at 46.0–49.7: "20 JUNE – 17 JULY" (typewriter) | N6 | — | none | Dates only. The ambassador's name is not printed (not spoken; see open question 5). |
| S10 | 30 | 50.10–56.70 | 6.60 | **3D GenevaRoom A** (NEW set): wide, low eye level, long U-shaped table, empty chairs, blank or illegible nameplates, carafes, papers; afternoon light through tall windows; slow dolly | at 50.5–54.0: "3D illustration · generic room · not the real conference room" · at 51.0–54.5: "8 MAY · 16:35" (typewriter) | N2 (16:35) | 55 s: **dark-mid** (aim median about 70) | none | Atmosphere only, with no people, so no re-enactment. Action (R18): the sourced session time, with sun shafts moving across the table. |
| S11 | 31 | 56.70–60.40 | 3.70 | **3D GenevaRoom B**: close, 50 mm, an empty chair and a stack of papers; the sun shaft creeps over the papers | none | N3 | — | none | New lens and moment (R15). |
| S12 | 31 | 60.40–66.00 | 5.60 | **WarRoomMap** locator, cam `{lon:104.6, lat:15.6, span:10}`, tilt 0: Laos and Cambodia get a gold wash at 61.0 | labels at 61.3: "LAOS · Pathet Lao" / "CAMBODIA · Khmer Issarak" · legend top-left · footer (automatic) · East Sea, Hoàng Sa (Vietnam), Trường Sa (Vietnam) | N3 | 65 s: **mid** (land fills the frame) | none | A static locator (slow push), so no direction narration is needed. Check the sea labels on a still. |
| S13 | 31 | 66.00–74.50 | 8.50 | **ForAgainstCard** (SideCountCard with a new `plate` + two-column mode), cream sheet at 85% over **3D GenevaRoom A′** (high corner, defocused) | column 1 at 66.3: "BACKED THE REQUEST" · "China" · "Soviet Union" ; column 2 at 69.3: "OBJECTED" · "France" · "Britain" · "United States" · "Laos" · "Cambodia" · source line: "First session, 8 May 1954 · U.S. delegation report, FRUS 1952–54 XVI, doc. 464" | N3 | — | none | Both columns the same size and colour. Names and the source's own verbs only. |
| S14 | 31–32 | 74.50–76.80 | 2.30 | **3D GenevaRoom C**: from the far end of the table, very low sun raking in, then dusk | at 74.9–76.4: "19:40" (typewriter) | N2 (19:40 end) + **L1 (pending: Geneva sunset 8 May 1954, CET, no summer time)** | 75 s: **dark** | none | The sunset light needs its source row before drawing (R9). Without it, use flat evening light and no sun disc. |
| S15 | 32–33 | 76.80–84.00 | 7.20 | **OfferCards** (NEW) pass 1, over plate **NEW ETH 016190** (blurred): three cards of equal size, side by side. Headers type in at 77.0–78.6. The camera pushes toward the FRANCE card from 80.0. | headers: "FRANCE · 8 MAY" / "DRV · 10 MAY" / "STATE OF VIETNAM · 12 MAY" · key phrase on card 1 at 80.9: "“regular units … in delimited zones”" · source line: "French proposal, 8 May 1954 · U.S. delegation translation, FRUS XVI doc. 459" | N9 | — | none | Key phrase ≤ 8 words from the document (N9). Never "ceasefire first, politics later" (not in the text). |
| S16 | 33 | 84.00–89.20 | 5.20 | **3D GenevaRoom D**: top-down on the table. A blank, aged printed sheet of Indochina (coast and borders only, no zones), a pencil laid across it, a lamp pool; the camera rotates slowly | none | N9 ("zones the conference would decide") | 85 s: **mid** (sepia sheet ≤ 45% of the frame, dark wood around it) | none | The prop sheet has no lines, so it does not contradict "no one drew a line". The sheet carries no sea names; if it does, they must read "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)". |
| S17a | 34 | 89.20–93.00 | 3.80 | **OfferCards** pass 2 (second use; new framing and moment): pan from card 1 to card 2, DRV card lights | — | N10 | — | none | |
| S17b | 34 | 93.00–103.00 | 10.00 | OfferCards close on the DRV card | at 93.4: "8 POINTS" · key phrase at 100.7: "“free general elections in Vietnam”" · source line: "DRV proposal, 10 May 1954 · FRUS XVI doc. 478" | N10 | 95 s: **cream** | none | Exact FRUS words: "Holding of free general elections in Vietnam, Khmer and Lao". |
| S17c | 35 | 103.00–109.00 | 6.00 | OfferCards pull back to wide (plate visible), STATE OF VIETNAM card lights at 103.4 | — | N11 | 105 s: **dark-mid** | none | |
| S17d | 35 | 109.00–116.40 | 7.40 | OfferCards close on the State of Vietnam card | key phrase at 111.5: "“the only state qualified legally to represent Vietnam”" · source line: "State of Vietnam proposal, 12 May 1954 · FRUS XVI doc. 497" | N11 | 115 s: **cream** | none | 8 words. One key phrase per card, all three treated equally. |
| S17e | 35 | 116.40–120.40 | 4.00 | OfferCards wide: all three filled, equal brightness | — | N9 N10 N11 | — | none | |
| S18 | 36 | 120.40–123.20 | 2.80 | **WarRoomMap** "Vietnam, empty": cam `{lon:106.8, lat:15.8, span:9.5}`, flat, slow push 0.03, nothing drawn | auto labels only · East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) | — | — | none | "For now, no one drew a line". Check the sea labels on a still. |
| S19 | 37 | 123.20–127.00 | 3.80 | **EuropeLocator** (NEW, war-room look, Natural Earth): France and Switzerland, Paris dot | "PARIS · 12 JUNE" · Geneva and Bern as small grey dots, unlabelled · footer "Schematic map · borders: modern outlines" | N15 | 125 s: **dark** | Paris dot | Corner legend: "● city". |
| S20 | 37 | 127.00–130.80 | 3.80 | photo **NEW Van de Poll 252-9318**, a Paris concierge reading her newspaper, 1954 | "Paris, 1954" | — | — | none | Civilian life. No date label on it (the date sits on the map in S19). |
| S21 | 38 | 130.80–140.00 | 9.20 | photo **NEW Van de Poll 191-0393**, façade of the Palais Bourbon (National Assembly), slow push | "Palais Bourbon (National Assembly), Paris · photographed 1935" · name card at 132.5–135.6: "Pierre Mendès France · new prime minister" | N16 | 135 s: **mid** | none | No face: a building, so the name cannot land on the wrong person (lesson 3/12 00:40). No "17 JUNE" on a 1935 photo. |
| S22 | 39 | 140.00–149.40 | 9.40 | **CountdownCard #1** (NEW, shared with Part 3), cream calendar sheet at 85% over plate **NEW Van de Poll 252-9307** (blurred) | at 140.4: "17 JUNE" (the current date marker) · target "20 JULY" circled at 146.3 ("by the twentieth of July") | N16 N17 | 145 s: **cream** | "20 JULY" circle | Dates only. "On reasonable terms" is not printed: it is paraphrase (N17). |
| S23 | 40 | 149.40–155.60 | 6.20 | photo **NEW ETH 016173** (Geneva, 2 May 1954) | none | — | 155 s: **mid** | none | |
| S24 | 40 | 155.60–163.40 | 7.80 | **TeamCard** (NameCard stack, lacquer 70%) over **3D GenevaRoom G** (morning window light, empty chair rows, defocused) | at 155.6: "FROM 16 JUNE" · at 156.0: "Trần Văn Đỗ (Chun Van Doh) · foreign minister, head of delegation" · at 160.4: "Ngô Đình Diệm (No Ding Zee-em) · prime minister" | N5 N5b | — | none | Names with pronunciation, first appearance only, no faces. |
| S25 | 41 | 163.40–167.20 | 3.80 | **EuropeLocator** (second use: zoomed to Switzerland, Bern dot) | "BERN · 23 JUNE" | N18 | 165 s: **dark** | Bern dot | Different zoom and moment from S19. |
| S26 | 41 | 167.20–172.60 | 5.40 | photo **NEW ETH Bern Altstadt 016062** (4 April 1954), slow push | "Bern, April 1954" | — | — | none | True caption only, no "23 JUNE". |
| S27 | 41 | 172.60–178.40 | 5.80 | **DocShot** (real document 1 of this part): retyped FRUS XVI d815 (Secto 517, 24 June 1954), cream page, gold highlight (`DocumentExcerpt` / `ScanHighlight`) | highlight: "A cessation of hostilities is primary goal" (only verified words, "…" between fragments) · label: "U.S. delegation cable, 24 June 1954, relaying a French account · not Zhou's own words" | N18 | 175 s: **cream** | none | ≤ 6 s. N18: reported through two layers, so never printed as Zhou's words. Reopen d815 and copy each word before the build. |
| S28 | 41–43 | 178.40–188.60 | 10.20 | **WarRoomMap line map** (structural device, appearance 2): cam `{lon:106.2, lat:15.5, span:10}`. 178.4–180.6: Laos and Cambodia get a brief gold wash ("no American bases in Laos or Cambodia"). 181.0–184.5: two parallels draw west to east in gold. At 186.8 the 18th turns red; the cam pushes to `{lon:106.3, lat:18.0, span:3}`. | "18°N" · "Kỳ Anh" · "Đèo Ngang (Ngang pass)" · East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) | N12 M1 | 185 s: **mid** | 18th line (from 186.8) | Lines are drawn ending at the coast, the point the voice names. Before 186.8 there is no red at all. |
| S29 | 43 | 188.60–193.60 | 5.00 | **3D CoastLine T-18** (NEW): Copernicus DEM, Đèo Ngang ridge to the sea at 18.0°N, afternoon raking light, looking west from over the sea; a red line drapes over the terrain to the shoreline | at 188.9–192.0: "3D terrain (Copernicus DEM) · line schematic · not to scale" · "18°N" | M1 | — | 18th line | Camera above terrain plus clearance; no vegetation at the lens; no hard edge of the DEM in frame. |
| S30 | 44 | 193.60–199.90 | 6.30 | **3D CoastLine T-13** (second use: morning, looking north along the coast, the Đà Rằng river mouth): red line at 13°N just south of Tuy Hòa | "13°N" · "Tuy Hòa (Twee Hwah)" | M2 N12 | 195 s: **mid** (sky, sea, land) | 13th line | Differs from T-18 in angle, lighting and place. The 18th is not in frame. |
| S31 | 45 | 199.90–208.10 | 8.20 | **WarRoomMap line map** (appearance 3): pull-out to `{lon:106.5, lat:15.3, span:12}`; both lines gold; the measuring bar draws north to south from 201.0 to 203.5 | at 203.6: "≈550 km north to south · our calculation" | M4 | 205 s: **mid** | the bar | The bar moves north to south, as the voice says. |
| S32 | 46 | 208.10–213.00 | 4.90 | **3D Route 19 · R19-1** (NEW set): high oblique, wide, real DEM of An Khê to Pleiku, early afternoon. The column moves west along the road, a dust plume trailing. | at 208.4–211.9: "3D reconstruction · generic figures · not to scale" | W7 | — | none | The action is the column withdrawing west (W7). Vehicles: **pending U-rows**. |
| S33 | 47 | 213.00–216.00 | 3.00 | **R19-2**: low side 3/4, elephant grass in the foreground (15–25%). Trucks and armoured vehicles pass left to right, men seated in the truck beds, drivers' hands on the wheels. | at 213.3–215.7: "24 JUNE 1954" (typewriter) | W7 | 215 s: **mid** | none | **R1** close-up still of the hands on the wheel. **R2** uniforms and vehicles: **pending U-rows** (GM 100 is not the Điện Biên Phủ paratrooper look). Hard cut from R19-1. |
| S34 | 47 | 216.00–220.60 | 4.60 | **R19-3**: behind and beside generic Việt Minh soldiers lying in the grass on a slope, faces in profile, rifles aimed down; the column is visible far below | none | W7 | — | none | **R16**: the target (the road and the column) is in the frame. Dress and weapons: **pending U-rows** (Liên khu 5 1954, R2). No firing yet. |
| S35 | 47 | 220.60–225.60 | 5.00 | **WarRoomMap** Route 19 locator, cam `{lon:108.35, lat:13.97, span:1.1}`. Ambush marker (gold) near the Đắk Pơ bridge at 221.0 ("ambushed"). The red arrow draws east to west from 221.4 ("pulled back") and reaches Pleiku at 224.3; past the ambush point the line is dashed (the intended route). | "Route 19" · "An Khê" · "Pleiku" · "Central Highlands" (italic) · date "24 JUNE 1954" · legend: "FRENCH UNION FORCES · GM 100" (slate) · footer "+ modern road line, positions approximate" | W7 + **M6 (pending: OSM coordinates for the Đắk Pơ bridge and the QL19 geometry)** | 225 s: **mid** | arrow | The direction is spoken ("toward Pleiku"). Never write "Mang Yang". Soft round mask into S36. |
| S36 | 47 | 225.60–228.90 | 3.30 | **R19-4**: far wide from the opposite ridge (about 1.5 km). Dust bursts along the road and the slopes, tracer lines from the slopes toward the road, the column halted, smoke rising; crane up. | at 226.4–228.6: "Đắk Pơ (Dak Puh)" | W7 | — | none (muzzle flash orange kept small; no red markings) | **No casualties**: no person can be told apart at this distance. FX types (mortars, mines, recoilless guns) only if a U-row sources them (**R9**); default is rifle and MG tracers plus dust. `flash_check.py`. |
| S37 | 48 | 228.90–233.60 | 4.70 | **WarRoomMap** Liuzhou card: cam `{lon:107.8, lat:20.8, span:12}`, Liuzhou pin | "LIUZHOU, CHINA · 3–5 JULY" (date in typewriter, name in Inter) · East Sea / Hoàng Sa (Vietnam) | N19 | — | Liuzhou pin | A static push, not a moving map. |
| S38 | 48 | 233.60–239.10 | 5.50 | **split pair, two halves of the same size** (`TwoAccounts` with an optional quote): left **I5** (second use, tight crop on Zhou), right **NEW Bundesarchiv 183-48550-0040**, Hồ Chí Minh in Dresden, 1957 | "Zhou Enlai · Berlin, July 1954" / "Hồ Chí Minh · Dresden, July 1957" | N19 · I5 · new | 235 s: **mid** | none | Both sides of the meeting get a face of the same size. Both are Zentralbild photos with named photographers. Source about 500 × 800 px: blur-fill, zoom ≤ 1.1. See open question 7. |
| S39 | 49 | 239.10–248.50 | 9.40 | **WarRoomMap line map** (appearance 4): framed from the north `{lon:106.6, lat:16.6, span:8}`, tilt 8, side lamp vignette; the 13th and 18th in gold; the third stroke at 16°N draws west to east at 246.4–247.8 ("sixteenth parallel") | "16°N" · East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) | N13 | 245 s: **mid** | 16th line | A cut, not a move, from S37, so no unspoken camera travel. |
| S40 | 50 | 248.50–252.80 | 4.30 | **ThreeAccounts** (NEW) W0: three cards of equal size, straight-on wide, over the **3D GenevaRoom F plate** (night, deep defocus, neutral) | labels, exactly: "Hanoi, 1979, months after a border war" / "China's foreign ministry, today" / "Vietnamese party and foreign ministry records, as read by historian Pierre Asselin (2011)" | N25 N20b N26 N28 X1 | — | none | No flags, no 1979 images, never the word "betrayal", no quotation of the white book. |
| S41 | 51 | 252.80–262.30 | 9.50 | ThreeAccounts close on card 1 (push in 252.8–253.8) | card 1 label only | N25 X1 | 255 s: **cream** | none | Close time is equal for all three cards (9.5 s each). |
| S42 | 51 | 262.30–268.40 | 6.10 | ThreeAccounts W1: low angle from the left, card 1 lit | — | — | 265 s: **dark** | none | |
| S43 | 52 | 268.40–277.90 | 9.50 | close on card 2 | card 2 label | N20b | 275 s: **cream** | none | |
| S44 | 52–53 | 277.90–289.00 | 11.10 | W2: from the right, card 2 lit; card 3 lights at 281.6 ("And the historian Pierre Asselin") | — | — | 285 s: **dark** | none | Content changes at 281.6, and every framing is under 12 s. |
| S45 | 53 | 289.00–298.50 | 9.50 | close on card 3 | card 3 label | N26 N28 | 295 s: **cream** | none | |
| S46 | 54 | 298.50–308.30 | 9.80 | W3: high pull-back, all three lit equally | — | N26 N28 | 305 s: **dark** | none | "Western historians are split" is spoken only. |
| S47 | 55 | 308.30–315.80 | 7.50 | **Dulles archive text card** (cream typewriter sheet at 85%) over a plate (**to find**: a public-domain U.S. government image; fallback the blurred *Department of State Bulletin* page, see open question 3) | header at 308.7: "29 MARCH 1954 · NEW YORK" · key phrase at 310.2: "“should be met by united action”" · source line: "John Foster Dulles, “The Threat of a Red Asia”, Overseas Press Club, New York · Department of State Bulletin, 12 April 1954" | N24 | 315 s: **cream** | none | Exception for the speaker's own text (one source, shown on screen). 6 words. |
| S48 | 55 | 315.80–320.80 | 5.00 | photo **NEW NARA 541967** (YELLOW): a French Foreign Legion soldier on a paddy dike, Red River Delta, c. 1954 | "Red River Delta, c. 1954 · U.S. Information Agency photo" | N24 (narration) | — | none | Use only if the NARA catalogue shows it is not a news-agency photo. Fallback: hold S47 until 320.8 and add the line "4 APRIL 1954" at 316.0 (not a quotation). |
| S49 | 56 | 320.80–328.20 | 7.40 | **CountdownCard #2** (lacquer and night variant) over **3D GenevaRoom E** (night, empty table, one lamp) | current date "15 JULY" · target "20 JULY" circled · small line at 322.0: "Central committee meets" | N27 N27b | 325 s: **dark** | "20 JULY" circle | No faces, flags or slogans. Not "15–17" or "15–18" (sources differ), only the start date both sources share. Hands over to Part 3's card at "20 JULY · 24:00". |

**Count:** 50 shot rows (S09 and S17 split into sub-rows: 44 ids with sub-shots, 50 rows in total).

### Share of running time (328.2 s)
| type | seconds | % | shots |
|---|---|---|---|
| Full-bleed archive photo | 64.6 | 19.7 | S01 S03 S04 S05 S07 S09a S09b S20 S21 S23 S26 S38 S48 |
| Card or diagram over a photo plate | 75.9 | 23.1 | S02 S06 S08 S15 S17 S22 S47 |
| 3D (atmosphere, terrain, Route 19; includes cards over a 3D plate) | 128.4 | 39.1 | S10 S11 S13 S14 S16 S24 S29 S30 S32–S34 S36 S40–S46 S49 |
| **Photo or 3D background, total** | **268.9** | **81.9** | |
| War-room or locator map | 53.5 | 16.3 | S12 S18 S19 S25 S28 S31 S35 S37 S39 |
| Real document (FRUS d815) | 5.8 | 1.8 | S27 (1 of the 4 allowed per episode) |

The 90% target is **missed by about 8 points**. Every map minute is a map the brief requires (empty map, Paris, Bern, the parallels, Liuzhou,
the 16th) plus two short locators (Laos and Cambodia 5.6 s; Route 19 5.0 s). Ways to close the gap are in open question 1.
The 3D coast shots S29 and S30 already take 11.3 s off what would otherwise be map time.

## 2. Pacing check by sample (t = 5, 15 … 325 s)

Rule: the frame at t and the frame at t−10 must differ, with a mean grey difference over 32 × 18 cells above 28.
Predicted: **32 of 32 pairs change (100%)**, and **5 of 5 in the first minute**. Pairs marked "risk" must be checked with
`remotion/scripts/pacing-diff.py` on stills before the build, and again on the rendered file (SKILL lesson 3/12 00:50).

| t (s) | shot | expected tone | change vs t−10 | note |
|---|---|---|---|---|
| 5 | S02 NineSeat D1 | dark | — | first sample |
| 15 | S03 Geneva aerial | mid | yes | |
| 25 | S06 NineSeat D2 | cream | yes | the dissolve ends at 24.8, so this is tight; the Molotov cut must not slip past 24.4 |
| 35 | S08 DateCard | dark | yes | |
| 45 | S09a Jardin botanique aerial | mid | yes | |
| 55 | S10 3D room A | dark-mid | yes (risk: aerial ~120 vs room ~70) | keep the room median at 65–75 |
| 65 | S12 Laos and Cambodia map | mid | yes (risk) | frame mostly land (~112) |
| 75 | S14 3D room C | dark | yes | |
| 85 | S16 3D top-down sheet | mid | yes | |
| 95 | S17b DRV card close | cream | yes (risk: the sepia sheet in S16) | keep the S16 sheet ≤ 45% of the frame, dark wood around it |
| 105 | S17c Offers wide | dark-mid | yes | |
| 115 | S17d State of Vietnam card close | cream | yes | |
| 125 | S19 Paris locator | dark | yes | |
| 135 | S21 Palais Bourbon | mid | yes | |
| 145 | S22 Countdown | cream | yes | |
| 155 | S23 Geneva aerial | mid | yes | |
| 165 | S25 Bern locator | dark | yes | |
| 175 | S27 FRUS page | cream | yes | |
| 185 | S28 line map | mid | yes | |
| 195 | S30 3D coast Tuy Hòa | mid | yes (risk) | sky in the top third and sea at the right break the map pattern |
| 205 | S31 line map, bar | mid | yes (risk) | different layout from S30 |
| 215 | S33 R19-2 | mid | yes | |
| 225 | S35 Route 19 map | mid | yes (risk vs 3D daylight) | the relief map is browner and darker than R19-2 |
| 235 | S38 split photos | mid | yes | two portraits vs a map |
| 245 | S39 line map | mid | yes | |
| 255 | S41 card 1 close | cream | yes | |
| 265 | S42 W1 | dark | yes | |
| 275 | S43 card 2 close | cream | yes | |
| 285 | S44 W2 | dark | yes | |
| 295 | S45 card 3 close | cream | yes | |
| 305 | S46 W3 | dark | yes | |
| 315 | S47 Dulles card | cream | yes | the cut at 315.8 is 0.8 s after the sample |
| 325 | S49 Countdown #2 | dark | yes | |

Longest hold of one picture: S44, 11.1 s (with a content change at 281.6), then S28, 10.2 s (camera move and lines drawing). All other
framings are 10 s or less. The first minute has 12 cuts (about 5 s per picture).

## 3. Shot-design repeat log (rule: ≤ 2 uses, the second use differs in at least 2 of angle, lens, lighting, moment; repeats ≤ 20%)

| design | uses | how the second (and later) uses differ |
|---|---|---|
| NineSeatDiagram | S02, S06 | top-down vs 3/4 tilt; dark sheet vs cream; different seats lit |
| OfferCards | S15, S17 | wide and France vs close DRV and State of Vietnam framings; a later moment |
| DateCard | S08 (and the S09b strip, a lower-third style) | lacquer card vs a strip on a photo |
| CountdownCard | S22, S49 | cream and day vs lacquer and night; 17 June vs 15 July |
| EuropeLocator | S19, S25 | France wide vs Switzerland close; Paris vs Bern |
| 3D CoastLine | S29, S30 | west-looking afternoon at 18°N vs north-looking morning at 13°N |
| photo I5 (Zhou) | S04, S38 | medium full frame vs tight crop in a split |
| WarRoomMap line map (the episode's structural device) | S18, S28, S31, S39 | each a new camera: flat wide / tilted push north / pull-out with bar / framed from the north with a lamp vignette; each a new moment (0, 2, 2 + bar, 3 lines) |
| 3D GenevaRoom set (a recurring subject, not one design) | A S10, B S11, A′ S13, C S14, D S16, G S24, F S40–S46, E S49 | every use is a new camera, lens or light: wide afternoon / 50 mm close / high corner defocus / far end at sunset / top-down / morning window / night defocus / night lamp |
| ThreeAccounts (one continuous component) | S40–S46 | the four wides use four camera positions (straight / low left / right / high pull-back) |

Repeats (second and later uses of the same design): NineSeat 1, Offer 1, Countdown 1, Europe 1, CoastLine 1, I5 1, line map 3 = **9 of
50 rows = 18%** (passes ≤ 20%). No clip is reused (R15): every 3D camera above is a separate render, and no shot "continues after a cutaway"
(SKILL lesson 3/12 00:40). Each 2D card is a new instance with its own camera variant.

## 4. New components (specs for the main session)

1. **`maps/NineSeatDiagram.tsx`**: nine identical seats (slate circles, one size, no flags, no side colours) round a neutral oval table.
   Seat order is the order of the Final Declaration heading (N4: Cambodia, DRV, France, Laos, PRC, State of Vietnam, USSR, UK, US), and
   the footer says "Diagram · not the real seating plan". Props: `view: "top" | "tilt"`, `sheet: "dark" | "cream"`, `plate` (photo src,
   blurred), `seats[{id,label,sub?,name?,litAt}]`, `ring?: {ids, label, at}`, `redSeat?` (default none). Labels in Inter caps
   (diacritics are safe). It sits over a plate and is never on a paper slide.
2. **`cards/OfferCards.tsx`**: three cards of the same size (about 520 × 640 at 1080p), each with a header (typewriter), an optional big
   word ("8 POINTS"), one key phrase (Playfair, ≤ 8 words, in quotation marks), and a source line (Inter 20 px). Props: `plate`, `cards[3]`,
   `cam: [{t, mode: "wide" | "focus", i}]` (eased). The unfocused cards dim to 70%, never smaller. No red.
3. **`cards/CountdownCard.tsx`** (shared with Part 3, which opens on "20 JULY · 24:00"): a typewriter calendar strip of June–July 1954
   with a current-date marker and a target "20 JULY" ringed in red (the frame's one red). Props: `today`, `target`, `variant: "cream" |
   "lacquer"`, `plate`, `note?`, `time?` ("24:00" for Part 3). Agree the API with the Part 3 session before building (INBOX rule 3).
4. **`maps/EuropeLocator.tsx`**, or a `"w-europe"` extent in `warRoomMap.tsx` if the prep data covers it: the same war-room look (relief,
   grain, vignette), Natural Earth 1:50m coast and modern borders, cities Paris, Geneva, Bern, one red dot, legend "● city", footer
   "Schematic map · borders: modern outlines · Natural Earth". Data: `remotion/scripts/warroom_map_prep.py` with a Europe crop.
5. **`warRoomMap.tsx` extension (shared component, so add an INBOX row)**: `highlight` today is a point or ring. It needs
   `highlight: {kind: "line", pts | lat, t0, t1, label}` for a parallel drawn west to east (red), and `measure: {from: lat, to: lat, at: lon,
   t0, t1, label}` for the north-to-south bar (red). The `lines` prop for non-highlighted parallels uses tone gold. This keeps the "only
   `highlight` is red" contract, because `extra` must not use `palette.red`. Also needed: a `dash` option for routes after a point.
6. **`text/ThreeAccounts.tsx`**: three cards of the same size; exact label strings as props; no quote field (on purpose); `lit` states; a
   camera track `[{t, mode: "wide" | "close", i, angle}]`; the plate is a 3D render loop or still. A test asserts the label strings match the
   script's ON SCREEN note character for character, and that the string "betrayal" never appears.
7. **ForAgainstCard**: `SideCountCard` gets a `plate` prop (the translucent sheet over a photo or 3D background instead of `Paper`) and a
   two-column mode with headers.
8. **TeamCard**: stacked `NameCard`s with a typewriter header, lacquer at 70%, over a plate.
9. `TwoAccounts`: make `quote` optional and add a `fit: "blurfill"` mode for photos about 500–800 px.
10. **3D sets** (all with "label first 3–4 s" and the still and 12-frame checks):
    - **GenevaRoom** (no people): a generic 1950s conference room, U-table, about 40 chairs, blank or illegible nameplates, carafes, paper
      stacks, tall windows. Light presets: afternoon (16:35), sunset (19:40, needs row L1), morning, night with one lamp. Cameras A, A′, B, C,
      D (top-down with a blank Indochina sheet), E, F (defocus plate), G. Label: "3D illustration · generic room · not the real conference room".
      No flags, no emblems. Median luma 65–90.
    - **CoastLine**: Copernicus DEM crops around Đèo Ngang (106.3–106.6E, 17.85–18.15N) and Tuy Hòa (109.2–109.45E, 12.9–13.2N), sea plane,
      sky dome, a red line ribbon draped on the terrain (DoubleSide, raised about 14 m), pins. Checks: camera above terrain, DEM edge out of
      frame, fog colour equal to the horizon colour.
    - **Route19**: a DEM crop around An Khê – Đắk Pơ – Pleiku (about 108.0–108.75E, 13.85–14.1N), the road ribbon from OSM QL19 (modern
      alignment), Highlands grassland and forest edges (no nursery-row trees), early-afternoon sun for 24 June at 14°N (the sun is north of
      the zenith at noon). Four cameras R19-1…4. **Every vehicle, uniform, weapon and FX type waits for the U-rows** the separate researcher
      is gathering (R2, R9). Generic figures with faces; hand IK on the steering wheels and rifles (R1); no person hit; no bodies.

## 5. R-gates this plan must pass before any render (checker re-tests them)
- **R2** dress and vehicles: Route 19 only; nothing is drawn until U-rows exist for GM 100 (vehicles, helmets, uniforms) and for the 1954
  Liên khu 5 Việt Minh units. The Điện Biên Phủ looks are never reused by default.
- **R3** brightness: photos and 3D at median ≥ 60 (aim 65–90 for the room), every subject ≥ 4% of the frame width (except S36, where
  people must NOT be readable, but the column must be).
- **R4** one red per frame: see the "red" column. Muzzle flashes in S36 are small and orange; no red markings on vehicles.
- **R9**: unsourced props are off (no clock object in the room, only typewriter times; no specific microphones or emblems; the sunset only
  with L1; FX types only with U-rows).
- **R10, R15** variety: see the repeat log. Route 19 has four angles of 3.0–4.9 s, never two alike.
- **R11** labels: every 3D shot carries its label for the first 3–4 s; maps carry "positions approximate"; S29 and S30 carry "not to scale".
- **R18** action: every shot ties to its line through a sourced action or detail (time stamps 16:35 and 19:40, lines drawing, the column
  withdrawing west, the ambush, the seats lighting in narration order). There are no "place just sits there" shots longer than 2 s without
  text or a camera action tied to the line.
- Channel safety: East Sea, Hoàng Sa (Vietnam), Trường Sa (Vietnam) on S12, S18, S28, S31, S37, S39 (check stills). No flags anywhere in
  the part. No casualty figures. No 1979 imagery. "Mang Yang" never on screen.

## 6. Open questions for the owner (Câu hỏi cho chủ kênh)
1. **Photo/3D share is 82%, not 90%,** because the brief requires about 54 s of maps. Accept this for a map-led chapter? Or (a) turn the
   Paris and Bern locators into translucent cards over the Paris and Bern photos (+2.3 points, but it puts "12 JUNE" and "23 JUNE" over photos
   from other dates, which edges against the place/date-label rule), or (b) drop the Laos and Cambodia locator S12 and use a fourth 3D room
   angle (+1.7 points)?
2. Two **3D coast shots** (S29 Đèo Ngang, S30 Tuy Hòa) were added to break up the map and pass pacing. Approve them? The fallback is map
   close-ups, which risk pacing at 195/205.
3. **Dulles card**: what goes behind the text? The best option is a real page of the *Department of State Bulletin*, 12 April 1954,
   pp. 539–542 (U.S. government, public domain; not yet located). Used as a document it counts toward the ≤ 4 documents per episode.
   Parts 1 and 3 are already using some.
4. **Equal time in the China section:** each card gets the same 9.5 s close, and all three are visible in every wide (59.8 s each).
   The narration under them differs (14.9 / 13.2 / 18.8 s). Is this the "equal time" you want?
5. Print the name of the ambassador **U. Alexis Johnson** (not spoken)? The plan says no: dates only.
6. Faces for Dulles and Bedell Smith: none in the plan. I11 (CIA, 1950, public domain, group photo) exists for Bedell Smith. Use it?
7. **Hồ Chí Minh, Dresden 1957** (Bundesarchiv 183-48550-0040, Peter Heinz Junge, CC BY-SA 3.0 de, 505 × 800 px) pairs with Zhou for
   Liuzhou. It has the same open-licence basis as Zhou and Molotov, but the brief said "no face" for Hồ. Approve this exception?
8. **NARA 541967** (USIA, c. 1954): only if the NARA catalogue shows a government photographer. Otherwise the Dulles card holds 12.5 s.
9. **CountdownCard** is shared with Part 3: who builds it (Part 2 or Part 3)?
10. Sunset light at 19:40 on 8 May 1954 (Switzerland had no summer time then): add source row L1 (timeanddate or an NOAA calculation)
    before drawing, or use flat evening light?
11. Should the Route 19 locator map (S35, not in the brief) stay? It is the only place the direction "toward Pleiku" is drawn.

## 7. Plan v2 · owner decisions (4/12/2026, in this session)
Owner answered: download all approved files (ETH, Bundesarchiv I4/I5, Van de Poll, Copernicus DEM); **no Hồ Chí Minh 1957 photo**;
**cut maps, add 3D** to reach ≥ 90% photo/3D background; **approve 3D coast shots**. Changes to the table above:
- **S12** (Laos/Cambodia locator, 60.4–66.0) → **3D GenevaRoom H**: the DRV request seen as the room (empty delegation benches, two blank
  "observer" chairs pulled back from the table; afternoon); text "LAOS · CAMBODIA · resistance movements invited?" is NOT printed — only
  small lower-third names "Pathet Lao · Khmer Issarak" at 61.3–64.8 (names = sourced, N3).
- **S35** (Route 19 locator) → dropped; **R19-3/R19-4 lengthen** (S34 216.0–221.4, new **R19-5** 221.4–225.6: the column's lead vehicles
  turning back west on the road, seen from the slope, typewriter "→ PLEIKU" strip NOT printed; the direction is in the picture), S36 unchanged.
- **S38** (split with Hồ 1957) → **name stack card over 3D GenevaRoom E plate (night)**: "LIUZHOU · 3–5 JULY" / "Zhou Enlai" /
  "Hồ Chí Minh (Hoh Chee Min)" (same size, no faces). S37 map stays 228.9–233.6.
- **S39** → 239.1–245.6 **3D CoastLine T-16** (DEM p16_hi: Đà Nẵng bay, Hải Vân, coast south of Đà Nẵng; the gold 13th/18th are not
  in frame; label "3D terrain · line schematic · not to scale"), then **S39b** 245.6–248.5 the line map (3 lines, the 16th draws red at 246.4).
- **S28** ends at 186.75 (cut to S29 on "The French were holding out…").
- Map time ≈ 25 s (7.6%) → photo/3D background ≈ 90%.
- No NARA 541967 (yellow, unverified): S47 Dulles card holds 308.3–315.8, then **S48** = 3D GenevaRoom I (dawn, windows, cleaners' trolley
  absent — no people; papers squared on the table) with typewriter "4 APRIL 1954" NOT printed; plain room shot, line "American intervention
  was discussed … It never came".
- CountdownCard: built in Part 2 (`remotion/src/components/cards/CountdownCard.tsx`), API sent to Part 3.
