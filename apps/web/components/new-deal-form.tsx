"use client";

import { DOCUMENT_KINDS, formatMoney, parseAmountToMinor } from "@akkreditiv/domain";
import { useState } from "react";
import { createDeal } from "@/lib/actions";
import { ActionForm, Submit } from "./action-form";

const STEPS = ["Verkäufer", "Betrag", "Ware und Häfen", "Dokumente", "Fristen", "Zusammenfassung"];
type Org = { id: string; name: string; country?: string };

export function NewDealForm({ sellers, banks }: { sellers: Org[]; banks: Org[] }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({ currency: "CHF", tolerancePct: "5", presentationDays: "21", bankOrgId: banks[0]?.id ?? "" });
  const [docs, setDocs] = useState<string[]>(["packing_list"]);
  const [partial, setPartial] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const v = (k: string) => values[k] ?? "";
  const amount = parseAmountToMinor(v("amount"));
  const seller = sellers.find((s) => s.id === v("sellerOrgId"));

  function problemIn(i: number): string | null {
    if (i === 0 && !v("sellerOrgId")) return "Wähle einen Verkäufer aus.";
    if (i === 1 && !amount) return "Gib den Betrag als Zahl an, zum Beispiel 125000.";
    if (i === 2 && (!v("goods").trim() || !v("portOfLoading").trim() || !v("portOfDischarge").trim())) return "Gib Ware, Verschiffungshafen und Bestimmungshafen an.";
    if (i === 4 && (!v("latestShipment") || !v("expiresOn"))) return "Gib beide Daten an.";
    if (i === 4 && v("expiresOn") < v("latestShipment")) return "Das Verfallsdatum muss nach dem spätesten Verschiffungsdatum liegen.";
    return null;
  }
  const next = () => {
    const p = problemIn(step);
    setProblem(p);
    if (!p) setStep((s) => s + 1);
  };
  const back = () => { setProblem(null); setStep((s) => s - 1); };

  const shown = (i: number) => ({ hidden: step !== i });
  return (
    <ActionForm action={createDeal} className="stack sheet" >
      <div style={{ padding: "1.25rem clamp(1rem, 2.5vw, 1.75rem) 1.5rem", "--gap": "1.25rem" } as React.CSSProperties} className="stack">
        <ol className="steps" style={{ counterReset: "step" }}>
          {STEPS.map((s, i) => <li key={s} className={i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>{s}</li>)}
        </ol>
        <h2>{STEPS[step]}</h2>
        {problem && <p className="alert" role="alert">{problem}</p>}

        <div {...shown(0)} className="stack">
          <label className="field" style={{ maxWidth: "30rem" }}>
            <span>Verkäufer</span>
            <select name="sellerOrgId" value={v("sellerOrgId")} onChange={set}>
              <option value="">Bitte wählen</option>
              {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}, {s.country}</option>)}
            </select>
            <small>Er sieht den Deal sofort und muss die Konditionen annehmen.</small>
          </label>
          <label className="field" style={{ maxWidth: "30rem" }}>
            <span>Bank</span>
            <select name="bankOrgId" value={v("bankOrgId")} onChange={set}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        </div>

        <div {...shown(1)} className="form-grid" style={{ maxWidth: "36rem" }}>
          <label className="field"><span>Betrag</span><input type="text" inputMode="decimal" name="amount" value={v("amount")} onChange={set} /></label>
          <label className="field"><span>Währung</span>
            <select name="currency" value={v("currency")} onChange={set}><option>CHF</option><option>EUR</option><option>USD</option></select>
          </label>
          <label className="field"><span>Toleranz in Prozent</span><input type="number" name="tolerancePct" min={0} max={10} value={v("tolerancePct")} onChange={set} /><small>Erlaubte Abweichung des Rechnungsbetrags</small></label>
        </div>

        <div {...shown(2)} className="stack">
          <label className="field"><span>Ware</span><input type="text" name="goods" maxLength={200} value={v("goods")} onChange={set} /></label>
          <div className="form-grid">
            <label className="field"><span>Verschiffungshafen</span><input type="text" name="portOfLoading" maxLength={100} value={v("portOfLoading")} onChange={set} /></label>
            <label className="field"><span>Bestimmungshafen</span><input type="text" name="portOfDischarge" maxLength={100} value={v("portOfDischarge")} onChange={set} /></label>
          </div>
          <label className="check"><input type="checkbox" name="partialShipment" checked={partial} onChange={(e) => setPartial(e.target.checked)} /><span>Teilverschiffung erlaubt</span></label>
        </div>

        <fieldset {...shown(3)} className="stack">
          <legend className="small soft prose-width" style={{ marginBottom: "0.75rem" }}>Gegen diese Dokumente wird ausbezahlt. Das Konnossement ist das Transportdokument und zugleich der Nachweis, wem die Ware gehört.</legend>
          {Object.entries(DOCUMENT_KINDS).map(([k, label]) => {
            const fixed = k === "ebl" || k === "invoice";
            return (
              <label className="check" key={k}>
                <input type="checkbox" name="requiredDocs" value={k} disabled={fixed} checked={fixed || docs.includes(k)} onChange={(e) => setDocs((d) => (e.target.checked ? [...d, k] : d.filter((x) => x !== k)))} />
                <span>{label}{fixed && <span className="soft"> (immer nötig)</span>}</span>
              </label>
            );
          })}
        </fieldset>

        <div {...shown(4)} className="form-grid" style={{ maxWidth: "48rem" }}>
          <label className="field"><span>Spätestes Verschiffungsdatum</span><input type="date" name="latestShipment" value={v("latestShipment")} onChange={set} /></label>
          <label className="field"><span>Verfallsdatum</span><input type="date" name="expiresOn" value={v("expiresOn")} onChange={set} /><small>Danach geht ungenutztes Geld an dich zurück.</small></label>
          <label className="field"><span>Vorlagefrist in Tagen</span><input type="number" name="presentationDays" min={1} max={90} value={v("presentationDays")} onChange={set} /><small>Frist für die Dokumente nach der Verschiffung</small></label>
        </div>

        <div {...shown(5)}>
          <dl className="boxes" style={{ "--cols": 3, border: "1px solid var(--line)" } as React.CSSProperties}>
            <div className="box"><dt>Verkäufer</dt><dd>{seller?.name}</dd></div>
            <div className="box"><dt>Betrag</dt><dd>{amount ? formatMoney(amount, v("currency")) : ""}</dd></div>
            <div className="box"><dt>Toleranz</dt><dd>±{v("tolerancePct")} %</dd></div>
            <div className="box"><dt>Ware</dt><dd>{v("goods")}</dd></div>
            <div className="box"><dt>Route</dt><dd>{v("portOfLoading")} nach {v("portOfDischarge")}</dd></div>
            <div className="box"><dt>Dokumente</dt><dd>{["ebl", "invoice", ...docs].length} verlangt</dd></div>
            <div className="box"><dt>Spätestes Verschiffungsdatum</dt><dd>{v("latestShipment")}</dd></div>
            <div className="box"><dt>Verfallsdatum</dt><dd>{v("expiresOn")}</dd></div>
            <div className="box"><dt>Vorlagefrist</dt><dd>{v("presentationDays")} Tage</dd></div>
          </dl>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          {step > 0 && <button type="button" className="btn btn-quiet" onClick={back}>Zurück</button>}
          {step < STEPS.length - 1 ? <button type="button" className="btn" onClick={next}>Weiter</button> : <Submit>Deal anlegen</Submit>}
        </div>
      </div>
    </ActionForm>
  );
}
