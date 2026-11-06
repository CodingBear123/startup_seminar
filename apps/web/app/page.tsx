import Link from "next/link";
import { HouseMosaic, Street, fundedPercent, minimumPercent } from "@/components/house";
import { listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const properties = await listProperties();
  const featured = properties[0];

  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <h1>Besitze ein Stück von einem Schweizer Mehr&shy;familien&shy;haus.</h1>
          <p>Du wählst das Haus und kaufst Anteile ab CHF 100. Dafür verdienst du deinen Teil der Mieten und des Wertzuwachses.</p>
          <Link href="/haeuser" className="button">Häuser ansehen</Link>
        </div>
        {featured ? (
          <figure className="hero-house">
            <HouseMosaic property={featured} animate className="mosaic-hero" />
            <figcaption>
              {featured.name} in {featured.city} ist zu {fundedPercent(featured)} finanziert. Jedes farbige Steinchen ist bereits verkauft, die gestrichelte Linie markiert das Mindestziel von {minimumPercent(featured)}.
            </figcaption>
          </figure>
        ) : null}
      </section>

      <section className="band">
        <h2>Die Häuser</h2>
        <Street properties={properties} />
      </section>

      <section className="band band-enamel">
        <h2>So funktioniert es</h2>
        <ol className="steps">
          <li><strong>Haus wählen.</strong> Du siehst jede Adresse, die Mieten und die Kosten, aus denen sich deine Ausschüttung ergibt.</li>
          <li><strong>Anteile kaufen.</strong> Ein Anteil kostet CHF 100 und ist eine Aktie der Gesellschaft, der das Haus gehört.</li>
          <li><strong>Miete verdienen.</strong> Dein Anteil an den Mieten wächst jeden Monat. Die Auszahlung erfolgt einmal im Jahr als Dividende.</li>
          <li><strong>Verkaufen, wenn du willst.</strong> Im Zweitmarkt gibst du deine Anteile an andere Anleger weiter.</li>
        </ol>
      </section>

      <section className="band">
        <h2>Was dich das kostet und was es dir bringt</h2>
        <div className="scroll-x">
          <table className="compare">
            <thead>
              <tr><th scope="col"><span className="sr-only">Merkmal</span></th><th scope="col">Direkt kaufen</th><th scope="col">Immobilienfonds</th><th scope="col">Anteile am Haus</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Einstieg</th><td>{"Meist ab CHF 100'000"}</td><td>Niedrig</td><td>CHF 100</td></tr>
              <tr><th scope="row">Haus selbst wählen</th><td>Ja</td><td>Nein</td><td>Ja</td></tr>
              <tr><th scope="row">Aufpreis auf den Wert</th><td>Keiner</td><td>Oft 20–30 %</td><td>Keiner</td></tr>
              <tr><th scope="row">Gebühren</th><td>Notar, Grundbuch, Makler</td><td>Laut Fonds</td><td>2 % beim Kauf, 0,5 % pro Jahr, 1 % beim Verkauf</td></tr>
            </tbody>
          </table>
        </div>
        <p className="note">Eine Anlage kann an Wert verlieren. Ob und wann du Anteile verkaufen kannst, hängt davon ab, ob jemand sie kaufen will.</p>
      </section>

      <footer className="site-footer"><Link href="/portfolio">Zum Portfolio und zum Zurücksetzen der Demo</Link></footer>
    </main>
  );
}
