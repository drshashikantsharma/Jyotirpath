"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { setLang } from "@/app/actions/lang";
import type { Locale } from "@/lib/i18n";

export function LangSwitch({ locale, label }: { locale: Locale; label: string }) {
  const path = usePathname();
  const qs = useSearchParams().toString();
  return (
    <form action={setLang}>
      <input type="hidden" name="lang" value={locale === "hi" ? "en" : "hi"} />
      <input type="hidden" name="back" value={qs ? `${path}?${qs}` : path} />
      <button className="rounded-md border border-line px-2 py-1 text-xs text-ink hover:border-saffron" aria-label="Change language">{label}</button>
    </form>
  );
}
