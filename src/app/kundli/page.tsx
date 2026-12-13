import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { BirthFields } from "@/components/birth-fields";
import { NorthChart } from "@/components/north-chart";
import { computeChart } from "@/lib/astro/chart";
import { birthFromParams } from "@/lib/astro/parse";
import { NAKSHATRAS, dms } from "@/lib/astro/constants";
import { nowMs } from "@/lib/time";
import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Free Kundli" };

export default function KundliPage(props: PageProps<"/kundli">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
      <KundliInner searchParams={props.searchParams} />
    </Suspense>
  );
}

async function KundliInner({ searchParams }: { searchParams: PageProps<"/kundli">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const { t, locale } = await getDict();
  const k = t.kundli;
  const birth = birthFromParams(sp);

  const header = (
    <div>
      <h1 className="h1">{k.title}</h1>
      <p className="mt-2 text-muted">{k.intro}</p>
    </div>
  );

  if (!birth) {
    return (
      <div className="space-y-8" lang={locale}>
        {header}
        <form method="get" className="card mx-auto max-w-2xl space-y-6">
          <BirthFields locale={locale} />
          <button className="btn w-full">{k.generate}</button>
        </form>
      </div>
    );
  }

  const c = computeChart(birth);
  const now = nowMs();
  const currentMaha = c.dashas.find((d) => new Date(d.end).getTime() > now);
  const currentAntar = currentMaha?.sub.find((s) => new Date(s.end).getTime() > now);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { timeZone: birth.tz, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  const sign = (i: number) => `${t.signs[i]} (${t.signsAlt[i]})`;
  const nak = (name: string) => t.nakshatras[NAKSHATRAS.indexOf(name)] ?? name;
  const pl = (p: string) => t.planets[p] ?? p;
  const moon = c.planets[1];
  const m = c.manglik;

  return (
    <div className="space-y-8" lang={locale}>
      {header}
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-xl text-indigo">{birth.name || k.yourChart}</p>
          <p className="text-sm text-muted">
            {birth.dob} · {birth.tob} · {birth.place} ({birth.tz})
          </p>
        </div>
        <Link href="/kundli" className="btn-ghost text-sm">{t.common.newChart}</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          [k.lagna, sign(c.lagna.sign)],
          [k.moonSign, sign(c.moonSign)],
          [k.star, `${nak(moon.nakshatra)}, ${k.pada} ${moon.pada}`],
          [k.dasha, currentMaha ? `${pl(currentMaha.lord)} / ${pl(currentAntar?.lord ?? "")}` : "-"],
        ].map(([label, v]) => (
          <div key={label} className="card !p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="font-medium">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid justify-items-center gap-6 sm:grid-cols-2">
        <NorthChart locale={locale} title={k.d1} lagnaSign={c.lagna.sign} placements={c.planets} />
        <NorthChart locale={locale} title={k.d9} lagnaSign={c.lagna.navamsaSign} placements={c.planets.map((p) => ({ ...p, sign: p.navamsaSign }))} />
      </div>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">{k.positions}</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr>{k.cols.map((h, i) => <th key={h} className={i === 0 ? "py-2" : ""}>{h}</th>)}</tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="py-2 font-medium">{k.lagna}</td><td>{t.signs[c.lagna.sign]}</td><td>{dms(c.lagna.lon)}</td><td>1</td><td>{nak(c.lagna.nakshatra)}</td><td>{c.lagna.pada}</td>
            </tr>
            {c.planets.map((p) => (
              <tr key={p.planet} className="border-t border-line">
                <td className="py-2 font-medium">{pl(p.planet)}{p.retro && <span className="ml-1 text-xs text-saffron">{k.retro}</span>}</td>
                <td>{t.signs[p.sign]}</td><td>{dms(p.lon)}</td><td>{p.house}</td><td>{nak(p.nakshatra)}</td><td>{p.pada}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">{k.footnote(c.ayanamsa.toFixed(4))}</p>
      </section>

      <section className="card">
        <h2 className="h2 mb-1">{k.mangal}</h2>
        <p className="text-sm">
          {k.marsIn(m.marsHouse, m.marsHouseFromMoon)}{" "}
          {m.fromLagna || m.fromMoon ? k.manglikYes(m.fromLagna && m.fromMoon ? k.fromBoth : m.fromLagna ? k.fromLagna : k.fromMoon) : k.manglikNo}
        </p>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">{k.vimshottari}</h2>
        <div className="space-y-2">
          {c.dashas.map((d) => {
            const active = d === currentMaha;
            return (
              <details key={d.start} open={active} className={`rounded-lg border p-3 ${active ? "border-saffron" : "border-line"}`}>
                <summary className="flex cursor-pointer justify-between text-sm">
                  <span className="font-medium">{pl(d.lord)} {k.mahadasha}</span>
                  <span className="text-muted">{date(d.start)} → {date(d.end)}</span>
                </summary>
                <div className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
                  {d.sub.map((s) => (
                    <p key={s.start} className={s === currentAntar ? "font-medium text-saffron" : "text-muted"}>
                      {pl(d.lord)}/{pl(s.lord)}: {t.common.until} {date(s.end)}
                    </p>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 bg-indigo text-white">
        <p>{k.cta}</p>
        <Link href="/book" className="btn">{t.common.bookConsult}</Link>
      </div>
    </div>
  );
}
