import { Fragment, type CSSProperties } from "react";
import { buildFacade, ghost, mortar, pieceFill, rng, type Piece } from "@/lib/facade";

const OWN = "#FFD21F";
/** Jede Fassadenhöhe von so vielen Einheiten zählt beim Aufbau als eine Reihe. */
const COURSE = 10;

/** Wie viele Stücke bei diesem Stand farbig sind. Jedes Stück steht für bezahlte Anteile. */
export function filledTiles(floors: number, unitsPerFloor: number, palette: string, shares: number, sharesOffered: number): number {
  const total = buildFacade(floors, unitsPerFloor, palette).pieces.length;
  return shares > 0 ? Math.max(1, Math.round((shares / sharesOffered) * total)) : 0;
}

/** Anteile, für die ein Stück steht. */
export function sharesPerTile(floors: number, unitsPerFloor: number, palette: string, sharesOffered: number): number {
  return Math.max(1, Math.round(sharesOffered / buildFacade(floors, unitsPerFloor, palette).pieces.length));
}

/** Zeitplan des Falls in Millisekunden: Wenige Steinchen fallen einzeln und schwer, viele als Schauer. */
export function fallPlan(count: number) {
  const duration = count <= 8 ? 1000 : 640;
  const spread = count <= 8 ? Math.max(0, count - 1) * 260 : Math.min(1800, count * 14);
  return { duration, spread, landing: spread + duration * 0.68, total: spread + duration };
}

/** So lange baut sich ein Haus Reihe für Reihe auf. */
export const BUILD_MS = 1500;

/** Fasst Stücke gleicher Farbe zu einem einzigen Pfad zusammen: Das Haus bleibt dadurch leicht, auch wenn es viele Steine hat. */
function FillPaths({ groups }: { groups: Map<string, string[]> }) {
  return (
    <>
      {[...groups].map(([fill, parts]) => <path key={fill} fill={fill} d={parts.join("")} />)}
    </>
  );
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
  const { pieces, width, height, outline } = buildFacade(floors, unitsPerFloor, palette);
  const random = rng(seed);
  const total = pieces.length;
  const filled = sharesSold > 0 ? Math.max(1, Math.round((sharesSold / sharesOffered) * total)) : 0;
  const isPayment = fallFromShares !== undefined;
  // Ein Haus baut sich Reihe für Reihe auf. Nur nach einer Zahlung fallen einzelne, neue Stücke.
  const building = fall && !isPayment;
  const fallStart = !isPayment
    ? filled
    : Math.max(0, Math.min(filled - 1, fallFromShares > 0 ? Math.max(1, Math.round((fallFromShares / sharesOffered) * total)) : 0));
  const fallCount = fall && isPayment ? filled - fallStart : 0;
  const plan = fallPlan(fallCount);
  const ownBase = ownShares > 0 ? Math.min(filled, Math.max(1, Math.round((ownShares / sharesOffered) * total))) : 0;
  const own = isPayment ? Math.max(ownBase, fallCount) : ownBase;
  const minimumPiece = pieces[Math.min(total - 1, Math.ceil((sharesMinimum / sharesOffered) * total) - 1)]!;
  const showMinimum = sharesMinimum < sharesOffered;

  const style = { "--cols": width / COURSE } as CSSProperties;

  const empty = new Map<string, string[]>();
  const paid = new Map<string, string[]>();
  const add = (groups: Map<string, string[]>, fill: string, part: string) => {
    const list = groups.get(fill);
    if (list) list.push(part);
    else groups.set(fill, [part]);
  };
  const ownPieces: Piece[] = [];
  const falling: { piece: Piece; fill: string; index: number; spin: number; jitter: number }[] = [];
  pieces.forEach((piece, index) => {
    const isFilled = index < filled;
    const isOwn = isFilled && index >= filled - own;
    const fill = pieceFill(palette, piece);
    const spin = random();
    const jitter = random();
    const falls = fall && isPayment && isFilled && index >= fallStart;
    // Unter allem, was sich aufbaut oder fällt, liegt das leere Feld.
    if (!isFilled || building || falls) add(empty, ghost(palette, piece.kind), piece.d);
    if (falls) falling.push({ piece, fill: isOwn ? OWN : fill, index, spin, jitter });
    else if (isOwn) ownPieces.push(piece);
    else if (isFilled) add(paid, fill, piece.d);
  });
  const ownMarks = ownPieces.map((piece) => (
    <path key={piece.d} d={piece.d} fill={OWN} stroke="#16202B" strokeWidth="1.2" />
  ));
  const filledTop = pieces.slice(0, filled).reduce((top, piece) => Math.min(top, piece.y), height);
  const courses = Math.max(Math.round((height - filledTop) / COURSE), 1);

  return (
    <svg
      viewBox={`-2 -2 ${width + 4} ${height + 4}`}
      role="img"
      aria-label={label}
      className={["mosaic", className ?? ""].join(" ").trim()}
      style={style}
    >
      <path fill={mortar(palette)} d={outline} />
      <FillPaths groups={empty} />
      {building ? (
        <g className="tile-courses" style={{ "--courses": courses, animationDelay: `${fallDelay}ms` } as CSSProperties}>
          <FillPaths groups={paid} />
          {ownMarks}
        </g>
      ) : (
        <>
          <FillPaths groups={paid} />
          {ownMarks}
        </>
      )}
      {falling.map(({ piece, fill, index, spin, jitter }) => {
        const order = fallCount > 1 ? (index - fallStart) / (fallCount - 1) : 0;
        const fallStyle = {
          "--fall-from": `${-(piece.y + 170)}px`,
          "--fall-spin": `${Math.round((spin - 0.5) * 70)}deg`,
          "--fall-scale": 3.2,
          "--fall-duration": `${plan.duration}ms`,
          animationDelay: `${Math.round(fallDelay + order * plan.spread + (fallCount > 8 ? jitter * 90 : 0))}ms`,
        } as CSSProperties;
        return (
          <Fragment key={piece.d}>
            <path d={piece.d} fill={fill} stroke={fill === OWN ? "#16202B" : undefined} strokeWidth={fill === OWN ? 1.2 : undefined} className="tile-fall" style={fallStyle} />
            {fallCount <= 8 ? (
              <path d={piece.d} fill="none" stroke={OWN} strokeWidth="1.5" className="tile-ring" style={{ animationDelay: `${Math.round(fallDelay + order * plan.spread + plan.duration * 0.68)}ms` }} />
            ) : null}
          </Fragment>
        );
      })}
      {showMinimum ? (
        <line
          x1={-2}
          x2={width + 2}
          y1={minimumPiece.y + minimumPiece.h}
          y2={minimumPiece.y + minimumPiece.h}
          stroke="#16202B"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
      ) : null}
    </svg>
  );
}
