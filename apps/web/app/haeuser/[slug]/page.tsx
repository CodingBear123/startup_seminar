import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MANAGEMENT_FEE_BP, distributionBreakdown, distributionYieldBp, earnsRent, formatMoney, formatPercent, sharesAvailable, totalShares, minimumPurchaseShares } from "@seminar/domain";
import { Calculator } from "@/components/calculator";
import { Doorbell, FallingHouse, ageText, fundedPercent, minimumPercent, statusText } from "@/components/house";
import { SAVINGS_ERRORS } from "@/lib/messages";
import { savingsPlanAction } from "@/lib/actions";
import { getInvestor, getProperty, getSharesHeld } from "@/lib/store";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ fehler?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const property = await getProperty((await params).slug);
  return { title: property?.name ?? "Immobilie" };
}

export default async function HousePage({ params, searchParams }: Props) {
  const property = await getProperty((await params).slug);
  if (!property) notFound();

  const [ownShares, investor] = await Promise.all([getSharesHeld(property.id), getInvestor()]);
  const available = sharesAvailable(property);
  const breakdown = distributionBreakdown(property);
  const minShares = minimumPurchaseShares(property);
  const maxShares = Math.max(Math.min(available, 200), minShares);
  const { fehler } = await searchParams;
  const savingsError = typeof fehler === "string" ? SAVINGS_ERRORS[fehler] : undefined;
  const isNew = property.kind === "neubau";
  const chf = (minor: number) => formatMoney(minor, "CHF");

  return (
    <main className="page">
      <p className="back"><Link href="/haeuser">Alle Immobilien</Link></p>
      <div className="house-layout">
        <div className="house-visual">
          <FallingHouse property={property} ownShares={ownShares} showCount className="mosaic-detail" />
          <p className="note">
            {fundedPercent(property)} finanziert, Mindestziel {minimumPercent(property)} (gestrichelte Linie).
            {ownShares > 0 ? " Dein Steinchen leuchtet gelb." : ""} {statusText(property)}.
          </p>
          <Doorbell names={property.bellNames} ownName={ownShares > 0 ? investor.displayName : null} />
        </div>

        <div className="house-main">
          <h1>{property.name}</h1>
          <p className="address">{property.street}, {property.postalCode} {property.city}. {ageText(property)}.</p>
          <p>{property.summary}</p>
          <p className="yield"><strong>{formatPercent(distributionYieldBp(property))}</strong> Ausschüttung pro Jahr{isNew ? ` ab Bezug ${property.builtYear}` : ""}, vor Steuern</p>

          {available > 0 ? (
            <Calculator slug={property.slug} house={property} minShares={minShares} maxShares={maxShares} startShares={minShares} />
          ) : (
            <p className="callout">Alle Anteile sind verkauft. <Link href="/haeuser">Andere Immobilien ansehen</Link></p>
          )}
          {available > 0 && !earnsRent(property) ? (
            <p className="note">Bis das Mindestziel erreicht ist, liegt dein Geld auf dem Kapitaleinzahlungskonto der Partnerbank. Kommt es nicht zustande, erhältst du alles zurück.</p>
          ) : null}

          {available > 0 ? (
            <form action={savingsPlanAction} className="savings" id="sparplan">
              <input type="hidden" name="slug" value={property.slug} />
              <h2>Oder mit kleinem Betrag: der Sparplan</h2>
              <p>Ab CHF 50 im Monat kauft deine Rate laufend Anteile an {property.name}, mit nur 1 % Gebühr.</p>
              {savingsError ? <p className="callout" role="alert">{savingsError}</p> : null}
              <fieldset className="savings-rates">
                <legend>Rate pro Monat</legend>
                {[50, 100, 200, 500].map((rate) => (
                  <label key={rate}><input type="radio" name="rate" value={rate} defaultChecked={rate === 50} /> CHF {rate}</label>
                ))}
              </fieldset>
              <div className="field">
                <label htmlFor="savings-name">Dein Name für den Sparplan</label>
                <input id="savings-name" name="displayName" type="text" required minLength={2} maxLength={40} autoComplete="off" defaultValue={investor.displayName ?? ""} />
              </div>
              <button type="submit" className="button button-quiet">Sparplan starten</button>
            </form>
          ) : null}

          <h2>So entsteht die Ausschüttung</h2>
          <table className="sums">
            <tbody>
              <tr><th scope="row">Mieteinnahmen pro Jahr</th><td>{chf(breakdown.rentMinor)}</td></tr>
              <tr><th scope="row">Unterhalt und Betrieb</th><td>-{chf(breakdown.costsMinor)}</td></tr>
              <tr><th scope="row">Hypothekarzins {formatPercent(property.mortgageRateBp)}</th><td>-{chf(breakdown.interestMinor)}</td></tr>
              <tr><th scope="row">Verwaltung {formatPercent(MANAGEMENT_FEE_BP, 2)}</th><td>-{chf(breakdown.managementFeeMinor)}</td></tr>
              <tr className="sums-total"><th scope="row">Ausschüttung auf {new Intl.NumberFormat("de-CH").format(totalShares(property))} Anteile</th><td>{chf(breakdown.distributionMinor)}</td></tr>
            </tbody>
          </table>

          <h2>So ist die Immobilie finanziert</h2>
          <table className="sums">
            <tbody>
              <tr><th scope="row">Hypothek</th><td>{chf(property.mortgageMinor)}</td></tr>
              {property.sellerStakeMinor > 0 ? <tr><th scope="row">Verkäufer bleibt beteiligt</th><td>{chf(property.sellerStakeMinor)}</td></tr> : null}
              <tr><th scope="row">Anleger über diese Plattform</th><td>{chf(property.sharesOffered * property.sharePriceMinor)}</td></tr>
              <tr className="sums-total"><th scope="row">Kaufpreis</th><td>{chf(property.valueMinor)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
