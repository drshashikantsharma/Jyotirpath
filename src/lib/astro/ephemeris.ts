import "server-only";
import sweph from "sweph";
import type { Planet } from "./constants";

const C = sweph.constants;
// Moshier analytical ephemeris: built in, no data files, sub-arcsecond for planets, ample for astrology.
const FLAGS = C.SEFLG_MOSEPH | C.SEFLG_SIDEREAL | C.SEFLG_SPEED;
sweph.set_sid_mode(C.SE_SIDM_LAHIRI, 0, 0);

const IDS: Record<Exclude<Planet, "Ketu">, number> = {
  Sun: C.SE_SUN,
  Moon: C.SE_MOON,
  Mars: C.SE_MARS,
  Mercury: C.SE_MERCURY,
  Jupiter: C.SE_JUPITER,
  Venus: C.SE_VENUS,
  Saturn: C.SE_SATURN,
  Rahu: C.SE_MEAN_NODE, // mean node, the usual default in Indian practice
};

export function julianDay(d: Date): number {
  const h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + d.getUTCMilliseconds() / 3.6e6;
  return sweph.julday(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), h, C.SE_GREG_CAL);
}

export function jdToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86_400_000);
}

export type Position = { lon: number; speed: number };

export function siderealPositions(d: Date): Record<Planet, Position> {
  const jd = julianDay(d);
  const out = {} as Record<Planet, Position>;
  for (const [name, id] of Object.entries(IDS)) {
    const r = sweph.calc_ut(jd, id, FLAGS);
    if (r.error && r.flag < 0) throw new Error(r.error);
    out[name as Planet] = { lon: r.data[0], speed: r.data[3] };
  }
  out.Ketu = { lon: (out.Rahu.lon + 180) % 360, speed: out.Rahu.speed };
  return out;
}

export function siderealAscendant(d: Date, lat: number, lon: number): number {
  const r = sweph.houses_ex2(julianDay(d), C.SEFLG_SIDEREAL, lat, lon, "W");
  return r.data.points[0];
}

export function ayanamsa(d: Date): number {
  return sweph.get_ayanamsa_ut(julianDay(d));
}

/** Next sunrise/sunset after `from` at a place (upper limb, standard refraction). */
export function riseSet(from: Date, lat: number, lon: number, which: "rise" | "set"): Date | null {
  const r = sweph.rise_trans(
    julianDay(from),
    C.SE_SUN,
    null,
    C.SEFLG_MOSEPH,
    which === "rise" ? C.SE_CALC_RISE : C.SE_CALC_SET,
    [lon, lat, 0],
    1013.25,
    15,
  );
  return r.flag === -2 || r.flag < 0 ? null : jdToDate(r.data);
}
