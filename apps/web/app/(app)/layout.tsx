import Link from "next/link";
import { logout } from "@/lib/actions";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isBank = user.orgKind === "bank";
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link className="brand" href={isBank ? "/bank" : "/deals"}>
            Akkreditiv <span>von Musterbank</span>
          </Link>
          <nav className="topnav" aria-label="Hauptnavigation">
            {isBank ? (
              <>
                <Link href="/bank">Eingangskorb</Link>
                <Link href="/bank/reports">Auswertung</Link>
              </>
            ) : (
              <>
                <Link href="/deals">Deals</Link>
                <Link href="/deals/new">Neuer Deal</Link>
              </>
            )}
          </nav>
          <div className="topuser">
            <span>{user.name}, {user.orgName}</span>
            <form action={logout}><button type="submit" className="linkbtn">Person wechseln</button></form>
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
