import { Fragment, type CSSProperties } from "react";

type TileKind = "wall" | "window" | "roof" | "door";

export const PALETTES: Record<string, Record<TileKind, string[]>> = {
  verdigris: {
    wall: ["#3F8577", "#357668", "#4C9283"],
    window: ["#E9E6CF", "#DDDAC0"],
    roof: ["#22343D", "#2B3F49"],
    door: ["#8A2C35", "#7A2630"],
  },
  brick: {
    wall: ["#94403A", "#853531", "#A14D45"],
    window: ["#F0E8D0", "#E4DBC0"],
    roof: ["#2F3A42", "#3A464F"],
    door: ["#1E4E79", "#194368"],
  },
  slate: {
    wall: ["#55779B", "#4A6B8E", "#6285A8"],
    window: ["#EDEBDD", "#DFDDCC"],
    roof: ["#1F2C3A", "#293848"],
    door: ["#C98A1B", "#B87D15"],
  },
  ochre: {
    wall: ["#C99F4A", "#BB913D", "#D5AD5C"],
    window: ["#1D3550", "#274363"],
    roof: ["#6F3A2C", "#7E4535"],
    door: ["#1D3550", "#274363"],
  },
};

/** Noch nicht bezahlt: die Fassade als blasser Schatten ihrer Farbe. */
export function ghost(palette: string, kind: TileKind): string {
  const base = (PALETTES[palette] ?? PALETTES.verdigris!)[kind][0]!;
  const mix = (from: number, to: number) => Math.round(from + (to - from) * 0.72).toString(16).padStart(2, "0");
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${mix(channel(base, 1), 0xdf)}${mix(channel(base, 3), 0xe3)}${mix(channel(base, 5), 0xdc)}`;
}

const OWN = "#FFD21F";

export const TILE = 10;
/** Fuge zwischen den Steinen. Fenster und Türen haben keine: Sie sind geschlossene Flächen. */
export const GROUT = 1;
const WINDOW_SIZE = 3;
const WINDOW_GAP = 2;
const FLOOR_ROWS = WINDOW_SIZE + WINDOW_GAP;
const ROOF_ROWS = 4;
const ROOF_SLOPE = 2;

export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2147483647);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}

/** Die Farbe eines Steins folgt einem festen Muster statt dem Zufall: meist der Grundton, regelmässig heller oder dunkler. */
export function weave<T>(shades: T[], col: number, row: number): T {
  const step = (col * 7 + row * 13) % 11;
  const index = step === 0 ? 2 : step === 6 ? 1 : 0;
  return shades[index % shades.length]!;
}

/** Wände und Dächer tragen das Muster. Fenster und Türen sind ruhige Flächen in einem Ton. */
export function tileFill(colors: Record<TileKind, string[]>, tile: { col: number; row: number; kind: TileKind }): string {
  return tile.kind === "window" || tile.kind === "door" ? colors[tile.kind][0]! : weave(colors[tile.kind], tile.col, tile.row);
}

interface Tile {
  col: number;
  row: number;
  kind: TileKind;
  /** Breite und Höhe des Steins, inklusive geschlossener Fuge bei Fenster und Tür. */
  w: number;
  h: number;
}

/** Baut die Fassade aus Steinchen, von unten nach oben sortiert: In dieser Reihenfolge füllt sich das Haus. */
export function buildTiles(floors: number, unitsPerFloor: number) {
  const cols = unitsPerFloor * (WINDOW_SIZE + WINDOW_GAP) + WINDOW_GAP;
  const wallRows = floors * FLOOR_ROWS + WINDOW_GAP;
  const rows = ROOF_ROWS + wallRows;
  const doorCol = Math.floor((cols - WINDOW_SIZE) / 2);
  const tiles: Tile[] = [];
  const kinds = new Map<string, TileKind>();
  const add = (col: number, row: number, kind: TileKind) => {
    kinds.set(`${col}-${row}`, kind);
    tiles.push({ col, row, kind, w: TILE - GROUT, h: TILE - GROUT });
  };

  for (let row = rows - 1; row >= 0; row--) {
    if (row < ROOF_ROWS) {
      const inset = (ROOF_ROWS - 1 - row) * ROOF_SLOPE + 1;
      for (let col = inset; col < cols - inset; col++) add(col, row, "roof");
      continue;
    }
    const wallRow = row - ROOF_ROWS;
    const isWindowRow = (wallRow - WINDOW_GAP) % FLOOR_ROWS < WINDOW_SIZE && wallRow >= WINDOW_GAP;
    const fromBottom = rows - 1 - row;
    for (let col = 0; col < cols; col++) {
      let kind: TileKind = "wall";
      const isWindowCol = (col - WINDOW_GAP) % (WINDOW_SIZE + WINDOW_GAP) < WINDOW_SIZE && col >= WINDOW_GAP;
      if (isWindowRow && isWindowCol) kind = "window";
      if (fromBottom < WINDOW_SIZE + 1 && col >= doorCol && col < doorCol + WINDOW_SIZE) kind = "door";
      add(col, row, kind);
    }
  }
  for (const tile of tiles) {
    if (tile.kind !== "window" && tile.kind !== "door") continue;
    if (kinds.get(`${tile.col + 1}-${tile.row}`) === tile.kind) tile.w = TILE;
    if (kinds.get(`${tile.col}-${tile.row + 1}`) === tile.kind) tile.h = TILE;
  }
  return { tiles, cols, rows };
}

/** Wie viele Steinchen bei diesem Stand farbig sind. Jedes Steinchen steht für bezahlte Anteile. */
export function filledTiles(floors: number, unitsPerFloor: number, shares: number, sharesOffered: number): number {
  const total = buildTiles(floors, unitsPerFloor).tiles.length;
  return shares > 0 ? Math.max(1, Math.round((shares / sharesOffered) * total)) : 0;
}

/** Anteile, für die ein Steinchen steht. */
export function sharesPerTile(floors: number, unitsPerFloor: number, sharesOffered: number): number {
  return Math.max(1, Math.round(sharesOffered / buildTiles(floors, unitsPerFloor).tiles.length));
}

/** Zeitplan des Falls in Millisekunden: Wenige Steinchen fallen einzeln und schwer, viele als Schauer. */
export function fallPlan(count: number) {
  const duration = count <= 8 ? 1000 : 640;
  const spread = count <= 8 ? Math.max(0, count - 1) * 260 : Math.min(1800, count * 14);
  return { duration, spread, landing: spread + duration * 0.68, total: spread + duration };
}

/** So lange baut sich ein Haus Reihe für Reihe auf. */
export const BUILD_MS = 1500;

/** Fasst Steine gleicher Farbe zu einem einzigen Pfad zusammen: Das Haus bleibt dadurch leicht, auch wenn es viele Steine hat. */
function FillPaths({ groups }: { groups: Map<string, string[]> }) {
  return (
    <>
      {[...groups].map(([fill, parts]) => <path key={fill} fill={fill} d={parts.join("")} />)}
    </>
  );
}

const rectPath = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;

export function Mosaic({
  seed,
  floors,
  unitsPerFloor,
  palette,
  sharesSold,
  sharesMinimum,
  sharesOffered,
  ownShares = 0,
  fall = false,
  fallFromShares,
  fallDelay = 0,
  className,
  label,
}: {
  seed: string;
  floors: number;
  unitsPerFloor: number;
  palette: string;
  sharesSold: number;
  sharesMinimum: number;
  sharesOffered: number;
  ownShares?: number;
  /** Lässt die bezahlten Steinchen von oben auf den Stapel fallen. Unbezahlte Felder bleiben leer. */
  fall?: boolean;
  /** Stand vor einer neuen Zahlung: Nur die Steinchen darüber fallen. */
  fallFromShares?: number;
  fallDelay?: number;
  className?: string;
  label: string;
}) {
  const { tiles, cols, rows } = buildTiles(floors, unitsPerFloor);
  const colors = PALETTES[palette] ?? PALETTES.verdigris!;
  const random = rng(seed);
  const total = tiles.length;
  const filled = sharesSold > 0 ? Math.max(1, Math.round((sharesSold / sharesOffered) * total)) : 0;
  const isPayment = fallFromShares !== undefined;
  // Ein Haus baut sich Reihe für Reihe auf. Nur nach einer Zahlung fallen einzelne, neue Steinchen.
  const building = fall && !isPayment;
  const fallStart = !isPayment
    ? filled
    : Math.max(0, Math.min(filled - 1, fallFromShares > 0 ? Math.max(1, Math.round((fallFromShares / sharesOffered) * total)) : 0));
  const fallCount = fall && isPayment ? filled - fallStart : 0;
  const plan = fallPlan(fallCount);
  const ownBase = ownShares > 0 ? Math.min(filled, Math.max(1, Math.round((ownShares / sharesOffered) * total))) : 0;
  const own = isPayment ? Math.max(ownBase, fallCount) : ownBase;
  const minimumTile = tiles[Math.min(total - 1, Math.ceil((sharesMinimum / sharesOffered) * total) - 1)]!;
  const showMinimum = sharesMinimum < sharesOffered;

  const style = { "--cols": cols } as CSSProperties;

  const empty = new Map<string, string[]>();
  const paid = new Map<string, string[]>();
  const add = (groups: Map<string, string[]>, fill: string, part: string) => {
    const list = groups.get(fill);
    if (list) list.push(part);
    else groups.set(fill, [part]);
  };
  const ownRects: Tile[] = [];
  const falling: { tile: Tile; fill: string; index: number; spin: number; jitter: number }[] = [];
  tiles.forEach((tile, index) => {
    const isFilled = index < filled;
    const isOwn = isFilled && index >= filled - own;
    const fill = tileFill(colors, tile);
    const spin = random();
    const jitter = random();
    const part = rectPath(tile.col * TILE, tile.row * TILE, tile.w, tile.h);
    const falls = fall && isPayment && isFilled && index >= fallStart;
    // Unter allem, was sich aufbaut oder fällt, liegt das leere Feld.
    if (!isFilled || building || falls) add(empty, ghost(palette, tile.kind), part);
    if (falls) falling.push({ tile, fill: isOwn ? OWN : fill, index, spin, jitter });
    else if (isOwn) ownRects.push(tile);
    else if (isFilled) add(paid, fill, part);
  });
  const ownMarks = ownRects.map((tile) => (
    <rect key={`${tile.col}-${tile.row}`} x={tile.col * TILE} y={tile.row * TILE} width={tile.w} height={tile.h} fill={OWN} stroke="#16202B" strokeWidth="1.2" />
  ));
  const courses = new Set(tiles.slice(0, filled).map((tile) => tile.row)).size;

  return (
    <svg
      viewBox={`-2 -2 ${cols * TILE + 4} ${rows * TILE + 4}`}
      role="img"
      aria-label={label}
      className={["mosaic", className ?? ""].join(" ").trim()}
      style={style}
    >
      <FillPaths groups={empty} />
      {building ? (
        <g className="tile-courses" style={{ "--courses": Math.max(courses, 1), animationDelay: `${fallDelay}ms` } as CSSProperties}>
          <FillPaths groups={paid} />
          {ownMarks}
        </g>
      ) : (
        <>
          <FillPaths groups={paid} />
          {ownMarks}
        </>
      )}
      {falling.map(({ tile, fill, index, spin, jitter }) => {
        const order = fallCount > 1 ? (index - fallStart) / (fallCount - 1) : 0;
        const fallStyle = {
          "--fall-from": `${-(tile.row * TILE + 170)}px`,
          "--fall-spin": `${Math.round((spin - 0.5) * 70)}deg`,
          "--fall-scale": 3.2,
          "--fall-duration": `${plan.duration}ms`,
          animationDelay: `${Math.round(fallDelay + order * plan.spread + (fallCount > 8 ? jitter * 90 : 0))}ms`,
        } as CSSProperties;
        return (
          <Fragment key={`${tile.col}-${tile.row}`}>
            <rect x={tile.col * TILE} y={tile.row * TILE} width={tile.w} height={tile.h} fill={fill} stroke={fill === OWN ? "#16202B" : undefined} strokeWidth={fill === OWN ? 1.2 : undefined} className="tile-fall" style={fallStyle} />
            {fallCount <= 8 ? (
              <rect x={tile.col * TILE} y={tile.row * TILE} width={tile.w} height={tile.h} fill="none" stroke={OWN} strokeWidth="1.5" className="tile-ring" style={{ animationDelay: `${Math.round(fallDelay + order * plan.spread + plan.duration * 0.68)}ms` }} />
            ) : null}
          </Fragment>
        );
      })}
      {showMinimum ? (
        <line
          x1={-2}
          x2={cols * TILE + 2}
          y1={minimumTile.row * TILE - 0.5}
          y2={minimumTile.row * TILE - 0.5}
          stroke="#16202B"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
      ) : null}
    </svg>
  );
}
