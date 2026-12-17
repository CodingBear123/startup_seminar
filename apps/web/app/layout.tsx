import type { Metadata } from "next";
import { Overpass, Unbounded } from "next/font/google";
import Link from "next/link";
import { ChapterTabs } from "@/components/chapter-tabs";
import { HeaderHeight } from "@/components/header-height";
import { WatchlistCount } from "@/components/site-header";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin", "latin-ext"], variable: "--font-overpass" });
const unbounded = Unbounded({ subsets: ["latin", "latin-ext"], variable: "--font-unbounded" });

export const metadata: Metadata = {
  title: { default: `${BRAND}: Schweizer Mehrfamilienhäuser ab CHF 1'000`, template: `%s | ${BRAND}` },
  description: "Kaufe Anteile an einzelnen Schweizer Mehrfamilienhäusern ab CHF 1'000 oder mit Sparplan ab CHF 50 im Monat. Demo mit erfundenen Immobilien.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de-CH" className={`${overpass.variable} ${unbounded.variable}`}>
      <body>
        <header className="site-header">
          <Link href="/" className="wordmark">
            <svg className="wordmark-mark" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="0" y="0" width="6.6" height="6.6" rx="1.3" fill="#3f8577" />
              <rect x="7.2" y="0" width="6.6" height="6.6" rx="1.3" fill="var(--enamel)" />
              <rect x="14.4" y="0" width="6.6" height="6.6" rx="1.3" fill="#94403a" />
              <rect x="7.2" y="7.2" width="6.6" height="6.6" rx="1.3" fill="var(--enamel)" />
              <rect x="7.7" y="14.9" width="5.6" height="5.6" rx="1" fill="var(--own)" stroke="var(--ink)" strokeWidth="1" />
            </svg>
            {BRAND}
          </Link>
          <form action="/haeuser" role="search" className="market-search">
            <label htmlFor="suche" className="sr-only">Immobilien nach Ort oder PLZ suchen</label>
            <input id="suche" type="search" name="q" placeholder="Ort oder PLZ suchen" />
            <button type="submit">Suchen</button>
          </form>
          <div id="show-slot" />
          <nav aria-label="Hauptnavigation">
            <Link href="/haeuser">Immobilien</Link>
            <Link href="/portfolio">Portfolio</Link>
            <WatchlistCount />
          </nav>
          <ChapterTabs />
          <HeaderHeight />
        </header>
        {children}
      </body>
    </html>
  );
}
