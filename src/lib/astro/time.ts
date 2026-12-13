/** Offset in minutes of an IANA zone at a given UTC instant (uses the runtime's tz database, so historical offsets are respected). */
export function tzOffsetMinutes(tz: string, at: Date): number {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")!.value; // "GMT+05:30" or "GMT"
  const m = part.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 0;
  const v = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === "-" ? -v : v;
}

/** Local wall time at a place → UTC instant. Two passes handle DST/historical changes. */
export function localToUtc(date: string, time: string, tz: string): Date {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  let off = tzOffsetMinutes(tz, new Date(naive));
  off = tzOffsetMinutes(tz, new Date(naive - off * 60_000));
  return new Date(naive - off * 60_000);
}

export function fmtInTz(d: Date, tz: string, opts: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: tz, ...opts }).format(d);
}
