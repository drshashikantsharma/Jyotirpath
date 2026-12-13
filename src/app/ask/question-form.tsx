"use client";
import { useActionState } from "react";
import { createQuestion, type FormState } from "@/app/actions/consult";
import { BirthFields } from "@/components/birth-fields";
import { dicts, type Locale } from "@/lib/i18n";

export function QuestionForm({ price, defaults, locale }: { price: string; defaults?: Record<string, string>; locale: Locale }) {
  const t = dicts[locale];
  const [state, action, pending] = useActionState<FormState, FormData>(createQuestion, {});
  return (
    <form action={action} className="space-y-6">
      <section className="card space-y-4">
        <BirthFields defaults={defaults} locale={locale} />
      </section>
      <section className="card">
        <label className="label" htmlFor="question">{t.ask.question}</label>
        <textarea
          className="input min-h-32"
          id="question"
          name="question"
          required
          minLength={10}
          maxLength={1500}
          placeholder={t.ask.questionHint}
        />
      </section>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? t.common.loading : t.book.payCta(price)}</button>
    </form>
  );
}
