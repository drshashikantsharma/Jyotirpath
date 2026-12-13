"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { createBooking, getSlots, type FormState } from "@/app/actions/consult";
import { BirthFields } from "@/components/birth-fields";
import type { Service } from "@/lib/types";
import type { Slot } from "@/lib/slots";

const rupees = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;
const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(new Date(iso));
const dayLabel = (d: string) => ist(`${d}T06:30:00Z`, { weekday: "short", day: "numeric", month: "short" });

export function BookingForm({ services, dates, initialService, defaults }: { services: Service[]; dates: string[]; initialService: string; defaults?: Record<string, string> }) {
  const [serviceId, setServiceId] = useState(initialService);
  const [date, setDate] = useState(dates[0] ?? "");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [startUtc, setStartUtc] = useState("");
  const [loading, startLoading] = useTransition();
  const [state, action, pending] = useActionState<FormState, FormData>(createBooking, {});

  useEffect(() => {
    if (!date) return;
    startLoading(async () => {
      setStartUtc("");
      setSlots(await getSlots(serviceId, date));
    });
  }, [serviceId, date]);

  const svc = services.find((s) => s.id === serviceId)!;

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="serviceId" value={serviceId} />
      <input type="hidden" name="startUtc" value={startUtc} />

      <section className="space-y-3">
        <h2 className="h2">Consultation</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {services.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setServiceId(s.id)}
              className={`card text-left transition ${s.id === serviceId ? "border-saffron ring-2 ring-saffron/20" : ""}`}
            >
              <p className="font-medium">{s.title}</p>
              <p className="text-sm text-muted">{s.kind === "call" ? "Call" : "Chat"} · {rupees(s.pricePaise)}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="h2">Date and time <span className="text-sm font-normal text-muted">(IST)</span></h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {dates.map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setDate(d)}
              className={`shrink-0 rounded-lg border px-3 py-2 text-sm ${d === date ? "border-saffron bg-saffron text-white" : "border-line bg-card"}`}
            >
              {dayLabel(d)}
            </button>
          ))}
        </div>
        <div className="min-h-16">
          {loading || slots === null ? (
            <p className="text-sm text-muted">Loading times…</p>
          ) : slots.length === 0 ? (
            <p className="text-sm text-muted">No free times on this day. Try another date.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s.startUtc}
                  onClick={() => setStartUtc(s.startUtc)}
                  className={`rounded-lg border px-2 py-2 text-sm ${s.startUtc === startUtc ? "border-saffron bg-saffron text-white" : "border-line bg-card hover:border-saffron"}`}
                >
                  {ist(s.startUtc, { hour: "numeric", minute: "2-digit" })}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="card space-y-4">
        <BirthFields defaults={defaults} />
        <div>
          <label className="label" htmlFor="concern">What would you like to discuss?</label>
          <textarea className="input min-h-24" id="concern" name="concern" maxLength={1000} placeholder="Career change, marriage timing, health…" />
        </div>
      </section>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn w-full" disabled={!startUtc || pending}>
        {pending ? "Reserving…" : startUtc ? `Continue to pay ${rupees(svc.pricePaise)}` : "Pick a time to continue"}
      </button>
      <p className="text-center text-xs text-muted">Your slot is held for 15 minutes while you pay.</p>
    </form>
  );
}
