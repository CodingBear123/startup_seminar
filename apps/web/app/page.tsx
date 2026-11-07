import Link from "next/link";
import type { CSSProperties } from "react";
import { HeroCity } from "@/components/hero-city";
import { HouseExplorer } from "@/components/house-explorer";
import { About, Competition, FourPs, Market } from "@/components/pitch";
import { PledgeRace } from "@/components/pledge-race";
import { Segment } from "@/components/segment";
import { SegmentShow } from "@/components/segment-show";
import { EntryStack, SwissMap, TileIcon } from "@/components/visuals";
import { listProperties } from "@/lib/store";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: "house", title: "Immobilie wählen.", text: "Du siehst jede Adresse, die Mieten und die Kosten, aus denen sich deine Ausschüttung ergibt." },
  { icon: "share", title: "Anteile kaufen.", text: "Ab CHF 1'000 oder mit dem Sparplan ab CHF 50 im Monat. Jeder Anteil ist eine echte Aktie der Gesellschaft, der die Immobilie gehört." },
  { icon: "rent", title: "Miete verdienen.", text: "Dein Anteil an den Mieten wächst jeden Monat. Die Auszahlung erfolgt einmal im Jahr als Dividende." },
  { icon: "swap", title: "Weitergeben, wenn du willst.", text: "Ab 2028 gibst du deine Anteile im Zweitmarkt an andere Anleger weiter." },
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

      <Segment id="haeuser" title="Die Immobilien">
        <HouseExplorer properties={properties}>
          <SwissMap houses={properties.map(({ slug, name, city }) => ({ slug, name, city }))} />
        </HouseExplorer>
      </Segment>

      <Segment id="kosten" title="Was dich das kostet und was es dir bringt">
        <div className="costs">
          <EntryStack />
          <div>
            <ul className="fees" aria-label="Unsere Kosten">
              <li><strong>8&nbsp;%</strong> beim Einstieg</li>
              <li><strong>0,75&nbsp;%</strong> pro Jahr</li>
              <li><strong>0&nbsp;%</strong> Agio und fixe Gebühren</li>
            </ul>
            <div className="scroll-x">
              <table className="compare">
                <thead>
                  <tr><th scope="col"><span className="sr-only">Merkmal</span></th><th scope="col">Direkt kaufen</th><th scope="col">Immobilienfonds</th><th scope="col">Anteile an der Immobilie</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Einstieg</th><td>{"Meist ab CHF 100'000"}</td><td>Niedrig</td><td>{"CHF 1'000 oder Sparplan ab CHF 50 im Monat"}</td></tr>
                  <tr><th scope="row">Immobilie selbst wählen</th><td>Ja</td><td>Nein</td><td>Ja</td></tr>
                  <tr><th scope="row">Aufpreis auf den Wert</th><td>Keiner</td><td>Rund 30 % und mehr</td><td>Keiner</td></tr>
                  <tr><th scope="row">Gebühren</th><td>Notar, Grundbuch, Makler</td><td>Laut Fonds</td><td>8 % beim Einstieg (Sparplan 1 %), 0,75 % pro Jahr, kein Agio, keine fixen Gebühren</td></tr>
                </tbody>
              </table>
            </div>
            <ul className="trust">
              <li><strong>Echte Aktien.</strong> Pro Immobilie eine eigene AG, deine Anteile sind Registerwertrechte nach dem DLT-Gesetz.</li>
              <li><strong>Geld sicher geparkt.</strong> Bis zum Kauf liegt es auf dem Kapitaleinzahlungskonto der Partnerbank. Kommt die Summe nicht zusammen, erhältst du alles zurück.</li>
              <li><strong>Alles offen.</strong> Zu jeder Immobilie gibt es ein Objektdossier mit den echten Mieten und der Bewertung.</li>
              <li><strong>In der App geprüft.</strong> Identitätsprüfung in wenigen Minuten, investieren mit Wohnsitz in der Schweiz.</li>
            </ul>
          </div>
        </div>
      </Segment>

      <FourPs />
      <Market />
      <Competition />
      <About />

      <footer className="site-footer"><Link href="/portfolio">Zum Portfolio und zum Zurücksetzen der Demo</Link></footer>
    </main>
  );
}
