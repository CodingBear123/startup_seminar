import { DEAL_STATUSES, formatMoney } from "@akkreditiv/domain";
import { Box, StatusTag } from "@/components/bits";
import { reportData } from "@/lib/queries";
import { requireBank } from "@/lib/session";

export default async function ReportsPage() {
  const user = await requireBank();
  const { deals, history, ledger } = await reportData(user.orgId);
  const currencies = [...new Set(deals.map((d) => d.currency))].sort();
  const sum = (kind: string, cur: string) => ledger.filter((l) => l.kind === kind && l.currency === cur).reduce((a, l) => a + l.amountMinor, 0);

  const durations = deals
    .filter((d) => d.status === "paid")
    .flatMap((d) => {
      const events = history.filter((e) => e.dealId === d.id);
      const start = events.find((e) => e.action === "submit_documents");
      const end = events.find((e) => e.action === "release" || e.action === "resolve");
      return start && end ? [end.createdAt.getTime() - start.createdAt.getTime()] : [];
    });
  const avgMinutes = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length / 60_000) : null;
  const counts = DEAL_STATUSES.map((s) => ({ s, n: deals.filter((d) => d.status === s).length })).filter((c) => c.n > 0);

  return (
    <div className="stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <div>
        <h1>Auswertung</h1>
        <p className="soft prose-width">Alle Zahlen stammen aus den Deals deiner Bank. Gebühren fehlen, weil das Preismodell noch offen ist.</p>
      </div>
      <dl className="sheet boxes" style={{ "--cols": 3 } as React.CSSProperties}>
        <Box label="Deals insgesamt">{deals.length}</Box>
        <Box label="Noch offen">{deals.filter((d) => !["paid", "refunded", "split", "expired"].includes(d.status)).length}</Box>
        <Box label="Durchschnitt von Einreichung bis Auszahlung">{avgMinutes === null ? "Noch keine Daten" : avgMinutes < 120 ? `${avgMinutes} Minuten` : `${Math.round(avgMinutes / 60)} Stunden`}</Box>
      </dl>
      <section className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <h2>Volumen</h2>
        <div className="sheet table-wrap">
          <table className="table">
            <thead><tr><th>Währung</th><th className="num">Gesichert</th><th className="num">Ausbezahlt</th><th className="num">Zurückerstattet</th><th className="num">Aktuell gehalten</th></tr></thead>
            <tbody>
              {currencies.map((c) => (
                <tr key={c}>
                  <td>{c}</td>
                  <td className="num">{formatMoney(sum("lock", c), c)}</td>
                  <td className="num">{formatMoney(sum("release", c), c)}</td>
                  <td className="num">{formatMoney(sum("refund", c), c)}</td>
                  <td className="num"><strong>{formatMoney(sum("lock", c) - sum("release", c) - sum("refund", c), c)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <h2>Deals nach Stand</h2>
        <div className="sheet table-wrap">
          <table className="table">
            <thead><tr><th>Stand</th><th className="num">Anzahl</th></tr></thead>
            <tbody>{counts.map(({ s, n }) => <tr key={s}><td><StatusTag status={s} /></td><td className="num">{n}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
