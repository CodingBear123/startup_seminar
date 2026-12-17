import type { CSSProperties } from "react";
import { weave } from "@/lib/facade";

/** Kleine Bilder in der Formensprache der Fassaden. Gelb ist das eigene Stück. */
const ICONS = {
  house: {
    pieces: ["M38 2H50V10H38Z", "M2 12H58V18H2Z", "M6 21H18V30H6Z", "M21 21H39V30H21Z", "M42 21H54V30H42Z", "M2 33H58V37H2Z", "M6 40H22V58H6Z", "M25 40H35V58H25Z", "M38 40H54V58H38Z"],
    own: [],
  },
  share: {
    pieces: ["M4 4H28V14H4Z", "M31 4H56V14H31Z", "M4 17H16V43H4Z", "M44 17H56V43H44Z", "M4 46H28V56H4Z", "M31 46H56V56H31Z"],
    own: ["M19 43V29a11 11 0 0 1 22 0V43Z"],
  },
  rent: {
    pieces: ["M31 3a27 27 0 0 1 26 26H46A16 16 0 0 0 31 14Z", "M57 31a27 27 0 0 1-26 26V46A16 16 0 0 0 46 31Z", "M29 57A27 27 0 0 1 3 31H14A16 16 0 0 0 29 46Z", "M3 29A27 27 0 0 1 29 3V14A16 16 0 0 0 14 29Z", "M30 21a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z"],
    own: [],
  },
  swap: {
    pieces: ["M4 14H33V24H4Z", "M36 6 56 19 36 32Z", "M27 42H56V52H27Z", "M24 34 4 47 24 60Z"],
    own: [],
  },
};

export function TileIcon({ name }: { name: keyof typeof ICONS }) {
  const { pieces, own } = ICONS[name];
  return (
    <svg viewBox="0 0 60 60" className="tile-icon" aria-hidden="true">
      <path d={pieces.join("")} fill="currentColor" />
      {own.length > 0 ? <path d={own.join("")} fill="#ffd21f" /> : null}
    </svg>
  );
}

// Grobe Umrisslinie der Schweiz als Längen- und Breitengrade. Für ein Bild aus Steinchen reicht das.
const OUTLINE: [number, number][] = [
  [5.97, 46.2], [6.12, 46.55], [6.45, 46.95], [6.95, 47.28], [7.0, 47.47], [7.55, 47.6], [8.2, 47.63], [8.55, 47.82], [8.9, 47.68], [9.6, 47.5],
  [9.65, 47.25], [9.5, 47.05], [9.88, 46.92], [10.45, 46.9], [10.48, 46.6], [10.1, 46.25], [9.3, 46.5], [9.05, 45.85], [8.8, 46.08], [8.45, 46.25],
  [8.1, 46.1], [7.85, 45.95], [7.1, 45.87], [6.8, 46.15], [6.85, 46.42], [6.25, 46.35],
];
const WEST = 5.9;
const NORTH = 47.85;
const CELL = 0.085;
const LON_SCALE = 0.684;
const MAP_COLS = 39;
const MAP_ROWS = 25;

function inside(lon: number, lat: number) {
  let hit = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [x1, y1] = OUTLINE[i]!;
    const [x2, y2] = OUTLINE[j]!;
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}

const CITIES: Record<string, [number, number]> = {
  "St. Gallen": [9.37, 47.42],
  Winterthur: [8.72, 47.5],
  Biel: [7.25, 47.14],
  Aarau: [8.05, 47.39],
  Kriens: [8.28, 47.03],
};

export function SwissMap({ houses }: { houses: { slug: string; name: string; city: string }[] }) {
  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      const lon = WEST + ((col + 0.5) * CELL) / LON_SCALE;
      const lat = NORTH - (row + 0.5) * CELL;
      if (inside(lon, lat)) cells.push({ x: col, y: row });
    }
  }
  return (
    <svg viewBox={`0 0 ${MAP_COLS} ${MAP_ROWS}`} className="swiss-map" role="group" aria-label="Schweizer Karte mit den Immobilien">
      <path className="map-land" d={cells.map((cell) => `M${cell.x} ${cell.y}h.88v.88h-.88z`).join("")} />
      {houses.map((house, index) => {
        const at = CITIES[house.city];
        if (!at) return null;
        const x = ((at[0] - WEST) * LON_SCALE) / CELL;
        const y = (NORTH - at[1]) / CELL;
        return (
          <a key={house.slug} href={`/haeuser/${house.slug}`} aria-label={`${house.name}, ${house.city}`} className="map-pin" style={{ "--i": index } as CSSProperties}>
            <circle cx={x} cy={y} r="0.75" className="map-pin-dot" />
            <text x={x} y={y - 1.5} textAnchor="middle" className="map-pin-label">{house.city}</text>
          </a>
        );
      })}
    </svg>
  );
}

const MASS_COLS = 10;
const MASS_ROWS = 10;
/** 100 Steine als ein einziger Pfad, damit die Seite flüssig bleibt. */
const MASS_PATH = Array.from({ length: MASS_COLS * MASS_ROWS }, (_, index) => `M${(index % MASS_COLS) * 5} ${Math.floor(index / MASS_COLS) * 5}h4v4h-4z`).join("");

/** Ein Stein entspricht CHF 1'000: So viele braucht es beim Miteigentum ab CHF 100'000 und so viele bei uns. */
export function EntryStack() {
  return (
    <figure className="entry" aria-label="Für CHF 100'000 Einstieg braucht es 100 Steine, bei uns einen einzigen.">
      <div className="entry-side">
        <svg className="entry-mass entry-tile" viewBox={`0 0 ${MASS_COLS * 5 - 1} ${MASS_ROWS * 5 - 1}`} aria-hidden="true">
          <path d={MASS_PATH} />
        </svg>
        <p><strong>100 Steine</strong> Ab CHF 100&apos;000</p>
      </div>
      <div className="entry-side">
        <svg className="entry-mass entry-tile entry-one" viewBox={`0 0 ${MASS_COLS * 5 - 1} ${MASS_ROWS * 5 - 1}`} aria-hidden="true">
          <rect x="0" y={MASS_ROWS * 5 - 5} width="4" height="4" className="entry-own" />
        </svg>
        <p><strong>1 Stein</strong> Bei uns, ab CHF 1&apos;000</p>
      </div>
      <figcaption>Ein Stein steht für CHF 1&apos;000.</figcaption>
    </figure>
  );
}

const TEAM_FACADES = [["#3f8577", "#357668", "#4c9283"], ["#94403a", "#853531", "#a14d45"], ["#55779b", "#4a6b8e", "#6285a8"], ["#c99f4a", "#bb913d", "#d5ad5c"]];
const TEAM_GRID = 6;

/** Bis Fotos da sind: Jede Person hat eine Fassade mit den Initialen als Fenster. */
export function TeamTiles({ index, initials }: { index: number; initials: string }) {
  const shades = TEAM_FACADES[index % TEAM_FACADES.length]!;
  return (
    <span className="team-tiles" aria-hidden="true">
      {Array.from({ length: TEAM_GRID * TEAM_GRID }, (_, cell) => (
        <i key={cell} style={{ background: weave(shades, cell % TEAM_GRID, Math.floor(cell / TEAM_GRID)) }} />
      ))}
      <b>{initials}</b>
    </span>
  );
}
