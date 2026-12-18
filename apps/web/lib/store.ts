import "server-only";
import { asc, and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@seminar/db";
import { DEMO_INVESTOR_ID, resetDemo } from "@seminar/db/demo";
import { randomUUID } from "node:crypto";
import { SAVINGS_FEE_BP, checkPurchase, checkSale, annualEarningsMinor, earnsRent, quotePurchase, quoteSale, rentStarted, sharesAvailable, type TradeError } from "@seminar/domain";

const { holdings, investors, properties, trades } = schema;

export type Property = typeof properties.$inferSelect;

export async function listProperties(): Promise<Property[]> {
  return getDb().select().from(properties).orderBy(asc(properties.position));
}

export async function getProperty(slug: string): Promise<Property | null> {
  const [row] = await getDb().select().from(properties).where(eq(properties.slug, slug));
  return row ?? null;
}

export async function getInvestor() {
  const [row] = await getDb().select().from(investors).where(eq(investors.id, DEMO_INVESTOR_ID));
  if (!row) throw new Error("Die Demodaten fehlen. Führe npm run db:reset aus.");
  return row;
}

export async function listHoldings() {
  return getDb()
    .select({ property: properties, shares: holdings.shares, earnedMinor: holdings.earnedMinor })
    .from(holdings)
    .innerJoin(properties, eq(holdings.propertyId, properties.id))
    .where(eq(holdings.investorId, DEMO_INVESTOR_ID))
    .orderBy(asc(properties.position));
}

export async function getSharesHeld(propertyId: string): Promise<number> {
  const [row] = await getDb()
    .select({ shares: holdings.shares })
    .from(holdings)
    .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, propertyId)));
  return row?.shares ?? 0;
}

type TradeResult = { ok: true } | { ok: false; error: TradeError | "unknown_property" };

export async function buyShares(input: { requestKey: string; slug: string; shares: number; displayName: string }): Promise<TradeResult> {
  return getDb().transaction(async (tx) => {
    const [seen] = await tx.select({ id: trades.id }).from(trades).where(eq(trades.requestKey, input.requestKey));
    if (seen) return { ok: true };

    // Die Sperre sorgt dafür, dass gleichzeitige Käufe nicht mehr Anteile verkaufen, als es gibt.
    const [property] = await tx.select().from(properties).where(eq(properties.slug, input.slug)).for("update");
    if (!property) return { ok: false, error: "unknown_property" };
    const error = checkPurchase(input.shares, property);
    if (error) return { ok: false, error };

    const quote = quotePurchase(input.shares, property.sharePriceMinor);
    await tx.update(properties).set({ sharesSold: property.sharesSold + input.shares }).where(eq(properties.id, property.id));
    await tx.update(investors).set({ displayName: input.displayName }).where(eq(investors.id, DEMO_INVESTOR_ID));
    await tx
      .insert(holdings)
      .values({ investorId: DEMO_INVESTOR_ID, propertyId: property.id, shares: input.shares })
      .onConflictDoUpdate({
        target: [holdings.investorId, holdings.propertyId],
        set: { shares: sql`${holdings.shares} + ${input.shares}` },
      });
    await tx.insert(trades).values({
      requestKey: input.requestKey,
      investorId: DEMO_INVESTOR_ID,
      propertyId: property.id,
      kind: "buy",
      shares: input.shares,
      grossMinor: quote.grossMinor,
      feeMinor: quote.feeMinor,
    });
    return { ok: true };
  });
}

/** Im Zweitmarkt übernimmt eine andere Person die Anteile, die verkauften Anteile des Hauses bleiben also gleich. */
export async function sellShares(input: { requestKey: string; slug: string; shares: number }): Promise<TradeResult> {
  return getDb().transaction(async (tx) => {
    const [seen] = await tx.select({ id: trades.id }).from(trades).where(eq(trades.requestKey, input.requestKey));
    if (seen) return { ok: true };

    const [property] = await tx.select().from(properties).where(eq(properties.slug, input.slug));
    if (!property) return { ok: false, error: "unknown_property" };
    const [investor] = await tx.select({ simulatedMonths: investors.simulatedMonths }).from(investors).where(eq(investors.id, DEMO_INVESTOR_ID));
    const [holding] = await tx
      .select({ shares: holdings.shares })
      .from(holdings)
      .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, property.id)))
      .for("update");
    const error = checkSale(input.shares, holding?.shares ?? 0, investor?.simulatedMonths ?? 0);
    if (error) return { ok: false, error };

    const quote = quoteSale(input.shares, property.sharePriceMinor);
    await tx
      .update(holdings)
      .set({ shares: sql`${holdings.shares} - ${input.shares}` })
      .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, property.id)));
    await tx.insert(trades).values({
      requestKey: input.requestKey,
      investorId: DEMO_INVESTOR_ID,
      propertyId: property.id,
      kind: "sell",
      shares: input.shares,
      grossMinor: quote.grossMinor,
      feeMinor: quote.feeMinor,
    });
    return { ok: true };
  });
}

/** Richtet den Sparplan ein: Jeden Monat kauft die Rate Anteile am gewählten Haus. Eine Rate von 0 beendet ihn. */
export async function setSavingsPlan(input: { slug: string; monthlyMinor: number; displayName: string }): Promise<boolean> {
  const property = await getProperty(input.slug);
  if (!property) return false;
  await getDb()
    .update(investors)
    .set({
      savingsPropertyId: input.monthlyMinor > 0 ? property.id : null,
      savingsMonthlyMinor: input.monthlyMinor,
      savingsCashMinor: 0,
      displayName: input.displayName,
    })
    .where(eq(investors.id, DEMO_INVESTOR_ID));
  return true;
}

export async function stopSavingsPlan(): Promise<void> {
  await getDb().update(investors).set({ savingsPropertyId: null, savingsMonthlyMinor: 0, savingsCashMinor: 0 }).where(eq(investors.id, DEMO_INVESTOR_ID));
}

export type YearResult = {
  earnedMinor: number;
  savedShares: number;
  reached: string[];
  opened: string[];
  /** Name des Hauses, wenn der Sparplan pausiert, weil alle Anteile verkauft sind. */
  planFull: string | null;
};

/**
 * Spult die Demo um ein Jahr vor. Monat für Monat fliesst die Miete, der Sparplan kauft Anteile.
 * Ein Haus im Sammeln erreicht im Lauf des Jahres sein Mindestziel, ein Neubau schüttet ab Bezug aus.
 */
export async function advanceOneYear(): Promise<YearResult> {
  return getDb().transaction(async (tx) => {
    const [investor] = await tx.select().from(investors).where(eq(investors.id, DEMO_INVESTOR_ID)).for("update");
    if (!investor) throw new Error("Die Demodaten fehlen. Führe npm run db:reset aus.");
    const rows = await tx
      .select({ property: properties, shares: holdings.shares })
      .from(holdings)
      .innerJoin(properties, eq(holdings.propertyId, properties.id))
      .where(eq(holdings.investorId, DEMO_INVESTOR_ID));
    const result: YearResult = { earnedMinor: 0, savedShares: 0, reached: [], opened: [], planFull: null };

    let plan = investor.savingsPropertyId && investor.savingsMonthlyMinor > 0
      ? (await tx.select().from(properties).where(eq(properties.id, investor.savingsPropertyId)).for("update"))[0]
      : undefined;

    // Die Häuser, in die man investiert oder spart, erreichen im Lauf des Jahres das Mindestziel. Dann gehört das Haus der AG.
    const targets = new Map(rows.filter((row) => row.shares > 0).map((row) => [row.property.id, row.property]));
    if (plan) targets.set(plan.id, plan);
    for (const property of targets.values()) {
      if (earnsRent(property)) continue;
      const sharesSold = Math.max(property.sharesSold, property.sharesMinimum);
      await tx.update(properties).set({ sharesSold }).where(eq(properties.id, property.id));
      result.reached.push(property.name);
      for (const row of rows) if (row.property.id === property.id) row.property = { ...row.property, sharesSold };
      if (plan?.id === property.id) plan = { ...plan, sharesSold };
    }

    let cash = investor.savingsCashMinor;
    // Anteilsmonate pro Haus, am Schluss einmal gerundet, damit das Jahr genau der Jahresmiete entspricht.
    const shareMonths = new Map<string, number>();
    const owned = new Map(rows.map((row) => [row.property.id, row.shares]));
    const byId = new Map(rows.map((row) => [row.property.id, row.property]));
    if (plan) byId.set(plan.id, plan);

    for (let month = 0; month < 12; month++) {
      const at = investor.simulatedMonths + month;
      for (const [id, shares] of owned) {
        const property = byId.get(id)!;
        if (shares === 0 || !earnsRent(property) || !rentStarted(property, at)) continue;
        shareMonths.set(id, (shareMonths.get(id) ?? 0) + shares);
      }
      if (plan) {
        // Ist das Haus voll finanziert, pausiert der Sparplan, statt Raten ohne Gegenwert einzuziehen.
        if (sharesAvailable(plan) === 0) {
          result.planFull = plan.name;
          continue;
        }
        cash += investor.savingsMonthlyMinor;
        const count = Math.min(Math.floor(cash / plan.sharePriceMinor), sharesAvailable(plan));
        if (count > 0) {
          cash -= count * plan.sharePriceMinor;
          plan = { ...plan, sharesSold: plan.sharesSold + count };
          byId.set(plan.id, plan);
          owned.set(plan.id, (owned.get(plan.id) ?? 0) + count);
          result.savedShares += count;
        }
      }
    }
    for (const [id, shares] of owned) {
      const property = byId.get(id)!;
      if (shares > 0 && !rentStarted(property, investor.simulatedMonths) && rentStarted(property, investor.simulatedMonths + 12)) result.opened.push(property.name);
    }

    for (const [id, months] of shareMonths) {
      const amount = Math.round(annualEarningsMinor(months, byId.get(id)!) / 12);
      result.earnedMinor += amount;
      await tx
        .update(holdings)
        .set({ earnedMinor: sql`${holdings.earnedMinor} + ${amount}` })
        .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, id)));
    }
    if (plan && result.savedShares > 0) {
      await tx.update(properties).set({ sharesSold: plan.sharesSold }).where(eq(properties.id, plan.id));
      await tx
        .insert(holdings)
        .values({ investorId: DEMO_INVESTOR_ID, propertyId: plan.id, shares: result.savedShares })
        .onConflictDoUpdate({ target: [holdings.investorId, holdings.propertyId], set: { shares: sql`${holdings.shares} + ${result.savedShares}` } });
      const grossMinor = result.savedShares * plan.sharePriceMinor;
      await tx.insert(trades).values({
        requestKey: randomUUID(),
        investorId: DEMO_INVESTOR_ID,
        propertyId: plan.id,
        kind: "buy",
        shares: result.savedShares,
        grossMinor,
        feeMinor: Math.round((grossMinor * SAVINGS_FEE_BP) / 10_000),
      });
    }
    await tx
      .update(investors)
      .set({ simulatedMonths: investor.simulatedMonths + 12, savingsCashMinor: cash })
      .where(eq(investors.id, DEMO_INVESTOR_ID));
    return result;
  });
}

export async function resetToStart(): Promise<void> {
  await resetDemo(getDb());
}
