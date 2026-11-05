import { DOCUMENT_KINDS, formatMoney, isDocumentKind, nextStep, STATUS_LABELS } from "@akkreditiv/domain";
import { notFound } from "next/navigation";
import { formatDateTime, Guilloche, StatusTag } from "@/components/bits";
import { Conditions } from "@/components/conditions";
import { PrimaryAction, SecondaryActions } from "@/components/deal-actions";
import { Route } from "@/components/route";
import { getDealView } from "@/lib/queries";
import { requireUser } from "@/lib/session";

const ACTIONS: Record<string, string> = {
  create: "Deal angelegt",
  accept: "Konditionen angenommen",
  confirm_funding: "Zahlungseingang bestätigt",
  submit_documents: "Dokumente eingereicht",
  approve: "Dokumente freigegeben",
  reject: "Dokumente abgelehnt",
  release: "Auszahlung freigegeben",
  dispute: "Einwand erhoben",
  resolve: "Streitfall entschieden",
  block: "Deal gesperrt",
  unblock: "Sperre aufgehoben",
  expire: "Frist abgelaufen",
};
const LEDGER: Record<string, string> = { lock: "Gesichert", release: "An Verkäufer ausbezahlt", refund: "An Käufer zurückerstattet" };

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const view = await getDealView(id, user);
  if (!view) notFound();
  const { deal, role, docs, history, ledger, buyerName, sellerName, bankName, escrowIban } = view;
  const step = nextStep(deal.status, role);
  const money = formatMoney(deal.amountMinor, deal.currency);
  const stamp =
    deal.status === "paid" ? { title: "Ausbezahlt", sub: "an den Verkäufer" } :
    deal.status === "refunded" ? { title: "Zurückerstattet", sub: "an den Käufer" } :
    ["funded", "documents_submitted", "checked"].includes(deal.status) ? { title: "Geld gesichert", sub: `bei ${bankName}` } : null;
  return (
    <div className="stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
      <section className="sheet deal-head stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
        <Guilloche />
        <div className="deal-title">
          <div>
            <p className="small soft">Deal {deal.reference}</p>
            <h1>{deal.goods}</h1>
            <p style={{ marginTop: "0.5rem" }}><StatusTag status={deal.status} /></p>
          </div>
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
            {stamp && <div className="stamp" role="img" aria-label={`${stamp.title} ${stamp.sub}`}>{stamp.title}<small>{stamp.sub}</small></div>}
            <div className="amount">{money}</div>
          </div>
        </div>
        <Route status={deal.status} previousStatus={deal.previousStatus} />
      </section>

      <section className={`next stack${step.mine ? "" : " next-wait"}`} aria-labelledby="next-step" style={{ "--gap": "0.75rem" } as React.CSSProperties}>
        <div>
          <p className="small soft">{step.mine ? "Deine Aufgabe" : deal.status === "paid" || deal.status === "refunded" || deal.status === "split" || deal.status === "expired" ? "Stand" : "Du musst nichts tun"}</p>
          <h2 id="next-step">{step.text}</h2>
        </div>
        <PrimaryAction deal={deal} role={role} iban={escrowIban} formatted={money} uploaded={docs.map((d) => d.kind)} />
      </section>

      <div className="columns">
        <div className="stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
          <section aria-labelledby="conditions" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
            <h2 id="conditions">Konditionen</h2>
            <div className="sheet"><Conditions deal={deal} buyerName={buyerName} sellerName={sellerName} bankName={bankName} /></div>
          </section>
          <section aria-labelledby="docs" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
            <h2 id="docs">Dokumente</h2>
            {docs.length === 0 ? (
              <p className="soft">Noch keine Dokumente eingereicht.</p>
            ) : (
              <div className="sheet table-wrap">
                <table className="table table-cards">
                  <thead><tr><th>Dokument</th><th>Datei</th><th>Fingerabdruck</th></tr></thead>
                  <tbody>
                    {docs.map((d) => (
                      <tr key={d.id}>
                        <td>{isDocumentKind(d.kind) ? DOCUMENT_KINDS[d.kind] : d.kind}</td>
                        <td><a href={`/documents/${d.id}`} target="_blank" rel="noopener">{d.filename}</a></td>
                        <td className="mono small" title={d.sha256}>{d.sha256.slice(0, 16)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        <aside className="stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
          <SecondaryActions deal={deal} role={role} />
          <section aria-labelledby="money" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
            <h2 id="money">Geldbewegungen</h2>
            {ledger.length === 0 ? (
              <p className="soft">Noch wurde kein Geld bewegt.</p>
            ) : (
              <ul className="sheet history">
                {ledger.map((l) => <li key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}><span>{LEDGER[l.kind]}</span><strong>{formatMoney(l.amountMinor, l.currency)}</strong></li>)}
              </ul>
            )}
            <p className="hint">In der Demo wird Geld nur simuliert.</p>
          </section>
          <section aria-labelledby="history" className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
            <h2 id="history">Verlauf</h2>
            <ol className="sheet history">
              {history.map(({ event, actorName }) => (
                <li key={event.id}>
                  <strong>{ACTIONS[event.action] ?? STATUS_LABELS[event.toStatus]}</strong>
                  <span className="soft" style={{ display: "block" }}>{actorName}, {formatDateTime(event.createdAt)}</span>
                  {event.note && <span style={{ display: "block", marginTop: "0.2rem" }}>{event.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
