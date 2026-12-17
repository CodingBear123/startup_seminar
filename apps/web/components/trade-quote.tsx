"use client";

import { useState } from "react";
import { BUY_FEE_BP, SALE_FEE_BP, formatMoney, formatPercent, parseShares, quotePurchase, quoteSale } from "@seminar/domain";

export function TradeQuote({ kind, sharePriceMinor, min = 1, max, start }: { kind: "buy" | "sell"; sharePriceMinor: number; min?: number; max: number; start: number }) {
  const [raw, setRaw] = useState(String(start));
  const shares = parseShares(raw) ?? 0;
  const quote = kind === "buy" ? quotePurchase(shares, sharePriceMinor) : quoteSale(shares, sharePriceMinor);

  return (
    <>
      <div className="field">
        <label htmlFor="shares">Anteile ({min > 1 ? `mindestens ${min}, ` : ""}höchstens {new Intl.NumberFormat("de-CH").format(max)})</label>
        <input id="shares" name="shares" type="number" inputMode="numeric" min={min} max={max} step={1} required value={raw} onChange={(event) => setRaw(event.target.value)} />
      </div>
      <table className="sums">
        <tbody>
          <tr><th scope="row">Anteile zu {formatMoney(sharePriceMinor, "CHF")}</th><td>{formatMoney(quote.grossMinor, "CHF")}</td></tr>
          <tr><th scope="row">{kind === "buy" ? `Kaufgebühr ${formatPercent(BUY_FEE_BP)}` : `Gebühr im Zweitmarkt ${formatPercent(SALE_FEE_BP)}`}</th><td>{kind === "buy" ? "" : "-"}{formatMoney(quote.feeMinor, "CHF")}</td></tr>
          <tr className="sums-total"><th scope="row">{kind === "buy" ? "Du bezahlst" : "Du erhältst"}</th><td>{formatMoney(quote.totalMinor, "CHF")}</td></tr>
        </tbody>
      </table>
    </>
  );
}
