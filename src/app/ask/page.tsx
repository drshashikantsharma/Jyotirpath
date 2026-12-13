import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/components/settings";
import { read } from "@/lib/store";
import { lastBirth } from "@/lib/birth-defaults";
import { fmtRupees } from "@/lib/time";
import { QuestionForm } from "./question-form";
import { getDict } from "@/lib/i18n/server";

export const metadata = { title: "Ask a question" };

export default function AskPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/40" />}>
        <AskInner />
      </Suspense>
    </div>
  );
}

async function AskInner() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/login?next=/ask");
  const defaults = lastBirth(await read(), user.id);
  const s = await getSettings();
  const { t, locale } = await getDict();
  return (
    <div lang={locale}>
      <h1 className="h1 mb-2">{t.ask.title}</h1>
      <p className="mb-6 text-muted">{t.ask.intro(s.astrologerName, s.questionSlaHours, fmtRupees(s.questionPricePaise))}</p>
      <QuestionForm price={fmtRupees(s.questionPricePaise)} defaults={defaults} locale={locale} />
    </div>
  );
}
