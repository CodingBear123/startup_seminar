import Link from "next/link";
import type { CSSProperties } from "react";
import { HeroCity } from "@/components/hero-city";
import { Street } from "@/components/house";
import { About, Competition, FourPs, Market, Timeline } from "@/components/pitch";
import { PledgeRace } from "@/components/pledge-race";
import { Segment } from "@/components/segment";
import { SegmentShow } from "@/components/segment-show";
import { EntryStack, SwissMap, TileIcon } from "@/components/visuals";
import { listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: "house", title: "Haus wählen.", text: "Du siehst jede Adresse, die Mieten und die Kosten, aus denen sich deine Ausschüttung ergibt." },
  { icon: "share", title: "Anteile kaufen.", text: "Ein Anteil kostet CHF 2'000 und ist eine Aktie der Gesellschaft, der das Haus gehört." },
  { icon: "rent", title: "Miete verdienen.", text: "Dein Anteil an den Mieten wächst jeden Monat. Die Auszahlung erfolgt einmal im Jahr als Dividende." },
  { icon: "swap", title: "Verkaufen, wenn du willst.", text: "Im Zweitmarkt gibst du deine Anteile an andere Anleger weiter." },
] as const;

export default async function Home() {
  const properties = await listProperties();

  return (
    <main className="segments">
      <SegmentShow />
      <HeroCity />

      <Segment id="so-funktioniert" title="So funktioniert es">
        <div className="trail" aria-hidden="true"><i /></div>
        <ol className="steps">
          {STEPS.map((step, index) => (
            <li key={step.title} data-in="step" style={{ "--i": index } as CSSProperties}>
              <TileIcon name={step.icon} />
              <strong>{step.title}</strong> {step.text}
            </li>
          ))}
        </ol>
      </Segment>

      <PledgeRace />

      <Segment id="haeuser" title="Die Häuser">
        <div className="map-street">
          <SwissMap houses={properties.map(({ slug, name, city }) => ({ slug, name, city }))} />
          <Street properties={properties} />
        </div>
      </Segment>

      <Segment id="kosten" title="Was dich das kostet und was es dir bringt">
        <div className="costs">
          <EntryStack />
          <div>
            <div className="scroll-x">
              <table className="compare">
                <thead>
                  <tr><th scope="col"><span className="sr-only">Merkmal</span></th><th scope="col">Direkt kaufen</th><th scope="col">Immobilienfonds</th><th scope="col">Anteile am Haus</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Einstieg</th><td>{"Meist ab CHF 100'000"}</td><td>Niedrig</td><td>{"CHF 2'000"}</td></tr>
                  <tr><th scope="row">Haus selbst wählen</th><td>Ja</td><td>Nein</td><td>Ja</td></tr>
                  <tr><th scope="row">Aufpreis auf den Wert</th><td>Keiner</td><td>Oft 20–30 %</td><td>Keiner</td></tr>
                  <tr><th scope="row">Gebühren</th><td>Notar, Grundbuch, Makler</td><td>Laut Fonds</td><td>2 % beim Kauf, 0,5 % pro Jahr, 1 % beim Verkauf</td></tr>
                </tbody>
              </table>
            </div>
            <p className="note">Eine Anlage kann an Wert verlieren. Ob und wann du Anteile verkaufen kannst, hängt davon ab, ob jemand sie kaufen will.</p>
          </div>
        </div>
      </Segment>

      <FourPs />
      <Market />
      <Competition />
      <Timeline />
      <About />

      <footer className="site-footer"><Link href="/portfolio">Zum Portfolio und zum Zurücksetzen der Demo</Link></footer>
    </main>
  );
}
