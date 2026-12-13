import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { read } from "@/lib/store";
import { SIGNS, SIGNS_HI } from "@/lib/astro/constants";
import { MOON_TRANSIT, moonSignNow, transitHouse } from "@/lib/astro/gochar";
import { fmtIst, nowMs } from "@/lib/time";

export const metadata = { title: "Rashifal" };

const TONE = { good: "bg-emerald-100 text-emerald-800", mixed: "bg-amber-100 text-amber-800", careful: "bg-red-100 text-red-800" };
const GLYPH = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export default function RashifalPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Rashifal</h1>
        <p className="mt-2 text-muted">By Moon sign (Rashi). Don&apos;t know yours? <Link href="/kundli" className="text-saffron">Make your kundli</Link>.</p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <RashifalInner />
      </Suspense>
    </div>
  );
}

async function RashifalInner() {
  await connection();
  const now = new Date(nowMs());
  const db = await read();
  const { sign: moon, until } = moonSignNow(now);
  const weekly = db.rashifal;
  const author = db.settings.astrologerName;
  return (
    <div className="space-y-6">
      <p className="card text-sm">
        The Moon is in <b>{SIGNS[moon]}</b> until {fmtIst(until.toISOString(), { weekday: "short", hour: "numeric", minute: "2-digit" })} IST.
        Daily guidance below follows the Moon&apos;s transit from each sign
        {weekly ? `; the weekly note is written by ${author} for the week of ${fmtIst(`${weekly.weekOf}T06:30:00Z`, { dateStyle: "medium" })}.` : "."}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SIGNS.map((name, i) => {
          const house = transitHouse(i, moon);
          const t = MOON_TRANSIT[house - 1];
          const note = weekly?.texts[i]?.trim();
          return (
            <article key={name} id={name.toLowerCase()} className="card space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl text-saffron" aria-hidden>{GLYPH[i]}</span>
                <div>
                  <p className="font-display text-lg text-indigo">{name}</p>
                  <p className="text-xs text-muted">{SIGNS_HI[i]}</p>
                </div>
                <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${TONE[t.tone]}`}>Moon in {house}{["st", "nd", "rd"][house - 1] ?? "th"}</span>
              </div>
              <p className="text-sm">{t.text}</p>
              {note && (
                <div className="rounded-lg bg-paper p-3 text-sm">
                  <p className="mb-1 text-xs uppercase tracking-wide text-saffron">This week</p>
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
