import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { BirthFields } from "@/components/birth-fields";
import { computeChart } from "@/lib/astro/chart";
import { birthFromParams } from "@/lib/astro/parse";
import { ashtakoota, verdictLevel } from "@/lib/astro/matching";
import { getDict } from "@/lib/i18n/server";
import { label } from "@/lib/i18n/astro-labels";

export const metadata = { title: "Kundli Matching" };

export default function MatchingPage(props: PageProps<"/matching">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
      <MatchingInner searchParams={props.searchParams} />
    </Suspense>
  );
}

async function MatchingInner({ searchParams }: { searchParams: PageProps<"/matching">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const { t, locale } = await getDict();
  const mt = t.matching;
  const bride = birthFromParams(sp, "b_");
  const groom = birthFromParams(sp, "g_");
  const header = (
    <div>
      <h1 className="h1">{mt.title}</h1>
      <p className="mt-2 text-muted">{mt.intro}</p>
    </div>
  );

  if (!bride || !groom) {
    return (
      <div className="space-y-8" lang={locale}>
        {header}
        <form method="get" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card"><BirthFields prefix="b_" legend={t.birth.bride} locale={locale} /></div>
            <div className="card"><BirthFields prefix="g_" legend={t.birth.groom} locale={locale} /></div>
          </div>
          <button className="btn w-full">{mt.submit}</button>
        </form>
      </div>
    );
  }

  const bc = computeChart(bride);
  const gc = computeChart(groom);
  const { kootas, total } = ashtakoota(bc.planets[1].lon, gc.planets[1].lon);
  const manglik = (c: typeof bc) => c.manglik.fromLagna || c.manglik.fromMoon;
  const pct = (total / 36) * 100;

  return (
    <div className="space-y-6" lang={locale}>
      {header}
      <div className="card grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <div className="relative mx-auto h-36 w-36">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e8e1d6" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.9" fill="none" stroke={total < 18 ? "#b91c1c" : "#c8661c"} strokeWidth="3" strokeDasharray={`${pct} 100`} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl text-indigo">{total}</span>
            <span className="text-xs text-muted">/ 36</span>
          </div>
        </div>
        <div>
          <p className="font-display text-xl text-indigo">{bride.name || t.birth.bride} & {groom.name || t.birth.groom}</p>
          <p className="mt-1">{mt.verdict[verdictLevel(total)]}</p>
          <p className="mt-2 text-sm text-muted">
            {mt.moonSigns(t.signs[bc.moonSign], t.signs[gc.moonSign])} {mt.mangal(manglik(bc), manglik(gc))}
          </p>
        </div>
      </div>

      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr>{mt.cols.map((h, i) => <th key={h} className={i === 0 ? "py-2" : i === 4 ? "hidden sm:table-cell" : ""}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {kootas.map((k) => (
              <tr key={k.name} className="border-t border-line">
                <td className="py-2 font-medium">{label(t, k.name)}</td>
                <td>{label(t, k.bride)}</td>
                <td>{label(t, k.groom)}</td>
                <td className={k.score === 0 ? "text-red-700" : ""}>{k.score} / {k.max}</td>
                <td className="hidden text-muted sm:table-cell">
                  {k.dosha ? mt.bhakootDosha(k.dosha[0], k.dosha[1]) : k.name === "Nadi" && k.score === 0 ? mt.nadiDosha : mt.notes[k.name]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 bg-indigo text-white">
        <p>{mt.cta}</p>
        <Link href="/book" className="btn">{mt.ctaBtn}</Link>
      </div>
      <Link href="/matching" className="text-sm text-saffron">{mt.again}</Link>
    </div>
  );
}
