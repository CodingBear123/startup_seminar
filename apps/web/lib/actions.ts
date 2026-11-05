"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, schema } from "@akkreditiv/db";
import { DOCUMENT_KINDS, DomainError, isDocumentKind, parseAmountToMinor, type Action } from "@akkreditiv/domain";
import { and, eq } from "drizzle-orm";
import { appendEvent, applyAction } from "./engine";
import { getDealView, listOverdue } from "./queries";
import { isUuid, requireBank, requireUser, signIn, signOut } from "./session";

export type FormState = { error?: string; done?: string };

const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? "").trim().slice(0, max);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (v: string) => ISO_DATE.test(v) && !Number.isNaN(Date.parse(v));

function toState(error: unknown): FormState {
  if (error instanceof DomainError) return { error: error.message };
  console.error(error);
  return { error: "Das hat nicht geklappt. Lade die Seite neu und versuche es nochmals." };
}

export async function login(fd: FormData) {
  const user = await signIn(text(fd, "userId"));
  if (!user) redirect("/");
  redirect(user.orgKind === "bank" ? "/bank" : "/deals");
}

export async function logout() {
  await signOut();
  redirect("/");
}

/** Führt eine einfache Aktion auf einem Deal aus. */
async function run(fd: FormData, action: Action, extras: Parameters<typeof applyAction>[3] = {}, done: string): Promise<FormState> {
  const dealId = text(fd, "dealId");
  try {
    if (!isUuid(dealId)) throw new DomainError("Dieser Deal existiert nicht.");
    const user = await requireUser();
    await applyAction(dealId, action, user, extras);
    revalidatePath(`/deals/${dealId}`, "layout");
    revalidatePath("/deals");
    revalidatePath("/bank");
    return { done };
  } catch (e) {
    if (isRedirect(e)) throw e;
    return toState(e);
  }
}

function isRedirect(e: unknown) {
  return typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export async function acceptDeal(_: FormState, fd: FormData) {
  return run(fd, "accept", {}, "Konditionen angenommen.");
}
export async function confirmFunding(_: FormState, fd: FormData) {
  return run(fd, "confirm_funding", {}, "Zahlungseingang bestätigt. Das Geld ist gesichert.");
}
export async function approveDocuments(_: FormState, fd: FormData) {
  return run(fd, "approve", {}, "Dokumente freigegeben. Eine zweite Person gibt die Auszahlung frei.");
}
export async function rejectDocuments(_: FormState, fd: FormData) {
  return run(fd, "reject", { reason: text(fd, "reason", 1000) }, "Dokumente abgelehnt. Der Verkäufer kann sie neu einreichen.");
}
export async function releasePayment(_: FormState, fd: FormData) {
  return run(fd, "release", { eblTransferred: fd.get("eblTransferred") === "on" }, "Auszahlung freigegeben.");
}
export async function openDispute(_: FormState, fd: FormData) {
  return run(fd, "dispute", { reason: text(fd, "reason", 1000) }, "Streitfall eröffnet. Die Auszahlung ist angehalten.");
}
export async function resolveDispute(_: FormState, fd: FormData) {
  const raw = text(fd, "sellerSharePct", 3);
  return run(fd, "resolve", { sellerSharePct: /^\d+$/.test(raw) ? Number(raw) : Number.NaN, reason: text(fd, "reason", 1000) }, "Streitfall entschieden.");
}
export async function blockDeal(_: FormState, fd: FormData) {
  return run(fd, "block", { reason: text(fd, "reason", 1000) }, "Deal gesperrt.");
}
export async function unblockDeal(_: FormState, fd: FormData) {
  return run(fd, "unblock", {}, "Sperre aufgehoben.");
}

export async function closeOverdue(): Promise<void> {
  const user = await requireBank();
  const overdue = await listOverdue(user.orgId, new Date().toISOString().slice(0, 10));
  for (const { id } of overdue) {
    await applyAction(id, "expire", user);
  }
  revalidatePath("/bank");
}

export async function createDeal(_: FormState, fd: FormData): Promise<FormState> {
  let id: string;
  try {
    const user = await requireUser();
    if (user.orgKind !== "company") throw new DomainError("Nur Firmen können einen Deal anlegen.");
    const sellerOrgId = text(fd, "sellerOrgId");
    const bankOrgId = text(fd, "bankOrgId");
    const db = getDb();
    if (!isUuid(sellerOrgId) || sellerOrgId === user.orgId) throw new DomainError("Wähle einen Verkäufer aus.");
    if (!isUuid(bankOrgId)) throw new DomainError("Wähle eine Bank aus.");
    const [sellerOrg] = await db.select().from(schema.organisations).where(eq(schema.organisations.id, sellerOrgId));
    const [bankOrg] = await db.select().from(schema.organisations).where(eq(schema.organisations.id, bankOrgId));
    if (sellerOrg?.kind !== "company") throw new DomainError("Wähle einen Verkäufer aus.");
    if (bankOrg?.kind !== "bank") throw new DomainError("Wähle eine Bank aus.");

    const amountMinor = parseAmountToMinor(text(fd, "amount"));
    if (!amountMinor) throw new DomainError("Gib den Betrag als Zahl an, zum Beispiel 125000 oder 125000.50.");
    const currency = text(fd, "currency");
    if (currency !== "CHF" && currency !== "EUR" && currency !== "USD") throw new DomainError("Wähle eine Währung aus.");

    const goods = text(fd, "goods");
    const portOfLoading = text(fd, "portOfLoading", 100);
    const portOfDischarge = text(fd, "portOfDischarge", 100);
    if (!goods || !portOfLoading || !portOfDischarge) throw new DomainError("Gib Ware, Verschiffungshafen und Bestimmungshafen an.");

    const latestShipment = text(fd, "latestShipment", 10);
    const expiresOn = text(fd, "expiresOn", 10);
    const today = new Date().toISOString().slice(0, 10);
    if (!validDate(latestShipment) || !validDate(expiresOn)) throw new DomainError("Gib gültige Daten an.");
    if (latestShipment < today) throw new DomainError("Das späteste Verschiffungsdatum liegt in der Vergangenheit.");
    if (expiresOn < latestShipment) throw new DomainError("Das Verfallsdatum muss nach dem spätesten Verschiffungsdatum liegen.");

    const tolerancePct = Number(text(fd, "tolerancePct", 2));
    if (!Number.isInteger(tolerancePct) || tolerancePct < 0 || tolerancePct > 10) throw new DomainError("Die Toleranz muss zwischen 0 und 10 Prozent liegen.");
    const presentationDays = Number(text(fd, "presentationDays", 3));
    if (!Number.isInteger(presentationDays) || presentationDays < 1 || presentationDays > 90) throw new DomainError("Die Vorlagefrist muss zwischen 1 und 90 Tagen liegen.");

    const optional = fd.getAll("requiredDocs").map(String).filter(isDocumentKind);
    const requiredDocs = [...new Set(["ebl", "invoice", ...optional])];

    id = await db.transaction(async (tx) => {
      const [deal] = await tx
        .insert(schema.deals)
        .values({
          reference: `AK-${today.slice(0, 4)}-${randomBytes(3).toString("hex").toUpperCase()}`,
          buyerOrgId: user.orgId,
          sellerOrgId,
          bankOrgId,
          amountMinor,
          currency,
          goods,
          portOfLoading,
          portOfDischarge,
          latestShipment,
          expiresOn,
          presentationDays,
          tolerancePct,
          partialShipment: fd.get("partialShipment") === "on",
          requiredDocs,
        })
        .returning({ id: schema.deals.id });
      await appendEvent(tx, { dealId: deal!.id, actorId: user.id, action: "create", fromStatus: null, toStatus: "draft" });
      return deal!.id;
    });
  } catch (e) {
    if (isRedirect(e)) throw e;
    return toState(e);
  }
  revalidatePath("/deals");
  redirect(`/deals/${id}`);
}

const MAX_BYTES = 10 * 1024 * 1024;

function detectType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  return null;
}

export async function submitDocuments(_: FormState, fd: FormData): Promise<FormState> {
  const written: string[] = [];
  const dir = resolve(process.cwd(), "../../.uploads");
  try {
    const dealId = text(fd, "dealId");
    const user = await requireUser();
    const view = await getDealView(dealId, user);
    if (!view) throw new DomainError("Dieser Deal existiert nicht.");

    const statedAmountMinor = parseAmountToMinor(text(fd, "statedAmount"));
    if (statedAmountMinor === null) throw new DomainError("Gib den Rechnungsbetrag als Zahl an.");
    const statedPort = text(fd, "statedPort", 100);
    if (!statedPort) throw new DomainError("Gib den Bestimmungshafen aus dem eBL an.");
    const statedShipment = text(fd, "statedShipment", 10);
    if (!validDate(statedShipment)) throw new DomainError("Gib das Verschiffungsdatum aus dem eBL an.");

    const incoming: { kind: string; filename: string; mimeType: string; bytes: Buffer }[] = [];
    for (const kind of view.deal.requiredDocs) {
      const file = fd.get(`file_${kind}`);
      const label = isDocumentKind(kind) ? DOCUMENT_KINDS[kind] : kind;
      const existing = view.docs.some((d) => d.kind === kind);
      if (!(file instanceof File) || file.size === 0) {
        if (existing) continue;
        throw new DomainError(`Lade dieses Dokument hoch: ${label}.`);
      }
      if (file.size > MAX_BYTES) throw new DomainError(`${label} ist grösser als 10 MB.`);
      const bytes = Buffer.from(await file.arrayBuffer());
      const mimeType = detectType(bytes);
      if (!mimeType) throw new DomainError(`${label} muss eine PDF-, PNG- oder JPEG-Datei sein.`);
      incoming.push({ kind, filename: file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "dokument", mimeType, bytes });
    }

    await mkdir(dir, { recursive: true });
    const stored = await Promise.all(
      incoming.map(async (doc) => {
        const storageKey = randomUUID();
        await writeFile(join(dir, storageKey), doc.bytes, { flag: "wx" });
        written.push(storageKey);
        return { ...doc, storageKey };
      }),
    );

    await applyAction(dealId, "submit_documents", user, {}, async (tx) => {
      for (const doc of stored) {
        await tx
          .insert(schema.documents)
          .values({
            dealId,
            kind: doc.kind,
            filename: doc.filename,
            mimeType: doc.mimeType,
            sizeBytes: doc.bytes.length,
            sha256: createHash("sha256").update(doc.bytes).digest("hex"),
            storageKey: doc.storageKey,
            uploadedBy: user.id,
          })
          .onConflictDoUpdate({
            target: [schema.documents.dealId, schema.documents.kind],
            set: {
              filename: doc.filename,
              mimeType: doc.mimeType,
              sizeBytes: doc.bytes.length,
              sha256: createHash("sha256").update(doc.bytes).digest("hex"),
              storageKey: doc.storageKey,
              uploadedBy: user.id,
            },
          });
      }
      await tx.update(schema.documents).set({ statedAmountMinor }).where(eqDoc(dealId, "invoice"));
      await tx.update(schema.documents).set({ statedPort, statedShipment }).where(eqDoc(dealId, "ebl"));
    });

    revalidatePath(`/deals/${dealId}`, "layout");
    revalidatePath("/deals");
    revalidatePath("/bank");
    return { done: "Dokumente eingereicht." };
  } catch (e) {
    await Promise.all(written.map((key) => unlink(join(dir, key)).catch(() => undefined)));
    if (isRedirect(e)) throw e;
    return toState(e);
  }
}

function eqDoc(dealId: string, kind: string) {
  return and(eq(schema.documents.dealId, dealId), eq(schema.documents.kind, kind));
}
