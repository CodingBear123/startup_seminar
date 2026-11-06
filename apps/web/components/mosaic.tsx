import type { CSSProperties } from "react";

type TileKind = "wall" | "window" | "roof" | "door";

const PALETTES: Record<string, Record<TileKind, string[]>> = {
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

const EMPTY: Record<TileKind, string> = { wall: "#D5D9D1", window: "#BFC5BD", roof: "#AEB5AE", door: "#AEB5AE" };
const OWN = "#FFD21F";

const TILE = 10;
const WINDOW_SIZE = 3;
const WINDOW_GAP = 2;
const FLOOR_ROWS = WINDOW_SIZE + WINDOW_GAP;
const ROOF_ROWS = 4;
const ROOF_SLOPE = 2;

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2147483647);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}

interface Tile {
  col: number;
  row: number;
  kind: TileKind;
}

/** Baut die Fassade aus Steinchen, von unten nach oben sortiert: In dieser Reihenfolge füllt sich das Haus. */
function buildTiles(floors: number, unitsPerFloor: number) {
  const cols = unitsPerFloor * (WINDOW_SIZE + WINDOW_GAP) + WINDOW_GAP;
  const wallRows = floors * FLOOR_ROWS + WINDOW_GAP;
  const rows = ROOF_ROWS + wallRows;
  const doorCol = Math.floor((cols - WINDOW_SIZE) / 2);
  const tiles: Tile[] = [];

  for (let row = rows - 1; row >= 0; row--) {
    if (row < ROOF_ROWS) {
      const inset = (ROOF_ROWS - 1 - row) * ROOF_SLOPE + 1;
      for (let col = inset; col < cols - inset; col++) tiles.push({ col, row, kind: "roof" });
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
      tiles.push({ col, row, kind });
    }
  }
  return { tiles, cols, rows };
}

export function Mosaic({
  seed,
  floors,
  unitsPerFloor,
  palette,
  sharesSold,
  sharesMinimum,
  sharesOffered,
  ownShares = 0,
  animate = false,
  highlightOwn = false,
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
  animate?: boolean;
  highlightOwn?: boolean;
  className?: string;
  label: string;
}) {
  const { tiles, cols, rows } = buildTiles(floors, unitsPerFloor);
  const colors = PALETTES[palette] ?? PALETTES.verdigris!;
  const random = rng(seed);
  const total = tiles.length;
  const filled = sharesSold > 0 ? Math.max(1, Math.round((sharesSold / sharesOffered) * total)) : 0;
  const own = ownShares > 0 ? Math.min(filled, Math.max(1, Math.round((ownShares / sharesOffered) * total))) : 0;
  const minimumTile = tiles[Math.min(total - 1, Math.ceil((sharesMinimum / sharesOffered) * total) - 1)]!;
  const showMinimum = sharesMinimum < sharesOffered;

  const style = { "--cols": cols } as CSSProperties;

  return (
    <svg
      viewBox={`-2 -2 ${cols * TILE + 4} ${rows * TILE + 4}`}
      role="img"
      aria-label={label}
      className={["mosaic", animate ? "mosaic-animate" : "", className ?? ""].join(" ")}
      style={style}
    >
      {tiles.map((tile, index) => {
        const isFilled = index < filled;
        const isOwn = isFilled && index >= filled - own;
        const shades = colors[tile.kind];
        const shade = shades[Math.floor(random() * shades.length)]!;
        const jitterX = (random() - 0.5) * 0.9;
        const jitterY = (random() - 0.5) * 0.9;
        const size = TILE - 1 + (random() - 0.5) * 0.5;
        const fill = isOwn ? OWN : isFilled ? shade : EMPTY[tile.kind];
        return (
          <rect
            key={`${tile.col}-${tile.row}`}
            x={(tile.col * TILE + jitterX).toFixed(2)}
            y={(tile.row * TILE + jitterY).toFixed(2)}
            width={size.toFixed(2)}
            height={size.toFixed(2)}
            rx="1"
            fill={fill}
            stroke={isOwn ? "#16202B" : undefined}
            strokeWidth={isOwn ? 1.2 : undefined}
            className={isOwn && highlightOwn ? "tile-own-new" : undefined}
            style={animate ? { animationDelay: `${Math.round(index * (1100 / total))}ms` } : undefined}
          />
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
