import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { BirthFields } from "@/components/birth-fields";
import { computeChart } from "@/lib/astro/chart";
import { birthFromParams } from "@/lib/astro/parse";
import { ashtakoota, verdict } from "@/lib/astro/matching";
import { SIGNS } from "@/lib/astro/constants";

export const metadata = { title: "Kundli Matching" };

export default function MatchingPage(props: PageProps<"/matching">) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">Kundli Matching</h1>
        <p className="mt-2 text-muted">Ashtakoota Guna Milan out of 36, with a Mangal dosha check for both charts.</p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <MatchingInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function MatchingInner({ searchParams }: { searchParams: PageProps<"/matching">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const bride = birthFromParams(sp, "b_");
  const groom = birthFromParams(sp, "g_");
  if (!bride || !groom) {
    return (
      <form method="get" className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card"><BirthFields prefix="b_" legend="Bride" /></div>
          <div className="card"><BirthFields prefix="g_" legend="Groom" /></div>
        </div>
        <button className="btn w-full">Match kundlis</button>
      </form>
    );
  }

  const bc = computeChart(bride);
  const gc = computeChart(groom);
  const { kootas, total } = ashtakoota(bc.planets[1].lon, gc.planets[1].lon);
  const manglik = (c: typeof bc) => c.manglik.fromLagna || c.manglik.fromMoon;
  const pct = (total / 36) * 100;

  return (
    <div className="space-y-6">
      <div className="card grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <div className="relative mx-auto h-36 w-36">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e8e1d6" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.9" fill="none" stroke={total < 18 ? "#b91c1c" : "#c8661c"} strokeWidth="3" strokeDasharray={`${pct} 100`} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl text-indigo">{total}</span>
            <span className="text-xs text-muted">of 36</span>
          </div>
        </div>
        <div>
          <p className="font-display text-xl text-indigo">{bride.name || "Bride"} & {groom.name || "Groom"}</p>
          <p className="mt-1">{verdict(total)}</p>
          <p className="mt-2 text-sm text-muted">
            Moon signs: {SIGNS[bc.moonSign]} and {SIGNS[gc.moonSign]}. Mangal dosha: bride {manglik(bc) ? "yes" : "no"}, groom {manglik(gc) ? "yes" : "no"}
            {manglik(bc) !== manglik(gc) ? " (mismatch; worth discussing)" : ""}.
          </p>
        </div>
      </div>

      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr><th className="py-2">Koota</th><th>Bride</th><th>Groom</th><th>Score</th><th className="hidden sm:table-cell">Area</th></tr>
          </thead>
          <tbody>
            {kootas.map((k) => (
              <tr key={k.name} className="border-t border-line">
                <td className="py-2 font-medium">{k.name}</td>
                <td>{k.bride}</td>
                <td>{k.groom}</td>
                <td className={k.score === 0 ? "text-red-700" : ""}>{k.score} / {k.max}</td>
                <td className="hidden text-muted sm:table-cell">{k.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 bg-indigo text-white">
        <p>Guna Milan is only the first check. Doshas can cancel out across the full charts.</p>
        <Link href="/book" className="btn">Get the match reviewed</Link>
      </div>
      <Link href="/matching" className="text-sm text-saffron">Match another pair</Link>
    </div>
  );
}
