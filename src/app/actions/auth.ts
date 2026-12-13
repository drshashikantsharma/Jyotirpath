"use server";
import { redirect } from "next/navigation";
import { issueOtp, logout, normalizePhone, verifyOtp } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export type OtpState = { phone?: string; devCode?: string; error?: string; step: "phone" | "code" };

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "/me";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/me";
}

export async function otpAction(_: OtpState, form: FormData): Promise<OtpState> {
  const { t } = await getDict();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  if (!phone) return { step: "phone", error: t.login.badPhone };

  const code = String(form.get("code") ?? "").trim();
  if (!code) {
    const { devCode } = await issueOtp(phone);
    return { step: "code", phone, devCode };
  }
  const user = await verifyOtp(phone, code);
  if (!user) return { step: "code", phone, error: t.login.badCode };
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  await logout();
  redirect("/");
}
