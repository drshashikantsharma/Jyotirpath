import { verifyWebhook } from "@/lib/payments";
import { write } from "@/lib/store";

/**
 * Backup confirmation path: if the browser closes before confirmPayment runs,
 * Razorpay's payment.captured / order.paid webhook still marks the order paid.
 * Configure in Razorpay Dashboard → Webhooks with RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") ?? "")) return new Response("bad signature", { status: 400 });
  const evt = JSON.parse(raw) as {
    event: string;
    payload: { payment?: { entity: { id: string; order_id: string } } };
  };
  if (evt.event !== "payment.captured" && evt.event !== "order.paid") return Response.json({ ignored: true });
  const p = evt.payload.payment?.entity;
  if (!p) return Response.json({ ignored: true });
  await write((db) => {
    const item = db.bookings.find((b) => b.paymentOrderId === p.order_id) ?? db.questions.find((q) => q.paymentOrderId === p.order_id);
    if (item && item.status === "pending") {
      item.status = "paid";
      item.paymentId = p.id;
    }
  });
  return Response.json({ ok: true });
}
