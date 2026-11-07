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
  description: "Kaufe Anteile an einzelnen Schweizer Mehrfamilienhäusern ab CHF 1'000 oder mit Sparplan ab CHF 50 im Monat. Demo mit erfundenen Häusern.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de-CH" className={`${overpass.variable} ${unbounded.variable}`}>
      <body>
        <header className="site-header">
          <Link href="/" className="wordmark">
            <span className="wordmark-tiles" aria-hidden="true"><i /><i /><i /><i /></span>
            {BRAND}
          </Link>
          <form action="/haeuser" role="search" className="market-search">
            <label htmlFor="suche" className="sr-only">Häuser nach Ort oder PLZ suchen</label>
            <input id="suche" type="search" name="q" placeholder="Ort oder PLZ suchen" />
            <button type="submit">Suchen</button>
          </form>
          <div id="show-slot" />
          <nav aria-label="Hauptnavigation">
            <Link href="/haeuser">Häuser</Link>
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
