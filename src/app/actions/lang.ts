"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { LANG_COOKIE } from "@/lib/i18n/server";

export async function setLang(form: FormData) {
  const lang = form.get("lang");
  if (isLocale(lang)) (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 365 * 86_400, sameSite: "lax" });
  const back = String(form.get("back") ?? "/");
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : "/");
}
