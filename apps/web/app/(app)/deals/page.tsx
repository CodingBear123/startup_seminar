import { formatMoney, nextStep, TERMINAL_STATUSES } from "@akkreditiv/domain";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Deadline, StatusTag } from "@/components/bits";
import { RouteMini } from "@/components/route";
import { roleOn } from "@/lib/engine";
import { listDeals } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function DealsPage() {
  const user = await requireUser();
  if (user.orgKind === "bank") redirect("/bank");
  const rows = await listDeals(user);
  const items = rows.map((r) => {
    const role = roleOn(r.deal, user)!;
    return { ...r, role, step: nextStep(r.deal.status, role) };
  });
  const tasks = items.filter((i) => i.step.mine).length;
  return (
    <div className="stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "end", gap: "1rem" }}>
        <div>
          <h1>Deals von {user.orgName}</h1>
          <p className="soft">{tasks === 0 ? "Im Moment wartet nichts auf dich." : tasks === 1 ? "1 Deal wartet auf dich." : `${tasks} Deals warten auf dich.`}</p>
        </div>
        <Link href="/deals/new" className="btn">Neuen Deal anlegen</Link>
      </div>
      {items.length === 0 ? (
        <div className="sheet" style={{ padding: "1.5rem" }}>
          <h2>Noch keine Deals</h2>
          <p className="prose-width">Lege den ersten Deal an und lade deinen Verkäufer ein.</p>
        </div>
      ) : (
        <div className="sheet table-wrap">
          <table className="table table-cards">
            <thead>
              <tr><th>Deal</th><th>Gegenpartei</th><th className="num">Betrag</th><th>Stand</th><th>Nächster Schritt</th><th>Verfall</th></tr>
            </thead>
            <tbody>
              {items.map(({ deal, buyerName, sellerName, role, step }) => (
                <tr key={deal.id}>
                  <td><Link className="deal-link" href={`/deals/${deal.id}`}>{deal.goods}</Link><span className="small soft" style={{ display: "block" }}>{deal.reference}</span></td>
                  <td data-label={role === "buyer" ? "Verkäufer" : "Käufer"}>{role === "buyer" ? sellerName : buyerName}</td>
                  <td className="num">{formatMoney(deal.amountMinor, deal.currency)}</td>
                  <td><StatusTag status={deal.status} /><div style={{ marginTop: "0.4rem" }}><RouteMini status={deal.status} previousStatus={deal.previousStatus} /></div></td>
                  <td className={step.mine ? "task" : "soft"}>{step.text}</td>
                  <td data-label="Verfall"><Deadline iso={deal.expiresOn} open={!TERMINAL_STATUSES.includes(deal.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
