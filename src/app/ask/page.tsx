import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/components/settings";
import { read } from "@/lib/store";
import { lastBirth } from "@/lib/birth-defaults";
import { fmtRupees } from "@/lib/time";
import { QuestionForm } from "./question-form";

export const metadata = { title: "Ask a question" };

export default function AskPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="h1 mb-2">Ask one question</h1>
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
  return (
    <>
      <p className="mb-6 text-muted">
        {s.astrologerName} reads your chart and writes back within {s.questionSlaHours} hours. One clear question per order. Fee:{" "}
        {fmtRupees(s.questionPricePaise)}.
      </p>
      <QuestionForm price={fmtRupees(s.questionPricePaise)} defaults={defaults} />
    </>
  );
}
