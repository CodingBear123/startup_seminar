import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getDb, getPool } from "./index";
import { deals, documents, events, ledgerEntries, organisations, users } from "./schema";

const db = getDb();
if ((await db.select({ id: organisations.id }).from(organisations).limit(1)).length > 0) {
  console.log("Datenbank enthält schon Daten. Für einen Neustart: npm run db:reset");
  await getPool().end();
  process.exit(0);
}

// Alle Firmen, Personen und Konten sind erfunden. Die IBAN ist bewusst ungültig.
const [buyer, buyer2, seller, seller2, bank] = await db
  .insert(organisations)
  .values([
    { name: "Alpenwerk Komponenten AG", kind: "company", country: "Schweiz" },
    { name: "Seeland Präzision GmbH", kind: "company", country: "Schweiz" },
    { name: "Porto Vela Têxteis Lda", kind: "company", country: "Portugal" },
    { name: "Anatolia Makine A.Ş.", kind: "company", country: "Türkei" },
    { name: "Musterbank", kind: "bank", country: "Schweiz", escrowIban: "CH00 0000 0000 0000 0000 0" },
  ])
  .returning();

const [nora, rui, lea, jan] = await db
  .insert(users)
  .values([
    { orgId: buyer!.id, name: "Nora Keller", title: "Einkauf, Alpenwerk Komponenten" },
    { orgId: seller!.id, name: "Rui Matos", title: "Export, Porto Vela Têxteis" },
    { orgId: bank!.id, name: "Lea Frei", title: "Trade Finance, Musterbank" },
    { orgId: bank!.id, name: "Jan Rüegg", title: "Trade Finance, Musterbank" },
    { orgId: buyer2!.id, name: "Mia Brunner", title: "Geschäftsleitung, Seeland Präzision" },
  ])
  .returning();

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const base = { bankOrgId: bank!.id, presentationDays: 21, tolerancePct: 5, partialShipment: false, requiredDocs: ["ebl", "invoice", "packing_list"] };

const rows = await db
  .insert(deals)
  .values([
    { ...base, reference: "AK-2026-0041", buyerOrgId: buyer!.id, sellerOrgId: seller!.id, amountMinor: 18_450_000, currency: "EUR" as const, status: "draft" as const, goods: "Technische Gewebe, 12 Paletten", portOfLoading: "Leixões", portOfDischarge: "Rotterdam", latestShipment: day(35), expiresOn: day(60) },
    { ...base, reference: "AK-2026-0038", buyerOrgId: buyer!.id, sellerOrgId: seller!.id, amountMinor: 7_200_000, currency: "EUR" as const, status: "accepted" as const, goods: "Filtermatten, 6 Paletten", portOfLoading: "Leixões", portOfDischarge: "Genua", latestShipment: day(28), expiresOn: day(50) },
    { ...base, reference: "AK-2026-0033", buyerOrgId: buyer!.id, sellerOrgId: seller!.id, amountMinor: 26_500_000, currency: "CHF" as const, status: "funded" as const, goods: "Schutzbezüge für Maschinen, 20 Paletten", portOfLoading: "Lissabon", portOfDischarge: "Rotterdam", latestShipment: day(18), expiresOn: day(40) },
    { ...base, reference: "AK-2026-0036", buyerOrgId: buyer!.id, sellerOrgId: seller!.id, amountMinor: 15_300_000, currency: "EUR" as const, status: "documents_submitted" as const, goods: "Beschichtete Gewebe, 10 Paletten", portOfLoading: "Leixões", portOfDischarge: "Rotterdam", latestShipment: day(2), expiresOn: day(20) },
    { ...base, reference: "AK-2026-0029", buyerOrgId: buyer2!.id, sellerOrgId: seller2!.id, amountMinor: 41_000_000, currency: "EUR" as const, status: "funded" as const, goods: "CNC-Fräsmaschine, 1 Container", portOfLoading: "Izmir", portOfDischarge: "Genua", latestShipment: day(-20), expiresOn: day(-2) },
    { ...base, reference: "AK-2026-0021", buyerOrgId: buyer!.id, sellerOrgId: seller!.id, amountMinor: 12_980_000, currency: "EUR" as const, status: "paid" as const, goods: "Isoliergewebe, 8 Paletten", portOfLoading: "Leixões", portOfDischarge: "Rotterdam", latestShipment: day(-30), expiresOn: day(-5) },
    { ...base, reference: "AK-2026-0017", buyerOrgId: buyer2!.id, sellerOrgId: seller2!.id, amountMinor: 9_350_000, currency: "CHF" as const, status: "blocked" as const, previousStatus: "funded" as const, statusNote: "Treffer bei der Sanktionsprüfung, Abklärung läuft.", goods: "Hydraulikteile, 4 Paletten", portOfLoading: "Izmir", portOfDischarge: "Genua", latestShipment: day(25), expiresOn: day(45) },
  ])
  .returning();

const lockedOrPaid = rows.filter((r) => ["funded", "documents_submitted", "paid", "blocked"].includes(r.status));
await db.insert(ledgerEntries).values(lockedOrPaid.map((r) => ({ dealId: r.id, kind: "lock" as const, amountMinor: r.amountMinor, currency: r.currency })));
const paid = rows.find((r) => r.status === "paid")!;
await db.insert(ledgerEntries).values({ dealId: paid.id, kind: "release", amountMinor: paid.amountMinor, currency: paid.currency });

const chain = (dealId: string, entries: { actorId: string; action: string; from: (typeof rows)[number]["status"] | null; to: (typeof rows)[number]["status"]; note?: string }[]) => {
  let prevHash: string | null = null;
  return entries.map((e) => {
    const hash: string = createHash("sha256").update(JSON.stringify([prevHash, dealId, e.actorId, e.action, e.from, e.to, e.note ?? null])).digest("hex");
    const row = { dealId, actorId: e.actorId, action: e.action, fromStatus: e.from, toStatus: e.to, note: e.note ?? null, prevHash, hash };
    prevHash = hash;
    return row;
  });
};

const path: Record<string, { actorId: string; action: string; from: (typeof rows)[number]["status"] | null; to: (typeof rows)[number]["status"]; note?: string }[]> = {
  draft: [{ actorId: nora!.id, action: "create", from: null, to: "draft" }],
  accepted: [
    { actorId: nora!.id, action: "create", from: null, to: "draft" },
    { actorId: rui!.id, action: "accept", from: "draft", to: "accepted" },
  ],
  funded: [
    { actorId: nora!.id, action: "create", from: null, to: "draft" },
    { actorId: rui!.id, action: "accept", from: "draft", to: "accepted" },
    { actorId: lea!.id, action: "confirm_funding", from: "accepted", to: "funded" },
  ],
  documents_submitted: [
    { actorId: nora!.id, action: "create", from: null, to: "draft" },
    { actorId: rui!.id, action: "accept", from: "draft", to: "accepted" },
    { actorId: lea!.id, action: "confirm_funding", from: "accepted", to: "funded" },
    { actorId: rui!.id, action: "submit_documents", from: "funded", to: "documents_submitted" },
  ],
  paid: [
    { actorId: nora!.id, action: "create", from: null, to: "draft" },
    { actorId: rui!.id, action: "accept", from: "draft", to: "accepted" },
    { actorId: lea!.id, action: "confirm_funding", from: "accepted", to: "funded" },
    { actorId: rui!.id, action: "submit_documents", from: "funded", to: "documents_submitted" },
    { actorId: lea!.id, action: "approve", from: "documents_submitted", to: "checked" },
    { actorId: jan!.id, action: "release", from: "checked", to: "paid" },
  ],
  blocked: [
    { actorId: nora!.id, action: "create", from: null, to: "draft" },
    { actorId: rui!.id, action: "accept", from: "draft", to: "accepted" },
    { actorId: lea!.id, action: "confirm_funding", from: "accepted", to: "funded" },
    { actorId: lea!.id, action: "block", from: "funded", to: "blocked", note: "Treffer bei der Sanktionsprüfung, Abklärung läuft." },
  ],
};
for (const row of rows) await db.insert(events).values(chain(row.id, path[row.status]!));

// Beispieldokumente für die Prüfansicht. Sie enthalten nur Demo-Text.
const uploads = join(dirname(fileURLToPath(import.meta.url)), "../../../.uploads");
mkdirSync(uploads, { recursive: true });
const review = rows.find((r) => r.status === "documents_submitted")!;
const samplePdf = (title: string) => {
  const text = `BT /F1 18 Tf 72 720 Td (${title}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
};
const sample = [
  { kind: "ebl", filename: "ebl-beispiel.pdf", title: "Demo: Konnossement, Rotterdam", statedAmountMinor: null, statedPort: "Rotterdam", statedShipment: day(0) },
  { kind: "invoice", filename: "rechnung-beispiel.pdf", title: "Demo: Handelsrechnung", statedAmountMinor: review.amountMinor + 200_000, statedPort: null, statedShipment: null },
  { kind: "packing_list", filename: "packliste-beispiel.pdf", title: "Demo: Packliste", statedAmountMinor: null, statedPort: null, statedShipment: null },
];
for (const { title, ...doc } of sample) {
  const bytes = samplePdf(title);
  const storageKey = randomUUID();
  writeFileSync(join(uploads, storageKey), bytes);
  await db.insert(documents).values({ ...doc, dealId: review.id, mimeType: "application/pdf", sizeBytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), storageKey, uploadedBy: rui!.id });
}

await getPool().end();
console.log(`Demodaten angelegt: ${rows.length} Deals.`);
