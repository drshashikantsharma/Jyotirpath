"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { read, write, newId } from "@/lib/store";
import { freeSlots, blocksSlot } from "@/lib/slots";
import { istDate } from "@/lib/time";
import { createOrder, verifyCheckoutSignature } from "@/lib/payments";
import type { Booking, Question } from "@/lib/types";
import { getDict } from "@/lib/i18n/server";
import type { Dict } from "@/lib/i18n";

function birthSchema(t: Dict) {
  return z.object({
    name: z.string().trim().min(1, t.errors.name).max(80),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t.errors.dob),
    tob: z.string().regex(/^\d{2}:\d{2}$/, t.errors.tob),
    place: z.string().trim().min(2, t.errors.place).max(120),
    lat: z.coerce.number().min(-90).max(90),
    lon: z.coerce.number().min(-180).max(180),
    tz: z.string().min(3, t.errors.pickPlace).max(64),
  });
}

function birthFrom(form: FormData, t: Dict) {
  return birthSchema(t).safeParse({
    name: form.get("name"),
    dob: form.get("dob"),
    tob: form.get("tob"),
    place: form.get("place"),
    lat: form.get("lat"),
    lon: form.get("lon"),
    tz: form.get("tz"),
  });
}

export async function getSlots(serviceId: string, date: string) {
  const db = await read();
  const svc = db.settings.services.find((s) => s.id === serviceId && s.active);
  if (!svc || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  return freeSlots(db.settings, db.bookings, date, svc.minutes);
}

export type FormState = { error?: string };

export async function createBooking(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) redirect("/login?next=/book");
  const { t } = await getDict();
  const birth = birthFrom(form, t);
  if (!birth.success) return { error: birth.error.issues[0].message };
  const serviceId = String(form.get("serviceId") ?? "");
  const startUtc = String(form.get("startUtc") ?? "");
  const concern = String(form.get("concern") ?? "").trim().slice(0, 1000);
  if (!startUtc) return { error: t.errors.pickSlot };

  const id = newId("bkg");
  const result = await write((db): { error: string } | Booking => {
    const svc = db.settings.services.find((s) => s.id === serviceId && s.active);
    if (!svc) return { error: t.errors.noService };
    const slot = freeSlots(db.settings, db.bookings, istDate(new Date(startUtc)), svc.minutes).find(
      (s) => s.startUtc === startUtc,
    );
    if (!slot) return { error: t.errors.slotTaken };
    const b: Booking = {
      id,
      userId: user.id,
      serviceId: svc.id,
      serviceTitle: svc.title,
      kind: svc.kind,
      startUtc: slot.startUtc,
      endUtc: slot.endUtc,
      pricePaise: svc.pricePaise,
      birth: birth.data,
      concern,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    db.bookings.push(b);
    return b;
  });
  if ("error" in result) return result;

  const orderId = await createOrder(result.pricePaise, id);
  await write((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (b) b.paymentOrderId = orderId;
  });
  redirect(`/pay/booking/${id}`);
}

export async function createQuestion(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) redirect("/login?next=/ask");
  const { t } = await getDict();
  const birth = birthFrom(form, t);
  if (!birth.success) return { error: birth.error.issues[0].message };
  const question = String(form.get("question") ?? "").trim();
  if (question.length < 10) return { error: t.errors.shortQ };
  if (question.length > 1500) return { error: t.errors.longQ };

  const id = newId("qst");
  const price = (await read()).settings.questionPricePaise;
  const orderId = await createOrder(price, id);
  await write((db) => {
    const q: Question = {
      id,
      userId: user.id,
      birth: birth.data,
      question,
      pricePaise: price,
      status: "pending",
      paymentOrderId: orderId,
      createdAt: new Date().toISOString(),
    };
    db.questions.push(q);
  });
  redirect(`/pay/question/${id}`);
}

/** Called by the checkout page after Razorpay (or test mode) reports success. */
export async function confirmPayment(
  type: "booking" | "question",
  id: string,
  paymentId: string,
  signature: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await currentUser();
  const { t } = await getDict();
  if (!user) return { ok: false, error: t.errors.relogin };
  return write((db) => {
    const item = type === "booking" ? db.bookings.find((b) => b.id === id) : db.questions.find((q) => q.id === id);
    if (!item || item.userId !== user.id || !item.paymentOrderId) return { ok: false, error: t.errors.noOrder };
    if (item.status === "paid") return { ok: true };
    if (!verifyCheckoutSignature(item.paymentOrderId, paymentId, signature)) return { ok: false, error: t.errors.unverified };
    if (type === "booking") {
      const b = item as Booking;
      // If the hold lapsed and someone else took the slot meanwhile, keep the money traceable for a refund.
      const clash = db.bookings.some(
        (o) => o.id !== b.id && blocksSlot(o, new Date()) && o.startUtc < b.endUtc && o.endUtc > b.startUtc,
      );
      b.paymentId = paymentId;
      b.status = "paid";
      if (clash) b.astrologerNotes = "CLASH: paid after hold expired and slot was retaken. Reschedule or refund.";
    } else {
      item.paymentId = paymentId;
      item.status = "paid";
    }
    return { ok: true };
  });
}

export async function requestChange(_: FormState, form: FormData): Promise<FormState & { done?: boolean }> {
  const user = await currentUser();
  const { t } = await getDict();
  if (!user) return { error: t.errors.relogin };
  const id = String(form.get("id") ?? "");
  const kind = form.get("kind") === "cancel" ? "cancel" : "reschedule";
  const message = String(form.get("message") ?? "").trim().slice(0, 500);
  return write((db) => {
    const b = db.bookings.find((x) => x.id === id && x.userId === user.id);
    if (!b || b.status !== "paid") return { error: t.errors.cantChange };
    if (new Date(b.startUtc).getTime() < Date.now()) return { error: t.errors.started };
    b.changeRequest = { kind, message, at: new Date().toISOString() };
    return { done: true };
  });
}
