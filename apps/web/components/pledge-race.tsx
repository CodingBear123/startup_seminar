"use client";

import { memo, useEffect, useRef, useState } from "react";
import { WATCHLIST_EVENT } from "@/lib/brand";
import { buildFacade, ghost, mortar, pieceFill, rng, type PieceKind } from "@/lib/facade";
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

const AMOUNTS = [1000, 1000, 1000, 2000, 2000, 3000, 5000, 10_000];
const PEOPLE = ["L. M.", "S. B.", "A. K.", "T. R.", "N. F.", "J. H.", "C. W.", "E. S.", "M. G.", "R. Z.", "D. P.", "I. O."];
const TOWNS = ["Bern", "Basel", "Zug", "Aarau", "Luzern", "Chur", "Thun", "Olten", "Zürich", "Biel"];

const chf = (amount: number) => `CHF ${new Intl.NumberFormat("de-CH").format(amount)}`;

const LISTINGS = [
  { name: "Sonnmatt", place: "6003 Luzern", flats: 12, payout: "2,7 %", floors: 3, units: 2, palette: "verdigris", goalDay: 9, badge: "Neu", watching: 23 },
  { name: "Kirchgasse", place: "7000 Chur", flats: 9, payout: "2,9 %", floors: 2, units: 3, palette: "brick", goalDay: 12, badge: "Beliebt", watching: 41 },
  { name: "Bergli", place: "3600 Thun", flats: 14, payout: "2,6 %", floors: 3, units: 2, palette: "slate", goalDay: 7, badge: "Schnell gefüllt", watching: 17 },
].map((listing) => {
  const random = rng(`inserat-${listing.name}`);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]!;
  const { pieces } = buildFacade(listing.floors, listing.units, listing.palette);
  const startCount = Math.round(pieces.length * START_SHARE);
  const surge = pieces.length - startCount;
  const pledgeEnd = (listing.goalDay - 1) * DAY_MS;
  let sum = 0;
  const pledges = pieces.map((_, index) => {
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
  { label: "Ab 2,7 %", matches: (listing) => parseFloat(listing.payout.replace(",", ".")) >= 2.7 },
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

const PLEDGE_TILE = "#123a6b";
const OWN_RING = "#a67c00";
const DROP_MS = 380;
const PAID_MS = 320;

const KINDS: PieceKind[] = ["roof", "wall", "window", "door", "trim"];

/** Die Fassade vor dem ersten Klick. Sie braucht kein JavaScript. Umrandet ist zugesagt. */
const StillFacade = memo(function StillFacade({ listing }: { listing: Listing }) {
  const { pieces, width, height, outline } = buildFacade(listing.floors, listing.units, listing.palette);
  return (
    <svg viewBox={`-2 -2 ${width + 4} ${height + 4}`} className="mosaic" role="img" aria-label={`Fassade von ${listing.name} aus Steinchen`}>
      <path fill={mortar(listing.palette)} d={outline} />
      {KINDS.map((kind) => (
        <path key={kind} fill={ghost(listing.palette, kind)} d={pieces.filter((piece) => piece.kind === kind).map((piece) => piece.d).join("")} />
      ))}
      <path fill={PLEDGE_TILE} fillOpacity="0.14" stroke={PLEDGE_TILE} d={pieces.slice(0, listing.startCount).map((piece) => piece.d).join("")} />
    </svg>
  );
});

/** Der Lauf der Zusagen und Zahlungen auf einer einzigen Zeichenfläche. Die Zahlen der Karte laufen in einem eigenen, langsameren Takt. */
const RunningFacade = memo(function RunningFacade({ listing, animated }: { listing: Listing; animated: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { pieces, width, height, outline } = buildFacade(listing.floors, listing.units, listing.palette);
  const viewW = width + 4;
  const viewH = height + 4;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const scale = Math.max((canvas.getBoundingClientRect().height * Math.min(window.devicePixelRatio || 1, 2)) / viewH, 1);
    canvas.width = Math.round(viewW * scale);
    canvas.height = Math.round(viewH * scale);
    const paths = pieces.map((piece) => new Path2D(piece.d));
    const fills = pieces.map((piece) => pieceFill(listing.palette, piece));
    const house = new Path2D(outline);
    const ghosts = KINDS.map((kind) => ({
      fill: ghost(listing.palette, kind),
      path: new Path2D(pieces.filter((piece) => piece.kind === kind).map((piece) => piece.d).join("")),
    }));
    const paidAt = (index: number) => listing.pledgeEnd + 200 + (index / pieces.length) * (PAY_DURATION - 700);

    const draw = (time: number) => {
      ctx.setTransform(scale, 0, 0, scale, 2 * scale, 2 * scale);
      ctx.clearRect(-2, -2, viewW, viewH);
      ctx.fillStyle = mortar(listing.palette);
      ctx.fill(house);
      for (const { fill, path } of ghosts) {
        ctx.fillStyle = fill;
        ctx.fill(path);
      }
      pieces.forEach((_, index) => {
        const path = paths[index]!;
        const isOwn = index === listing.startCount;
        const pledged = index < listing.startCount ? 1 : Math.min(Math.max((time - listing.pledges[index]!.at) / DROP_MS, 0), 1);
        if (pledged > 0) {
          const settle = 1 - (1 - pledged) ** 3;
          ctx.setTransform(scale, 0, 0, scale, 2 * scale, (2 - (1 - settle) * 16) * scale);
          ctx.globalAlpha = settle;
          ctx.fillStyle = "rgb(18 58 107 / 0.14)";
          ctx.fill(path);
          ctx.strokeStyle = isOwn ? OWN_RING : PLEDGE_TILE;
          ctx.lineWidth = isOwn ? 1.6 : 1;
          ctx.stroke(path);
        }
        const paid = Math.min(Math.max((time - paidAt(index)) / PAID_MS, 0), 1);
        if (paid > 0) {
          ctx.setTransform(scale, 0, 0, scale, 2 * scale, 2 * scale);
          ctx.globalAlpha = paid;
          ctx.fillStyle = isOwn ? OWN_TILE : fills[index]!;
          ctx.fill(path);
        }
      });
      ctx.globalAlpha = 1;
    };

    if (!animated) {
      draw(listing.end);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const time = now - started;
      draw(time);
      if (time < listing.end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [listing, animated, pieces, outline, viewW, viewH]);

  return <canvas ref={ref} width={viewW} height={viewH} className="mosaic" role="img" aria-label={`Fassade von ${listing.name} aus Steinchen, die Zusagen und Zahlungen laufen ein`} />;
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
      if (time - last >= 100 || time >= listing.end) {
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
    ? `Bezahlt an Tag ${day}, ${RESERVED_DAYS - day} Tage vor Ablauf. Die Immobilie wird gekauft und vermietet.`
    : goalReached
      ? "Ziel erreicht. Jetzt zahlen alle auf das Treuhandkonto ein."
      : started
        ? `Neu: ${latest.who}, ${latest.town}`
        : "Die Immobilie ist reserviert und sammelt Zusagen.";

  return (
    <li className="listing" hidden={hidden}>
      <div className="listing-photo">
        <p className="listing-day">Tag {day} von {RESERVED_DAYS}</p>
        <p className="listing-badge">{listing.badge}</p>
        <p className="listing-watching"><span aria-hidden="true" />{listing.watching + (started ? count % 7 : 0)} schauen gerade</p>
        {started ? <RunningFacade key={run} listing={listing} animated={motionAllowed} /> : <StillFacade listing={listing} />}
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
    <Segment id="inserate" title="Eine Immobilie wartet nicht lange auf ihr Geld.">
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
      <p className="note race-note">Simulation mit erfundenen Inseraten, Personen, Beträgen und Besucherzahlen. Umrandet ist zugesagt, ausgefüllt ist bezahlt, gelb ist deines. Kommt das Ziel nicht zustande, fliesst kein Geld in die Immobilie.</p>
    </Segment>
  );
}
