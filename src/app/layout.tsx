import { BRAND } from "@/lib/brand";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Inter, Fraunces } from "next/font/google";
import { AccountLink } from "@/components/account-link";
import "./globals.css";

const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const head = Fraunces({ variable: "--font-head", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#2e2a5c" };

const nav = [
  { href: "/kundli", label: "Kundli" },
  { href: "/matching", label: "Matching" },
  { href: "/rashifal", label: "Rashifal" },
  { href: "/book", label: "Book a call" },
];
const moreNav = [{ href: "/panchang", label: "Panchang" }];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-card/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
            <Link href="/" className="font-display text-lg font-semibold text-indigo">
              {BRAND.name}
            </Link>
            <nav className="ml-auto flex items-center gap-4 text-sm">
              {[...nav, ...moreNav].map((n) => (
                <Link key={n.href} href={n.href} className="hidden text-muted hover:text-ink sm:inline">
                  {n.label}
                </Link>
              ))}
              <Suspense fallback={<span className="text-muted">…</span>}>
                <AccountLink />
              </Suspense>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-card text-center text-xs sm:hidden">
          {[{ href: "/", label: "Home" }, ...nav].map((n) => (
            <Link key={n.href} href={n.href} className="px-1 py-3 text-muted active:text-saffron">
              {n.label.replace("Book a call", "Book")}
            </Link>
          ))}
        </nav>
        <footer className="border-t border-line pb-20 pt-6 text-center text-xs text-muted sm:pb-6">
          Astrology offers guidance, not certainty. Not a substitute for medical, legal or financial advice.
        </footer>
      </body>
    </html>
  );
}
