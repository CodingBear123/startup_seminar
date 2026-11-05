import { DOCUMENT_KINDS, isDocumentKind, type DealStatus, type Role } from "@akkreditiv/domain";
import Link from "next/link";
import { acceptDeal, blockDeal, confirmFunding, openDispute, resolveDispute, submitDocuments, unblockDeal } from "@/lib/actions";
import { ActionForm, Submit } from "./action-form";

type Deal = {
  id: string;
  status: DealStatus;
  requiredDocs: string[];
  reference: string;
  statusNote: string | null;
};

const reasonField = (label: string, hint?: string) => (
  <label className="field">
    <span>{label}</span>
    <textarea name="reason" rows={3} maxLength={1000} required />
    {hint && <small>{hint}</small>}
  </label>
);

/** Die eine Aufgabe, die für diese Rolle im aktuellen Status ansteht. */
export function PrimaryAction({ deal, role, iban, formatted, uploaded }: { deal: Deal; role: Role; iban: string | null; formatted: string; uploaded: string[] }) {
  const { status, id } = deal;
  if (role === "seller" && status === "draft") {
    return (
      <ActionForm action={acceptDeal} dealId={id}>
        <p className="small soft prose-width">Mit der Annahme gelten die Konditionen unten für beide Seiten.</p>
        <Submit>Konditionen annehmen</Submit>
      </ActionForm>
    );
  }
  if (role === "buyer" && status === "accepted") {
    return (
      <dl className="boxes" style={{ "--cols": 3, marginTop: "0.75rem", border: "1px solid var(--line)" } as React.CSSProperties}>
        <div className="box"><dt>Betrag</dt><dd>{formatted}</dd></div>
        <div className="box"><dt>IBAN Treuhandkonto</dt><dd className="mono">{iban ?? "Noch nicht hinterlegt"}</dd></div>
        <div className="box"><dt>Zahlungsreferenz</dt><dd className="mono">{deal.reference}</dd></div>
      </dl>
    );
  }
  if (role === "bank" && status === "accepted") {
    return (
      <ActionForm action={confirmFunding} dealId={id}>
        <p className="small soft prose-width">In der Demo ersetzt diese Bestätigung die automatische Meldung der Bank über den Zahlungseingang.</p>
        <Submit>Zahlungseingang bestätigen</Submit>
      </ActionForm>
    );
  }
  if (role === "seller" && status === "funded") {
    return (
      <ActionForm action={submitDocuments} dealId={id}>
        {deal.statusNote && <p className="alert">Die Bank hat die Dokumente abgelehnt: {deal.statusNote}</p>}
        <div className="form-grid">
          {deal.requiredDocs.map((kind) => (
            <label className="field" key={kind}>
              <span>{isDocumentKind(kind) ? DOCUMENT_KINDS[kind] : kind}</span>
              <input type="file" name={`file_${kind}`} accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" required={!uploaded.includes(kind)} />
              <small>{uploaded.includes(kind) ? "Bereits vorhanden. Wähle nur eine Datei, um es zu ersetzen." : "PDF, PNG oder JPEG, höchstens 10 MB"}</small>
            </label>
          ))}
        </div>
        <div className="form-grid">
          <label className="field"><span>Rechnungsbetrag</span><input type="text" name="statedAmount" inputMode="decimal" required /></label>
          <label className="field"><span>Bestimmungshafen im eBL</span><input type="text" name="statedPort" required maxLength={100} /></label>
          <label className="field"><span>Verschiffungsdatum im eBL</span><input type="date" name="statedShipment" required /></label>
        </div>
        <p className="hint prose-width">Die Plattform liest die Dateien nicht selbst. Sie vergleicht diese Angaben mit den Konditionen, die Bank prüft die Dokumente danach.</p>
        <Submit>Dokumente einreichen</Submit>
      </ActionForm>
    );
  }
  if (role === "bank" && (status === "documents_submitted" || status === "checked")) {
    return <Link className="btn" href={`/deals/${id}/review`}>{status === "checked" ? "Auszahlung prüfen" : "Dokumente prüfen"}</Link>;
  }
  if (role === "bank" && status === "disputed") {
    return (
      <ActionForm action={resolveDispute} dealId={id}>
        {deal.statusNote && <p className="small prose-width"><strong>Einwand:</strong> {deal.statusNote}</p>}
        <label className="field" style={{ maxWidth: "16rem" }}>
          <span>Anteil des Verkäufers in Prozent</span>
          <input type="number" name="sellerSharePct" min={0} max={100} step={1} required />
          <small>100 zahlt ganz aus, 0 erstattet ganz zurück.</small>
        </label>
        {reasonField("Begründung des Entscheids")}
        <Submit>Entscheid festhalten</Submit>
      </ActionForm>
    );
  }
  if (role === "bank" && status === "blocked") {
    return (
      <ActionForm action={unblockDeal} dealId={id}>
        {deal.statusNote && <p className="small prose-width"><strong>Grund:</strong> {deal.statusNote}</p>}
        <Submit variant="quiet">Sperre aufheben</Submit>
      </ActionForm>
    );
  }
  if (status === "blocked" || status === "disputed") {
    return deal.statusNote ? <p className="small prose-width" style={{ marginTop: "0.5rem" }}><strong>Grund:</strong> {deal.statusNote}</p> : null;
  }
  return null;
}

/** Selten gebrauchte Aktionen, die den normalen Ablauf unterbrechen. */
export function SecondaryActions({ deal, role }: { deal: Deal; role: Role }) {
  const { status, id } = deal;
  const canDispute = (role === "buyer" || role === "seller") && (status === "documents_submitted" || status === "checked");
  const canBlock = role === "bank" && ["draft", "accepted", "funded", "documents_submitted", "checked", "disputed"].includes(status);
  if (!canDispute && !canBlock) return null;
  return (
    <div className="stack">
      {canDispute && (
        <details className="more">
          <summary>Einwand erheben</summary>
          <ActionForm action={openDispute} dealId={id}>
            {reasonField("Was stimmt nicht?", "Die Auszahlung wird angehalten, bis die Bank entschieden hat.")}
            <Submit variant="danger">Einwand erheben</Submit>
          </ActionForm>
        </details>
      )}
      {canBlock && (
        <details className="more">
          <summary>Deal sperren</summary>
          <ActionForm action={blockDeal} dealId={id}>
            {reasonField("Grund der Sperre", "Solange die Sperre gilt, bewegt sich kein Geld und Fristen schliessen den Deal nicht ab.")}
            <Submit variant="danger">Deal sperren</Submit>
          </ActionForm>
        </details>
      )}
    </div>
  );
}
