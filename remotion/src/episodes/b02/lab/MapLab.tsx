// MapLab: the four b02 part maps redrawn with the shared WarRoomMap (components/battle3d/map/warRoomMap.tsx).
// Content is copied from each part's current map (sources and caveats are in those files):
//   p1  Part 1 routeMap.tsx "west": Guam → west → split into North Vietnam, return to Guam, U-Tapao (RT1, RT2; tracks schematic)
//   p2  Part 2 mapRoutes.tsx: night 1, waves in from the NW over Tam Đảo, targets Hòa Lạc first, exits W/NW (RT3–RT6; no turn drawn)
//   p3  Part 3 maps.tsx MapFourDirections: night 8, four directions at once (Rock pp.121–123; DVT2)
//   p4  Part 4 mapDesoto.tsx: Desoto 3, 27 Dec 1972 afternoon, Miếu Môn ambush (DF1; positions approximate)
// Timings here are demo timings over 10 s; the parts drive t0/t1 from their voice cues.
import React from "react";
import { LonLat, WarRoomMap } from "../../../components/battle3d/map/warRoomMap";

export type MapLabProps = { shot: "p1" | "p2" | "p3" | "p4" };

const P1: React.FC = () => {
  const guam: LonLat = [144.8, 13.45], hanoi: LonLat = [105.85, 21.03], utapao: LonLat = [101.0, 12.68];
  const west: LonLat[] = [guam, [135, 14.6], [125, 15.6], [117, 15.9], [110.3, 15.6]];
  const fan: LonLat[][] = [
    [[110.3, 15.6], [106.4, 16.0], [104.3, 17.4], [103.9, 18.7]],
    [[110.3, 15.6], [107.0, 16.5], [105.6, 17.8], [105.4, 18.5]],
    [[110.3, 15.6], [108.2, 16.5], [107.0, 17.5]],
  ];
  const home: LonLat[] = [[106.6, 17.6], [107.4, 16.2], [108.6, 13.6], [113, 11.2], [124, 10.6], [136, 12.0], guam];
  return (
    <WarRoomMap
      cam={[{ t: 0, lon: 126, lat: 17.2, span: 56 }, { t: 10, lon: 121, lat: 16.8, span: 50 }]}
      push={0}
      routes={[
        { pts: west, t0: 0.6, t1: 3.6, width: 6 },
        ...fan.map((p, i) => ({ pts: p, t0: 3.8 + i * 0.35, t1: 5.6 + i * 0.35, width: 4 })),
        { pts: home, t0: 6.6, t1: 9.2, tone: "glow" as const, width: 4.5 },
      ]}
      rings={[{ at: [131, 19.0], km: 280, t0: 2.2, label: "refuelling (approx.)", labelDeg: 270, fill: 0.05 }]}
      markers={[
        { at: guam, kind: "base", label: "GUAM", t0: 0, dx: -24, dy: 46, anchor: "end" },
        { at: [127.77, 26.35], kind: "dot", label: "Okinawa", t0: 2.4 },
        { at: [121.0, 23.7], kind: "dot", label: "Taiwan", t0: 2.6, anchor: "end", dx: -20 },
        { at: [120.6, 15.2], kind: "dot", label: "Philippines", t0: 2.8, dy: 36 },
        { at: utapao, kind: "base", label: "U-Tapao", sub: "route not shown", t0: 7.2, dy: 44 },
      ]}
      highlight={{ at: hanoi, label: "HÀ NỘI", t0: 0.3, anchor: "end", dx: -34, dy: -22, big: true }}
      legend={[
        { kind: "line", text: "B-52 force from Guam, 18 Dec 1972" },
        { kind: "glow", text: "Return (most sorties)" },
        { kind: "ring", text: "Tanker refuelling (area approx.)" },
        { kind: "base", text: "Air base" },
      ]}
      date="18 DEC 1972"
    />
  );
};

const P2: React.FC = () => {
  const T: Record<string, LonLat> = { hoaLac: [105.523, 21.007], phucYen: [105.807, 21.221], kinhNo: [105.848, 21.135], yenVien: [105.92, 21.084], kep: [106.262, 21.395] };
  const tam: LonLat = [105.64, 21.47];
  const IN: LonLat[][] = [
    [[105.0, 21.62], [105.35, 21.2], T.hoaLac],
    [[105.25, 21.78], tam, [105.75, 21.3], T.phucYen],
    [[105.35, 21.82], [105.7, 21.52], T.kinhNo],
    [[105.45, 21.85], [105.8, 21.55], T.yenVien],
    [[105.7, 21.9], [106.05, 21.6], T.kep],
  ];
  const OUT: LonLat[][] = [
    [[105.47, 20.98], [105.05, 20.95]],
    [[105.74, 21.2], [105.2, 21.32]],
    [[105.79, 21.11], [105.2, 21.15]],
    [[105.86, 21.06], [105.2, 21.0]],
    [[106.18, 21.38], [105.6, 21.6]],
  ];
  const names: [keyof typeof T, string, number, number][] = [["phucYen", "Phúc Yên", 20, -16], ["kinhNo", "Kinh Nỗ", 20, -14], ["yenVien", "Yên Viên", 20, 34], ["kep", "Kép", 20, -16]];
  return (
    <WarRoomMap
      cam={{ lon: 105.6, lat: 21.3, span: 1.75 }}
      push={0.06}
      drift={[0.03, 0]}
      tilt={10}
      hide={["hoalac", "noibai", "kep-af", "kep", "phucyen", "yenvien"]}
      routes={[
        ...IN.map((p, i) => ({ pts: p, t0: 0.8 + i * 0.45, t1: 3.6 + i * 0.45 })),
        ...OUT.map((p, i) => ({ pts: p, t0: 6.6 + i * 0.25, t1: 8.4 + i * 0.25, tone: "glow" as const, width: 3.5 })),
      ]}
      markers={names.map(([k, n, dx, dy], i) => ({ at: T[k], kind: "target" as const, label: n, t0: 4.9 + i * 0.4, dx, dy }))}
      highlight={{ at: T.hoaLac, label: "Hòa Lạc", t0: 4.4, anchor: "end", dx: -30, dy: 40 }}
      legend={[
        { kind: "line", text: "B-52 waves in, night 1" },
        { kind: "glow", text: "Out after release" },
        { kind: "target", text: "Target" },
        { kind: "red", text: "First target" },
        { kind: "rail", text: "Railway" },
      ]}
      date="18 DEC 1972"
    />
  );
};

const P3: React.FC = () => {
  const T: Record<string, LonLat> = { gia: [105.885, 21.045], van: [105.842, 20.955], giap: [105.84, 20.988], duc: [105.87, 21.11], kinh: [105.84, 21.14] };
  const W = [
    { pts: [[106.12, 21.27], [106.0, 21.14], T.gia] as LonLat[], name: "Gia Lâm", at: T.gia, dx: 24, dy: 8, t: 1.6 },
    { pts: [[106.12, 20.8], [105.98, 20.88], T.van] as LonLat[], name: "Văn Điển", at: T.van, dx: 24, dy: 40, t: 3.4 },
    { pts: [[105.6, 20.8], [105.72, 20.9], T.giap] as LonLat[], name: "Giáp Nhị", at: T.giap, dx: -24, dy: 10, t: 5.0, anchor: "end" as const },
    { pts: [[105.6, 21.3], [105.74, 21.2], T.duc] as LonLat[], name: "Đức Nội · Kinh Nỗ", at: T.kinh, dx: 24, dy: -16, t: 6.6 },
  ];
  return (
    <WarRoomMap
      cam={{ lon: 105.86, lat: 21.04, span: 0.66 }}
      push={-0.05}
      tilt={8}
      hide={["gialam", "noibai", "yenvien"]}
      routes={[
        ...W.map((w) => ({ pts: w.pts, t0: 0.4, t1: 1.6, width: 2.5, dash: true, head: false, opacity: 0.45 })),
        ...W.map((w) => ({ pts: w.pts, t0: w.t - 0.4, t1: w.t + 1.0, width: 5.5 })),
        { pts: [[105.62, 21.12], [105.78, 21.3]] as LonLat[], t0: 0.8, t1: 2.0, width: 2.5, dash: true, opacity: 0.5, tone: "faint" as const },
      ]}
      markers={[
        ...W.map((w) => ({ at: w.at, kind: "target" as const, label: w.name, t0: w.t + 0.5, dx: w.dx, dy: w.dy, anchor: w.anchor })),
        { at: T.duc, kind: "target" as const, t0: 7.1 },
      ]}
      labels={[
        { at: [105.71, 21.16], text: "to Thái Nguyên ↑", italic: true, size: 22, t0: 1.5, tone: "faint" },
        { at: [106.02, 20.96], text: "to Hải Phòng →", italic: true, size: 22, t0: 1.5, tone: "faint" },
      ]}
      legend={[
        { kind: "line", text: "B-52 waves into Hanoi, night 8" },
        { kind: "target", text: "Target" },
        { kind: "faint", text: "Other waves (elsewhere)" },
      ]}
      date="26 DEC 1972 · NIGHT 8"
    />
  );
};

const P4: React.FC = () => {
  const HN: LonLat = [105.852, 21.028], MM: LonLat = [105.72, 20.69], ENG: LonLat = [105.47, 20.71];
  return (
    <WarRoomMap
      cam={{ lon: 105.68, lat: 20.86, span: 1.0 }}
      push={0.1}
      drift={[-0.04, -0.03]}
      hide={["hoalac"]}
      routes={[
        { pts: [[105.95, 20.66], [105.72, 20.69], ENG], t0: 3.0, t1: 6.0 },
        { pts: [MM, [105.6, 20.72], [105.52, 20.715]], t0: 6.6, t1: 8.2, tone: "glow", width: 3.5 },
      ]}
      rings={[
        { at: HN, km: 56, t0: 0.6, label: "~35 mi (56 km) from Hà Nội", labelDeg: 200, fill: 0 },
        { at: ENG, km: 4, t0: 8.2, label: "engagement area", tone: "gold", labelDeg: 90, fill: 0.12 },
      ]}
      markers={[{ at: MM, kind: "airstrip", label: "Miếu Môn", sub: "(Mew Mon) · dirt airstrip, approx.", t0: 1.4, anchor: "end", dx: -28, dy: 44, pulse: true }]}
      legend={[
        { kind: "line", text: "U.S. F-4 flight (Desoto)" },
        { kind: "glow", text: "VPAF MiG-21" },
        { kind: "airstrip", text: "Dirt airstrip" },
      ]}
      date="27 DEC 1972 · AFTERNOON"
    />
  );
};

export const MapLab: React.FC<MapLabProps> = ({ shot }) => (shot === "p1" ? <P1 /> : shot === "p2" ? <P2 /> : shot === "p3" ? <P3 /> : <P4 />);
