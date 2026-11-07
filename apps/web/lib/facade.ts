/**
 * Die Häuser als Mosaik aus Formen: Platten und Backstein, Fensterbänder, Balkone und Sonnenstoren.
 * Jedes Stück ist ein SVG-Pfad, der in SVG und auf einer Zeichenfläche gleich aussieht.
 */

export type PieceKind = "wall" | "window" | "roof" | "door" | "trim";

export interface Piece {
  kind: PieceKind;
  /** Pfad in Hauseinheiten. */
  d: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: number;
  /** Eigene Farbe statt der Fassadenfarbe, etwa bei den Kapitelfenstern. */
  fill?: string;
}

export interface Facade {
  /** Von unten nach oben sortiert: In dieser Reihenfolge füllt sich das Haus. */
  pieces: Piece[];
  width: number;
  height: number;
  /** Der Umriss des ganzen Hauses. Er liegt unter den Stücken und zeigt sich als Mörtel. */
  outline: string;
  /** Eigener Mörtel, sonst gilt der helle der Palette. */
  mortar?: string;
  /** Licht und Schatten: Sie liegen in dieser Reihenfolge über dem fertigen Haus. */
  overlay?: { fill: string; d: string }[];
  /** Die Fläche der Wohnungen hinter der Fassade. */
  interior?: Box;
  /** Tiefe in den Kapitelfenstern. Sie verschwindet, sobald die Kamera ins Fenster fährt. */
  glass?: { fill: string; d: string }[];
}

export const PALETTES: Record<string, Record<PieceKind, string[]>> = {
  verdigris: {
    wall: ["#3F8577", "#357668", "#4C9283"],
    window: ["#DCE9E6", "#BFD5D6", "#F5EBC8"],
    roof: ["#22343D", "#2B3F49", "#1B2A32"],
    door: ["#B23A3A", "#9E3030"],
    trim: ["#EFE9D2", "#22343D"],
  },
  brick: {
    wall: ["#94403A", "#853531", "#A14D45"],
    window: ["#D8E2E2", "#C4D3D6", "#F5EBC8"],
    roof: ["#2F3A42", "#3A464F", "#262F36"],
    door: ["#1E4E79", "#194368"],
    trim: ["#E8DEC5", "#2F3A42"],
  },
  slate: {
    wall: ["#55779B", "#4A6B8E", "#6285A8"],
    window: ["#22384E", "#2C4660", "#F2E6BE"],
    roof: ["#1F2C3A", "#293848", "#18232E"],
    door: ["#C98A1B", "#B87D15"],
    trim: ["#E6E4D6", "#1F2C3A"],
  },
  sand: {
    wall: ["#E4DACB", "#D8CCBA", "#ECE4D7"],
    window: ["#24384A", "#2E4659", "#F2E2A8"],
    roof: ["#4E5A63", "#59666F", "#434E56"],
    door: ["#3F8577", "#357668"],
    trim: ["#FBF7EF", "#4E5A63"],
  },
  ochre: {
    wall: ["#C99F4A", "#BB913D", "#D5AD5C"],
    window: ["#1D3550", "#274363", "#F0D98C"],
    roof: ["#6F3A2C", "#7E4535", "#60301F"],
    door: ["#1D3550", "#274363"],
    trim: ["#F3E9CF", "#6F3A2C"],
  },
};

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

const paletteOf = (palette: string) => PALETTES[palette] ?? PALETTES.verdigris!;

export function pieceFill(palette: string, piece: Piece): string {
  if (piece.fill) return piece.fill;
  const shades = paletteOf(palette)[piece.kind];
  return shades[piece.tone % shades.length]!;
}

const mixToPale = (hex: string, amount: number) => {
  const mix = (from: number, to: number) => Math.round(from + (to - from) * amount).toString(16).padStart(2, "0");
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${mix(channel(1), 0xdf)}${mix(channel(3), 0xe3)}${mix(channel(5), 0xdc)}`;
};

/** Noch nicht bezahlt: das Stück als blasser Schatten seiner Farbe. */
export function ghost(palette: string, kind: PieceKind): string {
  return mixToPale(paletteOf(palette)[kind][0]!, 0.62);
}

/** Der Mörtel zwischen den Stücken. */
export function mortar(palette: string): string {
  return mixToPale(paletteOf(palette).wall[0]!, 0.88);
}

const GROUT = 1.2;
const n = (value: number) => String(Math.round(value * 100) / 100);

type Out = Piece[];
interface Box { x: number; y: number; w: number; h: number }
type Point = [number, number];

function addRect(out: Out, kind: PieceKind, tone: number, x: number, y: number, w: number, h: number, fill?: string) {
  out.push({ kind, tone, x, y, w, h, fill, d: `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z` });
}

/** Ein Stein mit Fuge: Die Lücke zum Nachbarn zeigt den Mörtel. */
function addStone(out: Out, kind: PieceKind, tone: number, x: number, y: number, w: number, h: number, gap = GROUT, fill?: string) {
  addRect(out, kind, tone, x + gap / 2, y + gap / 2, w - gap, h - gap, fill);
}

function addPolygon(out: Out, kind: PieceKind, tone: number, points: Point[], fill?: string) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  out.push({
    kind,
    tone,
    x,
    y,
    w: Math.max(...xs) - x,
    h: Math.max(...ys) - y,
    fill,
    d: `M${points.map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}z`,
  });
}

function addDisc(out: Out, kind: PieceKind, cx: number, cy: number, r: number, fill?: string) {
  out.push({ kind, tone: 0, x: cx - r, y: cy - r, w: r * 2, h: r * 2, fill, d: `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 1 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-r * 2)} 0z` });
}

/** Mauerwerk oder Platten, ausgespart um Fenster und Türen. Endet eine Öffnung mitten in einer Reihe, füllen flachere Steine den Rest. */
function addCourses(out: Out, x0: number, x1: number, top: number, bottom: number, stone: number, course: number, openings: Box[], gap = GROUT, bond = true) {
  let row = 0;
  for (let y = top; y < bottom - 0.01; y += course) {
    const rowEnd = Math.min(y + course, bottom);
    const edges = [y];
    for (const box of openings) {
      for (const edge of [box.y, box.y + box.h]) {
        if (edge > y + 0.5 && edge < rowEnd - 0.5) edges.push(edge);
      }
    }
    edges.sort((a, b) => a - b);
    edges.push(rowEnd);
    const shift = bond && row % 2 === 1 ? stone / 2 : 0;
    let index = 0;
    for (let band = 0; band < edges.length - 1; band++) {
      const bandTop = edges[band]!;
      const bandEnd = edges[band + 1]!;
      if (bandEnd - bandTop < 0.5) continue;
      const blocked = openings.filter((box) => box.y < bandEnd - 0.01 && box.y + box.h > bandTop + 0.01).sort((a, b) => a.x - b.x);
      const spans: [number, number][] = [];
      let from = x0;
      for (const box of blocked) {
        if (box.x > from) spans.push([from, box.x]);
        from = Math.max(from, box.x + box.w);
      }
      if (from < x1) spans.push([from, x1]);
      for (const [start, end] of spans) {
        if (end - start < gap + 0.5) continue;
        const cuts = [start];
        for (let at = x0 - stone + shift; at < end; at += stone) {
          if (at > start + stone * 0.3 && at < end - stone * 0.3) cuts.push(at);
        }
        cuts.push(end);
        for (let i = 0; i < cuts.length - 1; i++) {
          addStone(out, "wall", index % 3 === 0 && row % 2 === 1 ? 2 : (index * 7 + row * 5) % 9 === 0 ? 1 : 0, cuts[i]!, bandTop, cuts[i + 1]! - cuts[i]!, bandEnd - bandTop, gap);
          index += 1;
        }
      }
    }
    row += 1;
  }
}

const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

function finish(pieces: Piece[], width: number, height: number, outline: string): Facade {
  // Von unten nach oben, innerhalb einer Höhe von links nach rechts.
  pieces.sort((a, b) => Math.round((b.y + b.h) / 4) - Math.round((a.y + a.h) / 4) || a.x - b.x);
  return { pieces, width, height, outline };
}

/** Scheiben in einem festen Wechsel: Glas und ab und zu ein Fenster mit Licht. */
function addPanes(out: Out, x: number, y: number, w: number, h: number, cols: number, rows: number, seed: number) {
  const gap = 1.4;
  const paneW = (w - gap * (cols - 1)) / cols;
  const paneH = (h - gap * (rows - 1)) / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const step = (seed * 3 + col * 5 + row * 7) % 7;
      addRect(out, "window", step === 0 ? 2 : step < 3 ? 1 : 0, x + col * (paneW + gap), y + row * (paneH + gap), paneW, paneH);
    }
  }
}

/** Geländer aus Stäben. Dazwischen zeigt sich der dunkle Grund. */
function addRailing(out: Out, x: number, y: number, w: number, h: number, pitch: number) {
  addRect(out, "roof", 0, x, y, w, 1.2);
  for (let bx = x + 0.6; bx < x + w - 0.6; bx += pitch) addRect(out, "roof", 1, bx, y + 1.6, 0.9, h - 1.6);
}

/** Eine gestreifte Sonnenstore. */
function addAwning(out: Out, x: number, y: number, w: number, h: number, stripes: number, first: (index: number) => { kind: PieceKind; fill?: string }) {
  const flare = 3;
  const topW = w / stripes;
  const lowW = (w + flare * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const { kind, fill } = first(i);
    addPolygon(out, kind, 0, [[x + i * topW + 0.2, y], [x + (i + 1) * topW - 0.2, y], [x - flare + (i + 1) * lowW - 0.2, y + h], [x - flare + i * lowW + 0.2, y + h]], fill);
  }
}

/** Solarpanels auf dem Flachdach, leicht schräg. */
function addSolar(out: Out, x: number, bottom: number, w: number, h: number) {
  const lean = 3;
  const cells = 3;
  for (let i = 0; i < cells; i++) {
    const cw = w / cells;
    const left = x + i * cw + 0.25;
    const right = x + (i + 1) * cw - 0.25;
    addPolygon(out, "roof", i % 2, [[left, bottom], [right, bottom], [right + lean, bottom - h], [left + lean, bottom - h]]);
  }
}

type Bay = "balcony" | "lintel" | "ribbon" | "loggia";

interface Style {
  bay: Bay;
  stone: number;
  course: number;
  bond: boolean;
  roof: "solar" | "garden" | "lift";
}

const STYLES: Record<string, Style> = {
  verdigris: { bay: "balcony", stone: 20, course: 10, bond: false, roof: "solar" },
  brick: { bay: "lintel", stone: 14, course: 7, bond: true, roof: "garden" },
  slate: { bay: "ribbon", stone: 18, course: 18, bond: false, roof: "solar" },
  ochre: { bay: "loggia", stone: 7, course: 30, bond: false, roof: "lift" },
  sand: { bay: "balcony", stone: 24, course: 12, bond: false, roof: "solar" },
};

const FLOOR = 60;
const BAY = 50;
const WINDOW_W = 34;
const MARGIN = 13;
const PARAPET = 4;
const ROOF_ZONE = 14;
const PLINTH = 7;
const GREEN = ["#4F8A5B", "#3E7549"];

const cache = new Map<string, Facade>();

/** Baut die Fassade eines Hauses. Jede Farbe hat ihre eigene moderne Bauart: Balkone, Backstein, Fensterbänder oder Holzschalung. */
export function buildFacade(floors: number, units: number, palette: string): Facade {
  const key = `${floors}-${units}-${palette}`;
  const known = cache.get(key);
  if (known) return known;
  const style = STYLES[palette] ?? STYLES.verdigris!;
  const even = units % 2 === 0;
  const wallW = (units - 1) * BAY + (even ? 10 : 0) + WINDOW_W + MARGIN * 2;
  const overhang = 2;
  const width = wallW + overhang * 2;
  const x0 = overhang;
  const x1 = width - overhang;
  const middle = width / 2;
  const wallTop = ROOF_ZONE + PARAPET;
  const wallBottom = wallTop + floors * FLOOR + 4;
  const height = wallBottom + PLINTH;
  const pieces: Piece[] = [];
  let outline = "";

  // Auf dem Flachdach stehen Solarpanels, ein Dachgarten oder der Liftaufbau.
  if (style.roof === "solar") {
    const count = Math.max(Math.floor((width - 16) / 26), 1);
    for (let i = 0; i < count; i++) {
      const px = 8 + i * 26;
      addSolar(pieces, px, ROOF_ZONE - 1, 22, 9);
      outline += box(px, ROOF_ZONE - 1 - 9, 25, 9);
    }
  } else if (style.roof === "garden") {
    const count = Math.max(Math.floor((width - 10) / 16), 2);
    for (let i = 0; i < count; i++) {
      const cx = 12 + i * 16;
      const r = i % 2 === 0 ? 5.5 : 4;
      addDisc(pieces, "trim", cx, ROOF_ZONE - r - 0.4, r, GREEN[i % 2]);
    }
  } else {
    const liftW = 34;
    addStone(pieces, "wall", 1, width - liftW - 12, 2, liftW, ROOF_ZONE - 2, GROUT);
    addRect(pieces, "trim", 1, width - liftW - 13.5, 0.5, liftW + 3, 1.6);
    outline += box(width - liftW - 12, 2, liftW, ROOF_ZONE - 2);
  }

  // Die Attika schliesst das Haus oben ab.
  const parts = Math.max(Math.round(width / 26), 3);
  for (let i = 0; i < parts; i++) addStone(pieces, "trim", 0, (i * width) / parts, ROOF_ZONE, width / parts, PARAPET);
  outline += box(0, ROOF_ZONE, width, PARAPET);
  outline += box(x0, wallTop, wallW, height - wallTop);

  const bays = Array.from({ length: units }, (_, index) => {
    const offset = (index - (units - 1) / 2) * BAY;
    const push = even ? Math.sign(offset) * 5 : 0;
    return middle + offset + push - WINDOW_W / 2;
  });
  const openings: Box[] = [];
  const doorW = even ? 22 : WINDOW_W - 4;
  const doorX = middle - doorW / 2;
  const doorTop = wallBottom - 42;

  for (let floor = 0; floor < floors; floor++) {
    const y = wallTop + 2 + floor * FLOOR;
    const isGround = floor === floors - 1;
    if (style.bay === "ribbon") {
      // Ein durchgehendes Fensterband, unten ein Betonband.
      const spans: [number, number][] = isGround ? [[x0 + 5, doorX - 5], [doorX + doorW + 5, x1 - 5]] : [[x0 + 5, x1 - 5]];
      for (const [from, to] of spans) {
        if (to - from < 8) continue;
        const cols = Math.max(Math.round((to - from) / 15), 1);
        addPanes(pieces, from, y + 8, to - from, 34, cols, 1, floor + Math.round(from));
        openings.push({ x: from - 0.8, y: y + 7.2, w: to - from + 1.6, h: 35.6 });
      }
      if (!isGround) {
        const bands = Math.max(Math.round(wallW / 24), 2);
        for (let i = 0; i < bands; i++) addStone(pieces, "trim", 0, x0 + (i * wallW) / bands, y + 49, wallW / bands, 4);
        openings.push({ x: x0, y: y + 49, w: wallW, h: 4 });
      }
      continue;
    }
    bays.forEach((x, column) => {
      if (isGround && !even && Math.abs(x + WINDOW_W / 2 - middle) < 1) return;
      const seed = floor * 4 + column;
      if (style.bay === "balcony") {
        addAwning(pieces, x + 1, y + 1, WINDOW_W - 2, 6, 5, (i) => (i % 2 === 0 ? { kind: "door" } : { kind: "trim" }));
        addPanes(pieces, x, y + 8, WINDOW_W, 33, 2, 1, seed);
        addRailing(pieces, x - 3, y + 42, WINDOW_W + 6, 10, 4);
        addRect(pieces, "trim", 0, x - 4, y + 52.6, WINDOW_W + 8, 2.6);
        openings.push({ x: x - 5, y: y + 0.4, w: WINDOW_W + 10, h: 55.4 });
      } else if (style.bay === "lintel") {
        addRect(pieces, "roof", 0, x - 1.5, y + 6, WINDOW_W + 3, 2.2);
        addPanes(pieces, x, y + 8.8, WINDOW_W, 38, 3, 2, seed);
        addRect(pieces, "trim", 0, x - 1.5, y + 47.4, WINDOW_W + 3, 2.2);
        openings.push({ x: x - 2.2, y: y + 5.4, w: WINDOW_W + 4.4, h: 45 });
      } else {
        addRect(pieces, "roof", 0, x - 3.4, y + 5, WINDOW_W + 6.8, 2.2);
        addRect(pieces, "roof", 2, x - 3.4, y + 7.8, 2.4, 42);
        addRect(pieces, "roof", 2, x + WINDOW_W + 1, y + 7.8, 2.4, 42);
        addPanes(pieces, x, y + 7.8, WINDOW_W, 33, 2, 1, seed);
        addRailing(pieces, x - 0.4, y + 41.4, WINDOW_W + 0.8, 8, 3.4);
        addRect(pieces, "trim", 0, x - 4.4, y + 50, WINDOW_W + 8.8, 2.6);
        openings.push({ x: x - 5, y: y + 4.4, w: WINDOW_W + 10, h: 49 });
      }
    });
  }

  // Der Eingang mit Oberlicht und Vordach.
  addRect(pieces, "trim", 1, doorX - 5, doorTop - 3.2, doorW + 10, 2.4);
  addPanes(pieces, doorX, doorTop, doorW, 6, 2, 1, 2);
  const leaf = (doorW - 1.2) / 2;
  addRect(pieces, "door", 0, doorX, doorTop + 7, leaf, wallBottom - doorTop - 7);
  addRect(pieces, "door", 1, doorX + leaf + 1.2, doorTop + 7, leaf, wallBottom - doorTop - 7);
  openings.push({ x: doorX - 5.6, y: doorTop - 3.8, w: doorW + 11.2, h: 3 }, { x: doorX - 0.8, y: doorTop - 0.8, w: doorW + 1.6, h: wallBottom - doorTop + 0.8 });

  addCourses(pieces, x0, x1, wallTop, wallBottom, style.stone, style.course, openings, GROUT, style.bond);

  // Der Sockel trägt das Haus.
  const plinthParts = Math.max(Math.round(wallW / 32), 2);
  for (let i = 0; i < plinthParts; i++) addStone(pieces, "trim", 1, x0 + (i * wallW) / plinthParts, wallBottom, wallW / plinthParts, PLINTH);

  const facade: Facade = { ...finish(pieces, width, height, outline), interior: { x: x0, y: wallTop, w: wallW, h: wallBottom - wallTop } };
  cache.set(key, facade);
  return facade;
}

export interface HeroOpening extends Box {
  id: string;
  fill: string;
}

// Das Menü-Haus hat eigene Farbreihen von dunkel nach hell: Das Licht fällt von oben links.
const HERO_TILE = ["#1E5249", "#27635A", "#2F7063", "#388073", "#449083", "#549F91", "#68AFA1"];
const HERO_STEEL = ["#141F26", "#1B2A32", "#22343D", "#2C414C", "#39525E", "#4A6672"];
const HERO_SOLAR = ["#10243F", "#163056", "#1D3D69"];
const HERO_CONCRETE = ["#FBF6E3", "#EFE9D2", "#DDD6BD", "#C6BFA5"];
const HERO_GLASS = ["#BFD5D6", "#D5E4E3", "#F5EBC8"];
const HERO_AWNING = ["#B23A3A", "#C99F4A", "#3F6FA8"];
const HERO_MORTAR = "#123730";
const HERO_GAP = 0.7;
const TILE = 9;
const AWNING_H = 10;
const BALCONY_H = 14;

const pick = (ramp: string[], index: number) => ramp[Math.min(Math.max(Math.round(index), 0), ramp.length - 1)]!;
/** Ein fester Wechsel statt Zufall: So sieht das Haus bei jedem Laden gleich aus. */
const grain = (x: number, y: number) => (Math.round(x) * 7 + Math.round(y) * 13) % 17;

/** Das grosse Haus des Startscreens: ein moderner Wohnbau mit glasierten Kacheln, Balkonen und Sonnenstoren. Die Flächen der Kapitel bleiben ruhig, damit Namen und Kamera Platz haben. */
export function buildHeroFacade(width: number, height: number, openings: HeroOpening[], roofH: number): Facade {
  const pieces: Piece[] = [];
  const overhang = 2;
  const x0 = overhang;
  const x1 = width - overhang;
  const wallW = x1 - x0;
  const wallTop = roofH + PARAPET;
  const wallBottom = height - PLINTH;
  const middle = width / 2;
  const shadowHard: string[] = [];
  const glass: string[] = [];
  let outline = "";

  // Das Dach: zwei Reihen Solarpanels, der Liftaufbau und ein paar Pflanzen.
  const panelW = 24;
  const panelH = 13;
  for (let row = 0; row < 2; row++) {
    const bottom = roofH - 1 - row * (panelH + 3);
    for (let i = 0; i < 6; i++) {
      const left = 14 + i * (panelW + 4) + row * 3;
      const lean = 3;
      const rows = 2;
      const cols = 4;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const cw = panelW / cols;
          const ch = panelH / rows;
          const lx = left + c * cw + lean * ((r * ch) / panelH) + 0.2;
          const ty = bottom - (r + 1) * ch + 0.2;
          const by = bottom - r * ch - 0.2;
          addPolygon(pieces, "roof", 0, [[lx, by], [lx + cw - 0.4, by], [lx + cw - 0.4 + lean * (ch / panelH), ty], [lx + lean * (ch / panelH), ty]], HERO_SOLAR[(c + r + i) % 3]);
        }
      }
      outline += box(left - 0.5, bottom - panelH - 0.5, panelW + lean + 1, panelH + 1);
    }
  }
  const liftX = width - 86;
  const liftW = 44;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      addStone(pieces, "wall", 0, liftX + (col * liftW) / 5, 8 + row * ((roofH - 8) / 3), liftW / 5, (roofH - 8) / 3, HERO_GAP, HERO_CONCRETE[(col + row) % 3 + 1]);
    }
  }
  addRect(pieces, "trim", 0, liftX - 2, 5.6, liftW + 4, 2, HERO_STEEL[2]);
  outline += box(liftX, 7.6, liftW, roofH - 7.6);
  for (const [cx, r] of [[width - 28, 8], [width - 16, 6], [width - 37, 5]] as const) {
    addDisc(pieces, "trim", cx, roofH - r + 1, r, GREEN[r % 2]);
    outline += box(cx - r, roofH - r * 2 + 1, r * 2, r * 2 - 1);
  }

  // Die Attika mit Blechabdeckung.
  const parapetParts = 22;
  for (let i = 0; i < parapetParts; i++) addStone(pieces, "trim", 0, (i * width) / parapetParts, roofH, width / parapetParts, PARAPET, HERO_GAP, HERO_CONCRETE[i % 3 === 0 ? 0 : 1]);
  outline += box(0, roofH, width, PARAPET);
  outline += box(x0, wallTop, wallW, height - wallTop);

  const blocked: Box[] = [];
  // Betonkanten an beiden Hausecken.
  const edgeW = 4;
  for (const ex of [x0, x1 - edgeW]) {
    const parts = 11;
    const partH = (wallBottom - wallTop) / parts;
    for (let i = 0; i < parts; i++) addStone(pieces, "trim", 0, ex, wallTop + i * partH, edgeW, partH, HERO_GAP, HERO_CONCRETE[ex === x0 ? 1 : 2]);
    blocked.push({ x: ex, y: wallTop, w: edgeW, h: wallBottom - wallTop });
  }

  const addFrame = (x: number, y: number, w: number, h: number) => {
    const frame = 1.6;
    const off = 0.7;
    const color = HERO_STEEL[4];
    addRect(pieces, "trim", 0, x - off - frame, y - off - frame, w + (off + frame) * 2, frame, color);
    addRect(pieces, "trim", 0, x - off - frame, y + h + off, w + (off + frame) * 2, frame, color);
    addRect(pieces, "trim", 0, x - off - frame, y - off, frame, h + off * 2, color);
    addRect(pieces, "trim", 0, x + w + off, y - off, frame, h + off * 2, color);
  };

  for (const opening of openings) {
    const { x, y, w, h, fill } = opening;
    addRect(pieces, "window", 0, x, y, w, h, fill);
    glass.push(box(x, y, w, 2.6), box(x, y + 2.6, 1.4, h - 2.6));
    if (opening.id === "door") {
      addFrame(x, y, w, h);
      continue;
    }
    addFrame(x, y, w, h);
    const column = Math.round((x - 20) / 90);
    const floor = Math.round((y - openings[0]!.y) / 74);
    const color = HERO_AWNING[(column + floor) % HERO_AWNING.length]!;
    // Die Sonnenstore über dem Fenster.
    addAwning(pieces, x + 1, y - AWNING_H - 2.4, w - 2, AWNING_H - 2, 9, (i) => ({ kind: "trim", fill: i % 2 === 0 ? color : HERO_CONCRETE[0] }));
    for (let i = 0; i < 9; i++) addRect(pieces, "trim", 0, x - 2 + (i * (w + 4)) / 9 + 0.2, y - 4.3, (w + 4) / 9 - 0.4, 1.6, i % 2 === 0 ? color : HERO_CONCRETE[0]);
    // Der Balkon: Geländer, Pflanzkasten und Betonplatte.
    const railY = y + h + 2.7;
    const railH = BALCONY_H - 5.4;
    const hasPlant = (column + floor) % 2 === 0;
    const plantW = 18;
    const plantX = column === 0 ? x + w - plantW - 2 : x + 2;
    addRect(pieces, "roof", 0, x - 4, railY, w + 8, 1, HERO_STEEL[1]);
    for (let bx = x - 3.5; bx < x + w + 3.5; bx += 3) {
      if (hasPlant && bx > plantX - 1.5 && bx < plantX + plantW + 0.5) continue;
      addRect(pieces, "roof", 0, bx, railY + 1.4, 0.9, railH - 1.4, HERO_STEEL[(Math.round(bx) + floor) % 3 + 1]);
    }
    if (hasPlant) {
      addRect(pieces, "trim", 0, plantX, railY + 4.6, plantW, railH - 4.6, "#9E5A3C");
      for (let i = 0; i < 5; i++) addDisc(pieces, "trim", plantX + 2.4 + i * 3.3, railY + 2.9 - (i % 2) * 0.3, 1.7, GREEN[i % 2]);
    }
    addRect(pieces, "trim", 0, x - 5.5, y + h + BALCONY_H - 2.4, w + 11, 2.8, HERO_CONCRETE[1]);
    blocked.push({ x: x - 6, y: y - AWNING_H - 2.8, w: w + 12, h: h + AWNING_H + BALCONY_H + 3.2 });
    shadowHard.push(box(x + w + 6, y - AWNING_H - 1, 2, h + AWNING_H + BALCONY_H));
    shadowHard.push(box(x - 3, y - 2.7, w + 6, 0.01));
  }

  // Das Erdgeschoss: ein durchgehendes Vordach, links und rechts Schaufenster.
  const door = openings.find((opening) => opening.id === "door");
  if (door) {
    const canopyY = door.y - 9;
    const parts = 16;
    for (let i = 0; i < parts; i++) addStone(pieces, "trim", 0, x0 + edgeW + (i * (wallW - edgeW * 2)) / parts, canopyY, (wallW - edgeW * 2) / parts, 3.4, HERO_GAP, HERO_CONCRETE[i % 2]);
    blocked.push({ x: x0, y: canopyY, w: wallW, h: 3.4 });
    shadowHard.push(box(x0 + edgeW, canopyY + 3.4, wallW - edgeW * 2, 2.6));
    const shopY = door.y;
    const shopH = door.h - 8;
    const shopW = door.x - x0 - edgeW - 18;
    for (const sx of [x0 + edgeW + 8, width - x0 - edgeW - 8 - shopW]) {
      addFrame(sx, shopY, shopW, shopH);
      const cols = 5;
      const rows = 2;
      const pane = (shopW - (cols - 1) * 1.2) / cols;
      const paneH = (shopH - 1.2) / rows;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          addRect(pieces, "window", 0, sx + c * (pane + 1.2), shopY + r * (paneH + 1.2), pane, paneH, HERO_GLASS[(c * 2 + r + (sx < middle ? 0 : 1)) % 3]);
        }
      }
      blocked.push({ x: sx - 2.4, y: shopY - 2.4, w: shopW + 4.8, h: shopH + 4.8 });
    }
    blocked.push({ x: door.x - 2.4, y: door.y - 2.4, w: door.w + 4.8, h: door.h + 2.4 });
  }

  const tiles: Piece[] = [];
  addCourses(tiles, x0, x1, wallTop, wallBottom, TILE, TILE, blocked, HERO_GAP, false);
  for (const piece of tiles) {
    const across = (piece.x + piece.w / 2 - x0) / wallW;
    const down = (piece.y + piece.h / 2 - wallTop) / (wallBottom - wallTop);
    const step = grain(piece.x, piece.y);
    const accent = step === 0 ? 2 : step < 3 ? 1 : step < 6 ? -1 : 0;
    piece.fill = pick(HERO_TILE, 3.5 + (0.5 - across) * 2 + (0.3 - down) * 1.1 + (piece.y < wallTop + 9 ? -1 : 0) + accent);
    pieces.push(piece);
  }

  // Der Sockel in Beton, in der Mitte eine flache Stufe zur Tür.
  const plinthParts = 18;
  for (let i = 0; i < plinthParts; i++) {
    const px = x0 + (i * wallW) / plinthParts;
    const atDoor = door && px + wallW / plinthParts > door.x - 8 && px < door.x + door.w + 8;
    addStone(pieces, "trim", 0, px, wallBottom, wallW / plinthParts, PLINTH, HERO_GAP, atDoor ? HERO_CONCRETE[i % 2] : HERO_STEEL[i % 2 === 0 ? 3 : 2]);
  }

  // Jede Kachel bekommt oben eine helle und unten eine dunkle Kante.
  const shine: string[] = [];
  const edge: string[] = [];
  for (const piece of pieces) {
    if (piece.kind !== "wall" || /[AL]/.test(piece.d)) continue;
    const size = Math.min(0.55, piece.h / 4);
    shine.push(box(piece.x, piece.y, piece.w, size));
    edge.push(box(piece.x, piece.y + piece.h - size, piece.w, size));
  }
  shadowHard.push(box(x0, wallTop, wallW, 3));

  return {
    ...finish(pieces, width, height, outline),
    mortar: HERO_MORTAR,
    overlay: [
      { fill: "rgba(6, 24, 22, 0.34)", d: shadowHard.join("") },
      { fill: "rgba(255, 255, 255, 0.2)", d: shine.join("") },
      { fill: "rgba(0, 0, 0, 0.22)", d: edge.join("") },
    ],
    glass: [{ fill: "rgba(6, 20, 36, 0.22)", d: glass.join("") }],
  };
}
