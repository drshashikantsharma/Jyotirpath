import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { read } from "@/lib/store";
import { HOLD_MINUTES } from "@/lib/slots";
import { paymentsLive, publicKeyId } from "@/lib/payments";
import { fmtIst, fmtRupees, nowMs } from "@/lib/time";
import { PayButton } from "./pay-button";
import { getDict } from "@/lib/i18n/server";
import Link from "next/link";

export const metadata = { title: "Payment" };

export default function PayPage(props: PageProps<"/pay/[type]/[id]">) {
  return (
    <div className="mx-auto max-w-md">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line/40" />}>
        <PayInner params={props.params} />
      </Suspense>
    </div>
  );
}

async function PayInner({ params }: { params: PageProps<"/pay/[type]/[id]">["params"] }) {
  await connection();
  const { type, id } = await params;
  if (type !== "booking" && type !== "question") notFound();
  const user = await currentUser();
  if (!user) redirect(`/login?next=/pay/${type}/${id}`);
  const db = await read();
  const item = type === "booking" ? db.bookings.find((b) => b.id === id) : db.questions.find((q) => q.id === id);
  if (!item || item.userId !== user.id) notFound();
  if (item.status !== "pending") redirect("/me");
  const { t, locale } = await getDict();

  if (type === "booking" && nowMs() - new Date(item.createdAt).getTime() > HOLD_MINUTES * 60_000) {
    return (
      <div className="card space-y-3" lang={locale}>
        <p>{t.pay.expired(HOLD_MINUTES)}</p>
        <Link className="btn" href="/book">{t.pay.pickAgain}</Link>
      </div>
    );
  }

  const title =
    "serviceTitle" in item ? `${item.serviceTitle}, ${fmtIst(item.startUtc)} IST` : t.pay.written;
  return (
    <div className="space-y-6" lang={locale}>
    <h1 className="h1">{t.pay.title}</h1>
    <div className="card space-y-4">
      <div>
        <p className="text-sm text-muted">{t.pay.for}: {item.birth.name}</p>
        <p className="font-medium">{title}</p>
      </div>
      <p className="font-display text-3xl text-indigo">{fmtRupees(item.pricePaise)}</p>
      <PayButton
        type={type}
        id={item.id}
        orderId={item.paymentOrderId!}
        amountPaise={item.pricePaise}
        keyId={publicKeyId()}
        live={paymentsLive()}
        phone={user.phone}
        name={item.birth.name}
        locale={locale}
      />
      {!paymentsLive() && (
        <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">
          {t.pay.testMode}
        </p>
      )}
    </div>
    </div>
  );
}
