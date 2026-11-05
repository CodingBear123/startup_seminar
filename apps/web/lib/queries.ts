import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, eq, inArray, lt, ne, or } from "drizzle-orm";
import { getDb, schema } from "@akkreditiv/db";
import { roleOn } from "./engine";
import { isUuid, type SessionUser } from "./session";

const buyer = alias(schema.organisations, "buyer");
const seller = alias(schema.organisations, "seller");
const bank = alias(schema.organisations, "bank");

const dealColumns = { deal: schema.deals, buyerName: buyer.name, sellerName: seller.name, bankName: bank.name, escrowIban: bank.escrowIban };

function dealsQuery() {
  return getDb()
    .select(dealColumns)
    .from(schema.deals)
    .innerJoin(buyer, eq(schema.deals.buyerOrgId, buyer.id))
    .innerJoin(seller, eq(schema.deals.sellerOrgId, seller.id))
    .innerJoin(bank, eq(schema.deals.bankOrgId, bank.id));
}

export async function listDeals(user: SessionUser) {
  const scope =
    user.orgKind === "bank"
      ? eq(schema.deals.bankOrgId, user.orgId)
      : or(eq(schema.deals.buyerOrgId, user.orgId), eq(schema.deals.sellerOrgId, user.orgId));
  return dealsQuery().where(scope).orderBy(asc(schema.deals.expiresOn));
}

/** Liefert den Deal nur, wenn die Person daran beteiligt ist. */
export async function getDealView(id: string, user: SessionUser) {
  if (!isUuid(id)) return null;
  const [row] = await dealsQuery().where(eq(schema.deals.id, id));
  if (!row) return null;
  const role = roleOn(row.deal, user);
  if (!role) return null;
  const db = getDb();
  const [docs, history, ledger] = await Promise.all([
    db.select().from(schema.documents).where(eq(schema.documents.dealId, id)).orderBy(asc(schema.documents.createdAt)),
    db
      .select({ event: schema.events, actorName: schema.users.name })
      .from(schema.events)
      .innerJoin(schema.users, eq(schema.events.actorId, schema.users.id))
      .where(eq(schema.events.dealId, id))
      .orderBy(asc(schema.events.id)),
    db.select().from(schema.ledgerEntries).where(eq(schema.ledgerEntries.dealId, id)).orderBy(asc(schema.ledgerEntries.id)),
  ]);
  return { ...row, role, docs, history, ledger };
}

export async function listSellers(user: SessionUser) {
  return getDb()
    .select({ id: schema.organisations.id, name: schema.organisations.name, country: schema.organisations.country })
    .from(schema.organisations)
    .where(and(eq(schema.organisations.kind, "company"), ne(schema.organisations.id, user.orgId)))
    .orderBy(asc(schema.organisations.name));
}

export async function listBanks() {
  return getDb().select({ id: schema.organisations.id, name: schema.organisations.name }).from(schema.organisations).where(eq(schema.organisations.kind, "bank"));
}

export async function listOverdue(bankOrgId: string, today: string) {
  return getDb()
    .select({ id: schema.deals.id })
    .from(schema.deals)
    .where(and(eq(schema.deals.bankOrgId, bankOrgId), inArray(schema.deals.status, ["draft", "accepted", "funded"]), lt(schema.deals.expiresOn, today)));
}

export async function reportData(bankOrgId: string) {
  const db = getDb();
  const deals = await db.select().from(schema.deals).where(eq(schema.deals.bankOrgId, bankOrgId));
  const ids = deals.map((d) => d.id);
  const [history, ledger] = ids.length
    ? await Promise.all([
        db.select().from(schema.events).where(inArray(schema.events.dealId, ids)),
        db.select().from(schema.ledgerEntries).where(inArray(schema.ledgerEntries.dealId, ids)),
      ])
    : [[], []];
  return { deals, history, ledger };
}
