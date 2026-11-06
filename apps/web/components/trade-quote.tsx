"use client";

import { useState } from "react";
import { formatMoney, parseShares, quotePurchase, quoteSale } from "@seminar/domain";

export function TradeQuote({ kind, sharePriceMinor, max, start }: { kind: "buy" | "sell"; sharePriceMinor: number; max: number; start: number }) {
  const [raw, setRaw] = useState(String(start));
  const shares = parseShares(raw) ?? 0;
  const quote = kind === "buy" ? quotePurchase(shares, sharePriceMinor) : quoteSale(shares, sharePriceMinor);

  return (
    <>
      <div className="field">
        <label htmlFor="shares">Anteile (höchstens {new Intl.NumberFormat("de-CH").format(max)})</label>
        <input id="shares" name="shares" type="number" inputMode="numeric" min={1} max={max} step={1} required value={raw} onChange={(event) => setRaw(event.target.value)} />
      </div>
      <table className="sums">
        <tbody>
          <tr><th scope="row">Anteile zu {formatMoney(sharePriceMinor, "CHF")}</th><td>{formatMoney(quote.grossMinor, "CHF")}</td></tr>
          <tr><th scope="row">{kind === "buy" ? "Kaufgebühr 2 %" : "Verkaufsgebühr 1 %"}</th><td>{kind === "buy" ? "" : "-"}{formatMoney(quote.feeMinor, "CHF")}</td></tr>
          <tr className="sums-total"><th scope="row">{kind === "buy" ? "Du bezahlst" : "Du erhältst"}</th><td>{formatMoney(quote.totalMinor, "CHF")}</td></tr>
        </tbody>
      </table>
    </>
  );
}
