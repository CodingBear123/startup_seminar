import { describe, expect, it } from "vitest";
import {
  annualEarningsMinor,
  checkPurchase,
  checkSale,
  distributionBreakdown,
  distributionYieldBp,
  earnsRent,
  formatPercent,
  fundingStatus,
  monthlyEarningsMinor,
  parseShares,
  payoutAfterWithholding,
  quotePurchase,
  quoteSale,
  totalShares,
  type HouseFinance,
} from "./index";

const house: HouseFinance = {
  valueMinor: 500_000_000,
  mortgageMinor: 250_000_000,
  mortgageRateBp: 160,
  annualRentMinor: 21_500_000,
  annualCostsMinor: 4_300_000,
  sharePriceMinor: 10_000,
};

describe("Ausschüttung", () => {
  it("leitet die Ausschüttung aus den Mieten her", () => {
    expect(distributionBreakdown(house)).toEqual({
      rentMinor: 21_500_000,
      costsMinor: 4_300_000,
      interestMinor: 4_000_000,
      managementFeeMinor: 1_250_000,
      distributionMinor: 11_950_000,
    });
    expect(distributionYieldBp(house)).toBe(478);
    expect(formatPercent(distributionYieldBp(house))).toBe("4,8 %");
  });

  it("verteilt die Ausschüttung auf alle Aktien, auch die des Verkäufers", () => {
    expect(totalShares(house)).toBe(25_000);
    expect(annualEarningsMinor(50, house)).toBe(23_900);
    expect(monthlyEarningsMinor(50, house)).toBe(1_992);
  });

  it("zieht 35 % Verrechnungssteuer ab, wie in der Rechnung bei CHF 240", () => {
    expect(payoutAfterWithholding(24_000)).toEqual({ withheldMinor: 8_400, netMinor: 15_600 });
  });
});

describe("Kauf und Verkauf", () => {
  it("rechnet beim Kauf 2 % Gebühr dazu", () => {
    expect(quotePurchase(5, 10_000)).toEqual({ grossMinor: 50_000, feeMinor: 1_000, totalMinor: 51_000 });
  });

  it("zieht beim Verkauf 1 % Gebühr ab", () => {
    expect(quoteSale(5, 10_000)).toEqual({ grossMinor: 50_000, feeMinor: 500, totalMinor: 49_500 });
  });

  it("liest nur ganze, positive Anteile", () => {
    expect(parseShares("12")).toBe(12);
    expect(parseShares("0")).toBeNull();
    expect(parseShares("-1")).toBeNull();
    expect(parseShares("1.5")).toBeNull();
    expect(parseShares("abc")).toBeNull();
  });

  it("lehnt Käufe über die freien Anteile hinaus ab", () => {
    const funding = { sharesSold: 90, sharesMinimum: 50, sharesOffered: 100 };
    expect(checkPurchase(10, funding)).toBeNull();
    expect(checkPurchase(11, funding)).toBe("not_enough_shares");
    expect(checkPurchase(0, funding)).toBe("invalid_shares");
  });

  it("lehnt Verkäufe über den eigenen Bestand hinaus ab", () => {
    expect(checkSale(3, 3)).toBeNull();
    expect(checkSale(4, 3)).toBe("not_enough_shares");
  });
});

describe("Finanzierung", () => {
  const funding = (sharesSold: number) => ({ sharesSold, sharesMinimum: 60, sharesOffered: 100 });

  it("unterscheidet die drei Stände", () => {
    expect(fundingStatus(funding(59))).toBe("collecting");
    expect(fundingStatus(funding(60))).toBe("minimum_reached");
    expect(fundingStatus(funding(100))).toBe("fully_funded");
  });

  it("verdient Miete erst ab dem Mindestziel", () => {
    expect(earnsRent(funding(59))).toBe(false);
    expect(earnsRent(funding(60))).toBe(true);
  });
});
