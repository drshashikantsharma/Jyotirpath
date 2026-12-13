import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Razorpay integration. With RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET unset the app runs in
 * test mode: orders are fake and the checkout page offers a "simulate payment" button.
 */
export const paymentsLive = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const publicKeyId = () => process.env.RAZORPAY_KEY_ID ?? "";

export async function createOrder(amountPaise: number, receipt: string): Promise<string> {
  if (!paymentsLive()) return `order_test_${receipt}`;
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: receipt.slice(0, 40) }),
  });
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { id: string }).id;
}

function safeEq(a: string, b: string) {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Verifies the signature Razorpay Checkout returns to the browser. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!paymentsLive()) return orderId.startsWith("order_test_") && paymentId.startsWith("pay_test_");
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEq(expected, signature);
}

/** Verifies a Razorpay webhook body (raw string) against X-Razorpay-Signature. */
export function verifyWebhook(rawBody: string, signature: string): boolean {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!s) return false;
  return safeEq(createHmac("sha256", s).update(rawBody).digest("hex"), signature);
}
