import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { read } from "@/lib/store";
import { moonSignNow, transitHouse, MOON_TRANSIT } from "@/lib/astro/gochar";
import { nowMs } from "@/lib/time";
import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Rashifal" };

const TONE = { good: "bg-emerald-100 text-emerald-800", mixed: "bg-amber-100 text-amber-800", careful: "bg-red-100 text-red-800" };
const GLYPH = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export default function RashifalPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
      <RashifalInner />
    </Suspense>
  );
}

async function RashifalInner() {
  await connection();
  const now = new Date(nowMs());
  const db = await read();
  const { t, locale } = await getDict();
  const r = t.rashifal;
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", ...o }).format(new Date(iso));
  const { sign: moon, until } = moonSignNow(now);
  const weekly = db.rashifal;
  return (
    <div className="space-y-6" lang={locale}>
      <div>
        <h1 className="h1">{r.title}</h1>
        <p className="mt-2 text-muted">{r.intro} <Link href="/kundli" className="text-saffron">{r.makeKundli}</Link></p>
      </div>
      <p className="card text-sm">
        {r.moonNow(t.signs[moon], fmt(until.toISOString(), { weekday: "short", hour: "numeric", minute: "2-digit" }))} {r.basis}{" "}
        {weekly && r.weeklyBy(db.settings.astrologerName, fmt(`${weekly.weekOf}T06:30:00Z`, { dateStyle: "medium" }))}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {t.signs.map((name, i) => {
          const house = transitHouse(i, moon);
          const tone = MOON_TRANSIT[house - 1].tone;
          const note = weekly?.texts[i]?.trim();
          return (
            <article key={i} className="card space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl text-saffron" aria-hidden>{GLYPH[i]}</span>
                <div>
                  <p className="font-display text-lg text-indigo">{name}</p>
                  <p className="text-xs text-muted">{t.signsAlt[i]}</p>
                </div>
                <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${TONE[tone]}`}>{r.moonIn(house)}</span>
              </div>
              <p className="text-sm">{r.transit[house - 1]}</p>
              {note && (
                <div className="rounded-lg bg-paper p-3 text-sm">
                  <p className="mb-1 text-xs uppercase tracking-wide text-saffron">{r.thisWeek}</p>
                  <p className="whitespace-pre-wrap">{note}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
