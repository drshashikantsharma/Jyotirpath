import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Inter, Fraunces, Noto_Sans_Devanagari } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { Footer, Header, MobileNav } from "@/components/site-chrome";
import "./globals.css";

const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const head = Fraunces({ variable: "--font-head", subsets: ["latin"] });
const deva = Noto_Sans_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#2e2a5c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable} ${deva.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-card/80 backdrop-blur">
          <Suspense
            fallback={
              <div className="mx-auto flex max-w-5xl items-center px-4 py-3">
                <Link href="/" className="font-display text-lg font-semibold text-indigo">{BRAND.name}</Link>
              </div>
            }
          >
            <Header />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-card text-center text-xs sm:hidden">
          <Suspense>
            <MobileNav />
          </Suspense>
        </nav>
        <footer className="border-t border-line pb-20 pt-6 text-center text-xs text-muted sm:pb-6">
          <Suspense>
            <Footer />
          </Suspense>
        </footer>
      </body>
    </html>
  );
}
