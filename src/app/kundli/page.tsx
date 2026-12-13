import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { BirthFields } from "@/components/birth-fields";
import { NorthChart } from "@/components/north-chart";
import { computeChart } from "@/lib/astro/chart";
import { birthFromParams } from "@/lib/astro/parse";
import { SIGNS, SIGNS_HI, dms } from "@/lib/astro/constants";
import { fmtInTz } from "@/lib/astro/time";
import { nowMs } from "@/lib/time";

export const metadata = { title: "Free Kundli" };

export default function KundliPage(props: PageProps<"/kundli">) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Free Kundli</h1>
        <p className="mt-2 text-muted">Vedic birth chart with Lahiri ayanamsa: Lagna and Navamsa charts, planet positions, and Vimshottari dasha.</p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <KundliInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function KundliInner({ searchParams }: { searchParams: PageProps<"/kundli">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const birth = birthFromParams(sp);
  if (!birth) {
    return (
      <form method="get" className="card mx-auto max-w-2xl space-y-6">
        <BirthFields />
        <button className="btn w-full">Generate kundli</button>
      </form>
    );
  }

  const c = computeChart(birth);
  const now = nowMs();
  const currentMaha = c.dashas.find((d) => new Date(d.end).getTime() > now);
  const currentAntar = currentMaha?.sub.find((s) => new Date(s.end).getTime() > now);
  const date = (iso: string) => fmtInTz(new Date(iso), birth.tz, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-8">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-xl text-indigo">{birth.name || "Your chart"}</p>
          <p className="text-sm text-muted">
            {birth.dob} at {birth.tob} · {birth.place} ({birth.tz})
          </p>
        </div>
        <Link href="/kundli" className="btn-ghost text-sm">New chart</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ["Lagna", `${SIGNS[c.lagna.sign]} (${SIGNS_HI[c.lagna.sign]})`],
          ["Moon sign (Rashi)", `${SIGNS[c.moonSign]} (${SIGNS_HI[c.moonSign]})`],
          ["Birth star", `${c.planets[1].nakshatra}, pada ${c.planets[1].pada}`],
          ["Current dasha", currentMaha ? `${currentMaha.lord} / ${currentAntar?.lord}` : "-"],
        ].map(([k, v]) => (
          <div key={k} className="card !p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="font-medium">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid justify-items-center gap-6 sm:grid-cols-2">
        <NorthChart title="Lagna chart (D1)" lagnaSign={c.lagna.sign} placements={c.planets} />
        <NorthChart title="Navamsa chart (D9)" lagnaSign={c.lagna.navamsaSign} placements={c.planets.map((p) => ({ ...p, sign: p.navamsaSign }))} />
      </div>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">Planet positions</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr><th className="py-2">Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>Nakshatra</th><th>Pada</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-line">
              <td className="py-2 font-medium">Lagna</td><td>{SIGNS[c.lagna.sign]}</td><td>{dms(c.lagna.lon)}</td><td>1</td><td>{c.lagna.nakshatra}</td><td>{c.lagna.pada}</td>
            </tr>
            {c.planets.map((p) => (
              <tr key={p.planet} className="border-t border-line">
                <td className="py-2 font-medium">{p.planet}{p.retro && <span className="ml-1 text-xs text-saffron">R</span>}</td>
                <td>{SIGNS[p.sign]}</td><td>{dms(p.lon)}</td><td>{p.house}</td><td>{p.nakshatra}</td><td>{p.pada}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">Lahiri ayanamsa {c.ayanamsa.toFixed(4)}°, whole-sign houses, mean nodes.</p>
      </section>

      <section className="card">
        <h2 className="h2 mb-1">Mangal dosha</h2>
        <p className="text-sm">
          Mars is in house {c.manglik.marsHouse} from the Lagna and house {c.manglik.marsHouseFromMoon} from the Moon.{" "}
          {c.manglik.fromLagna || c.manglik.fromMoon
            ? `This counts as Manglik ${c.manglik.fromLagna && c.manglik.fromMoon ? "from both" : c.manglik.fromLagna ? "from the Lagna" : "from the Moon"}. Cancellations depend on the full chart.`
            : "No Mangal dosha by house placement."}
        </p>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">Vimshottari dasha</h2>
        <div className="space-y-2">
          {c.dashas.map((d) => {
            const active = d === currentMaha;
            return (
              <details key={d.start} open={active} className={`rounded-lg border p-3 ${active ? "border-saffron" : "border-line"}`}>
                <summary className="flex cursor-pointer justify-between text-sm">
                  <span className="font-medium">{d.lord} Mahadasha</span>
                  <span className="text-muted">{date(d.start)} → {date(d.end)}</span>
                </summary>
                <div className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
                  {d.sub.map((s) => (
                    <p key={s.start} className={s === currentAntar ? "font-medium text-saffron" : "text-muted"}>
                      {d.lord}/{s.lord}: until {date(s.end)}
                    </p>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 bg-indigo text-white">
        <p>Want this chart read in depth?</p>
        <Link href="/book" className="btn">Book a consultation</Link>
      </div>
    </div>
  );
}
