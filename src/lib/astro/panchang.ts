import "server-only";
import { KARANAS_MOVABLE, NAK_SPAN, NAKSHATRAS, TITHIS, VARAS, YOGAS, norm } from "./constants";
import { riseSet, siderealPositions } from "./ephemeris";
import { localToUtc } from "./time";

type Limb = { name: string; endsAt: string | null };

export type Panchang = {
  date: string;
  tz: string;
  sunrise: string | null;
  sunset: string | null;
  vara: string;
  paksha: "Shukla" | "Krishna";
  tithi: Limb;
  nakshatra: Limb;
  yoga: Limb;
  karana: Limb;
  rahuKaal: [string, string] | null;
  yamaganda: [string, string] | null;
  gulika: [string, string] | null;
  abhijit: [string, string] | null;
};

const elong = (d: Date) => {
  const p = siderealPositions(d);
  return { diff: norm(p.Moon.lon - p.Sun.lon), sum: norm(p.Moon.lon + p.Sun.lon), moon: p.Moon.lon };
};

const tithiIdx = (d: Date) => Math.floor(elong(d).diff / 12);
const nakIdx = (d: Date) => Math.floor(elong(d).moon / NAK_SPAN);
const yogaIdx = (d: Date) => Math.floor(elong(d).sum / NAK_SPAN);
const karanaIdx = (d: Date) => Math.floor(elong(d).diff / 6);

/** Finds when fn(t) changes from its value at `from`, scanning hourly then bisecting to ~1 minute. */
function nextChange(fn: (d: Date) => number, from: Date, maxHours = 36): Date | null {
  const v0 = fn(from);
  let lo = from.getTime();
  let hi = lo;
  for (let h = 1; h <= maxHours; h++) {
    hi = lo + 3_600_000;
    if (fn(new Date(hi)) !== v0) break;
    lo = hi;
    if (h === maxHours) return null;
  }
  while (hi - lo > 60_000) {
    const mid = (lo + hi) / 2;
    if (fn(new Date(mid)) === v0) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

function karanaName(k: number) {
  if (k === 0) return "Kimstughna";
  if (k >= 57) return ["Shakuni", "Chatushpada", "Naga"][k - 57];
  return KARANAS_MOVABLE[(k - 1) % 7];
}

// Which eighth of daytime each period falls in, by weekday (Sun..Sat)
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

export function panchang(date: string, lat: number, lon: number, tz: string): Panchang {
  const midnight = localToUtc(date, "00:00", tz);
  const sunrise = riseSet(midnight, lat, lon, "rise");
  const sunset = sunrise ? riseSet(sunrise, lat, lon, "set") : null;
  const at = sunrise ?? localToUtc(date, "06:00", tz); // polar fallback

  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const t = tithiIdx(at);
  const k = karanaIdx(at);
  const iso = (d: Date | null) => (d ? d.toISOString() : null);

  const part = (n: number): [string, string] | null => {
    if (!sunrise || !sunset) return null;
    const len = (sunset.getTime() - sunrise.getTime()) / 8;
    const s = sunrise.getTime() + (n - 1) * len;
    return [new Date(s).toISOString(), new Date(s + len).toISOString()];
  };
  let abhijit: [string, string] | null = null;
  if (sunrise && sunset) {
    const mid = (sunrise.getTime() + sunset.getTime()) / 2;
    const muhurta = (sunset.getTime() - sunrise.getTime()) / 15;
    abhijit = [new Date(mid - muhurta / 2).toISOString(), new Date(mid + muhurta / 2).toISOString()];
  }

  return {
    date,
    tz,
    sunrise: iso(sunrise),
    sunset: iso(sunset),
    vara: VARAS[weekday],
    paksha: t < 15 ? "Shukla" : "Krishna",
    tithi: { name: t === 14 ? "Purnima" : t === 29 ? "Amavasya" : TITHIS[t % 15], endsAt: iso(nextChange(tithiIdx, at)) },
    nakshatra: { name: NAKSHATRAS[nakIdx(at)], endsAt: iso(nextChange(nakIdx, at)) },
    yoga: { name: YOGAS[yogaIdx(at)], endsAt: iso(nextChange(yogaIdx, at)) },
    karana: { name: karanaName(k), endsAt: iso(nextChange(karanaIdx, at, 24)) },
    rahuKaal: part(RAHU[weekday]),
    yamaganda: part(YAMA[weekday]),
    gulika: part(GULIKA[weekday]),
    abhijit,
  };
}
