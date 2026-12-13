import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { read } from "@/lib/store";
import { fmtIst, fmtRupees, nowMs } from "@/lib/time";
import { logoutAction } from "@/app/actions/auth";
import { ChangeRequest } from "./change-request";

export const metadata = { title: "My consultations" };

const badge: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  answered: "bg-indigo/10 text-indigo",
  completed: "bg-line text-muted",
  cancelled: "bg-line text-muted",
  refunded: "bg-line text-muted",
  expired: "bg-line text-muted",
};

export default function MePage(props: PageProps<"/me">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/40" />}>
      <MeInner searchParams={props.searchParams} />
    </Suspense>
  );
}

async function MeInner({ searchParams }: { searchParams: PageProps<"/me">["searchParams"] }) {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/login?next=/me");
  const { paid } = await searchParams;
  const db = await read();
  const now = nowMs();
  const bookings = db.bookings.filter((b) => b.userId === user.id && b.status !== "pending").sort((a, b) => b.startUtc.localeCompare(a.startUtc));
  const questions = db.questions.filter((q) => q.userId === user.id && q.status !== "pending").sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="h1">My consultations</h1>
        <form action={logoutAction}><button className="text-sm text-muted hover:text-ink">Log out</button></form>
      </div>
      {paid && <p className="card border-emerald-300 bg-emerald-50 text-emerald-900">Payment received. Thank you.</p>}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="h2">Bookings</h2>
          <Link href="/book" className="text-sm text-saffron">Book another</Link>
        </div>
        {bookings.length === 0 && <p className="text-muted">No bookings yet.</p>}
        {bookings.map((b) => {
          const upcoming = new Date(b.endUtc).getTime() > now;
          const link = b.meetingLink ?? db.settings.meetingLink;
          return (
            <div key={b.id} className="card space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{b.serviceTitle}</p>
                  <p className="text-sm text-muted">{fmtIst(b.startUtc, { dateStyle: "full", timeStyle: "short" })} IST · for {b.birth.name}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs ${badge[b.status]}`}>{b.status}</span>
              </div>
              {b.status === "paid" && upcoming && (
                link ? (
                  <a href={link} target="_blank" rel="noreferrer" className="btn !py-1.5 text-sm">Join at the booked time</a>
                ) : (
                  <p className="text-sm text-muted">Your joining link will appear here before the session.</p>
                )
              )}
              {b.status === "paid" && upcoming && (
                <div className="flex flex-wrap items-center gap-4">
                  <a href={`/api/ics/${b.id}`} className="text-sm text-saffron">Add to calendar</a>
                  <ChangeRequest id={b.id} pending={b.changeRequest?.kind} />
                </div>
              )}
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="h2">Questions</h2>
          <Link href="/ask" className="text-sm text-saffron">Ask another</Link>
        </div>
        {questions.length === 0 && <p className="text-muted">No questions yet.</p>}
        {questions.map((q) => (
          <div key={q.id} className="card space-y-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-muted">{fmtIst(q.createdAt)} · {fmtRupees(q.pricePaise)}</p>
              <span className={`rounded-full px-2 py-0.5 text-xs ${badge[q.status]}`}>{q.status === "paid" ? "awaiting answer" : q.status}</span>
            </div>
            <p className="whitespace-pre-wrap">{q.question}</p>
            {q.answer && (
              <div className="rounded-xl bg-paper p-4">
                <p className="mb-1 text-xs uppercase tracking-wide text-saffron">Answer · {fmtIst(q.answeredAt!)}</p>
                <p className="whitespace-pre-wrap">{q.answer}</p>
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
