import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Die Tests leeren die Datenbank. Sie laufen deshalb nur gegen eine lokale Datenbank, deren Name auf _test endet.
const url = new URL(process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/startup_seminar_test");
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error(`Die Store-Tests brauchen eine lokale Testdatenbank, nicht ${url.hostname}${url.pathname}.`);
}
process.env.DATABASE_URL = url.toString();

const { getDb, getPool } = await import("@seminar/db");
const { resetDemo } = await import("@seminar/db/demo");
const { migrate } = await import("drizzle-orm/node-postgres/migrator");
const store = await import("./store");

const here = dirname(fileURLToPath(import.meta.url));

beforeAll(async () => {
  await getPool().query("drop schema if exists public cascade; create schema public; drop schema if exists drizzle cascade;");
  await migrate(getDb(), { migrationsFolder: join(here, "../../../packages/db/migrations") });
});

beforeEach(async () => {
  await resetDemo(getDb());
});

afterAll(async () => {
  await getPool().end();
});

const buy = (slug: string, shares: number, requestKey = randomUUID()) => store.buyShares({ requestKey, slug, shares, displayName: "Test" });
const sell = (slug: string, shares: number) => store.sellShares({ requestKey: randomUUID(), slug, shares });
const plan = (slug: string, chf: number) => store.setSavingsPlan({ slug, monthlyMinor: chf * 100, displayName: "Test" });
const sharesSold = async (slug: string) => (await store.getProperty(slug))!.sharesSold;

describe("Kauf", () => {
  it("bucht ein doppelt abgeschicktes Formular nur einmal", async () => {
    const before = await sharesSold("lindenhof");
    const key = randomUUID();
    expect(await buy("lindenhof", 10, key)).toEqual({ ok: true });
    expect(await buy("lindenhof", 10, key)).toEqual({ ok: true });
    expect(await sharesSold("lindenhof")).toBe(before + 10);
    expect(await store.getSharesHeld((await store.getProperty("lindenhof"))!.id)).toBe(10);
  });

  it("lehnt Käufe unter dem Mindesteinsatz und in vollen Häusern ab", async () => {
    expect(await buy("lindenhof", 9)).toEqual({ ok: false, error: "below_minimum" });
    expect(await buy("seevorstadt", 10)).toEqual({ ok: false, error: "not_enough_shares" });
  });
});

describe("Verkauf", () => {
  it("öffnet den Zweitmarkt erst 2028", async () => {
    await buy("lindenhof", 10);
    expect(await sell("lindenhof", 2)).toEqual({ ok: false, error: "market_closed" });
    await store.advanceOneYear();
    expect(await sell("lindenhof", 2)).toEqual({ ok: true });
    expect(await sell("lindenhof", 9)).toEqual({ ok: false, error: "not_enough_shares" });
  });
});

describe("Ein Jahr vorspulen", () => {
  it("bucht die Jahresmiete für ein Haus mit erreichtem Mindestziel", async () => {
    await buy("lindenhof", 15);
    const year = await store.advanceOneYear();
    // Gleicher Wert wie im Browser-Test: 15 Anteile Lindenhof verdienen im ersten Jahr CHF 38.98.
    expect(year.earnedMinor).toBe(3_898);
    expect((await store.getInvestor()).simulatedMonths).toBe(12);
  });

  it("lässt einen Sparplan in einem Haus im Sammeln das Mindestziel erreichen und Miete verdienen", async () => {
    await plan("bachstrasse", 100);
    const year = await store.advanceOneYear();
    expect(year.reached).toEqual(["Bachstrasse"]);
    expect(year.savedShares).toBe(12);
    expect(year.earnedMinor).toBeGreaterThan(0);
    expect(await sharesSold("bachstrasse")).toBe(3_500 + 12);
  });

  it("pausiert den Sparplan in einem voll finanzierten Haus, statt Raten einzuziehen", async () => {
    await plan("seevorstadt", 50);
    const year = await store.advanceOneYear();
    expect(year.savedShares).toBe(0);
    expect(year.planFull).toBe("Seevorstadt");
    expect((await store.getInvestor()).savingsCashMinor).toBe(0);
  });

  it("lässt einen Neubau erst ab Bezug 2029 ausschütten", async () => {
    await buy("wiesenhof", 10);
    const first = await store.advanceOneYear();
    expect(first.reached).toEqual(["Wiesenhof"]);
    expect(first.earnedMinor).toBe(0);
    const second = await store.advanceOneYear();
    expect(second.earnedMinor).toBe(0);
    expect(second.opened).toEqual(["Wiesenhof"]);
    const third = await store.advanceOneYear();
    expect(third.earnedMinor).toBeGreaterThan(0);
  });
});
