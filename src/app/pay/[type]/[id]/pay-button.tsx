"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { dicts, type Locale } from "@/lib/i18n";
import { confirmPayment } from "@/app/actions/consult";

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open(): void; on(ev: string, cb: (r: unknown) => void): void };
  }
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

export function PayButton(props: {
  type: "booking" | "question";
  id: string;
  orderId: string;
  amountPaise: number;
  keyId: string;
  live: boolean;
  phone: string;
  name: string;
  locale: Locale;
}) {
  const t = dicts[props.locale].pay;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function finish(paymentId: string, signature: string) {
    const r = await confirmPayment(props.type, props.id, paymentId, signature);
    if (r.ok) router.push(`/me?paid=${props.id}`);
    else {
      setError(r.error ?? t.unconfirmed);
      setBusy(false);
    }
  }

  async function pay() {
    setBusy(true);
    setError("");
    if (!props.live) return finish(`pay_test_${Date.now()}`, "");
    try {
      await loadCheckout();
      const rzp = new window.Razorpay!({
        key: props.keyId,
        order_id: props.orderId,
        amount: props.amountPaise,
        currency: "INR",
        name: BRAND.name,
        description: props.type === "booking" ? "Consultation" : "Question",
        prefill: { contact: props.phone, name: props.name },
        handler: (r: RazorpayResponse) => finish(r.razorpay_payment_id, r.razorpay_signature),
        modal: { ondismiss: () => setBusy(false) },
        theme: { color: "#c8661c" },
      });
      rzp.on("payment.failed", () => {
        setError(t.failed);
        setBusy(false);
      });
      rzp.open();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button className="btn w-full" onClick={pay} disabled={busy}>
        {busy ? t.processing : props.live ? t.payLive : t.simulate}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <p className="text-xs text-muted">{t.order} {props.id}</p>
    </div>
  );
}
