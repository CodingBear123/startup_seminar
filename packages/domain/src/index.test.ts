import { describe, expect, it } from "vitest";
import { canPerform, checkDocuments, DomainError, formatMoney, parseAmountToMinor, routeIndex, splitAmount, transition } from "./index";

const conditions = { amountMinor: 10_000_00, tolerancePct: 5, portOfDischarge: "Rotterdam", latestShipment: "2026-12-20", requiredDocs: ["ebl", "invoice"] };
const docs = (over: { amount?: number; port?: string; ship?: string } = {}) => [
  { kind: "invoice", statedAmountMinor: over.amount ?? 10_000_00, statedPort: null, statedShipment: null },
  { kind: "ebl", statedAmountMinor: null, statedPort: over.port ?? "Rotterdam", statedShipment: over.ship ?? "2026-12-01" },
];
const result = (items: ReturnType<typeof checkDocuments>, label: string) => items.find((i) => i.label === label)?.result;

describe("transition", () => {
  it("führt den normalen Ablauf bis zur Auszahlung", () => {
    expect(transition({ action: "accept", status: "draft", role: "seller", actorId: "s" }).to).toBe("accepted");
    const funded = transition({ action: "confirm_funding", status: "accepted", role: "bank", actorId: "b" });
    expect(funded).toEqual({ to: "funded", ledger: [{ kind: "lock", pct: 100 }] });
    expect(transition({ action: "submit_documents", status: "funded", role: "seller", actorId: "s" }).to).toBe("documents_submitted");
    expect(transition({ action: "approve", status: "documents_submitted", role: "bank", actorId: "b1" }).to).toBe("checked");
    expect(transition({ action: "release", status: "checked", role: "bank", actorId: "b2", firstReviewerId: "b1", eblTransferred: true }).to).toBe("paid");
  });

  it("verlangt für die Auszahlung eine zweite Person", () => {
    expect(() => transition({ action: "release", status: "checked", role: "bank", actorId: "b1", firstReviewerId: "b1", eblTransferred: true })).toThrow(DomainError);
  });

  it("zahlt nicht ohne bestätigte eBL-Übertragung aus", () => {
    expect(() => transition({ action: "release", status: "checked", role: "bank", actorId: "b2", firstReviewerId: "b1", eblTransferred: false })).toThrow(/eBL/);
  });

  it("verbietet falsche Rollen und Status", () => {
    expect(canPerform("release", "checked", "seller")).toBe(false);
    expect(canPerform("release", "funded", "bank")).toBe(false);
    expect(() => transition({ action: "approve", status: "documents_submitted", role: "buyer", actorId: "k" })).toThrow(DomainError);
  });

  it("erlaubt Käufer und Verkäufer einen Streitfall, aber nur mit Begründung", () => {
    expect(transition({ action: "dispute", status: "checked", role: "seller", actorId: "s", reason: "Grund" }).to).toBe("disputed");
    expect(() => transition({ action: "dispute", status: "checked", role: "buyer", actorId: "k", reason: "  " })).toThrow(/Begründung/);
  });

  it("verteilt das Geld im Streitfall korrekt", () => {
    expect(transition({ action: "resolve", status: "disputed", role: "bank", actorId: "b", sellerSharePct: 100 }).to).toBe("paid");
    expect(transition({ action: "resolve", status: "disputed", role: "bank", actorId: "b", sellerSharePct: 0 }).to).toBe("refunded");
    expect(transition({ action: "resolve", status: "disputed", role: "bank", actorId: "b", sellerSharePct: 70 })).toEqual({
      to: "split",
      ledger: [{ kind: "release", pct: 70 }, { kind: "refund", pct: 30 }],
    });
    expect(() => transition({ action: "resolve", status: "disputed", role: "bank", actorId: "b", sellerSharePct: 101 })).toThrow(DomainError);
  });

  it("sperrt alle offenen Deals und stellt den vorherigen Status wieder her (D3)", () => {
    expect(transition({ action: "block", status: "funded", role: "bank", actorId: "b", reason: "Sanktionstreffer" }).to).toBe("blocked");
    expect(transition({ action: "unblock", status: "blocked", role: "bank", actorId: "b", previousStatus: "funded" }).to).toBe("funded");
    expect(canPerform("block", "paid", "bank")).toBe(false);
    expect(canPerform("expire", "blocked", "bank")).toBe(false);
  });

  it("schliesst Deals erst nach der Frist ab (D2)", () => {
    const expiresOn = new Date("2026-12-01");
    expect(() => transition({ action: "expire", status: "funded", role: "bank", actorId: "b", now: new Date("2026-11-30"), expiresOn })).toThrow(/Frist/);
    expect(transition({ action: "expire", status: "funded", role: "bank", actorId: "b", now: new Date("2026-12-02"), expiresOn }).to).toBe("refunded");
    expect(transition({ action: "expire", status: "draft", role: "bank", actorId: "b", now: new Date("2026-12-02"), expiresOn })).toEqual({ to: "expired", ledger: [] });
  });
});

describe("checkDocuments", () => {
  it("besteht bei passenden Angaben", () => {
    expect(checkDocuments(conditions, docs()).every((i) => i.result === "ok")).toBe(true);
  });
  it("meldet fehlende Dokumente", () => {
    expect(result(checkDocuments(conditions, docs().slice(0, 1)), "Dokumente vollständig")).toBe("fail");
  });
  it("prüft die Betragstoleranz an der Grenze", () => {
    expect(result(checkDocuments(conditions, docs({ amount: 10_500_00 })), "Betrag")).toBe("warn");
    expect(result(checkDocuments(conditions, docs({ amount: 10_500_01 })), "Betrag")).toBe("fail");
  });
  it("prüft Hafen ohne Rücksicht auf Gross- und Kleinschreibung", () => {
    expect(result(checkDocuments(conditions, docs({ port: " rotterdam " })), "Bestimmungshafen")).toBe("ok");
    expect(result(checkDocuments(conditions, docs({ port: "Hamburg" })), "Bestimmungshafen")).toBe("fail");
  });
  it("prüft das Verschiffungsdatum", () => {
    expect(result(checkDocuments(conditions, docs({ ship: "2026-12-21" })), "Verschiffungsdatum")).toBe("fail");
    expect(result(checkDocuments(conditions, docs({ ship: "2026-12-19" })), "Verschiffungsdatum")).toBe("warn");
  });
});

describe("Beträge", () => {
  it("liest Eingaben ohne Rundungsfehler", () => {
    expect(parseAmountToMinor("1'250.50")).toBe(125_050);
    expect(parseAmountToMinor("0.07")).toBe(7);
    expect(parseAmountToMinor("19.99")).toBe(1999);
    expect(parseAmountToMinor("1,5")).toBe(150);
    for (const bad of ["", "abc", "-5", "1.234", "1.2.3"]) expect(parseAmountToMinor(bad)).toBeNull();
  });
  it("formatiert Beträge", () => {
    expect(formatMoney(125_050, "CHF").replace(/[^\d.A-Z ]/g, "")).toBe("CHF 1250.50");
    expect(formatMoney(5, "EUR")).toBe("EUR 0.05");
  });
  it("verliert beim Aufteilen keinen Rappen", () => {
    for (const [amount, pct] of [[100_01, 33], [1, 50], [999_99, 67]] as const) {
      const { seller, buyer } = splitAmount(amount, pct);
      expect(seller + buyer).toBe(amount);
    }
  });
  it("berechnet die Position auf der Route", () => {
    expect(routeIndex("funded")).toBe(2);
    expect(routeIndex("blocked", "checked")).toBe(4);
    expect(routeIndex("paid")).toBe(5);
    expect(routeIndex("blocked", "disputed")).toBe(3);
  });
});
