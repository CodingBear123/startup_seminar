import { checkDocuments, DOCUMENT_KINDS, formatMoney, isDocumentKind } from "@akkreditiv/domain";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActionForm, Submit } from "@/components/action-form";
import { formatDate, StatusTag } from "@/components/bits";
import { Conditions } from "@/components/conditions";
import { approveDocuments, rejectDocuments, releasePayment } from "@/lib/actions";
import { getDealView } from "@/lib/queries";
import { requireBank } from "@/lib/session";

const RESULT = { ok: { label: "Stimmt", tone: "tone-secured" }, warn: { label: "Prüfen", tone: "tone-caution" }, fail: { label: "Abweichung", tone: "tone-danger" } };

export default async function ReviewPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ dokument?: string }> }) {
  const { id } = await params;
  const { dokument } = await searchParams;
  const user = await requireBank();
  const view = await getDealView(id, user);
  if (!view || view.role !== "bank") notFound();
  const { deal, docs, buyerName, sellerName, bankName, history } = view;
  if (deal.status !== "documents_submitted" && deal.status !== "checked") redirect(`/deals/${id}`);

  const checks = checkDocuments(
    { amountMinor: deal.amountMinor, tolerancePct: deal.tolerancePct, portOfDischarge: deal.portOfDischarge, latestShipment: deal.latestShipment, requiredDocs: deal.requiredDocs },
    docs,
  );
  const current = docs.find((d) => d.kind === dokument) ?? docs[0];
  const invoice = docs.find((d) => d.kind === "invoice");
  const ebl = docs.find((d) => d.kind === "ebl");
  const firstReview = history.findLast((h) => h.event.action === "approve");
  const sameReviewer = deal.firstReviewerId === user.id;

  return (
    <div className="stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
      <div>
        <p className="small"><Link href={`/deals/${id}`}>Zurück zum Deal {deal.reference}</Link></p>
        <h1>{deal.status === "checked" ? "Auszahlung prüfen" : "Dokumente prüfen"}</h1>
        <p style={{ marginTop: "0.35rem" }}><StatusTag status={deal.status} /> <span className="soft">{sellerName} an {buyerName}, {formatMoney(deal.amountMinor, deal.currency)}</span></p>
      </div>
      <div className="review">
        <section aria-labelledby="k" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          <h2 id="k">Konditionen</h2>
          <div className="sheet"><Conditions deal={deal} buyerName={buyerName} sellerName={sellerName} bankName={bankName} cols={2} /></div>
        </section>

        <section aria-labelledby="c" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          <h2 id="c">Abgleich</h2>
          <div className="sheet">
            {checks.map((c) => (
              <div className="check-item" key={c.label}>
                <strong className={`small ${RESULT[c.result].tone}`}>{RESULT[c.result].label}</strong>
                <div><div style={{ fontWeight: 500 }}>{c.label}</div><div className="small soft">{c.detail}</div></div>
              </div>
            ))}
          </div>
          <p className="hint">Der Abgleich nutzt die Angaben des Verkäufers{invoice?.statedAmountMinor != null ? ` (Rechnung ${formatMoney(invoice.statedAmountMinor, deal.currency)}` : " ("}{ebl?.statedShipment ? `, verschifft am ${formatDate(ebl.statedShipment)})` : ")"}. Prüfe sie im Dokument.</p>

          {deal.status === "documents_submitted" ? (
            <div className="sheet stack" style={{ padding: "1rem" }}>
              <ActionForm action={approveDocuments} dealId={id}>
                <Submit>Dokumente freigeben</Submit>
              </ActionForm>
              <details className="more">
                <summary>Dokumente ablehnen</summary>
                <ActionForm action={rejectDocuments} dealId={id}>
                  <label className="field"><span>Begründung für den Verkäufer</span><textarea name="reason" rows={3} maxLength={1000} required /></label>
                  <Submit variant="danger">Dokumente ablehnen</Submit>
                </ActionForm>
              </details>
            </div>
          ) : (
            <div className="sheet stack" style={{ padding: "1rem" }}>
              <p className="small">Erste Freigabe: {firstReview?.actorName ?? "unbekannt"}.</p>
              {sameReviewer ? (
                <p className="tone-caution" style={{ fontWeight: 600 }}>Du hast die erste Freigabe erteilt. Die Auszahlung muss eine zweite Person freigeben.</p>
              ) : (
                <ActionForm action={releasePayment} dealId={id}>
                  <label className="check"><input type="checkbox" name="eblTransferred" required /><span>Das eBL wurde an die Bank übertragen. Ohne diese Übertragung bleibt die Ware beim Verkäufer.</span></label>
                  <Submit>Auszahlung freigeben</Submit>
                </ActionForm>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="d" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          <h2 id="d">Dokument</h2>
          <div className="sheet">
            <nav className="doc-tabs" aria-label="Dokumente">
              {docs.map((d) => <Link key={d.id} href={`?dokument=${d.kind}`} aria-current={d.id === current?.id ? "page" : undefined}>{isDocumentKind(d.kind) ? DOCUMENT_KINDS[d.kind] : d.kind}</Link>)}
            </nav>
            {current ? <iframe className="doc-frame" src={`/documents/${current.id}`} title={current.filename} /> : <p style={{ padding: "1rem" }}>Es liegen keine Dokumente vor.</p>}
            {current && <p className="small soft" style={{ padding: "0.5rem 0.8rem", borderTop: "1px solid var(--line)" }}>Fingerabdruck <span className="mono">{current.sha256.slice(0, 24)}</span></p>}
          </div>
        </section>
      </div>
    </div>
  );
}
