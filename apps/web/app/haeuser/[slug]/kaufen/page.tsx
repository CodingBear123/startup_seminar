import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { minimumPurchaseShares, parseShares, sharesAvailable } from "@seminar/domain";
import { TradeQuote } from "@/components/trade-quote";
import { buyAction } from "@/lib/actions";
import { BUY_ERRORS } from "@/lib/messages";
import { getInvestor, getProperty } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Anteile kaufen" };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ anteile?: string; fehler?: string }>;
};

export default async function BuyPage({ params, searchParams }: Props) {
  const property = await getProperty((await params).slug);
  if (!property) notFound();

  const { anteile, fehler } = await searchParams;
  const investor = await getInvestor();
  const available = sharesAvailable(property);
  const minimum = minimumPurchaseShares(property);
  const start = Math.min(Math.max(typeof anteile === "string" ? (parseShares(anteile) ?? minimum) : minimum, minimum), Math.max(available, 1));
  const error = typeof fehler === "string" ? BUY_ERRORS[fehler] : undefined;

  return (
    <main className="page page-narrow">
      <p className="back"><Link href={`/haeuser/${property.slug}`}>Zurück zu {property.name}</Link></p>
      <h1>Anteile an {property.name} kaufen</h1>
      {error ? <p className="callout" role="alert">{error}</p> : null}

      {available > 0 ? (
        <form action={buyAction} className="form">
          <input type="hidden" name="slug" value={property.slug} />
          <input type="hidden" name="requestKey" value={randomUUID()} />
          <TradeQuote kind="buy" sharePriceMinor={property.sharePriceMinor} min={minimum} max={available} start={start} />
          <div className="field">
            <label htmlFor="displayName">Dein Name auf dem Klingelschild</label>
            <input id="displayName" name="displayName" type="text" required minLength={2} maxLength={40} autoComplete="off" defaultValue={investor.displayName ?? ""} />
          </div>
          <ul className="simulated">
            <li>Identitätsprüfung in der App mit Wohnsitz in der Schweiz: in der Demo übersprungen</li>
            <li>Zahlung: in der Demo simuliert, es fliesst kein Geld</li>
          </ul>
          <button type="submit" className="button">Anteile kaufen</button>
        </form>
      ) : (
        <p className="callout">Alle Anteile sind verkauft. <Link href="/haeuser">Andere Immobilien ansehen</Link></p>
      )}
    </main>
  );
}
