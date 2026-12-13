import { test } from "node:test";
import assert from "node:assert/strict";
import { freeSlots, bookableDates } from "../src/lib/slots";
import { DEFAULT_SETTINGS } from "../src/lib/defaults";
import { istToUtc, istDate } from "../src/lib/time";
import type { Booking } from "../src/lib/types";

const s = structuredClone(DEFAULT_SETTINGS);
// Mon 2027-01-04, "now" = Sun 2027-01-03 12:00 IST
const now = istToUtc("2027-01-03", "12:00");

test("IST conversion", () => {
  assert.equal(istToUtc("2027-01-04", "10:00").toISOString(), "2027-01-04T04:30:00.000Z");
  assert.equal(istDate(new Date("2027-01-03T19:00:00Z")), "2027-01-04");
});

test("slots fill availability windows", () => {
  const slots = freeSlots(s, [], "2027-01-04", 30, now);
  // 10-13 and 17-20 at 30-min steps, 30-min sessions → 6 + 6
  assert.equal(slots.length, 12);
  assert.equal(slots[0].startUtc, "2027-01-04T04:30:00.000Z");
});

test("Sunday is closed and blocked dates are honoured", () => {
  assert.equal(freeSlots(s, [], "2027-01-10", 30, now).length, 0);
  assert.equal(freeSlots({ ...s, blockedDates: ["2027-01-04"] }, [], "2027-01-04", 30, now).length, 0);
  assert.ok(!bookableDates(s, now).includes("2027-01-10"));
});

test("min notice drops near slots", () => {
  const n = istToUtc("2027-01-04", "09:00"); // 3h notice → first slot 12:00
  assert.equal(freeSlots(s, [], "2027-01-04", 30, n)[0].startUtc, istToUtc("2027-01-04", "12:00").toISOString());
});

const booking = (status: Booking["status"], createdAt: Date): Booking => ({
  id: "b", userId: "u", serviceId: "call-30", serviceTitle: "", kind: "call",
  startUtc: istToUtc("2027-01-04", "11:00").toISOString(), endUtc: istToUtc("2027-01-04", "11:30").toISOString(),
  pricePaise: 1, birth: { name: "", dob: "", tob: "", place: "" }, concern: "", status, createdAt: createdAt.toISOString(),
});

test("paid booking blocks overlapping slots plus buffer", () => {
  const slots = freeSlots(s, [booking("paid", now)], "2027-01-04", 30, now).map((x) => x.startUtc);
  for (const t of ["10:30", "11:00", "11:30"]) assert.ok(!slots.includes(istToUtc("2027-01-04", t).toISOString()), t);
  assert.ok(slots.includes(istToUtc("2027-01-04", "10:00").toISOString())); // ends 10:30, before the 10:50 buffer
  assert.ok(slots.includes(istToUtc("2027-01-04", "12:00").toISOString()));
});

test("pending hold expires after 15 minutes", () => {
  const fresh = freeSlots(s, [booking("pending", now)], "2027-01-04", 30, now).length;
  const stale = freeSlots(s, [booking("pending", new Date(now.getTime() - 16 * 60_000))], "2027-01-04", 30, now).length;
  assert.ok(stale > fresh);
});
