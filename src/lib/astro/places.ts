import "server-only";
import tzlookup from "@photostructure/tz-lookup";

export type Place = { id: number; label: string; lat: number; lon: number; tz: string };

type City = { cityId: number; name: string; altName: string; country: string; population: number; loc: { coordinates: [number, number] } };

let cities: (City & { key: string })[] | null = null;
const countryName = new Intl.DisplayNames(["en"], { type: "region" });
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

async function load() {
  if (!cities) {
    const all = (await import("all-the-cities")).default as unknown as City[];
    cities = all.map((c) => ({ ...c, key: fold(c.name) })).sort((a, b) => b.population - a.population);
  }
  return cities;
}

/** Prefix search over ~135k towns (population ≥ 1000, GeoNames), biggest first, Indian towns boosted. */
export async function searchPlaces(q: string, limit = 8): Promise<Place[]> {
  const term = fold(q.split(",")[0].trim());
  if (term.length < 2) return [];
  const list = await load();
  const hits: (City & { key: string })[] = [];
  for (const c of list) {
    if (c.key.startsWith(term)) hits.push(c);
    if (hits.length >= 40) break;
  }
  hits.sort((a, b) => (b.country === "IN" ? 1 : 0) - (a.country === "IN" ? 1 : 0) || b.population - a.population);
  return hits.slice(0, limit).map((c) => {
    const [lon, lat] = c.loc.coordinates;
    return { id: c.cityId, label: `${c.name}, ${countryName.of(c.country) ?? c.country}`, lat, lon, tz: tzlookup(lat, lon) };
  });
}
