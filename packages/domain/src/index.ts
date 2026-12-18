// Fachlogik ohne Abhängigkeiten. Beträge sind ganze Zahlen in der kleinsten Einheit, zum Beispiel Rappen.

export function parseAmountToMinor(input: string): number | null {
  const cleaned = input.replace(/['’\s]/g, "");
  const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1]!;
  const cents = (match[2] ?? "").padEnd(2, "0");
  const value = Number(whole) * 100 + Number(cents);
  return Number.isSafeInteger(value) ? value : null;
}

export function formatMoney(amountMinor: number, currency: string): string {
  const abs = Math.abs(amountMinor);
  const whole = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(Math.trunc(abs / 100));
  const cents = String(abs % 100).padStart(2, "0");
  return `${currency} ${amountMinor < 0 ? "-" : ""}${whole}.${cents}`;
}

// Gebühren nach dem Finanz-Exposé vom 2026-11-06: keine fixen Gebühren, kein Agio.
export const BUY_FEE_BP = 800;
export const SAVINGS_FEE_BP = 100;
export const SALE_FEE_BP = 50;
export const MANAGEMENT_FEE_BP = 75;
export const WITHHOLDING_TAX_BP = 3500;
/** Mindestrate im Sparplan in Rappen. */
export const SAVINGS_MINIMUM_MINOR = 5_000;
/** Mindesteinsatz beim Direktkauf. Kleiner geht es nur mit dem Sparplan. */
export const PURCHASE_MINIMUM_MINOR = 100_000;
/** Die Demo beginnt Anfang 2027, jedes Vorspulen ist ein Jahr. */
export const SIMULATION_START_YEAR = 2027;
/** Ab diesem Jahr lassen sich Anteile im Zweitmarkt weitergeben. */
export const SECONDARY_MARKET_START_YEAR = 2028;

export interface HouseFinance {
  valueMinor: number;
  mortgageMinor: number;
  mortgageRateBp: number;
  annualRentMinor: number;
  annualCostsMinor: number;
  sharePriceMinor: number;
}

export interface Funding {
  sharesSold: number;
  sharesMinimum: number;
  sharesOffered: number;
}

export type FundingStatus = "collecting" | "minimum_reached" | "fully_funded";
export type TradeError = "invalid_shares" | "not_enough_shares" | "below_minimum" | "market_closed";

function percentOf(amountMinor: number, bp: number): number {
  return Math.round((amountMinor * bp) / 10_000);
}

/** Eigenkapital des Hauses: alles, was nicht über die Hypothek finanziert ist. */
export function equityMinor(house: HouseFinance): number {
  return house.valueMinor - house.mortgageMinor;
}

/** Alle Aktien der Objekt-AG, auch die des Verkäufers. Die Ausschüttung verteilt sich auf sie alle. */
export function totalShares(house: HouseFinance): number {
  return Math.floor(equityMinor(house) / house.sharePriceMinor);
}

export function distributionBreakdown(house: HouseFinance) {
  const interestMinor = percentOf(house.mortgageMinor, house.mortgageRateBp);
  const managementFeeMinor = percentOf(equityMinor(house), MANAGEMENT_FEE_BP);
  return {
    rentMinor: house.annualRentMinor,
    costsMinor: house.annualCostsMinor,
    interestMinor,
    managementFeeMinor,
    distributionMinor: house.annualRentMinor - house.annualCostsMinor - interestMinor - managementFeeMinor,
  };
}

/** Jährliche Ausschüttung auf das Eigenkapital in Basispunkten, vor Steuern. */
export function distributionYieldBp(house: HouseFinance): number {
  return Math.round((distributionBreakdown(house).distributionMinor * 10_000) / equityMinor(house));
}

export function annualEarningsMinor(shares: number, house: HouseFinance): number {
  return Math.round((shares * distributionBreakdown(house).distributionMinor) / totalShares(house));
}

export function monthlyEarningsMinor(shares: number, house: HouseFinance): number {
  return Math.round(annualEarningsMinor(shares, house) / 12);
}

export function quotePurchase(shares: number, sharePriceMinor: number) {
  const grossMinor = shares * sharePriceMinor;
  const feeMinor = percentOf(grossMinor, BUY_FEE_BP);
  return { grossMinor, feeMinor, totalMinor: grossMinor + feeMinor };
}

/** Im Sparplan kauft jede Einzahlung Anteile, mit 1 % statt 8 % Gebühr. */
export function quoteSavings(monthlyMinor: number) {
  return { monthlyMinor, feeMinor: percentOf(monthlyMinor, SAVINGS_FEE_BP), totalMinor: monthlyMinor + percentOf(monthlyMinor, SAVINGS_FEE_BP) };
}

export function quoteSale(shares: number, sharePriceMinor: number) {
  const grossMinor = shares * sharePriceMinor;
  const feeMinor = percentOf(grossMinor, SALE_FEE_BP);
  return { grossMinor, feeMinor, totalMinor: grossMinor - feeMinor };
}

/** Verdiente Miete wird einmal jährlich als Dividende ausbezahlt, abzüglich Verrechnungssteuer. */
export function payoutAfterWithholding(earnedMinor: number) {
  const withheldMinor = percentOf(earnedMinor, WITHHOLDING_TAX_BP);
  return { withheldMinor, netMinor: earnedMinor - withheldMinor };
}

export function parseShares(input: string): number | null {
  if (!/^\d{1,7}$/.test(input.trim())) return null;
  const shares = Number(input);
  return shares >= 1 ? shares : null;
}

export function sharesAvailable(funding: Funding): number {
  return Math.max(funding.sharesOffered - funding.sharesSold, 0);
}

/** Kleinste Anzahl Anteile für einen Direktkauf. Ist weniger frei, darf man den Rest kaufen. */
export function minimumPurchaseShares(funding: Funding & { sharePriceMinor: number }): number {
  return Math.max(Math.min(Math.ceil(PURCHASE_MINIMUM_MINOR / funding.sharePriceMinor), sharesAvailable(funding)), 1);
}

export function checkPurchase(shares: number, funding: Funding & { sharePriceMinor: number }): TradeError | null {
  if (!Number.isInteger(shares) || shares < 1) return "invalid_shares";
  if (shares > sharesAvailable(funding)) return "not_enough_shares";
  if (shares < minimumPurchaseShares(funding)) return "below_minimum";
  return null;
}

/** Der Zweitmarkt öffnet Anfang 2028, in der Demo also nach dem ersten Vorspulen. */
export function secondaryMarketOpen(simulatedMonths: number): boolean {
  return SIMULATION_START_YEAR * 12 + simulatedMonths >= SECONDARY_MARKET_START_YEAR * 12;
}

export function checkSale(shares: number, sharesHeld: number, simulatedMonths: number): TradeError | null {
  if (!Number.isInteger(shares) || shares < 1) return "invalid_shares";
  if (shares > sharesHeld) return "not_enough_shares";
  return secondaryMarketOpen(simulatedMonths) ? null : "market_closed";
}

export function fundingStatus(funding: Funding): FundingStatus {
  if (funding.sharesSold >= funding.sharesOffered) return "fully_funded";
  return funding.sharesSold >= funding.sharesMinimum ? "minimum_reached" : "collecting";
}

/** Miete wird erst verdient, wenn das Mindestziel erreicht ist. Vorher gehört das Haus der AG noch nicht. */
export function earnsRent(funding: Funding): boolean {
  return funding.sharesSold >= funding.sharesMinimum;
}

export type HouseKind = "bestand" | "neubau";

/** Ein Neubau schüttet erst ab Bezug aus. Das Baujahr eines Neubaus ist das Jahr des Bezugs. */
export function rentStarted(house: { kind: string; builtYear: number }, simulatedMonths: number): boolean {
  if (house.kind !== "neubau") return true;
  return simulatedMonths >= (house.builtYear - SIMULATION_START_YEAR) * 12;
}

export function formatPercent(bp: number, decimals = 1): string {
  return `${(bp / 100).toFixed(decimals).replace(".", ",")} %`;
}
