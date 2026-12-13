import { Suspense } from "react";
import Link from "next/link";
import { getSettings } from "@/components/settings";
import { fmtRupees } from "@/lib/time";

export default function Home() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/40" />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const s = await getSettings();
  const services = s.services.filter((x) => x.active);
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 sm:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <p className="text-sm font-medium uppercase tracking-widest text-saffron">Vedic astrology consultations</p>
          <h1 className="h1">Speak directly with {s.astrologerName}</h1>
          <p className="max-w-xl text-lg text-muted">{s.astrologerBio}</p>
          <p className="text-sm text-muted">
            {s.experienceYears}+ years · {s.languages}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/book" className="btn">Book a consultation</Link>
            <Link href="/ask" className="btn-ghost">Ask one question · {fmtRupees(s.questionPricePaise)}</Link>
          </div>
        </div>
        {s.astrologerPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.astrologerPhotoUrl} alt={s.astrologerName} className="aspect-square w-full rounded-2xl object-cover" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-indigo font-display text-6xl text-white">
            {s.astrologerName.slice(0, 1)}
          </div>
        )}
      </section>

      <section>
        <h2 className="h2 mb-4">Consultations</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {services.map((svc) => (
            <Link key={svc.id} href={`/book?service=${svc.id}`} className="card transition hover:border-saffron">
              <p className="text-xs uppercase tracking-wide text-muted">{svc.kind === "call" ? "Video / phone call" : "Live chat"}</p>
              <p className="mt-1 font-medium">{svc.title}</p>
              <p className="mt-3 font-display text-2xl text-indigo">{fmtRupees(svc.pricePaise)}</p>
            </Link>
          ))}
          <Link href="/ask" className="card transition hover:border-saffron">
            <p className="text-xs uppercase tracking-wide text-muted">Written answer</p>
            <p className="mt-1 font-medium">One question, answered within {s.questionSlaHours} hours</p>
            <p className="mt-3 font-display text-2xl text-indigo">{fmtRupees(s.questionPricePaise)}</p>
          </Link>
        </div>
      </section>

      <section>
        <h2 className="h2 mb-4">Free tools</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["/kundli", "Free Kundli", "Lagna and Navamsa charts, planets, dasha periods"],
            ["/matching", "Kundli Matching", "36-point Guna Milan with Mangal dosha check"],
            ["/panchang", "Panchang", "Tithi, nakshatra, Rahu kaal and muhurat for any place"],
          ].map(([href, t, d]) => (
            <Link key={href} href={href} className="card transition hover:border-saffron">
              <p className="font-medium text-indigo">{t}</p>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="card grid gap-6 sm:grid-cols-3">
        {[
          ["1. Pick a time", "Choose a slot that suits you. Times are shown in IST."],
          ["2. Share birth details", "Date, time and place of birth let the chart be prepared before you meet."],
          ["3. Pay and join", "Pay by UPI or card. Your joining link appears in My consultations."],
        ].map(([t, d]) => (
          <div key={t}>
            <p className="font-medium text-indigo">{t}</p>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
