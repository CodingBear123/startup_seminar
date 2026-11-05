import "server-only";
import { createHash } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@akkreditiv/db";
import { DomainError, splitAmount, transition, type Action, type DealStatus, type Role, type TransitionInput } from "@akkreditiv/domain";
import type { SessionUser } from "./session";

export type DealRow = typeof schema.deals.$inferSelect;
type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export function roleOn(deal: Pick<DealRow, "buyerOrgId" | "sellerOrgId" | "bankOrgId">, user: Pick<SessionUser, "orgId">): Role | null {
  if (deal.bankOrgId === user.orgId) return "bank";
  if (deal.buyerOrgId === user.orgId) return "buyer";
  if (deal.sellerOrgId === user.orgId) return "seller";
  return null;
}

export async function appendEvent(
  tx: Tx,
  entry: { dealId: string; actorId: string; action: string; fromStatus: DealStatus | null; toStatus: DealStatus; note?: string | null },
) {
  const [last] = await tx
    .select({ hash: schema.events.hash })
    .from(schema.events)
    .where(eq(schema.events.dealId, entry.dealId))
    .orderBy(desc(schema.events.id))
    .limit(1);
  const prevHash = last?.hash ?? null;
  const note = entry.note ?? null;
  const hash = createHash("sha256")
    .update(JSON.stringify([prevHash, entry.dealId, entry.actorId, entry.action, entry.fromStatus, entry.toStatus, note]))
    .digest("hex");
  await tx.insert(schema.events).values({ ...entry, note, prevHash, hash });
}

type Extras = Pick<TransitionInput, "reason" | "sellerSharePct" | "eblTransferred">;

/**
 * Einziger Weg, den Status eines Deals zu ändern. Sperrt die Zeile, prüft die Regeln und
 * schreibt Status, Geldbewegung und Protokoll gemeinsam oder gar nicht.
 */
export async function applyAction(
  dealId: string,
  action: Action,
  user: SessionUser,
  extras: Extras = {},
  inTx?: (tx: Tx, deal: DealRow) => Promise<void>,
) {
  return getDb().transaction(async (tx) => {
    const [deal] = await tx.select().from(schema.deals).where(eq(schema.deals.id, dealId)).for("update");
    if (!deal) throw new DomainError("Dieser Deal existiert nicht.");
    const role = roleOn(deal, user);
    if (!role) throw new DomainError("Du hast keinen Zugriff auf diesen Deal.");

    const result = transition({
      action,
      status: deal.status,
      role,
      actorId: user.id,
      previousStatus: deal.previousStatus,
      firstReviewerId: deal.firstReviewerId,
      now: new Date(),
      expiresOn: new Date(`${deal.expiresOn}T23:59:59Z`),
      ...extras,
    });

    await inTx?.(tx, deal);

    const reason = extras.reason?.trim() || null;
    const sharePct = action === "resolve" ? (extras.sellerSharePct ?? null) : deal.sellerSharePct;
    await tx
      .update(schema.deals)
      .set({
        status: result.to,
        previousStatus: action === "block" || action === "dispute" ? deal.status : null,
        firstReviewerId: action === "approve" ? user.id : action === "reject" ? null : deal.firstReviewerId,
        statusNote: reason,
        sellerSharePct: sharePct,
        updatedAt: new Date(),
      })
      .where(eq(schema.deals.id, deal.id));

    const shares = action === "resolve" && sharePct !== null ? splitAmount(deal.amountMinor, sharePct) : null;
    for (const move of result.ledger) {
      const amountMinor = shares ? (move.kind === "release" ? shares.seller : shares.buyer) : deal.amountMinor;
      await tx.insert(schema.ledgerEntries).values({ dealId: deal.id, kind: move.kind, amountMinor, currency: deal.currency });
    }

    await appendEvent(tx, { dealId: deal.id, actorId: user.id, action, fromStatus: deal.status, toStatus: result.to, note: reason });
    return result.to;
  });
}
