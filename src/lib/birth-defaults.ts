import "server-only";
import type { DB } from "./types";

/** The client's most recent birth details, to prefill forms. */
export function lastBirth(db: DB, userId: string) {
  const items = [...db.bookings, ...db.questions].filter((x) => x.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const b = items[0]?.birth;
  if (!b) return undefined;
  return { name: b.name, dob: b.dob, tob: b.tob, place: b.place, lat: b.lat != null ? String(b.lat) : "", lon: b.lon != null ? String(b.lon) : "", tz: b.tz ?? "" };
}
