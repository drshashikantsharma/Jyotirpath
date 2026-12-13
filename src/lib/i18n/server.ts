import "server-only";
import { cookies, headers } from "next/headers";
import { dicts, isLocale, type Locale } from ".";

export const LANG_COOKIE = "jd_lang";

/** Cookie wins; otherwise Hindi if the browser prefers it, else English. */
export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLocale(c)) return c;
  const al = (await headers()).get("accept-language") ?? "";
  return /^hi\b/i.test(al.trim()) ? "hi" : "en";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: dicts[locale] };
}
