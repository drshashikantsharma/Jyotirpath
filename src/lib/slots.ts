import type { Booking, Settings } from "./types";
import { addDays, istDate, istDay, istToUtc } from "./time";

/** A pending (unpaid) booking holds its slot for this long. */
export const HOLD_MINUTES = 15;

export type Slot = { startUtc: string; endUtc: string };

export function blocksSlot(b: Booking, now: Date): boolean {
  if (b.status === "paid" || b.status === "completed") return true;
  if (b.status === "pending") return now.getTime() - new Date(b.createdAt).getTime() < HOLD_MINUTES * 60_000;
  return false;
}

/**
 * Free slots for a given IST date and duration. A slot is offered when it fits wholly
 * inside an availability window, respects minimum notice, and does not overlap any
 * held/paid booking (with buffer on both sides).
 */
export function freeSlots(settings: Settings, bookings: Booking[], date: string, minutes: number, now = new Date()): Slot[] {
  if (settings.blockedDates.includes(date)) return [];
  const today = istDate(now);
  if (date < today || date > addDays(today, settings.bookingHorizonDays)) return [];

  const busy = bookings
    .filter((b) => blocksSlot(b, now))
    .map((b) => ({
      s: new Date(b.startUtc).getTime() - settings.bufferMinutes * 60_000,
      e: new Date(b.endUtc).getTime() + settings.bufferMinutes * 60_000,
    }));
  const earliest = now.getTime() + settings.minNoticeHours * 3_600_000;
  const day = istDay(date);
  const out: Slot[] = [];

  for (const w of settings.availability.filter((w) => w.day === day)) {
    const wStart = istToUtc(date, w.start).getTime();
    const wEnd = istToUtc(date, w.end).getTime();
    for (let t = wStart; t + minutes * 60_000 <= wEnd; t += settings.slotStepMinutes * 60_000) {
      const end = t + minutes * 60_000;
      if (t < earliest) continue;
      if (busy.some((b) => t < b.e && end > b.s)) continue;
      out.push({ startUtc: new Date(t).toISOString(), endUtc: new Date(end).toISOString() });
    }
  }
  return out.sort((a, b) => a.startUtc.localeCompare(b.startUtc));
}

export function bookableDates(settings: Settings, now = new Date()): string[] {
  const today = istDate(now);
  return Array.from({ length: settings.bookingHorizonDays + 1 }, (_, i) => addDays(today, i)).filter(
    (d) => !settings.blockedDates.includes(d) && settings.availability.some((w) => w.day === istDay(d)),
  );
}
