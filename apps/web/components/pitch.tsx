import type { CSSProperties } from "react";
import { BRAND } from "@/lib/brand";
import { COMPETITION_TEXT, COMPETITORS, CONTACT, FOUR_PS, MARKET, MARKET_SOURCE, TEAM, TIMELINE } from "@/lib/pitch";
import { CountUp } from "./count-up";
import { Segment } from "./segment";
import { TeamTiles } from "./visuals";

const order = (index: number) => ({ "--i": index }) as CSSProperties;

export function FourPs() {
  return (
    <Segment id="marketing" title="Unsere Marketingstrategie">
      <div className="ps">
        {FOUR_PS.map((item, index) => (
          <div key={item.title} className="p-panel" data-in="flip" style={order(index * 2)}>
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
          <div key={item.value} data-in="pop" style={order(index * 3)}>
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
  const flyIn = COMPETITORS.filter((item) => !item.own).length;
  let next = 0;
  return (
    <Segment id="wettbewerb" title="Dein gewähltes Bestandshaus, mit tiefem Einstieg">
      <div className="competition">
        <div className="cross-wrap">
          <p className="cross-y">Eigentum an einem selbst gewählten, vermieteten Haus</p>
          <div className="cross" role="img" aria-label={`Positionierungskreuz. ${COMPETITORS.map((c) => c.name).join(", ")}. ${BRAND} steht oben rechts: gewähltes Bestandshaus und tiefer Einstieg.`}>
            {COMPETITORS.map((item) => {
              const index = item.own ? flyIn + 2 : next++;
              const style = { left: `${item.x}%`, top: `${item.y}%`, "--i": index * 2, "--from-x": `${(50 - item.x) * 8}px`, "--from-y": `${(50 - item.y) * 8}px` } as CSSProperties;
              return <span key={item.name} data-in="land" className={item.own ? "cross-point is-own" : "cross-point"} style={style}>{item.name}</span>;
            })}
          </div>
          <p className="cross-y cross-y-low">Neubau, Kredit oder kein gewähltes Haus</p>
          <p className="cross-x"><span>Hoher Einstieg</span><span>Tiefer Einstieg</span></p>
        </div>
        <div className="competition-text">
          {COMPETITION_TEXT.map((item, index) => (
            <div key={item.title} data-in="rise" style={order(index * 3 + 2)}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </Segment>
  );
}

export function Timeline() {
  return (
    <Segment id="ziele" title="Unsere Ziele für 2027">
      <div className="road" role="img" aria-label="Ein Weg aus zwölf Steinen, ein Stein pro Monat 2027">
        {Array.from({ length: 12 }, (_, index) => <i key={index} data-in="pop" style={order(index)} className={index < 6 ? "road-first" : "road-second"} />)}
      </div>
      <div className="scroll-x">
        <table className="compare timeline">
          <thead>
            <tr><th scope="col"><span className="sr-only">Bereich</span></th><th scope="col">Erstes Halbjahr</th><th scope="col">Zweites Halbjahr</th></tr>
          </thead>
          <tbody>
            {TIMELINE.map((row, index) => (
              <tr key={row.area} data-in="rise" style={order(index * 2 + 6)}><th scope="row">{row.area}</th><td>{row.first}</td><td>{row.second}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Segment>
  );
}

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");

export function About() {
  return (
    <Segment id="ueber-uns" title="Über uns">
      <p className="about-mission" data-in="rise">Wir machen Schweizer Mehrfamilienhäuser für alle investierbar, die heute nur Miete zahlen.</p>
      <ul className="team">
        {TEAM.map((person) => (
          <li key={person.name}>
            <TeamTiles name={person.name} initials={initials(person.name)} />
            <p className="team-name">{person.name}</p>
            {person.role ? <p className="team-role">{person.role}</p> : null}
            {person.career ? <p>{person.career}</p> : null}
          </li>
        ))}
      </ul>
      <p className="about-contact" data-in="rise" style={order(8)}>
        <strong>{BRAND}</strong><br />
        {CONTACT.affiliation}
        {CONTACT.email ? <><br /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></> : null}
      </p>
    </Segment>
  );
}
