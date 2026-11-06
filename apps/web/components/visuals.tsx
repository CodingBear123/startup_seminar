import type { CSSProperties } from "react";
import { rng } from "./mosaic";

/** Kleine Bilder aus Steinchen: # ist Vordergrund, o ist das gelbe eigene Steinchen. */
const ICONS = {
  house: ["..##..", ".####.", "######", "#.##.#", "#.##.#", "######"],
  share: ["######", "#....#", "#.oo.#", "#.oo.#", "#....#", "######"],
  rent: [".####.", "##..##", "#.##.#", "#.##.#", "##..##", ".####."],
  swap: ["..#...", ".#####", "..#...", "...#..", "#####.", "...#.."],
};

export function TileIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 60 60" className="tile-icon" aria-hidden="true">
      {ICONS[name].flatMap((line, row) =>
        [...line].map((cell, col) => (cell === "." ? null : <rect key={`${row}-${col}`} x={col * 10} y={row * 10} width="9" height="9" rx="1" fill={cell === "o" ? "#ffd21f" : "currentColor"} />)),
      )}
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
};

export function SwissMap({ houses }: { houses: { slug: string; name: string; city: string }[] }) {
  const random = rng("karte");
  const cells: { x: number; y: number; delay: number; opacity: number }[] = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      const lon = WEST + ((col + 0.5) * CELL) / LON_SCALE;
      const lat = NORTH - (row + 0.5) * CELL;
      if (inside(lon, lat)) cells.push({ x: col, y: row, delay: Math.round(col * 22 + random() * 260), opacity: 0.55 + random() * 0.45 });
    }
  }
  return (
    <svg viewBox={`0 0 ${MAP_COLS} ${MAP_ROWS}`} className="swiss-map" role="group" aria-label="Schweizer Karte mit den Häusern">
      {cells.map((cell) => (
        <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width="0.86" height="0.86" rx="0.08" fill="#ffffff" opacity={cell.opacity} className="map-tile" style={{ animationDelay: `${cell.delay}ms` }} />
      ))}
      {houses.map((house, index) => {
        const at = CITIES[house.city];
        if (!at) return null;
        const x = ((at[0] - WEST) * LON_SCALE) / CELL;
        const y = (NORTH - at[1]) / CELL;
        return (
          <a key={house.slug} href={`/haeuser/${house.slug}`} aria-label={`${house.name}, ${house.city}`} className="map-pin" style={{ "--i": index } as CSSProperties}>
            <circle cx={x} cy={y} r="1.1" className="map-pin-ring" />
            <circle cx={x} cy={y} r="0.75" className="map-pin-dot" />
            <text x={x} y={y - 1.5} textAnchor="middle" className="map-pin-label">{house.city}</text>
          </a>
        );
      })}
    </svg>
  );
}

/** Ein Stein entspricht CHF 2'000: So viele braucht es für den Direktkauf und so viele bei uns. */
export function EntryStack() {
  const random = rng("einstieg");
  return (
    <figure className="entry" aria-label="Für CHF 100'000 Einstieg braucht es 50 Steine, bei uns einen einzigen.">
      <div className="entry-side">
        <div className="entry-wall" aria-hidden="true">
          {Array.from({ length: 50 }, (_, index) => <i key={index} className="entry-tile" style={{ animationDelay: `${Math.round(100 + (49 - index) * 26 + random() * 90)}ms` }} />)}
        </div>
        <p><strong>50 Steine</strong> Direkt kaufen</p>
      </div>
      <div className="entry-side">
        <div className="entry-wall" aria-hidden="true"><i className="entry-tile entry-own" /></div>
        <p><strong>1 Stein</strong> Anteil am Haus</p>
      </div>
      <figcaption>Ein Stein steht für CHF 2&apos;000.</figcaption>
    </figure>
  );
}

const TILE_COLORS = ["#3f8577", "#94403a", "#55779b", "#c99f4a", "#e9e6cf", "#f3f5f1"];

/** Bis Fotos da sind: Initialen auf einem Mosaik, das sich beim Eintritt zusammensetzt. */
export function TeamTiles({ name, initials }: { name: string; initials: string }) {
  const random = rng(name);
  return (
    <span className="team-tiles" aria-hidden="true">
      {Array.from({ length: 36 }, (_, index) => (
        <i key={index} style={{ background: TILE_COLORS[Math.floor(random() * 9973) % TILE_COLORS.length], animationDelay: `${Math.round(random() * 750)}ms` }} />
      ))}
      <b>{initials}</b>
    </span>
  );
}
