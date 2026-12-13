# Jyotirpath

Vedic astrology web app built around **one astrologer**: clients book fixed-price call/chat slots or pay for a written answer to one question. Licensed AGPL-3.0 (required by Swiss Ephemeris, used for chart calculations).

## What works now
- **Login** by mobile OTP (pluggable SMS sender; dev mode shows the code).
- **Book a consultation**: pick service, date and IST slot, enter birth details, pay. Slots come from weekly hours minus blocked dates, existing bookings (+buffer), and minimum notice. An unpaid booking holds its slot for 15 minutes.
- **Ask a question**: birth details + question, pay, answer appears in *My consultations*.
- **Payments**: Razorpay Checkout with server-side signature check, plus a webhook backup. Without keys the app runs in test mode.
- **Admin** (`/admin`, phones in `ADMIN_PHONES`): bookings with client birth data and notes, question inbox with due times, astrologer profile (name, photo, bio, fees), consultation types, weekly hours and holidays.

- **Free Kundli** (`/kundli`): Lagna (D1) and Navamsa (D9) North Indian charts, planet table with nakshatra/pada/retrograde, Vimshottari maha and antar dasha, Mangal dosha. Lahiri ayanamsa, whole-sign houses, mean nodes, Swiss Ephemeris (Moshier mode, no data files).
- **Kundli Matching** (`/matching`): Ashtakoota 36-point Guna Milan with per-koota breakdown and Manglik check. Scoring tables are in `src/lib/astro/matching.ts` if the astrologer follows a different school.
- **Panchang** (`/panchang`): tithi, nakshatra, yoga, karana with end times, sunrise/sunset, Rahu kaal, Yamaganda, Gulika, Abhijit for any place and date.
- **Birth place search**: ~135k towns (GeoNames via `all-the-cities`), timezone by coordinates, historical offsets (e.g. India's 1942–45 war time) from the runtime tz database. Admin can open each client's kundli from their booking.

- **Rashifal** (`/rashifal`): daily guidance per Moon sign from the Moon's current transit (computed), plus the astrologer's weekly note per sign (Admin → Rashifal).
- **Client extras**: birth details prefilled from the last order, "Add to calendar" (.ics with a 30-minute alarm), reschedule/cancel requests that show up flagged in admin.
- Mobile bottom navigation; installable as a PWA.

- **Hindi / English**: every client page and tool, including astrology terms in Devanagari (signs, nakshatras, planets, tithis, yogas, karanas, koota names). Language follows the browser (Hindi if preferred) and the header switch, stored in a cookie. Dictionaries: `src/lib/i18n/en.ts` and `hi.ts`. Admin stays in English; the astrologer's bio and consultation titles have optional Hindi fields.

## Not built yet
SMS/WhatsApp reminders (needs a provider), refunds via Razorpay API (issued from the Razorpay dashboard for now), Postgres storage.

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
