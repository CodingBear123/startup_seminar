import { sql } from "drizzle-orm";
import { bigint, check, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

const money = (name: string) => bigint(name, { mode: "number" });

export const tradeKind = pgEnum("trade_kind", ["buy", "sell"]);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    street: text("street").notNull(),
    postalCode: text("postal_code").notNull(),
    city: text("city").notNull(),
    summary: text("summary").notNull(),
    builtYear: integer("built_year").notNull(),
    floors: integer("floors").notNull(),
    unitsPerFloor: integer("units_per_floor").notNull(),
    palette: text("palette").notNull(),
    /** "bestand" oder "neubau". Bei einem Neubau ist builtYear das Jahr des Bezugs. */
    kind: text("kind").notNull().default("bestand"),
    valueMinor: money("value_minor").notNull(),
    mortgageMinor: money("mortgage_minor").notNull(),
    mortgageRateBp: integer("mortgage_rate_bp").notNull(),
    sellerStakeMinor: money("seller_stake_minor").notNull(),
    annualRentMinor: money("annual_rent_minor").notNull(),
    annualCostsMinor: money("annual_costs_minor").notNull(),
    sharePriceMinor: money("share_price_minor").notNull(),
    sharesOffered: integer("shares_offered").notNull(),
    sharesMinimum: integer("shares_minimum").notNull(),
    sharesSold: integer("shares_sold").notNull(),
    bellNames: text("bell_names").array().notNull(),
    position: integer("position").notNull(),
  },
  (t) => [
    check("shares_sold_in_range", sql`${t.sharesSold} >= 0 and ${t.sharesSold} <= ${t.sharesOffered}`),
    check("shares_minimum_in_range", sql`${t.sharesMinimum} > 0 and ${t.sharesMinimum} <= ${t.sharesOffered}`),
    check("capital_adds_up", sql`
      ${t.valueMinor} = ${t.mortgageMinor} + ${t.sellerStakeMinor} + ${t.sharesOffered} * ${t.sharePriceMinor}
    `),
  ],
);

export const investors = pgTable("investors", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  simulatedMonths: integer("simulated_months").notNull().default(0),
  savingsPropertyId: uuid("savings_property_id").references(() => properties.id),
  savingsMonthlyMinor: money("savings_monthly_minor").notNull().default(0),
  /** Eingezahlt, aber noch nicht genug für einen ganzen Anteil. */
  savingsCashMinor: money("savings_cash_minor").notNull().default(0),
});

export const holdings = pgTable(
  "holdings",
  {
    investorId: uuid("investor_id").notNull().references(() => investors.id),
    propertyId: uuid("property_id").notNull().references(() => properties.id),
    shares: integer("shares").notNull(),
    earnedMinor: money("earned_minor").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.investorId, t.propertyId] }),
    check("shares_not_negative", sql`${t.shares} >= 0`),
  ],
);

export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Verhindert, dass ein doppelt abgeschicktes Formular zweimal bucht.
    requestKey: uuid("request_key").notNull().unique(),
    investorId: uuid("investor_id").notNull().references(() => investors.id),
    propertyId: uuid("property_id").notNull().references(() => properties.id),
    kind: tradeKind("kind").notNull(),
    shares: integer("shares").notNull(),
    grossMinor: money("gross_minor").notNull(),
    feeMinor: money("fee_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("trade_shares_positive", sql`${t.shares} > 0`)],
);
