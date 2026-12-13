import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createHash, createHmac, randomInt, timingSafeEqual } from "crypto";
import { read, write, newId } from "./store";
import type { User } from "./types";

const SESSION_COOKIE = "jd_session";
const SESSION_DAYS = 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production");
  return s ?? "dev-only-insecure-secret";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function makeToken(subject: string, days: number) {
  const exp = Date.now() + days * 86_400_000;
  const body = `${subject}.${exp}`;
  return `${body}.${sign(body)}`;
}

function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  const body = token.slice(0, i);
  const sig = token.slice(i + 1);
  const expected = sign(body);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const j = body.lastIndexOf(".");
  if (Number(body.slice(j + 1)) < Date.now()) return null;
  return body.slice(0, j);
}

const cookieOpts = (days: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: days * 86_400,
});

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

const hashCode = (phone: string, code: string) => createHash("sha256").update(`${phone}:${code}:${secret()}`).digest("hex");

/** Creates an OTP and sends it. Returns the code only in dev mode (no SMS provider configured). */
export async function issueOtp(phone: string): Promise<{ devCode?: string }> {
  const code = String(randomInt(100000, 1000000));
  await write((db) => {
    db.otps = db.otps.filter((o) => o.phone !== phone && new Date(o.expiresAt) > new Date());
    db.otps.push({ phone, codeHash: hashCode(phone, code), expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(), attempts: 0 });
  });
  const sent = await sendSms(phone, `${code} is your login code. It expires in 10 minutes.`);
  return sent ? {} : { devCode: code };
}

/** Pluggable SMS sender. Wire MSG91/Twilio here; returns false when no provider is configured. */
async function sendSms(phone: string, text: string): Promise<boolean> {
  if (!process.env.SMS_WEBHOOK_URL) {
    if (process.env.NODE_ENV === "production" && process.env.OTP_DEV_MODE !== "1") throw new Error("No SMS provider configured");
    console.log(`[dev sms] ${phone}: ${text}`);
    return false;
  }
  const res = await fetch(process.env.SMS_WEBHOOK_URL, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN ?? ""}` },
    body: JSON.stringify({ to: phone, text }),
  });
  if (!res.ok) throw new Error(`SMS send failed: ${res.status}`);
  return true;
}

export async function verifyOtp(phone: string, code: string): Promise<User | null> {
  const user = await write((db) => {
    const otp = db.otps.find((o) => o.phone === phone);
    if (!otp || new Date(otp.expiresAt) < new Date() || otp.attempts >= 5) return null;
    otp.attempts++;
    if (otp.codeHash !== hashCode(phone, code)) return null;
    db.otps = db.otps.filter((o) => o !== otp);
    let u = db.users.find((x) => x.phone === phone);
    if (!u) {
      u = { id: newId("usr"), phone, createdAt: new Date().toISOString() };
      db.users.push(u);
    }
    return u;
  });
  if (user) (await cookies()).set(SESSION_COOKIE, makeToken(user.id, SESSION_DAYS), cookieOpts(SESSION_DAYS));
  return user;
}

export async function currentUser(): Promise<User | null> {
  await connection(); // token expiry check reads the clock; keep it at request time
  const id = verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return null;
  return (await read()).users.find((u) => u.id === id) ?? null;
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Admins (the astrologer and the business partner) are listed by phone in ADMIN_PHONES, comma-separated. */
export function adminPhones(): string[] {
  const raw = process.env.ADMIN_PHONES ?? (process.env.NODE_ENV === "production" ? "" : "9999999999");
  return raw.split(",").map((p) => normalizePhone(p.trim())).filter((p): p is string => Boolean(p));
}

export async function isAdmin(): Promise<boolean> {
  const u = await currentUser();
  return Boolean(u && adminPhones().includes(u.phone));
}
