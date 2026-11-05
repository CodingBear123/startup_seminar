import { formatMoney, nextStep, TERMINAL_STATUSES } from "@akkreditiv/domain";
import Link from "next/link";
import { Deadline, StatusTag } from "@/components/bits";
import { RouteMini } from "@/components/route";
import { closeOverdue } from "@/lib/actions";
import { listDeals, listOverdue } from "@/lib/queries";
import { requireBank } from "@/lib/session";

export default async function BankInbox() {
  const user = await requireBank();
  const today = new Date().toISOString().slice(0, 10);
  const [rows, overdue] = await Promise.all([listDeals(user), listOverdue(user.orgId, today)]);
  const open = rows.filter((r) => !TERMINAL_STATUSES.includes(r.deal.status));
  const mine = open.filter((r) => nextStep(r.deal.status, "bank").mine);
  const waiting = open.filter((r) => !nextStep(r.deal.status, "bank").mine);
  const closed = rows.filter((r) => TERMINAL_STATUSES.includes(r.deal.status));

  const table = (items: typeof rows, emptyText: string) =>
    items.length === 0 ? (
      <p className="soft">{emptyText}</p>
    ) : (
      <div className="sheet table-wrap">
        <table className="table table-cards">
          <thead><tr><th>Frist</th><th>Deal</th><th>Parteien</th><th className="num">Betrag</th><th>Stand</th><th>Aufgabe</th></tr></thead>
          <tbody>
            {items.map(({ deal, buyerName, sellerName }) => {
              const step = nextStep(deal.status, "bank");
              return (
                <tr key={deal.id}>
                  <td data-label="Frist"><Deadline iso={deal.expiresOn} open={!TERMINAL_STATUSES.includes(deal.status)} /></td>
                  <td><Link className="deal-link" href={`/deals/${deal.id}`}>{deal.reference}</Link><span className="small soft" style={{ display: "block" }}>{deal.goods}</span></td>
                  <td className="small">{buyerName}<span className="soft" style={{ display: "block" }}>an {sellerName}</span></td>
                  <td className="num">{formatMoney(deal.amountMinor, deal.currency)}</td>
                  <td><StatusTag status={deal.status} /><div style={{ marginTop: "0.4rem" }}><RouteMini status={deal.status} previousStatus={deal.previousStatus} /></div></td>
                  <td className={step.mine ? "task" : "soft"}>{step.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );

  return (
    <div className="stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <div>
        <h1>Eingangskorb</h1>
        <p className="soft">{mine.length === 0 ? "Keine offenen Aufgaben." : mine.length === 1 ? "1 Aufgabe, sortiert nach Frist." : `${mine.length} Aufgaben, sortiert nach Frist.`}</p>
      </div>
      {overdue.length > 0 && (
        <form action={closeOverdue} className="next stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          <h2>{overdue.length === 1 ? "Bei 1 Deal ist die Frist abgelaufen" : `Bei ${overdue.length} Deals ist die Frist abgelaufen`}</h2>
          <p className="small soft prose-width">Gesichertes Geld geht an den Käufer zurück. Deals ohne Deckung werden abgeschlossen, gesperrte Deals bleiben unberührt.</p>
          <button className="btn" type="submit">Abgelaufene Deals abschliessen</button>
        </form>
      )}
      <section className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <h2>Deine Aufgaben</h2>
        {table(mine, "Sobald ein Deal deine Prüfung braucht, erscheint er hier.")}
      </section>
      <section className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <h2>Laufend bei anderen</h2>
        {table(waiting, "Keine weiteren offenen Deals.")}
      </section>
      <section className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <h2>Abgeschlossen</h2>
        {table(closed, "Noch keine abgeschlossenen Deals.")}
      </section>
    </div>
  );
}
