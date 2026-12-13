import fs from "fs";
// Run against `npm run build && SESSION_SECRET=x ADMIN_PHONES=9999999999 OTP_DEV_MODE=1 PORT=3100 npm start` with an empty .data/
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const m = JSON.parse(fs.readFileSync(new URL("../.next/server/server-reference-manifest.json", import.meta.url))).node;
const id = (n) => Object.entries(m).find(([, v]) => v.exportedName === n)[0];
let cookie = "";
const keep = (r) => { const sc = r.headers.getSetCookie(); for (const c of sc) cookie = c.split(";")[0]; };

async function stateAction(name, path, prev, fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(`_1_${k}`, v);
  fd.append("0", JSON.stringify([prev, "$K1"]));
  const r = await fetch(BASE + path, { method: "POST", headers: { "Next-Action": id(name), Cookie: cookie, Accept: "text/x-component" }, body: fd, redirect: "manual" });
  keep(r);
  return { status: r.status, redirect: r.headers.get("x-action-redirect"), body: await r.text() };
}
async function argsAction(name, path, args) {
  const r = await fetch(BASE + path, { method: "POST", headers: { "Next-Action": id(name), Cookie: cookie, Accept: "text/x-component", "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(args) });
  return r.text();
}
async function formAction(name, path, fields) {
  const fd = new FormData();
  fd.append(`$ACTION_ID_${id(name)}`, "");
  for (const [k, v] of Object.entries(fields)) for (const x of [].concat(v)) fd.append(k, x);
  const r = await fetch(BASE + path, { method: "POST", headers: { Cookie: cookie }, body: fd, redirect: "manual" });
  return r.status;
}
const page = async (p) => (await fetch(BASE + p, { headers: { Cookie: cookie } })).text();
const log = (...a) => console.log("•", ...a);

async function login(phone) {
  cookie = "";
  const a = await stateAction("otpAction", "/login", { step: "phone" }, { phone, next: "/me" });
  const code = a.body.match(/"devCode":"(\d{6})"/)?.[1];
  log("OTP issued", Boolean(code));
  const bad = await stateAction("otpAction", "/login", { step: "code" }, { phone, code: "000000", next: "/me" });
  log("wrong code rejected", bad.body.includes("wrong or has expired"));
  const b = await stateAction("otpAction", "/login", { step: "code" }, { phone, code, next: "/me" });
  log("logged in, redirect:", b.redirect, "cookie:", Boolean(cookie));
}

// --- client ---
await login("98765 43210");
let date;
for (let i = 1; i < 8; i++) { const d = new Date(Date.now() + 5.5 * 3600e3 + i * 86400e3); if (d.getUTCDay() !== 0) { date = d.toISOString().slice(0, 10); break; } }
const slotsRaw = await argsAction("getSlots", "/book", ["call-30", date]);
const slots = [...slotsRaw.matchAll(/"startUtc":"([^"]+)"/g)].map((x) => x[1]);
log(`slots on ${date}:`, slots.length);
const birth = { name: "Test Client", dob: "1990-05-17", tob: "06:45", place: "Jaipur, India", lat: "26.9196", lon: "75.7878", tz: "Asia/Kolkata" };
const bk = await stateAction("createBooking", "/book", {}, { ...birth, serviceId: "call-30", startUtc: slots[0], concern: "Career timing" });
log("booking created →", bk.redirect);
const bookingId = bk.redirect.split(";")[0].split("/").pop();
const slotsAfter = [...(await argsAction("getSlots", "/book", ["call-30", date])).matchAll(/"startUtc":"([^"]+)"/g)].length;
log("held slot removed from availability:", slotsAfter < slots.length);
const dup = await stateAction("createBooking", "/book", {}, { ...birth, serviceId: "call-30", startUtc: slots[0], concern: "" });
log("double-booking blocked:", dup.body.includes("just taken"));
const forged = await argsAction("confirmPayment", `/pay/booking/${bookingId}`, ["booking", bookingId, "pay_fake", "sig"]);
log("forged payment rejected:", forged.includes("could not be verified"));
const pay = await argsAction("confirmPayment", `/pay/booking/${bookingId}`, ["booking", bookingId, "pay_test_1", ""]);
log("test payment ok:", pay.includes('"ok":true'));

const ics = await fetch(`${BASE}/api/ics/${bookingId}`, { headers: { Cookie: cookie } });
log("calendar file:", ics.status === 200 && (await ics.text()).includes("BEGIN:VEVENT"));
const cr = await stateAction("requestChange", "/me", {}, { id: bookingId, kind: "reschedule", message: "Evening please" });
log("change request accepted:", cr.body.includes('"done":true'));
log("birth details prefilled on /book:", (await page("/book")).includes("Test Client"));
{
  const saved = cookie;
  cookie = `${saved}; jd_lang=hi`;
  const hiErr = await stateAction("createBooking", "/book", {}, { ...birth, serviceId: "call-30", startUtc: "" });
  log("Hindi validation message:", hiErr.body.includes("कृपया समय चुनें"));
  log("Hindi account page:", (await page("/me")).includes("मेरे परामर्श"));
  cookie = saved;
}
const q = await stateAction("createQuestion", "/ask", {}, { ...birth, question: "Will 2027 be good for a job change?" });
const qId = q.redirect.split(";")[0].split("/").pop();
await argsAction("confirmPayment", `/pay/question/${qId}`, ["question", qId, "pay_test_2", ""]);
log("question paid:", qId);
log("client blocked from /admin:", (await formAction("saveProfile", "/admin", { astrologerName: "Hacker" })) >= 400);

// --- admin (dev default admin phone 9999999999) ---
await login("9999999999");
const adminHtml = await page("/admin?tab=questions");
log("admin sees question:", adminHtml.includes("job change"));
log("answer status:", await formAction("answerQuestion", "/admin", { id: qId, answer: "Yes, Jupiter transit favours change from May." }));
log("profile save status:", await formAction("saveProfile", "/admin", { astrologerName: "Pt. Test Sharma", astrologerBio: "Bio", languages: "Hindi", experienceYears: "12", meetingLink: "https://meet.google.com/abc", questionPrice: "601", questionSlaHours: "24" }));
log("admin sees change request:", /reschedule(<!-- -->)? requested/.test(await page("/admin")));
log("rashifal publish status:", await formAction("saveRashifal", "/admin", { weekOf: "2026-12-14", ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`sign${i}`, i === 0 ? "Aries: steady week for savings." : ""])) }));
const rf = await page("/rashifal");
log("rashifal shows note and 12 signs:", rf.includes("steady week for savings"), (rf.match(/Moon in (<!-- -->)?\d/g) ?? []).length >= 12);
const home = await page("/");
log("home shows new name & price:", home.includes("Pt. Test Sharma"), home.includes("₹601"));

// --- client sees answer ---
await login("98765 43210");
const me = await page("/me");
log("client sees answer:", me.includes("Jupiter transit"), "join link:", me.includes("meet.google.com/abc"));
