"use client";

import { memo, useEffect, useState, type CSSProperties } from "react";
import { WATCHLIST_EVENT } from "@/lib/brand";
import { PALETTES, TILE, buildTiles, rng } from "./mosaic";
import { Segment } from "./segment";
import { Ticker } from "./ticker";
import { useMotionAllowed } from "./use-motion-allowed";

// Simulation: Alle Häuser, Personen und Beträge sind erfunden. Gespeichert wird nichts.
const DAY_MS = 800;
const PAY_DURATION = 2600;
const PAY_DAYS = 5;
const RESERVED_DAYS = 30;
const START_SHARE = 0.06;
const OWN_TILE = "#ffd21f";

const AMOUNTS = [2000, 2000, 2000, 4000, 4000, 6000, 10_000, 20_000];
const PEOPLE = ["L. M.", "S. B.", "A. K.", "T. R.", "N. F.", "J. H.", "C. W.", "E. S.", "M. G.", "R. Z.", "D. P.", "I. O."];
const TOWNS = ["Bern", "Basel", "Zug", "Aarau", "Luzern", "Chur", "Thun", "Olten", "Zürich", "Biel"];

const chf = (amount: number) => `CHF ${new Intl.NumberFormat("de-CH").format(amount)}`;

const LISTINGS = [
  { name: "Sonnmatt", place: "6003 Luzern", flats: 12, payout: "4,6 %", floors: 3, units: 2, palette: "verdigris", goalDay: 9, badge: "Neu", watching: 23 },
  { name: "Kirchgasse", place: "7000 Chur", flats: 9, payout: "4,9 %", floors: 2, units: 3, palette: "brick", goalDay: 12, badge: "Beliebt", watching: 41 },
  { name: "Bergli", place: "3600 Thun", flats: 14, payout: "4,4 %", floors: 3, units: 2, palette: "slate", goalDay: 7, badge: "Schnell gefüllt", watching: 17 },
].map((listing) => {
  const random = rng(`inserat-${listing.name}`);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]!;
  const { tiles } = buildTiles(listing.floors, listing.units);
  const startCount = Math.round(tiles.length * START_SHARE);
  const surge = tiles.length - startCount;
  const pledgeEnd = (listing.goalDay - 1) * DAY_MS;
  let sum = 0;
  const pledges = tiles.map((_, index) => {
    sum += pick(AMOUNTS);
    // Zuerst tröpfelt es, gegen Ende kommen die Zusagen immer dichter.
    const at = index < startCount ? 0 : pledgeEnd * ((index - startCount + 1) / surge) ** 0.6;
    return { at, sum, who: pick(PEOPLE), town: pick(TOWNS) };
  });
  return { ...listing, startCount, pledges, pledgeEnd, end: pledgeEnd + PAY_DURATION, goal: sum };
});
type Listing = (typeof LISTINGS)[number];

const FILTERS: { label: string; matches: (listing: Listing) => boolean }[] = [
  { label: "Alle", matches: () => true },
  { label: "Neu", matches: (listing) => listing.badge === "Neu" },
  { label: "Beliebt", matches: (listing) => listing.badge === "Beliebt" },
  { label: "Ab 4,5 %", matches: (listing) => parseFloat(listing.payout.replace(",", ".")) >= 4.5 },
];

/** Anzahl Zusagen, die bis zum Zeitpunkt eingetroffen sind. */
function countUntil(listing: Listing, time: number) {
  let low = listing.startCount;
  let high = listing.pledges.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (listing.pledges[middle]!.at <= time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function dayAt(listing: Listing, time: number) {
  if (time < listing.pledgeEnd) return 1 + Math.floor(time / DAY_MS);
  return Math.min(listing.goalDay + PAY_DAYS, listing.goalDay + Math.floor(((time - listing.pledgeEnd) / PAY_DURATION) * (PAY_DAYS + 1)));
}

/** Hält die Steinchen ausserhalb des Takts der Zahlen: Sie laufen allein über CSS. Umrandet ist zugesagt, ausgefüllt ist bezahlt. */
const Facade = memo(function Facade({ listing, started }: { listing: Listing; started: boolean }) {
  const { tiles, cols, rows } = buildTiles(listing.floors, listing.units);
  const colors = PALETTES[listing.palette]!;
  const random = rng(listing.name);
  return (
    <svg viewBox={`-2 -2 ${cols * TILE + 4} ${rows * TILE + 4}`} className="mosaic" role="img" aria-label={`Fassade von ${listing.name} aus Steinchen`}>
      {tiles.map((tile, index) => {
        const shades = colors[tile.kind];
        const shade = shades[Math.floor(random() * shades.length)]!;
        const spin = random();
        const x = tile.col * TILE;
        const y = tile.row * TILE;
        const isOwn = index === listing.startCount;
        const waiting = index < listing.startCount;
        const fallStyle = {
          "--fall-from": `${-(y + 30)}px`,
          "--fall-spin": `${Math.round((spin - 0.5) * 40)}deg`,
          "--fall-duration": "420ms",
          animationDelay: `${Math.round(listing.pledges[index]!.at)}ms`,
        } as CSSProperties;
        const paidStyle = { animationDelay: `${Math.round(listing.pledgeEnd + 200 + (index / tiles.length) * (PAY_DURATION - 700))}ms` };
        return (
          <g key={`${tile.col}-${tile.row}`}>
            <rect x={x} y={y} width={TILE - 1} height={TILE - 1} rx="1" fill="#cfd5cc" />
            {waiting || started ? (
              <rect
                x={x + 0.5}
                y={y + 0.5}
                width={TILE - 2}
                height={TILE - 2}
                rx="1"
                fill="#123a6b"
                fillOpacity="0.14"
                stroke={isOwn ? "#a67c00" : "#123a6b"}
                strokeWidth={isOwn ? 1.6 : 1}
                className={waiting ? undefined : "tile-fall"}
                style={waiting ? undefined : fallStyle}
              />
            ) : null}
            {started ? <rect x={x} y={y} width={TILE - 1} height={TILE - 1} rx="1" fill={isOwn ? OWN_TILE : shade} className="pledge-paid" style={paidStyle} /> : null}
          </g>
        );
      })}
    </svg>
  );
});

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M12 20.5 4.2 12.6a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 6.9 0l.9.9.9-.9a4.9 4.9 0 0 1 6.9 0 4.9 4.9 0 0 1 0 7z" />
    </svg>
  );
}

/** Ein Inserat, wie es auf der Plattform stehen könnte. Der Klick auf das Herz löst die Welle der Zusagen aus. */
function ListingCard({ listing, hidden }: { listing: Listing; hidden: boolean }) {
  const motionAllowed = useMotionAllowed();
  const [run, setRun] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (run === 0 || !motionAllowed) return;
    let frame = 0;
    let last = -Infinity;
    const started = performance.now();
    const tick = (now: number) => {
      const time = now - started;
      if (time - last >= 70 || time >= listing.end) {
        last = time;
        setElapsed(Math.min(time, listing.end));
      }
      if (time < listing.end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, motionAllowed, listing]);

  const started = run > 0;
  const time = !started ? 0 : motionAllowed ? elapsed : listing.end;
  const done = started && time >= listing.end;
  const goalReached = started && time >= listing.pledgeEnd;
  const count = countUntil(listing, time);
  const latest = listing.pledges[count - 1]!;
  const day = dayAt(listing, time);

  const status = done
    ? `Bezahlt an Tag ${day}, ${RESERVED_DAYS - day} Tage vor Ablauf. Das Haus wird gekauft und vermietet.`
    : goalReached
      ? "Ziel erreicht. Jetzt zahlen alle auf das Treuhandkonto ein."
      : started
        ? `Neu: ${latest.who}, ${latest.town}`
        : "Das Haus ist reserviert und sammelt Zusagen.";

  return (
    <li className="listing" hidden={hidden}>
      <div className="listing-photo">
        <p className="listing-day">Tag {day} von {RESERVED_DAYS}</p>
        <p className="listing-badge">{listing.badge}</p>
        <p className="listing-watching"><span aria-hidden="true" />{listing.watching + (started ? count % 7 : 0)} schauen gerade</p>
        <Facade key={run} listing={listing} started={started} />
      </div>
      <div className="listing-body">
        <h3>{listing.name}</h3>
        <p className="listing-place">{listing.place}, {listing.flats} Wohnungen</p>
        <dl className="listing-facts">
          <div><dt>Ausschüttung</dt><dd>{listing.payout}</dd></div>
          <div><dt>Ab</dt><dd>{chf(2000)}</dd></div>
        </dl>
        <div className="listing-count">
          <p>{count} Zusagen<br />{chf(latest.sum)} von {chf(listing.goal)}</p>
          <ul className="listing-avatars" aria-hidden="true">
            {listing.pledges.slice(Math.max(count - 3, 0), count).map((pledge, index) => (
              <li key={`${index}-${pledge.who}`}>{pledge.who.replace(/[. ]/g, "")}</li>
            ))}
          </ul>
        </div>
        <p className="listing-status">{status}</p>
        <button
          type="button"
          className={`listing-like${started && !done ? " is-active" : ""}`}
          aria-pressed={started && !done}
          onClick={() => {
            if (started && !done) return;
            if (!started) window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT));
            setElapsed(0);
            setRun((current) => current + 1);
          }}
        >
          <Heart filled={started} />
          {done ? "Nochmals abspielen" : started ? "Du hast zugesagt" : "Ich würde investieren"}
        </button>
      </div>
    </li>
  );
}

/** Zeigt, wie schnell Zusagen einlaufen müssen: Der Verkäufer reserviert ein Haus nur für kurze Zeit. */
export function PledgeRace() {
  const [filter, setFilter] = useState(FILTERS[0]!.label);
  const matches = FILTERS.find((item) => item.label === filter)!.matches;
  return (
    <Segment id="inserate" title="Ein Haus wartet nicht lange auf sein Geld.">
      <p className="race-lead" data-in="rise">Der Verkäufer reserviert nur {RESERVED_DAYS} Tage. Klicke auf ein Herz und schau, wie schnell die Zusagen einlaufen.</p>
      <div className="market-bar" data-in="rise">
        <div className="chips" role="group" aria-label="Inserate filtern">
          {FILTERS.map((item) => (
            <button key={item.label} type="button" className="chip" aria-pressed={item.label === filter} onClick={() => setFilter(item.label)}>{item.label}</button>
          ))}
        </div>
        <Ticker />
      </div>
      <ul className="listings">
        {LISTINGS.map((listing) => (
          <ListingCard key={listing.name} listing={listing} hidden={!matches(listing)} />
        ))}
      </ul>
      <p className="note race-note">Simulation mit erfundenen Inseraten, Personen, Beträgen und Besucherzahlen. Umrandet ist zugesagt, ausgefüllt ist bezahlt, gelb ist deines. Kommt das Ziel nicht zustande, fliesst kein Geld ans Haus.</p>
    </Segment>
  );
}
