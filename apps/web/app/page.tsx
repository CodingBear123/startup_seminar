import { redirect } from "next/navigation";
import { Route } from "@/components/route";
import { login } from "@/lib/actions";
import { demoLoginAllowed, getUser, listPersonas } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getUser();
  if (user) redirect(user.orgKind === "bank" ? "/bank" : "/deals");
  const personas = demoLoginAllowed() ? await listPersonas() : [];
  return (
    <main className="page" style={{ paddingTop: "clamp(2rem, 7vw, 5rem)" }}>
      <div className="intro">
        <div className="stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
          <h1 className="intro-title">Geld gesichert, bevor die Ware ablegt.</h1>
          <p className="prose-width" style={{ fontSize: "1.125rem" }}>
            Ein digitales Akkreditiv für KMU. Der Käufer sichert den Betrag bei der Bank, der Verkäufer reicht die Dokumente ein, und die Bank zahlt nach der Prüfung aus.
          </p>
          <div className="sheet" style={{ padding: "1.25rem 1.25rem 0.75rem" }}>
            <Route status="funded" />
          </div>
        </div>
        <section className="stack" aria-labelledby="personas">
          <h2 id="personas">Als wer willst du die Demo ansehen?</h2>
          <p className="small soft">Demo ohne Passwort. Alle Firmen, Personen und Beträge sind erfunden.</p>
          {personas.length === 0 ? (
            <p className="alert">Die Demo-Anmeldung ist hier nicht aktiviert.</p>
          ) : (
            <div className="sheet">
              {personas.map((p) => (
                <form action={login} key={p.id}>
                  <input type="hidden" name="userId" value={p.id} />
                  <button className="persona" type="submit">
                    <strong>{p.name}</strong>
                    <span className="small soft">{p.title}</span>
                  </button>
                </form>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
