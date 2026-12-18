import type { Metadata } from "next";
import Link from "next/link";
import { SIMULATION_START_YEAR, annualEarningsMinor, earnsRent, formatMoney, parseShares, payoutAfterWithholding, rentStarted, secondaryMarketOpen } from "@seminar/domain";
import { Doorbell, HouseMosaic } from "@/components/house";
import { NextChapter } from "@/components/next-chapter";
import { PaymentDrop } from "@/components/payment-drop";
import { advanceYearAction, resetAction, stopSavingsAction } from "@/lib/actions";
import { getInvestor, listHoldings, listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portfolio" };

type Props = { searchParams: Promise<{ gekauft?: string; verkauft?: string; anteile?: string; jahr?: string; miete?: string; gespart?: string; ziel?: string; bezug?: string; voll?: string; sparplan?: string }> };

const chf = (minor: number) => formatMoney(minor, "CHF");

export default async function PortfolioPage({ searchParams }: Props) {
  const { gekauft, verkauft, anteile, jahr, miete, gespart, ziel, bezug, voll, sparplan } = await searchParams;
  const [investor, rows, properties] = await Promise.all([getInvestor(), listHoldings(), listProperties()]);
  const held = rows.filter((row) => row.shares > 0);
  const earned = rows.reduce((sum, row) => sum + row.earnedMinor, 0);
  const payout = payoutAfterWithholding(earned);
  const months = investor.simulatedMonths;
  const year = SIMULATION_START_YEAR + Math.floor(months / 12);
  const yearly = held.reduce((sum, row) => sum + (earnsRent(row.property) && rentStarted(row.property, months) ? annualEarningsMinor(row.shares, row.property) : 0), 0);
  const plan = investor.savingsPropertyId ? properties.find((property) => property.id === investor.savingsPropertyId) : undefined;
  const yearEarned = jahr ? Number(miete) || 0 : 0;
  const yearSaved = jahr ? Number(gespart) || 0 : 0;

  const shares = typeof anteile === "string" ? parseShares(anteile) : null;
  const bought = shares ? rows.find((row) => row.property.slug === gekauft) : undefined;
  const sold = shares ? rows.find((row) => row.property.slug === verkauft) : undefined;

  return (
    <main className="page">
      {bought && bought.shares > 0 ? <PaymentDrop property={bought.property} shares={shares!} ownShares={bought.shares} /> : null}
      <div className="page-head">
        <h1>Portfolio</h1>
        <NextChapter after="haeuser" />
      </div>
      {bought ? (
        <p className="callout" role="status">
          {shares} {shares === 1 ? "Anteil" : "Anteile"} an {bought.property.name} gekauft. {investor.displayName} steht jetzt auf dem Klingelschild.
        </p>
      ) : null}
      {jahr ? (
        <p className="callout" role="status">
          Ein Jahr später, Anfang {year}: {chf(yearEarned)} Miete verdient.
          {yearSaved > 0 ? ` Dein Sparplan hat ${yearSaved} ${yearSaved === 1 ? "Anteil" : "Anteile"} dazugekauft.` : ""}
          {ziel ? ` ${ziel} hat das Mindestziel erreicht.` : ""}
          {bezug ? ` ${bezug} ist bezogen und schüttet jetzt aus.` : ""}
          {voll ? ` ${voll} ist voll finanziert, dein Sparplan pausiert. Wähle ein anderes Haus für deine Rate.` : ""}
        </p>
      ) : null}
      {sparplan && plan ? <p className="callout" role="status">Sparplan gestartet: {chf(investor.savingsMonthlyMinor)} pro Monat für {plan.name}.</p> : null}
      {sold ? <p className="callout" role="status">{shares} {shares === 1 ? "Anteil" : "Anteile"} an {sold.property.name} verkauft.</p> : null}

      {rows.length === 0 && !investor.savingsPropertyId ? (
        <section className="empty">
          <p>Du besitzt noch keine Anteile. Wähle eine Immobilie, dann erscheint sie hier mit deiner verdienten Miete.</p>
          <Link href="/haeuser" className="button">Immobilien ansehen</Link>
        </section>
      ) : (
        <>
          <section className="earned">
            <div>
              <p className="earned-label">Verdiente Miete bis Anfang {year}</p>
              <p className="earned-amount" data-testid="earned">{chf(earned)}</p>
              <p className="note">{yearly > 0 ? `${chf(yearly)} kommen pro Jahr dazu.` : "Die Miete fliesst, sobald deine Immobilie finanziert oder bezogen ist."}</p>
              {plan ? (
                <p className="note">
                  Sparplan: {chf(investor.savingsMonthlyMinor)} pro Monat für {plan.name}.{" "}
                  <button type="submit" form="stop-savings" className="link-button">Sparplan beenden</button>
                </p>
              ) : null}
            </div>
            <form action={advanceYearAction}>
              <button type="submit" className="button">Ein Jahr vorspulen</button>
            </form>
            <form action={stopSavingsAction} id="stop-savings" hidden />
          </section>

          <ul className="holdings">
            {rows.map(({ property, shares: count, earnedMinor }) => (
              <li key={property.id} className="holding">
                <HouseMosaic property={property} ownShares={count} className="mosaic-holding" />
                <div className="holding-main">
                  <h2><Link href={`/haeuser/${property.slug}`}>{property.name}</Link></h2>
                  <table className="sums">
                    <tbody>
                      <tr><th scope="row">Anteile</th><td>{count}</td></tr>
                      <tr><th scope="row">Wert zum Kaufpreis</th><td>{chf(count * property.sharePriceMinor)}</td></tr>
                      <tr><th scope="row">Verdient</th><td>{chf(earnedMinor)}</td></tr>
                    </tbody>
                  </table>
                  {count > 0 && !earnsRent(property) ? <p className="note">Noch keine Miete: Das Mindestziel ist nicht erreicht.</p> : null}
                  {count > 0 && secondaryMarketOpen(months) ? <Link href={`/portfolio/${property.slug}/verkaufen`} className="button button-quiet">Anteile verkaufen</Link> : null}
                  {count > 0 && !secondaryMarketOpen(months) ? <p className="note">Weitergeben im Zweitmarkt ab 2028.</p> : null}
                </div>
                {count > 0 ? <Doorbell names={property.bellNames.slice(0, 2)} ownName={investor.displayName} /> : null}
              </li>
            ))}
          </ul>

          <section className="payout">
            <h2>Wann du das Geld erhältst</h2>
            <p>Verdient heisst noch nicht ausbezahlt: Die Dividende fliesst einmal im Jahr. Von {chf(earned)} würdest du {chf(payout.netMinor)} erhalten. {chf(payout.withheldMinor)} gehen als Verrechnungssteuer ab, die du mit Schweizer Wohnsitz in der Regel über die Steuererklärung zurückerhältst.</p>
          </section>
        </>
      )}

      <form action={resetAction} className="reset">
        <button type="submit" className="button button-quiet">Demo zurücksetzen</button>
        <p className="note">Löscht alle Käufe und stellt den Startzustand wieder her.</p>
      </form>
    </main>
  );
}
