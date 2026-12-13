"use server";
import { revalidatePath } from "next/cache";
import { currentUser, isAdmin } from "@/lib/auth";
import { write } from "@/lib/store";
import type { AvailabilityWindow, Service } from "@/lib/types";

async function guard() {
  if (!(await isAdmin())) throw new Error("Not authorised");
  return (await currentUser())!;
}

const rupeesToPaise = (v: FormDataEntryValue | null) => Math.round(Number(v ?? 0) * 100);

export async function saveProfile(form: FormData) {
  await guard();
  await write((db) => {
    const s = db.settings;
    s.astrologerName = String(form.get("astrologerName") ?? s.astrologerName).trim();
    s.astrologerBio = String(form.get("astrologerBio") ?? s.astrologerBio).trim();
    s.astrologerBioHi = String(form.get("astrologerBioHi") ?? "").trim() || undefined;
    s.astrologerPhotoUrl = String(form.get("astrologerPhotoUrl") ?? "").trim();
    s.languages = String(form.get("languages") ?? s.languages).trim();
    s.experienceYears = Number(form.get("experienceYears") ?? s.experienceYears) || 0;
    s.meetingLink = String(form.get("meetingLink") ?? "").trim();
    s.questionPricePaise = rupeesToPaise(form.get("questionPrice"));
    s.questionSlaHours = Number(form.get("questionSlaHours")) || 48;
  });
  revalidatePath("/", "layout");
}

export async function saveServices(form: FormData) {
  await guard();
  const ids = form.getAll("id").map(String);
  const services: Service[] = ids.map((id, i) => ({
    id,
    title: String(form.getAll("title")[i]).trim(),
    titleHi: String(form.getAll("titleHi")[i] ?? "").trim() || undefined,
    minutes: Number(form.getAll("minutes")[i]) || 15,
    pricePaise: rupeesToPaise(form.getAll("price")[i]),
    kind: form.getAll("kind")[i] === "chat" ? "chat" : "call",
    active: form.getAll("active").map(String).includes(id),
  }));
  const newTitle = String(form.get("newTitle") ?? "").trim();
  if (newTitle) {
    services.push({
      id: `svc-${Date.now().toString(36)}`,
      title: newTitle,
      minutes: Number(form.get("newMinutes")) || 30,
      pricePaise: rupeesToPaise(form.get("newPrice")),
      kind: form.get("newKind") === "chat" ? "chat" : "call",
      active: true,
    });
  }
  await write((db) => {
    db.settings.services = services.filter((s) => s.title);
  });
  revalidatePath("/", "layout");
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveAvailability(form: FormData) {
  await guard();
  const windows: AvailabilityWindow[] = [];
  for (let day = 0; day < 7; day++) {
    const spec = String(form.get(`day${day}`) ?? "");
    for (const part of spec.split(",").map((p) => p.trim()).filter(Boolean)) {
      const [start, end] = part.split("-").map((t) => t.trim());
      if (TIME.test(start) && TIME.test(end) && start < end) windows.push({ day, start, end });
    }
  }
  const blockedDates = String(form.get("blockedDates") ?? "")
    .split(/[\s,]+/)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  await write((db) => {
    const s = db.settings;
    s.availability = windows;
    s.blockedDates = [...new Set(blockedDates)].sort();
    s.slotStepMinutes = Number(form.get("slotStepMinutes")) || 30;
    s.bufferMinutes = Number(form.get("bufferMinutes")) || 0;
    s.minNoticeHours = Number(form.get("minNoticeHours")) || 0;
    s.bookingHorizonDays = Number(form.get("bookingHorizonDays")) || 14;
  });
  revalidatePath("/", "layout");
}

export async function answerQuestion(form: FormData) {
  const admin = await guard();
  const id = String(form.get("id"));
  const answer = String(form.get("answer") ?? "").trim();
  if (!answer) return;
  await write((db) => {
    const q = db.questions.find((x) => x.id === id);
    if (!q || (q.status !== "paid" && q.status !== "answered")) return;
    q.answer = answer;
    q.status = "answered";
    q.answeredAt = new Date().toISOString();
    q.answeredBy = admin.phone;
  });
  revalidatePath("/admin");
}

export async function updateBooking(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const status = String(form.get("status") ?? "");
  await write((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (!b) return;
    if (form.has("meetingLink")) b.meetingLink = String(form.get("meetingLink")).trim() || undefined;
    if (form.has("astrologerNotes")) b.astrologerNotes = String(form.get("astrologerNotes")).trim() || undefined;
    if (["paid", "completed", "cancelled", "refunded"].includes(status)) b.status = status as typeof b.status;
  });
  revalidatePath("/admin");
}

export async function saveRashifal(form: FormData) {
  await guard();
  const weekOf = String(form.get("weekOf") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekOf)) return;
  const texts = Array.from({ length: 12 }, (_, i) => String(form.get(`sign${i}`) ?? "").trim().slice(0, 1500));
  await write((db) => {
    db.rashifal = { weekOf, texts, updatedAt: new Date().toISOString() };
  });
  revalidatePath("/rashifal");
}
