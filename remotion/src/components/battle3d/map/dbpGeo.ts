// Điện Biên Phủ strongpoints, routes and siege timeline for the map scenes.
// Values copied from episodes/b01-dien-bien-phu/dbp-geo.json (compiled 2026-12-01); sources and confidence
// levels are in that JSON and in episodes/b01-dien-bien-phu/sources.md (facts G1–G12, T1–T11, R1–R4).
// Do not edit numbers here without updating the JSON. Every position is an estimate (no georeferenced 1954 map yet):
// keep the on-screen "positions approximate" footer.
// Several coordinates come from OpenStreetMap (ODbL): credit "© OpenStreetMap contributors" in the video description.

export type Conf = "high" | "medium" | "low" | "schematic";
export type Member = { id: string; name: string; lon: number; lat: number; conf: Conf };
export type SpGroup = {
  id: string;
  name: string; // on-screen label (Inter: may carry diacritics)
  /** where the main marker and label sit (the best-sourced member) */
  lon: number;
  lat: number;
  members: Member[];
  dx: number;
  dy: number;
  anchor: "start" | "middle" | "end";
};

/** Framing centre agreed with the 3D terrain shot (not a historical point). */
export const TOWN = { lon: 103.017, lat: 21.385 };

/** PC GONO, de Castries' command post (dbp-geo.json "hq", confidence high). */
export const HQ = { lon: 103.011, lat: 21.385 };

/** Main airstrip, 1 150 m × 30 m (Peccavet JM 25/11/1953); ends placed on today's runway axis (confidence low). */
export const AIRSTRIP: { a: [number, number]; b: [number, number] } = {
  a: [103.0028, 21.3915], // north end
  b: [103.0055, 21.3815], // south end
};

const m = (id: string, name: string, lon: number, lat: number, conf: Conf): Member => ({ id, name, lon, lat, conf });

export const STRONGPOINTS: SpGroup[] = [
  {
    id: "gabrielle", name: "GABRIELLE", lon: 103.007, lat: 21.422, dx: 0, dy: 34, anchor: "middle", // below: clear of the legend
    members: [m("gabrielle", "Gabrielle (Độc Lập)", 103.007, 21.422, "high")],
  },
  {
    id: "beatrice", name: "BÉATRICE", lon: 103.0245, lat: 21.4055, dx: 20, dy: 7, anchor: "start",
    members: [m("beatrice", "Béatrice (Him Lam)", 103.0245, 21.4055, "high")],
  },
  {
    id: "annemarie", name: "ANNE-MARIE", lon: 102.995, lat: 21.4, dx: -20, dy: 7, anchor: "end",
    members: [m("am12", "Anne-Marie 1-2 (Bản Kéo)", 102.995, 21.4, "low")],
  },
  {
    // Anne-Marie 3 and 4 were renamed Huguette 6 and 7 on 17 March 1954 (Peccavet JM)
    id: "huguette", name: "HUGUETTE", lon: 102.999, lat: 21.388, dx: -22, dy: -10, anchor: "end", // raised: the May arrow to Huguette 3 comes in below it
    members: [
      m("h1", "Huguette 1 (206)", 102.999, 21.388, "low"),
      m("h2", "Huguette 2", 103.0, 21.386, "schematic"),
      m("h3", "Huguette 3", 102.9985, 21.384, "schematic"),
      m("h4", "Huguette 4", 103.0, 21.3825, "schematic"),
      m("h5", "Huguette 5", 103.001, 21.39, "schematic"),
      m("h6", "Anne-Marie 3 / Huguette 6 (105)", 103.0025, 21.3945, "low"),
      m("h7", "Anne-Marie 4 / Huguette 7", 102.996, 21.392, "low"),
    ],
  },
  {
    id: "dominique", name: "DOMINIQUE", lon: 103.0185, lat: 21.3926, dx: 26, dy: 2, anchor: "start",
    members: [
      m("d1", "Dominique 1 (E)", 103.015, 21.3955, "medium"),
      m("d2", "Dominique 2 (D1)", 103.0185, 21.3926, "medium"),
      m("d3", "Dominique 3 (505)", 103.014, 21.39, "low"),
      m("d5", "Dominique 5", 103.02, 21.39, "low"),
    ],
  },
  {
    id: "eliane", name: "ÉLIANE", lon: 103.0176, lat: 21.3831, dx: 26, dy: 7, anchor: "start",
    members: [
      m("e1", "Éliane 1 (C1)", 103.0185, 21.3872, "high"),
      m("e4", "Éliane 4 (C2)", 103.0172, 21.3855, "low"),
      m("e2", "Éliane 2 (A1)", 103.0176, 21.3831, "high"),
      m("e10", "Éliane 10 (506)", 103.0135, 21.383, "schematic"),
    ],
  },
  {
    id: "claudine", name: "CLAUDINE", lon: 103.008, lat: 21.379, dx: 0, dy: 34, anchor: "middle",
    members: [m("claudine", "Claudine", 103.008, 21.379, "low")],
  },
  {
    id: "isabelle", name: "ISABELLE", lon: 103.008, lat: 21.331, dx: 22, dy: 7, anchor: "start",
    members: [m("isabelle", "Isabelle (Hồng Cúm)", 103.008, 21.331, "low")],
  },
];

/**
 * Siege steps shown on the map (dbp-geo.json "timeline", level V, status "đạt").
 * `fall` = member ids shown as lost from this step on; `contested` = group ids shown under attack.
 */
export const SIEGE_STEPS: { id: string; date: string; fall?: string[]; contested?: string[] }[] = [
  { id: "mar13", date: "13 MARCH 1954", fall: ["beatrice"] }, // T1
  { id: "mar15", date: "15 MARCH 1954", fall: ["gabrielle"] }, // T2
  { id: "mar17", date: "17 MARCH 1954", fall: ["am12"] }, // T3
  { id: "mar30", date: "30 MARCH 1954", fall: ["d1", "d2", "e1"], contested: ["dominique", "eliane"] }, // T5
  { id: "apr", date: "APRIL 1954", fall: ["h6", "h1"], contested: ["huguette"] }, // T6 (18 Apr), T7 (23 Apr)
  { id: "may1", date: "1 MAY 1954", contested: ["claudine", "isabelle"] }, // T8
  {
    // T9–T11: A1 falls 04:00 on 7 May, command post taken ~17:30; Isabelle during the night of 7–8 May
    id: "may7",
    date: "7–8 MAY 1954",
    fall: ["d3", "d5", "e2", "e4", "e10", "h2", "h3", "h4", "h5", "h7", "claudine", "isabelle"],
  },
];

/**
 * Việt Minh supply road (dbp-geo.json routes "vm-supply"; sources.md R1–R3; order of points sourced, legs simplified).
 * Drawn from Yên Bái only: the eastern part (Khánh Khê, Lạng Sơn) is left off so the map does not suggest a
 * China-border link, which no source supports (R1: `[CHƯA KIỂM CHỨNG]`).
 */
export const VM_SUPPLY_ROAD: [number, number][] = [
  [104.912, 21.722], // Yên Bái
  [104.761, 21.346], // Đèo Lũng Lô
  [104.161, 21.132], // Cò Nòi (joins Route 41)
  [103.914, 21.327], // Sơn La
  [103.421, 21.589], // Tuần Giáo
  [103.0245, 21.4055], // Điện Biên Phủ (Him Lam)
];

/** French air bridge from Hanoi (routes "fr-airbridge-hanoi"): Gia Lâm → Điện Biên Phủ. */
export const AIR_BRIDGE = { from: [105.8883, 21.0405] as [number, number], to: [103.011, 21.385] as [number, number] };
// No distance on screen: sources give ~250 km vs ~301 km computed (sources.md R4 note). Do not add one.

/** Main airstrip length, sources.md G7 (Peccavet, JM 25/11/1953, via excerpt; level V, 1 source). */
export const AIRSTRIP_LENGTH_LABEL = "1,150 M";

// ---------------------------------------------------------------- added 2026-12-01 (detailed siege map)

/** Nậm Rốm (Nam Youm) river, today's course (dbp-geo.json "river", OSM, simplified; sources.md G9). */
export const NAM_ROM: [number, number][] = [
  [103.0146, 21.4171], [103.011, 21.4044], [103.0134, 21.3814], [102.9997, 21.353], [103.0071, 21.3471],
  [103.0054, 21.3362], [103.0104, 21.3313], [102.999, 21.3166], [103.0035, 21.314], [102.9973, 21.3065], [103.0032, 21.2959],
];

/**
 * Route 41 into the valley, SCHEMATIC (sources.md R2, R3): from Tuần Giáo (north-east, off screen) past Him Lam (Béatrice),
 * along hill F (old Route 41, today Võ Nguyên Giáp street) to the centre near the Mường Thanh bridge.
 * The legs between these points are simplified; the road also carried the Việt Minh supply traffic up to their lines.
 */
export const ROUTE_41: [number, number][] = [
  [103.16, 21.462], // towards Tuần Giáo (bearing only)
  [103.085, 21.43],
  [103.045, 21.414],
  [103.0262, 21.4035], // Him Lam
  [103.022, 21.392],
  [103.0205, 21.3845], // hill F
  [103.0135, 21.3852], // near the bridge
];

/**
 * Việt Minh divisions (sources.md F1, F2). Positions are SCHEMATIC sector markers around the valley,
 * not unit locations: 312 north-east (Him Lam, Độc Lập, later Dominique), 316 east (Éliane), 308 north-west and
 * west (Độc Lập with regiment 88, then the airstrip in April), 304 south (Hồng Cúm / Isabelle),
 * 351 heavy (artillery-engineer) division, guns spread around the hills.
 */
export const VM_DIVISIONS: { id: string; label: string; kind: "infantry" | "heavy"; lon: number; lat: number; labelSide: "right" | "left" | "below" | "above" }[] = [
  { id: "312", label: "312", kind: "infantry", lon: 103.05, lat: 21.432, labelSide: "right" },
  { id: "316", label: "316", kind: "infantry", lon: 103.05, lat: 21.381, labelSide: "right" },
  { id: "308", label: "308", kind: "infantry", lon: 102.968, lat: 21.41, labelSide: "left" },
  { id: "304", label: "304", kind: "infantry", lon: 102.978, lat: 21.338, labelSide: "left" },
  { id: "351", label: "351 HEAVY", kind: "heavy", lon: 103.062, lat: 21.405, labelSide: "below" }, // below: "right" ran off the frame edge
];

/**
 * French Union units whose identity on a strongpoint is sourced (sources.md F3). Others get an unlabelled symbol.
 * Béatrice: III/13e DBLE (Legion); Gabrielle: V/7e RTA (Algerian rifles); Anne-Marie: 3rd Thai battalion (BT 3).
 */
export const FR_UNITS: { sp: string; label: string; dx: number; dy: number }[] = [
  { sp: "beatrice", label: "III/13 DBLE", dx: 0, dy: -44 },
  { sp: "gabrielle", label: "V/7 RTA", dx: 0, dy: -44 },
  { sp: "annemarie", label: "BT 3", dx: 0, dy: -44 },
];
