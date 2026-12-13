import { Suspense } from "react";
import { connection } from "next/server";
import { panchang } from "@/lib/astro/panchang";
import { fmtInTz } from "@/lib/astro/time";
import { istDate, nowMs } from "@/lib/time";
import { PlaceInput } from "@/components/place-input";

export const metadata = { title: "Today's Panchang" };

const DEFAULT = { place: "New Delhi, India", lat: "28.6139", lon: "77.2090", tz: "Asia/Kolkata" };

export default function PanchangPage(props: PageProps<"/panchang">) {
  return (
    <div className="space-y-6">
      <h1 className="h1">Panchang</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <PanchangInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function PanchangInner({ searchParams }: { searchParams: PageProps<"/panchang">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const loc = s("lat") && s("tz") ? { place: s("place"), lat: s("lat"), lon: s("lon"), tz: s("tz") } : DEFAULT;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s("date")) ? s("date") : istDate(new Date(nowMs()));
  let p;
  try {
    p = panchang(date, Number(loc.lat), Number(loc.lon), loc.tz);
  } catch {
    p = panchang(date, Number(DEFAULT.lat), Number(DEFAULT.lon), DEFAULT.tz);
  }
  const t = (iso: string | null) => (iso ? fmtInTz(new Date(iso), p.tz, { hour: "numeric", minute: "2-digit" }) : "-");
  const td = (iso: string | null) => (iso ? fmtInTz(new Date(iso), p.tz, { weekday: "short", hour: "numeric", minute: "2-digit" }) : "-");
  const range = (r: [string, string] | null) => (r ? `${t(r[0])} – ${t(r[1])}` : "-");

  return (
    <div className="space-y-6">
      <form method="get" className="card grid items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
        <div>
          <label className="label">Place</label>
          <PlaceInput defaultValue={loc} />
        </div>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input className="input" type="date" id="date" name="date" defaultValue={date} />
        </div>
        <button className="btn">Show</button>
      </form>

      <p className="text-muted">
        {fmtInTz(new Date(`${date}T12:00:00Z`), "UTC", { dateStyle: "full" })} · {loc.place} · values at sunrise, times in {p.tz}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="h2">Panchang</h2>
          {[
            ["Vara", p.vara, null],
            ["Tithi", `${p.paksha} ${p.tithi.name}`, p.tithi.endsAt],
            ["Nakshatra", p.nakshatra.name, p.nakshatra.endsAt],
            ["Yoga", p.yoga.name, p.yoga.endsAt],
            ["Karana", p.karana.name, p.karana.endsAt],
          ].map(([k, v, end]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 text-sm last:border-0">
              <span className="text-muted">{k}</span>
              <span className="text-right">{v}{end && <span className="block text-xs text-muted">until {td(end)}</span>}</span>
            </div>
          ))}
        </section>
        <section className="card space-y-3">
          <h2 className="h2">Timings</h2>
          {[
            ["Sunrise", t(p.sunrise)],
            ["Sunset", t(p.sunset)],
            ["Abhijit muhurat", range(p.abhijit)],
            ["Rahu kaal", range(p.rahuKaal)],
            ["Yamaganda", range(p.yamaganda)],
            ["Gulika kaal", range(p.gulika)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line pb-2 text-sm last:border-0">
              <span className="text-muted">{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
