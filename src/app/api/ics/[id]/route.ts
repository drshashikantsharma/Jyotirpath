import { currentUser } from "@/lib/auth";
import { read } from "@/lib/store";
import { BRAND } from "@/lib/brand";

const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** Calendar file for a paid booking, so the client gets their phone's own reminder. */
export async function GET(_: Request, ctx: RouteContext<"/api/ics/[id]">) {
  const { id } = await ctx.params;
  const user = await currentUser();
  if (!user) return new Response("Unauthorised", { status: 401 });
  const db = await read();
  const b = db.bookings.find((x) => x.id === id && x.userId === user.id && x.status === "paid");
  if (!b) return new Response("Not found", { status: 404 });
  const link = b.meetingLink ?? db.settings.meetingLink;
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${BRAND.name}//EN`,
    "BEGIN:VEVENT",
    `UID:${b.id}@${BRAND.name.toLowerCase()}`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(b.startUtc)}`,
    `DTEND:${stamp(b.endUtc)}`,
    `SUMMARY:${esc(`${b.serviceTitle} with ${db.settings.astrologerName}`)}`,
    `DESCRIPTION:${esc(link ? `Join: ${link}` : "The joining link will appear in My consultations.")}`,
    link ? `URL:${link}` : "",
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Consultation in 30 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${b.id}.ics"` } });
}
