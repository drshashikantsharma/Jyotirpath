import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/components/settings";
import { read } from "@/lib/store";
import { lastBirth } from "@/lib/birth-defaults";
import { bookableDates } from "@/lib/slots";
import { BookingForm } from "./booking-form";
import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Book a consultation" };

export default function BookPage(props: PageProps<"/book">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <BookInner searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function BookInner({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/login?next=/book");
  const defaults = lastBirth(await read(), user.id);
  const s = await getSettings();
  const { t, locale } = await getDict();
  const { service } = await searchParams;
  const services = s.services.filter((x) => x.active);
  if (!services.length) return <p className="card">{t.book.closed}</p>;
  return (
    <div lang={locale}>
    <h1 className="h1 mb-6">{t.book.title}</h1>
    <BookingForm
      locale={locale}
      services={services}
      dates={bookableDates(s)}
      defaults={defaults}
      initialService={typeof service === "string" && services.some((x) => x.id === service) ? service : services[0].id}
    />
    </div>
  );
}
