"use client";

import { useState, type CSSProperties } from "react";
import { COMPETITION_SOURCE, COMPETITION_TEXT, COMPETITORS } from "@/lib/pitch";

const order = (index: number) => ({ "--i": index }) as CSSProperties;

/** Das Kreuz der Konkurrenz: Ein Klick auf einen Anbieter zeigt rechts seine Angaben, ein Klick auf Tessera wieder den Überblick. */
export function CompetitionCross() {
  const [chosen, setChosen] = useState<string | null>(null);
  const others = COMPETITORS.filter((item) => !item.own).length;
  const detail = COMPETITORS.find((item) => item.name === chosen && !item.own);
  let next = 0;
  return (
    <div className="competition">
      <div className="cross-wrap">
        <p className="cross-y">Eigentum an einem selbst gewählten, vermieteten Haus</p>
        <div className="cross" role="group" aria-label="Positionierungskreuz: Einstieg und Art der Anlage. Wähle einen Anbieter.">
          {COMPETITORS.map((item) => {
            const index = item.own ? others + 2 : next++;
            const style = { left: `${item.x}%`, top: `${item.y}%`, "--i": index } as CSSProperties;
            const pressed = item.own ? !detail : item.name === chosen;
            const classes = ["cross-point", item.own ? "is-own" : "", item.planned ? "is-planned" : ""].filter(Boolean).join(" ");
            return (
              <button key={item.name} type="button" data-in="fade" className={classes} style={style} aria-pressed={pressed} onClick={() => setChosen(item.own ? null : item.name)}>
                {item.name}
              </button>
            );
          })}
        </div>
        <p className="cross-y cross-y-low">Neubau, Kredit oder kein gewähltes Haus</p>
        <p className="cross-x"><span>Hoher Einstieg</span><span>Tiefer Einstieg</span></p>
      </div>
      <div className="competition-text" aria-live="polite">
        {detail ? (
          <div key={detail.name} className="rival">
            <h3>{detail.name}{detail.planned ? " (angekündigt)" : ""}</h3>
            <dl>
              <div><dt>Mindestbetrag</dt><dd>{detail.minimum}</dd></div>
              <div><dt>Form</dt><dd>{detail.form}</dd></div>
              <div><dt>Objekte</dt><dd>{detail.objects}</dd></div>
              <div><dt>Zweitmarkt</dt><dd>{detail.market}</dd></div>
            </dl>
            <button type="button" className="rival-back" onClick={() => setChosen(null)}>Zurück zum Überblick</button>
          </div>
        ) : (
          COMPETITION_TEXT.map((item, index) => (
            <div key={item.title} data-in="rise" style={order(index + 3)}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))
        )}
        <p className="note">{COMPETITION_SOURCE}</p>
      </div>
    </div>
  );
}
