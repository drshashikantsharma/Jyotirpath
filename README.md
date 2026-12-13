# Jyotirpath

Vedic astrology web app built around **one astrologer**: clients book fixed-price call/chat slots or pay for a written answer to one question. Licensed AGPL-3.0 (required by Swiss Ephemeris, used for chart calculations).

## What works now
- **Login** by mobile OTP (pluggable SMS sender; dev mode shows the code).
- **Book a consultation**: pick service, date and IST slot, enter birth details, pay. Slots come from weekly hours minus blocked dates, existing bookings (+buffer), and minimum notice. An unpaid booking holds its slot for 15 minutes.
- **Ask a question**: birth details + question, pay, answer appears in *My consultations*.
- **Payments**: Razorpay Checkout with server-side signature check, plus a webhook backup. Without keys the app runs in test mode.
- **Admin** (`/admin`, phones in `ADMIN_PHONES`): bookings with client birth data and notes, question inbox with due times, astrologer profile (name, photo, bio, fees), consultation types, weekly hours and holidays.

## Not built yet
Kundli/birth chart, matching, panchang, horoscopes (next), Hindi UI, email/WhatsApp reminders, refunds via Razorpay API (marked manually for now).

## Run
```bash
npm install
cp .env.example .env.local   # optional in dev
npm run dev                  # http://localhost:3000, admin phone in dev: 9999999999
npm test                     # slot logic unit tests
```
End-to-end check: build, start with the env shown at the top of `tests/e2e-flow.mjs`, then `node tests/e2e-flow.mjs`.

## Data
`src/lib/store.ts` is a JSON-file store, fine for one server instance. Move to Postgres (e.g. Supabase) before scaling out; the rest of the app only calls `read()` and `write()`.

## Brand
The name lives in `src/lib/brand.ts` (and `public/manifest.webmanifest`).
