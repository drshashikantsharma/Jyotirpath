import { NAKSHATRAS, SIGNS } from "@/lib/astro/constants";
import type { Dict } from ".";

/** Localizes a canonical astrology label: sign, nakshatra, planet, or any term in the dictionary. */
export function label(t: Dict, s: string): string {
  const si = SIGNS.indexOf(s);
  if (si >= 0) return t.signs[si];
  const ni = NAKSHATRAS.indexOf(s);
  if (ni >= 0) return t.nakshatras[ni];
  return t.planets[s] ?? t.terms[s] ?? s;
}
