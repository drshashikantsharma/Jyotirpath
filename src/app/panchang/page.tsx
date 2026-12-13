import { Suspense } from "react";
import { connection } from "next/server";
import { panchang } from "@/lib/astro/panchang";
import { istDate, nowMs } from "@/lib/time";
import { PlaceInput } from "@/components/place-input";
import { getDict } from "@/lib/i18n/server";
import { label } from "@/lib/i18n/astro-labels";

export const metadata = { title: "Today's Panchang" };

const DEFAULT = { place: "New Delhi, India", lat: "28.6139", lon: "77.2090", tz: "Asia/Kolkata" };

export default function PanchangPage(props: PageProps<"/panchang">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <PanchangInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function PanchangInner({ searchParams }: { searchParams: PageProps<"/panchang">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const { t: d, locale } = await getDict();
  const pt = d.panchang;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const loc = s("lat") && s("tz") ? { place: s("place"), lat: s("lat"), lon: s("lon"), tz: s("tz") } : DEFAULT;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s("date")) ? s("date") : istDate(new Date(nowMs()));
  let p;
  try {
    p = panchang(date, Number(loc.lat), Number(loc.lon), loc.tz);
  } catch {
    p = panchang(date, Number(DEFAULT.lat), Number(DEFAULT.lon), DEFAULT.tz);
  }
  const intl = locale === "hi" ? "hi-IN" : "en-IN";
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl, { timeZone: p.tz, ...o }).format(new Date(iso));
  const t = (iso: string | null) => (iso ? fmt(iso, { hour: "numeric", minute: "2-digit" }) : "-");
  const td = (iso: string | null) => (iso ? fmt(iso, { weekday: "short", hour: "numeric", minute: "2-digit" }) : "-");
  const range = (r: [string, string] | null) => (r ? `${t(r[0])} – ${t(r[1])}` : "-");

  return (
    <div className="space-y-6" lang={locale}>
      <h1 className="h1">{pt.title}</h1>
      <form method="get" className="card grid items-end gap-4 sm:grid-cols-[1fr_auto_auto]">
        <div>
          <label className="label">{pt.place}</label>
          <PlaceInput defaultValue={loc} locale={locale} />
        </div>
        <div>
          <label className="label" htmlFor="date">{pt.date}</label>
          <input className="input" type="date" id="date" name="date" defaultValue={date} />
        </div>
        <button className="btn">{pt.show}</button>
      </form>

      <p className="text-muted">
        {new Intl.DateTimeFormat(intl, { timeZone: "UTC", dateStyle: "full" }).format(new Date(`${date}T12:00:00Z`))} · {pt.meta(loc.place, p.tz)}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="h2">{pt.panchang}</h2>
          {[
            [pt.vara, label(d, p.vara), null],
            [pt.tithi, `${pt.paksha[p.paksha]} ${label(d, p.tithi.name)}`, p.tithi.endsAt],
            [pt.nakshatra, label(d, p.nakshatra.name), p.nakshatra.endsAt],
            [pt.yoga, label(d, p.yoga.name), p.yoga.endsAt],
            [pt.karana, label(d, p.karana.name), p.karana.endsAt],
          ].map(([k, v, end]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 text-sm last:border-0">
              <span className="text-muted">{k}</span>
              <span className="text-right">{v}{end && <span className="block text-xs text-muted">{locale === "hi" ? `${td(end)} ${d.common.until}` : `${d.common.until} ${td(end)}`}</span>}</span>
            </div>
          ))}
        </section>
        <section className="card space-y-3">
          <h2 className="h2">{pt.timings}</h2>
          {[
            [pt.sunrise, t(p.sunrise)],
            [pt.sunset, t(p.sunset)],
            [pt.abhijit, range(p.abhijit)],
            [pt.rahu, range(p.rahuKaal)],
            [pt.yama, range(p.yamaganda)],
            [pt.gulika, range(p.gulika)],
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
