"use client";
import { useActionState } from "react";
import { createQuestion, type FormState } from "@/app/actions/consult";
import { BirthFields } from "@/components/birth-fields";

export function QuestionForm({ price, defaults }: { price: string; defaults?: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createQuestion, {});
  return (
    <form action={action} className="space-y-6">
      <section className="card space-y-4">
        <BirthFields defaults={defaults} />
      </section>
      <section className="card">
        <label className="label" htmlFor="question">Your question</label>
        <textarea
          className="input min-h-32"
          id="question"
          name="question"
          required
          minLength={10}
          maxLength={1500}
          placeholder="e.g. Is 2027 a good year to change jobs, and which months look strongest?"
        />
      </section>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Please wait…" : `Continue to pay ${price}`}</button>
    </form>
  );
}
