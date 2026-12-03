// Part 2 "Night one" — lines of episodes/b02-hanoi-1972/script-p2.md (v3, 45 lines, fact-checked, 2/12/2026; being fact/balance-checked: lines may
// change). Each line: the shots under it with their listed seconds (from the script table), the narration text (used for the
// temporary on-screen caption and the voice window that ducks the SFX). Shots marked ★ are placeholders for builders' shots.
export type Line = { n: number | string; shots: [string, number][]; text: string; silent?: boolean; sub?: string };
export const LINES: Line[] = [
  {"n": 1, "shots": [["title", 4.0]], "text": "Monday, the eighteenth of December, 1972. Night one."},
  {"n": 2, "shots": [["cellWide", 5.0]], "text": "Far to the west, over Laos, the first wave of B-52s is already on its way: bombers from Guam and from Thailand."},
  {"n": 3, "shots": [["chase", 5.0]], "text": "That night the U.S. Air Force sent a hundred and twenty-nine of them, in three waves, four to five hours apart."},
  {"n": 4, "shots": [["map", 9.0]], "text": "They fly in cells of three. On the map, the waves come in from the northwest, some cells over the Tam Đảo mountains, and run in on targets around Hanoi: first the airfield at Hòa Lạc, west of the city. After release, each cell turns and heads back out to the west and northwest."},
  {"n": 5, "shots": [["side", 5.0]], "text": "For about the last four minutes before release, the crews were ordered to hold straight and level, at around thirty thousand feet or more: no evasive turns."},
  {"n": 6, "shots": [["escortsA", 3.0]], "text": "Around them, a whole air force works to keep them alive."},
  {"n": 7, "shots": [["chaff-corridor", 3.0]], "text": "F-4s lay corridors of chaff, strips of foil meant to blind radar."},
  {"n": 8, "shots": [["eb66-jam", 3.0]], "text": "Jamming aircraft flood the radar bands with noise."},
  {"n": 9, "shots": [["weasel", 3.0]], "text": "Wild Weasels hunt for the missile radars below."},
  {"n": 10, "shots": [["scope", 7.0]], "text": "On the ground, the screens fill with that noise. At 6:50 p.m., according to Hanoi's air-defence records, as published by the Party newspaper Nhân Dân, the air-defence command went to its highest alert. At 7:10, a radar company picked out the jamming of B-52s."},
  {"n": 11, "shots": [["scope2", 5.0]], "text": "A radar station chief, Nghiêm Đình Tích (Nghee-em Ding Tick), told VnExpress in 2012 how his crew filtered the jamming until three tiny points of light showed through."},
  {"n": 12, "shots": [["bellyMoon", 3.0]], "text": "Above the cloud, the moon is nearly full."},
  {"n": 13, "shots": [["roofSiren", 4.0]], "text": "Below it, Hanoi's loudspeakers call people to the shelters.", "sub": "Compatriots, attention! Enemy aircraft thirty kilometres from Hanoi. · typical air-raid announcement, as recalled by Nhân Dân (2022) · our translation"},
  {"n": 14, "shots": [["street", 5.0]], "text": "Many had already gone. After the first B-52 raids that spring, Hanoi's records say, a quarter of a million people were moved out of the inner city."},
  {"n": 15, "shots": [["explain-site", 5.0]], "text": "This is what the missile crews fought with: the Soviet-built S-75, known in the West as the SA-2. Six launchers ring a guidance radar."},
  {"n": 16, "shots": [["explain-beams", 11.0]], "text": "The radar sweeps two fan-shaped beams across the sky, one side to side, one up and down, and steers the missile by radio commands."},
  {"n": 17, "shots": [["explain-3point", 6.0]], "text": "Against the B-52s, the crews relied above all on what Vietnamese accounts call the three-point method."},
  {"n": 18, "shots": [["explain-halfangle", 6.0]], "text": "Deeper in, beyond the cover of the escort jammers, a bomber's own jamming could give it away. Then, those accounts say, the crews fired by leading it by half the angle."},
  {"n": 19, "shots": [["samSlew", 3.0]], "text": "The launcher turns. The rail lifts."},
  {"n": 20, "shots": [["crewCockpit", 5.0]], "text": "In the bombers, six men to a crew. The electronic warfare officer watches his scope for the missile radars locking on."},
  {"n": 21, "shots": [["samLaunch", 4.0]], "text": "At 7:44, according to Hanoi's records, the first missile of the night leaves its rail, fired by the 78th Battalion of the 257th Regiment."},
  {"n": 22, "shots": [["deckPunch", 6.0]], "text": "Its booster burns for a few seconds, falls away, and the missile climbs on through the cloud."},
  {"n": 23, "shots": [["climbWide", 4.0]], "text": "It climbs toward the bombers' height, correcting its course as it goes."},
  {"n": 24, "shots": [["miss", 4.0]], "text": "Many miss. This one bursts behind its target."},
  {"n": 25, "shots": [["flak", 3.0]], "text": "Lower down, anti-aircraft guns fire into the sky below the bombers."},
  {"n": 26, "shots": [["migTakeoff", 4.0]], "text": "Earlier, at 7:25, Hanoi's records say, MiG pilots had been ordered up against the American tactical jets."},
  {"n": 27, "shots": [["migClimb", 5.0]], "text": "What follows is an illustration of how these night intercepts worked, not a fight on record. Controllers on the ground talk the MiG pilot up through the cloud toward the bombers' path."},
  {"n": 28, "shots": [["escorts", 4.0]], "text": "The F-4 crews search with radar, ahead of the bomber stream."},
  {"n": 29, "shots": [["headOn", 2.5], ["break", 2.5]], "text": "A head-on pass at a closing speed of more than a thousand kilometres an hour, and both turn away."},
  {"n": 30, "shots": [["migDive", 3.0]], "text": "The MiG drops back into the cloud."},
  {"n": 31, "shots": [["size", 3.0]], "text": "The fighters are small. The bomber they are fighting over is almost fifty metres long, over a hundred and fifty feet."},
  {"n": 32, "shots": [["tailGun", 5.0]], "text": "The U.S. Air Force credits a B-52 tail gunner, Staff Sergeant Samuel Turner, with a MiG-21 that night. The Vietnamese accounts we have read do not mention it."},
  {"n": 33, "shots": [["bayDoors", 4.0]], "text": "Over the targets, the bomb doors open."},
  {"n": 34, "shots": [["bombString", 2.5], ["mapTargets", 2.5]], "text": "A B-52D can carry up to a hundred and eight bombs. They fall in strings across the airfields and the rail yards on the map."},
  {"n": 35, "shots": [["cityFlashes", 4.0]], "text": "From above, the war is flashes under the cloud."},
  {"n": 36, "shots": [["roofRumble", 6.0]], "text": "A reporter for the Party newspaper Nhân Dân who went to the village of Uy Nỗ the next morning later recalled more than five thousand bomb craters."},
  {"n": 37, "shots": [["crewCockpit2", 2.5], ["hitApproach", 2.5]], "text": "In one cell from Guam, six men are flying a B-52G toward the rail yards at Yên Viên. Its call sign is Charcoal 01."},
  {"n": 38, "shots": [["burstWide", 4.0]], "text": "Two missiles burst close behind it, seconds before it reaches its release point."},
  {"n": 39, "shots": [["falling", 5.0]], "text": "The U.S. Air Force lists it as the first B-52 lost in the operation."},
  {"n": 40, "shots": [["chutes", 5.0]], "text": "Three of its six crew were killed. Three survived and were taken prisoner."},
  {"n": 41, "shots": [["chutes", 2]], "text": "(silence, ~2 s: distant smoke)", "silent": true},
  {"n": 42, "shots": [["ptt", 4.0]], "text": "The surviving bombers make the turn away from their targets that they were briefed to fly."},
  {"n": 43, "shots": [["panorama", 5.0]], "text": "By the U.S. count, three B-52s were lost on night one."},
  {"n": 44, "shots": [["phulo-fields", 8.0]], "text": "Separately, Hanoi's records keep their own list, organised by where each aircraft came down. One entry that night credits a battalion of the 261st Regiment with a B-52 that fell in the fields at Phù Lỗ, north of the city. The two sides' lists do not always name the same aircraft, and we have not matched them here."},
  {"n": 45, "shots": [["titleBack", 4.0]], "text": "The second wave was already on its way.  · of 12 days and nights (Vietnamese count)\")"},
];
/** Second angle for long holds (QA-3 pacing): id → related existing shot. */
const ALT_SHOT: Record<string, string> = {};
/** Cutaways inside long lines (pacing ≥ 85 %, coordinator 2/12): [shot, until (s from line start), continue the same clip].
 *  Map/diagram phases ≥ 2.5 s. Line 4 times follow the spoken words (northwest 4.6 s, Tam Đảo 6.9, Hòa Lạc 12.9, out 19.2). */
const PLAN: Record<string, [string, number, boolean?][]> = {
  // R15 (owner 2/12): no clip reused for pacing; every return of a subject is a new angle / lens / moment (SHOTLOG.md)
  "2": [["chase", 4.5], ["cellWide", 99]],
  "3": [["sideHigh", 4.5], ["cellBelow", 99]],
  "4": [["map", 4.5], ["side", 7.0], ["map", 10.0, true], ["b52chaff", 12.8], ["map", 15.6, true], ["airfield-impact", 18.4], ["map", 99, true]],
  "5": [["chaseLow", 5.5], ["cellNight", 99]],
  "8": [["eb66-jam", 2.0], ["scopeLow", 99]],
  "10": [["radarRoom", 3.0], ["scope", 7.0], ["slewTop", 11.0], ["scopeSide", 15.0], ["radarHands", 99]],
  "11": [["scopeMacro", 6.0], ["scopeHigh", 99]],
  "13": [["roofSiren", 99]],
  // line 16 (11.2 s diagram, pacing): the two beams lit as named, then the launcher with the missile up as "steers the
  // missile by radio commands" is spoken (new night angle, ShotSamSlew v6)
  "16": [["explain-beams", 7.4], ["railNose", 99]],
  // "...ring a guidance radar": the Fan Song itself (night, ShotSamSlew v5) closes the line
  "15": [["explain-site", 4.0], ["slewLow", 7.0], ["explain-site", 10.0, true], ["fanSong", 99]],
  // climbC / climbWideC were the same clips as deckPunch / climbWide (lines 22–23): replaced by new pictures (R15, 2/12)
  "17": [["explain-3point", 5.0], ["slewLong", 99]],
  "18": [["explain-halfangle", 4.0], ["loneB52", 6.8], ["explain-halfangle", 9.8, true], ["slewRail", 99]],
  // "the first missile of the night": ONE launch, two angles of the same event (trailUp showed several trails: dropped here)
  "21": [["launch-near", 4.0], ["samLaunch", 99]],
  "26": [["migTakeoff", 5.0], ["afterburner", 99]],
  // §4.1 (variety study): GCI intercept and the tail gunner
  // the GCI room has no source (and its line is not recorded): the MiG climbing out of the deck under the moon instead
  "27": [["migClimb", 3.5], ["migChase", 99]],
  "28": [["reverse", 99]],
  "29": [["headOnMig", 2.0], ["headOn", 4.6], ["break", 99]] /* splitY dropped: subject < 8 % (QA 2/12) */,
  "31": [["sizeCross", 6.0], ["moonCross", 99]],
  "32": [["gunner-target", 6.5], ["gunner-reverse", 99]],
  // §4.2: bombs → the ground (≥ 2 ground shots per release)
  "33": [["bayBelow", 99]],
  "34": [["bayRacks", 2.0], ["bombString", 4.5], ["yard-impact", 99]],
  // rule 6 (QA 2/12): two ground shots after the release (yard, then the wide string) before going back up to the sky
  "35": [["impact-wide", 2.6], ["cityFlashes", 99]],
  "36": [["uyno-morning", 99]],
  "43": [["panorama", 2.5], ["mapEnd", 99]],
  "44": [["phulo-fields", 7.0], ["roofRumble", 12.5], ["phulo-fields", 18.0, true], ["phulo-low", 99]], // owner 2/12: 5:56 bland → second, low angle
};
export const WPS = 2.4;
// The recorded narration drives the timing (owner approved script v3; assets/audio/b02-p2, copied to public/battle3d/voice-b02p2).
import { VOICE_JSON } from "./voice";
export const VOICE: Record<string, { file: string; dur: number }> = VOICE_JSON.voice as unknown as Record<string, { file: string; dur: number }>;
/** map line 4: word times (s from the start of the voice clip) of "northwest", "Tam Đảo", "Hòa Lạc", "west and northwest" */
export const MAP_CUES = VOICE_JSON.mapCues;
const LEAD = 0.15, TAIL = 0.2; // breath before / after each line (s)
/** Lines with no recorded voice (not verified, owner 2/12/2026): picture + SFX only, short. */
const UNVOICED: Record<number, number> = { 14: 3.5, 28: 3.0, 41: 2.0 };
export type Seg = { id: string; from: number; dur: number; line: number | string; offset?: number };
export type LineT = Line & { from: number; dur: number; voiceFrom: number; voiceTo: number; file?: string };
/** Line lengths from the recorded voice: LEAD + clip + TAIL (unvoiced lines fixed); shots split by their listed seconds. */
/** `override`: per-line cut plans that replace PLAN (used by the 9:16 Short; line lengths never change). */
export type CutPlan = Record<string, [string, number, boolean?][]>;
export const layout = (fps = 30, override: CutPlan = {}) => {
  let f = 0;
  const lines: LineT[] = [];
  const segs: Seg[] = [];
  LINES.forEach((l) => {
    const v = VOICE[String(l.n)];
    const dur = Math.round((v ? LEAD + v.dur + TAIL : UNVOICED[Number(l.n)] ?? 3) * fps);
    const listed = l.shots.reduce((a, s) => a + s[1], 0);
    let g = f;
    const plan = override[String(l.n)] ?? PLAN[String(l.n)];
    if (plan) {
      // explicit cutaways (pacing): [id, until s from the line start, continue the same clip?]
      const firstAt: Record<string, number> = {};
      plan.forEach(([id, until, cont], j) => {
        const end = j === plan.length - 1 ? f + dur : f + Math.round(until * fps);
        if (firstAt[id] === undefined) firstAt[id] = g;
        segs.push({ id, from: g, dur: end - g, line: l.n, offset: cont ? g - firstAt[id] : undefined });
        g = end;
      });
    } else
    l.shots.forEach(([id, sec], j) => {
      // the radar-room wide shot stays ≤ 2 s (crew hands do not grip yet): the rest of the line goes to the scope
      const d = j === l.shots.length - 1 ? f + dur - g : id === "radarRoom" ? Math.min(60, Math.round((dur * sec) / listed)) : Math.round((dur * sec) / listed);
      const prev = segs[segs.length - 1];
      if (prev && prev.id === id) prev.dur += d; // panorama spans lines 42–43
      else segs.push({ id, from: g, dur: d, line: l.n });
      g += d;
    });
    // pacing (QA-3 R10): a shot held longer than ~5.5 s is split, the second part cut to a related angle
    for (let q = segs.length - 1; !plan && q >= 0 && segs[q].from >= f; q--) {
      const sg = segs[q], alt = ALT_SHOT[sg.id];
      if (!alt || sg.dur <= 165) continue;
      const d1 = Math.round(sg.dur * 0.55);
      segs.splice(q + 1, 0, { id: alt, from: sg.from + d1, dur: sg.dur - d1, line: sg.line });
      sg.dur = d1;
    }
    const vf = f + Math.round(LEAD * fps);
    lines.push({ ...l, from: f, dur, voiceFrom: vf, voiceTo: v ? vf + Math.round(v.dur * fps) : vf, file: v?.file });
    f += dur;
  });
  return { lines, segs, total: f };
};
export const part2Frames = () => layout(30).total;
