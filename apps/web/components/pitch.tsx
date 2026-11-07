import type { CSSProperties } from "react";
import { BRAND } from "@/lib/brand";
import { CONTACT, FOUR_PS, MARKET, MARKET_SOURCE, TEAM } from "@/lib/pitch";
import { CompetitionCross } from "./competition-cross";
import { CountUp } from "./count-up";
import { Segment } from "./segment";
import { TeamTiles } from "./visuals";

const order = (index: number) => ({ "--i": index }) as CSSProperties;

export function FourPs() {
  return (
    <Segment id="marketing" title="Unsere Marketingstrategie">
      <div className="ps">
        {FOUR_PS.map((item, index) => (
          <div key={item.title} className="p-panel" data-in="rise" style={order(index)}>
            <h3>{item.title}</h3>
            {item.lines.map((line) => <p key={line}>{line}</p>)}
          </div>
        ))}
      </div>
    </Segment>
  );
}

export function Market() {
  return (
    <Segment id="markt" title="Der Markt ist gross und wächst">
      <div className="market">
        {MARKET.map((item, index) => (
          <div key={item.value} data-in="rise" style={order(index * 2)}>
            <CountUp value={item.value} />
            <p>{item.label}</p>
          </div>
        ))}
      </div>
      <p className="note race-note">{MARKET_SOURCE}</p>
    </Segment>
  );
}

export function Competition() {
  return (
    <Segment id="wettbewerb" title="Deine gewählte Immobilie, ab CHF&nbsp;1&apos;000">
      <CompetitionCross />
    </Segment>
  );
}

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");

export function About() {
  return (
    <Segment id="ueber-uns" title="Über uns">
      <p className="about-mission" data-in="rise">Wir machen Schweizer Mehrfamilienhäuser für alle investierbar, die heute nur Miete zahlen.</p>
      <ul className="team">
        {TEAM.map((person, index) => (
          <li key={person.name} data-in="rise" style={order(index + 1)}>
            <TeamTiles index={index} initials={initials(person.name)} />
            <p className="team-name">{person.name}</p>
            {person.role ? <p className="team-role">{person.role}</p> : null}
            {person.career ? <p>{person.career}</p> : null}
            <p className="team-email"><a href={`mailto:${person.email}`}>{person.email}</a></p>
          </li>
        ))}
      </ul>
      <p className="about-contact" data-in="rise" style={order(5)}>
        <strong>{BRAND}</strong><br />
        {CONTACT.affiliation}
        {CONTACT.email ? <><br /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></> : null}
      </p>
    </Segment>
  );
}
