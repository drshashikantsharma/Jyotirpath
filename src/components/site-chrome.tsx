import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { getDict } from "@/lib/i18n/server";
import { currentUser, isAdmin } from "@/lib/auth";
import { LangSwitch } from "./lang-switch";

export async function Header() {
  const { t, locale } = await getDict();
  const user = await currentUser();
  const admin = user ? await isAdmin() : false;
  const nav = [
    ["/kundli", t.nav.kundli],
    ["/matching", t.nav.matching],
    ["/rashifal", t.nav.rashifal],
    ["/panchang", t.nav.panchang],
    ["/book", t.nav.book],
  ];
  return (
    <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3" lang={locale}>
      <Link href="/" className="font-display text-lg font-semibold text-indigo">{BRAND.name}</Link>
      <nav className="ml-auto flex items-center gap-4 text-sm">
        {nav.map(([href, label]) => (
          <Link key={href} href={href} className="hidden text-muted hover:text-ink md:inline">{label}</Link>
        ))}
        <LangSwitch locale={locale} label={t.switchTo} />
        {admin && <Link href="/admin" className="hidden text-muted hover:text-ink sm:inline">{t.nav.admin}</Link>}
        <Link href={user ? "/me" : "/login"} className="btn-ghost !py-1.5 text-sm">{user ? t.nav.account : t.nav.login}</Link>
      </nav>
    </div>
  );
}

export async function MobileNav() {
  const { t } = await getDict();
  const items = [
    ["/", t.nav.home],
    ["/kundli", t.nav.kundli],
    ["/matching", t.nav.matching],
    ["/rashifal", t.nav.rashifal],
    ["/book", t.nav.bookShort],
  ];
  return (
    <>
      {items.map(([href, label]) => (
        <Link key={href} href={href} className="px-1 py-3 text-muted active:text-saffron">{label}</Link>
      ))}
    </>
  );
}

export async function Footer() {
  const { t } = await getDict();
  return <>{t.footer}</>;
}
