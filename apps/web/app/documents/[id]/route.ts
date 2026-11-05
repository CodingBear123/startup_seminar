import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@akkreditiv/db";
import { roleOn } from "@/lib/engine";
import { getUser, isUuid } from "@/lib/session";

/** Liefert ein Dokument nur an Personen, die am Deal beteiligt sind. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response("Nicht angemeldet.", { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return new Response("Nicht gefunden.", { status: 404 });
  const [row] = await getDb()
    .select({ doc: schema.documents, deal: schema.deals })
    .from(schema.documents)
    .innerJoin(schema.deals, eq(schema.documents.dealId, schema.deals.id))
    .where(eq(schema.documents.id, id));
  if (!row || !roleOn(row.deal, user) || !isUuid(row.doc.storageKey)) return new Response("Nicht gefunden.", { status: 404 });
  const bytes = await readFile(resolve(process.cwd(), "../../.uploads", row.doc.storageKey));
  return new Response(bytes, {
    headers: {
      "Content-Type": row.doc.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.doc.filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Der PDF-Betrachter im Browser läuft nicht in einem sandbox-iframe, darum schützt diese Regel die Datei.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'",
    },
  });
}
