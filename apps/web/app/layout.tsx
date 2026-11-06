import type { Metadata } from "next";
import { Overpass } from "next/font/google";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin", "latin-ext"], variable: "--font-overpass" });

export const metadata: Metadata = {
  title: { default: `${BRAND}: Schweizer Mehrfamilienhäuser ab CHF 100`, template: `%s | ${BRAND}` },
  description: "Kaufe Anteile an einzelnen Schweizer Mehrfamilienhäusern ab CHF 100. Demo mit erfundenen Häusern.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de-CH" className={overpass.variable}>
      <body>
        <p className="demo-strip">Demo: Alle Häuser und Zahlen sind erfunden, es fliesst kein echtes Geld.</p>
        <header className="site-header">
          <Link href="/" className="wordmark">
            <span className="wordmark-tiles" aria-hidden="true"><i /><i /><i /><i /></span>
            {BRAND}
          </Link>
          <nav aria-label="Hauptnavigation">
            <Link href="/haeuser">Häuser</Link>
            <Link href="/portfolio">Portfolio</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
