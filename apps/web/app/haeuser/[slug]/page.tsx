import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MANAGEMENT_FEE_BP, distributionBreakdown, distributionYieldBp, earnsRent, formatMoney, formatPercent, sharesAvailable, totalShares } from "@seminar/domain";
import { Calculator } from "@/components/calculator";
import { Doorbell, HouseMosaic, fundedPercent, minimumPercent, statusText } from "@/components/house";
import { getInvestor, getProperty, getSharesHeld } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const property = await getProperty((await params).slug);
  return { title: property?.name ?? "Haus" };
}

export default async function HousePage({ params }: Props) {
  const property = await getProperty((await params).slug);
  if (!property) notFound();

  const [ownShares, investor] = await Promise.all([getSharesHeld(property.id), getInvestor()]);
  const available = sharesAvailable(property);
  const breakdown = distributionBreakdown(property);
  const maxShares = Math.min(available, 200);
  const chf = (minor: number) => formatMoney(minor, "CHF");

  return (
    <main className="page">
      <p className="back"><Link href="/haeuser">Alle Häuser</Link></p>
      <div className="house-layout">
        <div className="house-visual">
          <HouseMosaic property={property} ownShares={ownShares} className="mosaic-detail" />
          <p className="note">
            {fundedPercent(property)} finanziert, Mindestziel {minimumPercent(property)} (gestrichelte Linie).
            {ownShares > 0 ? " Dein Steinchen leuchtet gelb." : ""} {statusText(property)}.
          </p>
          <Doorbell names={property.bellNames} ownName={ownShares > 0 ? investor.displayName : null} />
        </div>

        <div className="house-main">
          <h1>{property.name}</h1>
          <p className="address">{property.street}, {property.postalCode} {property.city}</p>
          <p>{property.summary}</p>
          <p className="yield"><strong>{formatPercent(distributionYieldBp(property))}</strong> Ausschüttung pro Jahr, vor Steuern</p>

          {available > 0 ? (
            <Calculator slug={property.slug} house={property} maxShares={maxShares} startShares={Math.min(50, maxShares)} />
          ) : (
            <p className="callout">Alle Anteile sind verkauft. <Link href="/haeuser">Andere Häuser ansehen</Link></p>
          )}
          {available > 0 && !earnsRent(property) ? (
            <p className="note">Miete verdienst du, sobald das Mindestziel erreicht ist. Kommt es nicht zustande, erhältst du dein Geld zurück.</p>
          ) : null}

          <h2>So entsteht die Ausschüttung</h2>
          <table className="sums">
            <tbody>
              <tr><th scope="row">Mieteinnahmen pro Jahr</th><td>{chf(breakdown.rentMinor)}</td></tr>
              <tr><th scope="row">Unterhalt und Betrieb</th><td>-{chf(breakdown.costsMinor)}</td></tr>
              <tr><th scope="row">Hypothekarzins {formatPercent(property.mortgageRateBp)}</th><td>-{chf(breakdown.interestMinor)}</td></tr>
              <tr><th scope="row">Verwaltung {formatPercent(MANAGEMENT_FEE_BP)}</th><td>-{chf(breakdown.managementFeeMinor)}</td></tr>
              <tr className="sums-total"><th scope="row">Ausschüttung auf {new Intl.NumberFormat("de-CH").format(totalShares(property))} Anteile</th><td>{chf(breakdown.distributionMinor)}</td></tr>
            </tbody>
          </table>

          <h2>So ist das Haus finanziert</h2>
          <table className="sums">
            <tbody>
              <tr><th scope="row">Hypothek</th><td>{chf(property.mortgageMinor)}</td></tr>
              {property.sellerStakeMinor > 0 ? <tr><th scope="row">Verkäufer bleibt beteiligt</th><td>{chf(property.sellerStakeMinor)}</td></tr> : null}
              <tr><th scope="row">Anleger über diese Plattform</th><td>{chf(property.sharesOffered * property.sharePriceMinor)}</td></tr>
              <tr className="sums-total"><th scope="row">Hauspreis</th><td>{chf(property.valueMinor)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
