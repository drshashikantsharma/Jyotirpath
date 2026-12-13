import { Suspense } from "react";
import Link from "next/link";
import { getSettings } from "@/components/settings";
import { fmtRupees } from "@/lib/time";
import { getDict } from "@/lib/i18n/server";

export default function Home() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/40" />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const s = await getSettings();
  const { t, locale } = await getDict();
  const services = s.services.filter((x) => x.active);
  const bio = (locale === "hi" && s.astrologerBioHi) || s.astrologerBio;
  return (
    <div className="space-y-12" lang={locale}>
      <section className="grid items-center gap-8 sm:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <p className="text-sm font-medium uppercase tracking-widest text-saffron">{t.home.kicker}</p>
          <h1 className="h1">{t.home.title(s.astrologerName)}</h1>
          <p className="max-w-xl text-lg text-muted">{bio}</p>
          <p className="text-sm text-muted">
            {t.home.years(s.experienceYears, s.languages)}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/book" className="btn">{t.common.bookConsult}</Link>
            <Link href="/ask" className="btn-ghost">{t.home.askOne} · {fmtRupees(s.questionPricePaise)}</Link>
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
        <h2 className="h2 mb-4">{t.home.consultations}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {services.map((svc) => (
            <Link key={svc.id} href={`/book?service=${svc.id}`} className="card transition hover:border-saffron">
              <p className="text-xs uppercase tracking-wide text-muted">{svc.kind === "call" ? t.home.call : t.home.chat}</p>
              <p className="mt-1 font-medium">{(locale === "hi" && svc.titleHi) || svc.title}</p>
              <p className="mt-3 font-display text-2xl text-indigo">{fmtRupees(svc.pricePaise)}</p>
            </Link>
          ))}
          <Link href="/ask" className="card transition hover:border-saffron">
            <p className="text-xs uppercase tracking-wide text-muted">{t.home.written}</p>
            <p className="mt-1 font-medium">{t.home.writtenTitle(s.questionSlaHours)}</p>
            <p className="mt-3 font-display text-2xl text-indigo">{fmtRupees(s.questionPricePaise)}</p>
          </Link>
        </div>
      </section>

      <section>
        <h2 className="h2 mb-4">{t.home.freeTools}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {t.home.tools.map(([href, title, d]) => (
            <Link key={href} href={href} className="card transition hover:border-saffron">
              <p className="font-medium text-indigo">{title}</p>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="card grid gap-6 sm:grid-cols-3">
        {t.home.steps.map(([title, d]) => (
          <div key={title}>
            <p className="font-medium text-indigo">{title}</p>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
