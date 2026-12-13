import type { BirthInput } from "./chart";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function validTz(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Reads birth details from query params (optionally prefixed), or null if incomplete/invalid. */
export function birthFromParams(sp: SP, prefix = ""): (BirthInput & { name: string; place: string }) | null {
  const g = (k: string) => one(sp[prefix + k]);
  const lat = Number(g("lat"));
  const lon = Number(g("lon"));
  const tz = g("tz");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g("dob")) || !/^\d{2}:\d{2}$/.test(g("tob"))) return null;
  if (!g("lat") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  if (!validTz(tz)) return null;
  return { name: g("name").slice(0, 80), dob: g("dob"), tob: g("tob"), lat, lon, tz, place: g("place").slice(0, 120) };
}

export function birthQuery(b: { name: string; dob: string; tob: string; place: string; lat?: number; lon?: number; tz?: string }) {
  const q = new URLSearchParams({ name: b.name, dob: b.dob, tob: b.tob, place: b.place, lat: String(b.lat ?? ""), lon: String(b.lon ?? ""), tz: b.tz ?? "" });
  return q.toString();
}
