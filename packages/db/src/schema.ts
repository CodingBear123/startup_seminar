import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const orgKind = pgEnum("org_kind", ["company", "bank"]);
export const dealStatus = pgEnum("deal_status", [
  "draft", "accepted", "funded", "documents_submitted", "checked", "paid", "refunded", "split", "disputed", "blocked", "expired",
]);
export const ledgerKind = pgEnum("ledger_kind", ["lock", "release", "refund"]);
export const currency = pgEnum("currency", ["CHF", "EUR", "USD"]);

export const organisations = pgTable("organisations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  kind: orgKind("kind").notNull(),
  country: text("country").notNull(),
  /** Nur für Banken: Treuhandkonto der Demo. */
  escrowIban: text("escrow_iban"),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: uuid("org_id").notNull().references(() => organisations.id),
  name: text("name").notNull(),
  title: text("title").notNull(),
});

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    buyerOrgId: uuid("buyer_org_id").notNull().references(() => organisations.id),
    sellerOrgId: uuid("seller_org_id").notNull().references(() => organisations.id),
    bankOrgId: uuid("bank_org_id").notNull().references(() => organisations.id),
    /** Immer in der kleinsten Einheit, zum Beispiel Rappen. */
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: currency("currency").notNull(),
    status: dealStatus("status").notNull().default("draft"),
    previousStatus: dealStatus("previous_status"),
    goods: text("goods").notNull(),
    portOfLoading: text("port_of_loading").notNull(),
    portOfDischarge: text("port_of_discharge").notNull(),
    latestShipment: date("latest_shipment").notNull(),
    expiresOn: date("expires_on").notNull(),
    presentationDays: integer("presentation_days").notNull(),
    tolerancePct: integer("tolerance_pct").notNull(),
    partialShipment: boolean("partial_shipment").notNull().default(false),
    requiredDocs: text("required_docs").array().notNull(),
    firstReviewerId: uuid("first_reviewer_id").references(() => users.id),
    statusNote: text("status_note"),
    sellerSharePct: integer("seller_share_pct"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("amount_positive", sql`${t.amountMinor} > 0`),
    check("tolerance_range", sql`${t.tolerancePct} between 0 and 10`),
    check("seller_share_range", sql`${t.sellerSharePct} is null or ${t.sellerSharePct} between 0 and 100`),
    index("deals_buyer_idx").on(t.buyerOrgId),
    index("deals_seller_idx").on(t.sellerOrgId),
    index("deals_bank_status_idx").on(t.bankOrgId, t.status),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dealId: uuid("deal_id").notNull().references(() => deals.id),
    kind: text("kind").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    statedAmountMinor: bigint("stated_amount_minor", { mode: "number" }),
    statedPort: text("stated_port"),
    statedShipment: date("stated_shipment"),
    uploadedBy: uuid("uploaded_by").notNull().references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("documents_one_per_kind").on(t.dealId, t.kind)],
);

/** Nur anfügen. Jede Änderung am Deal erzeugt genau einen Eintrag, verkettet über Hashes. */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    dealId: uuid("deal_id").notNull().references(() => deals.id),
    actorId: uuid("actor_id").notNull().references(() => users.id),
    action: text("action").notNull(),
    fromStatus: dealStatus("from_status"),
    toStatus: dealStatus("to_status").notNull(),
    note: text("note"),
    prevHash: text("prev_hash"),
    hash: text("hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_deal_idx").on(t.dealId, t.id)],
);

/** Unique-Regel: Pro Deal höchstens eine Sperrung, Auszahlung und Rückerstattung. */
export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    dealId: uuid("deal_id").notNull().references(() => deals.id),
    kind: ledgerKind("kind").notNull(),
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: currency("currency").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("ledger_once_per_kind").on(t.dealId, t.kind), check("ledger_positive", sql`${t.amountMinor} > 0`)],
);
