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
  { href: "/panchang", label: "Panchang" },
  { href: "/book", label: "Book a call" },
];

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
              {nav.map((n) => (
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
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Astrology offers guidance, not certainty. Not a substitute for medical, legal or financial advice.
        </footer>
      </body>
    </html>
  );
}
