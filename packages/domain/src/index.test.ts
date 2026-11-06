import { describe, expect, it } from "vitest";
import { formatMoney, parseAmountToMinor } from "./index";

describe("parseAmountToMinor", () => {
  it("liest Beträge mit Tausendertrennzeichen und Rappen", () => {
    expect(parseAmountToMinor("1'250.50")).toBe(125050);
    expect(parseAmountToMinor("100")).toBe(10000);
    expect(parseAmountToMinor("3,5")).toBe(350);
  });

  it("lehnt ungültige Eingaben ab", () => {
    expect(parseAmountToMinor("abc")).toBeNull();
    expect(parseAmountToMinor("-5")).toBeNull();
    expect(parseAmountToMinor("1.234")).toBeNull();
  });
});

describe("formatMoney", () => {
  it("zeigt Währung, Franken und Rappen", () => {
    expect(formatMoney(10000, "CHF")).toMatch(/^CHF 100\.00$/);
    expect(formatMoney(-250, "CHF")).toBe("CHF -2.50");
  });
});
