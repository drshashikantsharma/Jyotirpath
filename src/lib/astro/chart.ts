import "server-only";
import { DASHA_ORDER, DASHA_YEARS, NAK_SPAN, NAKSHATRAS, PLANETS, SIGN_LORD, nakOf, norm, padaOf, signOf, type Planet } from "./constants";
import { ayanamsa, siderealAscendant, siderealPositions } from "./ephemeris";
import { localToUtc } from "./time";

export type BirthInput = { name?: string; dob: string; tob: string; lat: number; lon: number; tz: string; place?: string };

export type PlanetRow = {
  planet: Planet;
  lon: number;
  sign: number;
  house: number; // whole-sign from lagna, 1..12
  nakshatra: string;
  pada: number;
  retro: boolean;
  navamsaSign: number;
};

export type DashaPeriod = { lord: Planet; start: string; end: string; sub: { lord: Planet; start: string; end: string }[] };

export type Chart = {
  utc: string;
  ayanamsa: number;
  lagna: { lon: number; sign: number; nakshatra: string; pada: number; navamsaSign: number };
  planets: PlanetRow[];
  moonSign: number;
  moonNakshatra: number;
  dashas: DashaPeriod[];
  manglik: { fromLagna: boolean; fromMoon: boolean; marsHouse: number; marsHouseFromMoon: number };
};

/** D9: each sign is split into nine 3°20′ parts; counting starts from Aries/Capricorn/Libra/Cancer for fire/earth/air/water. */
export function navamsaSign(lon: number): number {
  const s = signOf(lon);
  const part = Math.floor((norm(lon) % 30) / (30 / 9));
  const start = [0, 9, 6, 3][s % 4];
  return (start + part) % 12;
}

const YEAR_MS = 365.25 * 86_400_000;

export function vimshottari(moonLon: number, birth: Date, count = 9): DashaPeriod[] {
  const nak = nakOf(moonLon);
  const frac = (norm(moonLon) % NAK_SPAN) / NAK_SPAN;
  let idx = nak % 9;
  let start = birth.getTime() - frac * DASHA_YEARS[DASHA_ORDER[idx]] * YEAR_MS;
  const out: DashaPeriod[] = [];
  for (let i = 0; i < count; i++, idx = (idx + 1) % 9) {
    const lord = DASHA_ORDER[idx];
    const len = DASHA_YEARS[lord] * YEAR_MS;
    const sub: DashaPeriod["sub"] = [];
    let s = start;
    for (let j = 0; j < 9; j++) {
      const sl = DASHA_ORDER[(idx + j) % 9];
      const sLen = (len * DASHA_YEARS[sl]) / 120;
      sub.push({ lord: sl, start: new Date(s).toISOString(), end: new Date(s + sLen).toISOString() });
      s += sLen;
    }
    out.push({ lord, start: new Date(start).toISOString(), end: new Date(start + len).toISOString(), sub });
    start += len;
  }
  return out;
}

const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];

export function computeChart(b: BirthInput): Chart {
  const utc = localToUtc(b.dob, b.tob, b.tz);
  const pos = siderealPositions(utc);
  const asc = siderealAscendant(utc, b.lat, b.lon);
  const lagnaSign = signOf(asc);
  const planets: PlanetRow[] = PLANETS.map((p) => {
    const { lon, speed } = pos[p];
    const sign = signOf(lon);
    return {
      planet: p,
      lon,
      sign,
      house: ((sign - lagnaSign + 12) % 12) + 1,
      nakshatra: NAKSHATRAS[nakOf(lon)],
      pada: padaOf(lon),
      // Mean nodes always move backwards, so retrograde is only meaningful for true planets.
      retro: p !== "Rahu" && p !== "Ketu" && speed < 0,
      navamsaSign: navamsaSign(lon),
    };
  });
  const moon = pos.Moon.lon;
  const marsSign = signOf(pos.Mars.lon);
  const marsHouse = ((marsSign - lagnaSign + 12) % 12) + 1;
  const marsHouseFromMoon = ((marsSign - signOf(moon) + 12) % 12) + 1;
  return {
    utc: utc.toISOString(),
    ayanamsa: ayanamsa(utc),
    lagna: { lon: asc, sign: lagnaSign, nakshatra: NAKSHATRAS[nakOf(asc)], pada: padaOf(asc), navamsaSign: navamsaSign(asc) },
    planets,
    moonSign: signOf(moon),
    moonNakshatra: nakOf(moon),
    dashas: vimshottari(moon, utc),
    manglik: {
      fromLagna: MANGLIK_HOUSES.includes(marsHouse),
      fromMoon: MANGLIK_HOUSES.includes(marsHouseFromMoon),
      marsHouse,
      marsHouseFromMoon,
    },
  };
}

export const lordOf = (sign: number) => SIGN_LORD[sign];
