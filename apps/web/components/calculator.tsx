"use client";

import { useState } from "react";
import { BUY_FEE_BP, annualEarningsMinor, formatMoney, formatPercent, monthlyEarningsMinor, quotePurchase, type HouseFinance } from "@seminar/domain";

export function Calculator({ slug, house, minShares, maxShares, startShares }: { slug: string; house: HouseFinance; minShares: number; maxShares: number; startShares: number }) {
  const [shares, setShares] = useState(startShares);
  const quote = quotePurchase(shares, house.sharePriceMinor);

  return (
    <form action={`/haeuser/${slug}/kaufen`} method="get" className="calculator">
      <label htmlFor="anteile">Wie viel möchtest du anlegen?</label>
      <output htmlFor="anteile" className="calculator-amount">{formatMoney(quote.grossMinor, "CHF")}</output>
      <input
        id="anteile"
        name="anteile"
        type="range"
        min={minShares}
        max={maxShares}
        step={1}
        value={shares}
        onChange={(event) => setShares(Number(event.target.value))}
      />
      <table className="sums">
        <tbody>
          <tr><th scope="row">Anteile</th><td>{shares}</td></tr>
          <tr><th scope="row">Verdient pro Monat</th><td>{formatMoney(monthlyEarningsMinor(shares, house), "CHF")}</td></tr>
          <tr><th scope="row">Verdient pro Jahr, vor Steuern</th><td>{formatMoney(annualEarningsMinor(shares, house), "CHF")}</td></tr>
          <tr><th scope="row">Kaufgebühr {formatPercent(BUY_FEE_BP)}</th><td>{formatMoney(quote.feeMinor, "CHF")}</td></tr>
        </tbody>
      </table>
      <button type="submit" className="button">Anteile kaufen</button>
    </form>
  );
}
