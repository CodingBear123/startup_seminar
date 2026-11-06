import "server-only";
import { asc, and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@seminar/db";
import { DEMO_INVESTOR_ID, resetDemo } from "@seminar/db/demo";
import { checkPurchase, checkSale, earnsRent, monthlyEarningsMinor, quotePurchase, quoteSale, type TradeError } from "@seminar/domain";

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
    const [holding] = await tx
      .select({ shares: holdings.shares })
      .from(holdings)
      .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, property.id)))
      .for("update");
    const error = checkSale(input.shares, holding?.shares ?? 0);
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

export async function advanceOneMonth(): Promise<void> {
  await getDb().transaction(async (tx) => {
    await tx.select({ id: investors.id }).from(investors).where(eq(investors.id, DEMO_INVESTOR_ID)).for("update");
    const rows = await tx
      .select({ property: properties, shares: holdings.shares })
      .from(holdings)
      .innerJoin(properties, eq(holdings.propertyId, properties.id))
      .where(eq(holdings.investorId, DEMO_INVESTOR_ID));
    for (const { property, shares } of rows) {
      if (shares === 0 || !earnsRent(property)) continue;
      const earned = monthlyEarningsMinor(shares, property);
      await tx
        .update(holdings)
        .set({ earnedMinor: sql`${holdings.earnedMinor} + ${earned}` })
        .where(and(eq(holdings.investorId, DEMO_INVESTOR_ID), eq(holdings.propertyId, property.id)));
    }
    await tx
      .update(investors)
      .set({ simulatedMonths: sql`${investors.simulatedMonths} + 1` })
      .where(eq(investors.id, DEMO_INVESTOR_ID));
  });
}

export async function resetToStart(): Promise<void> {
  await resetDemo(getDb());
}
