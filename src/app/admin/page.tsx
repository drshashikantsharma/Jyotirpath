import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser, isAdmin } from "@/lib/auth";
import { read } from "@/lib/store";
import { fmtIst, fmtRupees, nowMs } from "@/lib/time";
import { answerQuestion, saveAvailability, saveProfile, saveRashifal, saveServices, updateBooking } from "@/app/actions/admin";
import { SIGNS } from "@/lib/astro/constants";
import type { Booking, DB, Question } from "@/lib/types";
import { birthQuery } from "@/lib/astro/parse";

export const metadata = { title: "Admin" };

const TABS = [
  ["bookings", "Bookings"],
  ["questions", "Questions"],
  ["profile", "Profile & fees"],
  ["schedule", "Schedule"],
  ["rashifal", "Rashifal"],
] as const;
type Tab = (typeof TABS)[number][0];

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/40" />}>
      <AdminInner searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AdminInner({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await connection();
  if (!(await currentUser())) redirect("/login?next=/admin");
  if (!(await isAdmin())) notFound();
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.some(([t]) => t === raw) ? (raw as Tab) : "bookings";
  const db = await read();
  const openQuestions = db.questions.filter((q) => q.status === "paid").length;

  return (
    <div className="space-y-6">
      <h1 className="h1">Admin</h1>
      <nav className="flex gap-2 overflow-x-auto border-b border-line">
        {TABS.map(([t, label]) => (
          <Link
            key={t}
            href={`/admin?tab=${t}`}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm ${t === tab ? "border-saffron text-ink" : "border-transparent text-muted"}`}
          >
            {label}
            {t === "questions" && openQuestions > 0 && (
              <span className="ml-1 rounded-full bg-saffron px-1.5 text-xs text-white">{openQuestions}</span>
            )}
          </Link>
        ))}
      </nav>
      {tab === "bookings" && <Bookings db={db} />}
      {tab === "questions" && <Questions db={db} />}
      {tab === "profile" && <Profile db={db} />}
      {tab === "schedule" && <Schedule db={db} />}
      {tab === "rashifal" && <Rashifal db={db} />}
    </div>
  );
}

function Birth({ b }: { b: Booking["birth"] }) {
  return (
    <p className="text-sm text-muted">
      {b.name} · born {b.dob} at {b.tob}, {b.place}
      {b.tz && (
        <>
          {" · "}
          <Link className="text-saffron" href={`/kundli?${birthQuery(b)}`} target="_blank">Open kundli</Link>
        </>
      )}
    </p>
  );
}

function Bookings({ db }: { db: DB }) {
  const now = nowMs();
  const relevant = db.bookings.filter((b) => b.status !== "pending" && b.status !== "expired");
  const upcoming = relevant.filter((b) => new Date(b.endUtc).getTime() >= now).sort((a, b) => a.startUtc.localeCompare(b.startUtc));
  const past = relevant.filter((b) => new Date(b.endUtc).getTime() < now).sort((a, b) => b.startUtc.localeCompare(a.startUtc)).slice(0, 30);
  const phone = (id: string) => db.users.find((u) => u.id === id)?.phone ?? "";
  const revenue = relevant.filter((b) => b.status === "paid" || b.status === "completed").reduce((s, b) => s + b.pricePaise, 0)
    + db.questions.filter((q) => q.status === "paid" || q.status === "answered").reduce((s, q) => s + q.pricePaise, 0);

  const Row = ({ b }: { b: Booking }) => (
    <details className="card">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-medium">{fmtIst(b.startUtc, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
          <span className="text-muted"> · {b.serviceTitle} · {b.birth.name}</span>
        </span>
        <span className="text-xs text-muted">
          {b.changeRequest && <span className="mr-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">{b.changeRequest.kind} requested</span>}
          {b.status}
        </span>
      </summary>
      <div className="mt-4 space-y-3">
        <Birth b={b.birth} />
        <p className="text-sm">Phone: <a className="text-saffron" href={`tel:${phone(b.userId)}`}>{phone(b.userId)}</a> · Paid {fmtRupees(b.pricePaise)} · {b.paymentId}</p>
        {b.concern && <p className="whitespace-pre-wrap rounded-lg bg-paper p-3 text-sm">{b.concern}</p>}
        {b.changeRequest && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Client asked to <b>{b.changeRequest.kind}</b> on {fmtIst(b.changeRequest.at)}: {b.changeRequest.message || "(no message)"}. Call them, then update the status or notes. Refunds are issued from the Razorpay dashboard.
          </p>
        )}
        <form action={updateBooking} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={b.id} />
          <div>
            <label className="label">Meeting link (overrides default)</label>
            <input className="input" name="meetingLink" defaultValue={b.meetingLink ?? ""} placeholder={db.settings.meetingLink || "https://meet.google.com/…"} />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" name="status" defaultValue={b.status}>
              {["paid", "completed", "cancelled", "refunded"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Private notes</label>
            <textarea className="input min-h-20" name="astrologerNotes" defaultValue={b.astrologerNotes ?? ""} />
          </div>
          <button className="btn sm:col-span-2">Save</button>
        </form>
      </div>
    </details>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Upcoming" value={String(upcoming.length)} />
        <Stat label="Open questions" value={String(db.questions.filter((q) => q.status === "paid").length)} />
        <Stat label="Revenue (all time)" value={fmtRupees(revenue)} />
      </div>
      <section className="space-y-3">
        <h2 className="h2">Upcoming</h2>
        {upcoming.length === 0 ? <p className="text-muted">Nothing booked yet.</p> : upcoming.map((b) => <Row key={b.id} b={b} />)}
      </section>
      <section className="space-y-3">
        <h2 className="h2">Recent past</h2>
        {past.length === 0 ? <p className="text-muted">None.</p> : past.map((b) => <Row key={b.id} b={b} />)}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card !p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-display text-2xl text-indigo">{value}</p>
    </div>
  );
}

function Questions({ db }: { db: DB }) {
  const open = db.questions.filter((q) => q.status === "paid").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const done = db.questions.filter((q) => q.status === "answered").sort((a, b) => b.answeredAt!.localeCompare(a.answeredAt!)).slice(0, 30);
  const due = (q: Question) => new Date(new Date(q.createdAt).getTime() + db.settings.questionSlaHours * 3_600_000).toISOString();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="h2">Waiting for an answer</h2>
        {open.length === 0 && <p className="text-muted">All caught up.</p>}
        {open.map((q) => (
          <form key={q.id} action={answerQuestion} className="card space-y-3">
            <input type="hidden" name="id" value={q.id} />
            <div className="flex flex-wrap justify-between gap-2">
              <Birth b={q.birth} />
              <p className={`text-xs ${new Date(due(q)) < new Date() ? "text-red-700" : "text-muted"}`}>Due {fmtIst(due(q))}</p>
            </div>
            <p className="whitespace-pre-wrap rounded-lg bg-paper p-3">{q.question}</p>
            <textarea className="input min-h-40" name="answer" required placeholder="Write the answer the client will see…" />
            <button className="btn">Send answer</button>
          </form>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="h2">Answered</h2>
        {done.map((q) => (
          <details key={q.id} className="card">
            <summary className="cursor-pointer">{q.birth.name}: {q.question.slice(0, 80)}{q.question.length > 80 ? "…" : ""}</summary>
            <p className="mt-3 whitespace-pre-wrap text-sm">{q.answer}</p>
          </details>
        ))}
      </section>
    </div>
  );
}

function Profile({ db }: { db: DB }) {
  const s = db.settings;
  return (
    <div className="space-y-6">
      <form action={saveProfile} className="card grid gap-4 sm:grid-cols-2">
        <h2 className="h2 sm:col-span-2">Astrologer profile</h2>
        <div><label className="label">Name</label><input className="input" name="astrologerName" defaultValue={s.astrologerName} required /></div>
        <div><label className="label">Photo URL</label><input className="input" name="astrologerPhotoUrl" defaultValue={s.astrologerPhotoUrl} placeholder="https://…" /></div>
        <div className="sm:col-span-2"><label className="label">Bio</label><textarea className="input min-h-24" name="astrologerBio" defaultValue={s.astrologerBio} /></div>
        <div className="sm:col-span-2"><label className="label">Bio in Hindi (optional, shown to Hindi visitors)</label><textarea className="input min-h-24" name="astrologerBioHi" lang="hi" defaultValue={s.astrologerBioHi ?? ""} /></div>
        <div><label className="label">Languages</label><input className="input" name="languages" defaultValue={s.languages} /></div>
        <div><label className="label">Years of experience</label><input className="input" type="number" min={0} name="experienceYears" defaultValue={s.experienceYears} /></div>
        <div className="sm:col-span-2"><label className="label">Default meeting link for calls</label><input className="input" name="meetingLink" defaultValue={s.meetingLink} placeholder="https://meet.google.com/…" /></div>
        <div><label className="label">Question fee (₹)</label><input className="input" type="number" min={0} name="questionPrice" defaultValue={s.questionPricePaise / 100} /></div>
        <div><label className="label">Answer within (hours)</label><input className="input" type="number" min={1} name="questionSlaHours" defaultValue={s.questionSlaHours} /></div>
        <button className="btn sm:col-span-2">Save profile</button>
      </form>

      <form action={saveServices} className="card space-y-4">
        <h2 className="h2">Consultation types</h2>
        {s.services.map((svc) => (
          <div key={svc.id} className="grid items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <input type="hidden" name="id" value={svc.id} />
            <div><label className="label">Title</label><input className="input" name="title" defaultValue={svc.title} /><input className="input mt-1" name="titleHi" lang="hi" placeholder="Hindi title (optional)" defaultValue={svc.titleHi ?? ""} /></div>
            <div><label className="label">Minutes</label><input className="input" type="number" name="minutes" defaultValue={svc.minutes} /></div>
            <div><label className="label">Fee (₹)</label><input className="input" type="number" name="price" defaultValue={svc.pricePaise / 100} /></div>
            <div><label className="label">Type</label><select className="input" name="kind" defaultValue={svc.kind}><option value="call">call</option><option value="chat">chat</option></select></div>
            <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" name="active" value={svc.id} defaultChecked={svc.active} /> On</label>
          </div>
        ))}
        <p className="text-sm text-muted">Add a new type (leave blank to skip). Clear a title to delete that type.</p>
        <div className="grid items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <div><label className="label">Title</label><input className="input" name="newTitle" /></div>
          <div><label className="label">Minutes</label><input className="input" type="number" name="newMinutes" defaultValue={30} /></div>
          <div><label className="label">Fee (₹)</label><input className="input" type="number" name="newPrice" /></div>
          <div><label className="label">Type</label><select className="input" name="newKind"><option value="call">call</option><option value="chat">chat</option></select></div>
        </div>
        <button className="btn">Save consultation types</button>
      </form>
    </div>
  );
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Schedule({ db }: { db: DB }) {
  const s = db.settings;
  return (
    <form action={saveAvailability} className="card space-y-4">
      <h2 className="h2">Weekly hours (IST)</h2>
      <p className="text-sm text-muted">Comma-separated ranges, e.g. <code>10:00-13:00, 17:00-20:00</code>. Leave empty for a day off.</p>
      {DAYS.map((d, i) => (
        <div key={d} className="grid items-center gap-2 sm:grid-cols-[120px_1fr]">
          <label className="text-sm font-medium">{d}</label>
          <input
            className="input"
            name={`day${i}`}
            defaultValue={s.availability.filter((w) => w.day === i).map((w) => `${w.start}-${w.end}`).join(", ")}
          />
        </div>
      ))}
      <div>
        <label className="label">Blocked dates (holidays, travel)</label>
        <textarea className="input" name="blockedDates" defaultValue={s.blockedDates.join(", ")} placeholder="2027-01-14, 2027-03-08" />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div><label className="label">Slot step (min)</label><input className="input" type="number" name="slotStepMinutes" defaultValue={s.slotStepMinutes} /></div>
        <div><label className="label">Gap between (min)</label><input className="input" type="number" name="bufferMinutes" defaultValue={s.bufferMinutes} /></div>
        <div><label className="label">Min notice (hours)</label><input className="input" type="number" name="minNoticeHours" defaultValue={s.minNoticeHours} /></div>
        <div><label className="label">Book ahead (days)</label><input className="input" type="number" name="bookingHorizonDays" defaultValue={s.bookingHorizonDays} /></div>
      </div>
      <button className="btn">Save schedule</button>
    </form>
  );
}

function Rashifal({ db }: { db: DB }) {
  const r = db.rashifal;
  // Default to this week's Monday (IST)
  const today = new Date(nowMs() + 330 * 60_000);
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
  return (
    <form action={saveRashifal} className="card space-y-4">
      <h2 className="h2">Weekly rashifal</h2>
      <p className="text-sm text-muted">Shown under each sign on the Rashifal page next to the automatic daily Moon guidance. Leave a sign empty to show only the daily line.</p>
      <div className="max-w-xs">
        <label className="label">Week starting</label>
        <input className="input" type="date" name="weekOf" defaultValue={r?.weekOf ?? monday} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {SIGNS.map((s, i) => (
          <div key={s}>
            <label className="label">{s}</label>
            <textarea className="input min-h-24" name={`sign${i}`} maxLength={1500} defaultValue={r?.texts[i] ?? ""} />
          </div>
        ))}
      </div>
      <button className="btn">Publish weekly rashifal</button>
    </form>
  );
}
