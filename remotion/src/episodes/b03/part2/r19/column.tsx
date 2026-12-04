// The GM 100 column on Route 19 at event time t: every unit placed on the graded road from columnS (geo.ts), towed guns hitched to
// their truck's pintle, wheels turning with distance. Drivers only for the units named in `drivers` (cost; far cabs are in shade).
import React from "react";
import { columnS, COLUMN, BURN_IDX, T_BURN } from "./geo";
import { R19 } from "./terrain";
import { GUN, JEEP, OnRoad, Truck, Jeep, TowedGun, TRUCK, HalfTrack, HALFTRACK } from "./vehicles";
import { TruckFire } from "./fx";
import { placeOnRoad } from "./vehicles";

export const Column: React.FC<{ r: R19; t: number; drivers?: number[]; only?: number[]; fire?: boolean }> = ({ r, t, drivers = [], only, fire = true }) => {
  const S = columnS(t);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < COLUMN.length; i++) {
    if (only && !only.includes(i)) continue;
    const kind = COLUMN[i], s = S[i];
    const burnt = i === BURN_IDX && t > T_BURN ? Math.min(1, (t - T_BURN) / 2) : 0;
    if (kind === "jeep") {
      out.push(
        <OnRoad key={i} road={r.road} s={s} a={JEEP.a} b={JEEP.b}>
          <Jeep dist={s} t={t} seed={4 + i * 5} />
        </OnRoad>,
      );
      continue;
    }
    if (kind === "halftrack") {
      out.push(
        <OnRoad key={i} road={r.road} s={s} a={HALFTRACK.a} b={HALFTRACK.b}>
          <HalfTrack dist={s} />
        </OnRoad>,
      );
      continue;
    }
    out.push(
      <OnRoad key={i} road={r.road} s={s} a={TRUCK.a} b={TRUCK.b}>
        <Truck dist={s} t={t} seed={4 + i * 5} driver={drivers.includes(i)} burnt={burnt} />
      </OnRoad>,
    );
    if (kind === "gunTruck") {
      // lunette on the pintle (~3.55 m behind the truck origin); gun axle a trail length further back
      const sp = s + -3.55, sg = sp - GUN.trail;
      out.push(
        <OnRoad key={i + "g"} road={r.road} s={sg} a={GUN.trail} b={0.001}>
          <TowedGun dist={sg} />
        </OnRoad>,
      );
    }
  }
  if (fire && t > T_BURN && (!only || only.includes(BURN_IDX))) {
    const P = placeOnRoad(r.road, S[BURN_IDX] - 1.8, 1, 1);
    out.push(<TruckFire key="fire" at={P.pos} t={t} scale={1.5} />);
  }
  return <group>{out}</group>;
};
