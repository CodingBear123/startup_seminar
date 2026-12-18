import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TradeQuote } from "@/components/trade-quote";
import { sellAction } from "@/lib/actions";
import { SELL_ERRORS } from "@/lib/messages";
import { secondaryMarketOpen } from "@seminar/domain";
import { getInvestor, getProperty, getSharesHeld } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Anteile verkaufen" };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ fehler?: string }>;
};

export default async function SellPage({ params, searchParams }: Props) {
  const property = await getProperty((await params).slug);
  if (!property) notFound();

  const { fehler } = await searchParams;
  const [held, investor] = await Promise.all([getSharesHeld(property.id), getInvestor()]);
  const error = typeof fehler === "string" ? SELL_ERRORS[fehler] : undefined;

  return (
    <main className="page page-narrow">
      <p className="back"><Link href="/portfolio">Zurück zum Portfolio</Link></p>
      <h1>Anteile an {property.name} verkaufen</h1>
      {error ? <p className="callout" role="alert">{error}</p> : null}

      {held > 0 && !secondaryMarketOpen(investor.simulatedMonths) ? (
        <p className="callout">Der Zweitmarkt öffnet 2028. Spule im Portfolio ein Jahr vor, dann kannst du deine Anteile weitergeben. <Link href="/portfolio">Zum Portfolio</Link></p>
      ) : held > 0 ? (
        <form action={sellAction} className="form">
          <input type="hidden" name="slug" value={property.slug} />
          <input type="hidden" name="requestKey" value={randomUUID()} />
          <TradeQuote kind="sell" sharePriceMinor={property.sharePriceMinor} max={held} start={held} />
          <ul className="simulated">
            <li>Käufer im Zweitmarkt: in der Demo sofort gefunden, zum Kaufpreis</li>
            <li>Bereits verdiente Miete bleibt dir</li>
          </ul>
          <button type="submit" className="button">Anteile verkaufen</button>
        </form>
      ) : (
        <p className="callout">Du besitzt an dieser Immobilie keine Anteile. <Link href="/portfolio">Zum Portfolio</Link></p>
      )}
    </main>
  );
}
