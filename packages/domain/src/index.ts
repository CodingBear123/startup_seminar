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
