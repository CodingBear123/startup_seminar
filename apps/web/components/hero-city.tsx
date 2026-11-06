"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FLOOR_PLAN } from "@/lib/house-plan";
import { rng, weave } from "./mosaic";
import { heroBridge } from "./show-bridge";
import { Ticker } from "./ticker";
import { useReducedMotion } from "./use-motion-allowed";

// Das Haus des Startscreens: drei Stockwerke mit je drei Fenstern, jedes Fenster ist ein Kapitel.
const WINDOW_W = 7;
const WINDOW_H = 5;
const GAP = 2;
const ROOF = 6;
const GROUND = 7;
const COLS = 3 * WINDOW_W + 4 * GAP;
const ROWS = ROOF + 1 + 3 * (WINDOW_H + GAP) + GROUND;
const DOOR_W = 11;
const DOOR_H = 6;
const DOOR_COL = Math.floor((COLS - DOOR_W) / 2);

const WINDOWS = FLOOR_PLAN.map(({ chapter, floor, column }) => ({
  chapter,
  col: GAP + column * (WINDOW_W + GAP),
  row: ROOF + 1 + floor * (WINDOW_H + GAP),
}));

const WALL = ["#3f8577", "#357668", "#4c9283"];
const ROOF_COLORS = ["#22343d", "#2b3f49"];
// Dieselben Fassaden wie bei den Häusern der Inserate.
const CITY = [WALL, ["#94403a", "#853531", "#a14d45"], ["#55779b", "#4a6b8e", "#6285a8"], ["#c99f4a", "#bb913d", "#d5ad5c"]];
const LIGHT = "#e9e6cf";
const LIGHT_OFF = "#22343d";
const DOOR = "#8a2c35";
const PLASTER = "#f3f5f1";
const DOOR_LABEL = "Häuser ansehen";

const GROUT = 0.09;
const ASSEMBLE_MS = 1900;
const HOP_MS = 1150;
const HUB_MS = 1350;
const SPREAD = 0.8;
const RAMP_STEPS = 24;
// Bahn der Kamera nach van Wijk und Nuij: Sie zoomt gerade so weit heraus, wie der Weg es verlangt.
const RHO = Math.SQRT2;

type Rgb = [number, number, number];
interface Camera { x: number; y: number; w: number }
interface Tile { col: number; row: number; hex: string; joinRight: boolean; joinDown: boolean }

const toRgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(Math.max(t, 0), 1);
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function fade(el: HTMLElement, from: number, to: number, duration: number) {
  el.style.opacity = String(to);
  return el.animate([{ opacity: from }, { opacity: to }], { duration, easing: "ease-out" }).finished;
}

function houseTiles(): Tile[] {
  const windowAt = (col: number, row: number) => WINDOWS.find((w) => col >= w.col && col < w.col + WINDOW_W && row >= w.row && row < w.row + WINDOW_H);
  const doorAt = (col: number, row: number) => col >= DOOR_COL && col < DOOR_COL + DOOR_W && row >= ROWS - DOOR_H;
  const tiles: Tile[] = [];
  for (let row = 0; row < ROWS; row++) {
    if (row < ROOF) {
      const inset = (ROOF - 1 - row) * 2;
      for (let col = inset; col < COLS - inset; col++) tiles.push({ col, row, hex: weave(ROOF_COLORS, col, row), joinRight: false, joinDown: false });
      continue;
    }
    for (let col = 0; col < COLS; col++) {
      const window = windowAt(col, row);
      const door = doorAt(col, row);
      tiles.push({
        col,
        row,
        hex: window ? window.chapter.bg : door ? DOOR : weave(WALL, col, row),
        // Fenster und Tür sind geschlossene Flächen: Ihre Steine liegen ohne Fuge aneinander.
        joinRight: window ? windowAt(col + 1, row) === window : door && doorAt(col + 1, row) && col + 1 < COLS,
        joinDown: window ? windowAt(col, row + 1) === window : door && row + 1 < ROWS,
      });
    }
  }
  return tiles;
}

/** Plätze der Stadt: eine Häuserreihe auf einem strengen Raster, unten am Rand. */
function citySlots(width: number, height: number, count: number) {
  const random = rng("stadt");
  const size = Math.max(Math.sqrt((width * height * 0.32) / count), 7);
  const slots: { x: number; y: number; hex: string; lit: boolean; phase: number; speed: number }[] = [];
  let x = -size;
  let towerIndex = 0;
  while (x < width + size) {
    const cols = 5 + 2 * Math.floor(random() * 3);
    // Links oben bleibt Platz für den Text, deshalb sind die Häuser dort niedriger.
    const maxShare = x < width * 0.62 || width < 900 ? 0.32 : 0.66;
    const rows = Math.max(Math.round(((0.2 + random() * (maxShare - 0.2)) * height) / size), 5) | 1;
    const shades = CITY[towerIndex % CITY.length]!;
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const lit = col % 2 === 1 && col < cols - 1 && row % 2 === 1 && row < rows - 1;
        slots.push({ x: x + col * size, y: height - (row + 1) * size, hex: lit ? LIGHT : weave(shades, col + towerIndex, row), lit, phase: random() * 6.28, speed: 0.0004 + random() * 0.0007 });
      }
    }
    x += (cols + (random() < 0.5 ? 1 : 0)) * size;
    towerIndex += 1;
  }
  return { slots, size };
}

function zoomPath(a: Camera, b: Camera) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1e-6) {
    const S = Math.log(b.w / a.w) / RHO;
    return (t: number): Camera => ({ x: a.x + t * dx, y: a.y + t * dy, w: a.w * Math.exp(RHO * t * S) });
  }
  const d = Math.sqrt(d2);
  const b0 = (b.w * b.w - a.w * a.w + RHO ** 4 * d2) / (2 * a.w * RHO * RHO * d);
  const b1 = (b.w * b.w - a.w * a.w - RHO ** 4 * d2) / (2 * b.w * RHO * RHO * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / RHO;
  return (t: number): Camera => {
    const s = t * S;
    const u = (a.w / (RHO * RHO * d)) * (Math.cosh(r0) * Math.tanh(RHO * s + r0) - Math.sinh(r0));
    return { x: a.x + u * dx, y: a.y + u * dy, w: (a.w * Math.cosh(r0)) / Math.cosh(RHO * s + r0) };
  };
}

function animate(duration: number, onFrame: (t: number) => void) {
  return new Promise<void>((resolve) => {
    const started = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - started) / duration);
      onFrame(t);
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

/** Farbverlauf von Stadt zu Haus, einmal berechnet und wiederverwendet. */
const ramps = new Map<string, string[]>();
function ramp(from: string, to: string) {
  const key = from + to;
  let list = ramps.get(key);
  if (!list) {
    const a = toRgb(from);
    const b = toRgb(to);
    list = Array.from({ length: RAMP_STEPS + 1 }, (_, i) => {
      const t = i / RAMP_STEPS;
      return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
    });
    ramps.set(key, list);
  }
  return list;
}

/** Startscreen: Aus einer Stadt wird ein Haus. Die Präsentation ist eine einzige Kamerafahrt über dessen Fenster. */
export function HeroCity() {
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flight = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [chosenStage, setStage] = useState<"city" | "house">("city");
  const stage = reducedMotion ? "house" : chosenStage;

  useEffect(() => {
    const heroEl = canvas.current!;
    const flightEl = flight.current!;
    const heroCtx = heroEl.getContext("2d")!;
    const flightCtx = flightEl.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tiles = houseTiles();
    const buckets = new Map<string, Tile[]>();
    for (const tile of tiles) buckets.set(tile.hex, [...(buckets.get(tile.hex) ?? []), tile]);
    const random = rng("drehung");
    // Das Haus wächst von unten nach oben, wie auf dem Bau.
    const extras = tiles.map((tile) => ({ wave: ((ROWS - tile.row) / ROWS) * 0.88 + random() * 0.12 }));
    // Von links nach rechts sortiert: Die Steine kreuzen sich nicht und fliessen wie ein Strom zum Haus.
    const flow = tiles.map((_, index) => index).sort((a, b) => tiles[a]!.col - tiles[b]!.col || tiles[a]!.row - tiles[b]!.row);
    const scene = { assembled: reduce ? 1 : 0, grown: reduce ? 1 : 0 };
    let stageNow: "city" | "house" = reduce ? "house" : "city";
    let assembling = Promise.resolve();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let tile = 10;
    let originX = 0;
    let originY = 0;
    let city = citySlots(800, 600, tiles.length);
    let starts = city.slots.slice(0, 0);
    let leftovers = city.slots.slice(0, 0);
    let labels = new Map<string, string[]>();
    let fontFamily = "sans-serif";

    const setStageNow = (next: "city" | "house") => {
      stageNow = next;
      setStage(next);
    };
    const setFlying = (value: boolean) => {
      if (root.current) root.current.dataset.flying = value ? "true" : "false";
    };

    const wrapLabels = () => {
      fontFamily = getComputedStyle(document.body).fontFamily;
      heroCtx.font = `800 100px ${fontFamily}`;
      const fit = (text: string, max: number) => {
        const lines: string[] = [];
        for (const word of text.split(" ")) {
          const last = lines[lines.length - 1];
          if (last && heroCtx.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
          else lines.push(word);
        }
        return lines;
      };
      labels = new Map([...WINDOWS.map((w) => [w.chapter.id, fit(w.chapter.label, 620)] as const), ["door", fit(DOOR_LABEL, 1000)] as const]);
    };

    const layout = () => {
      const area = heroEl.getBoundingClientRect();
      const house = box.current!.getBoundingClientRect();
      width = area.width;
      height = area.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      heroEl.width = Math.round(width * dpr);
      heroEl.height = Math.round(height * dpr);
      tile = house.width / COLS;
      originX = house.left - area.left;
      originY = house.top - area.top;
      city = citySlots(width, height, tiles.length);
      const sorted = [...city.slots].sort((a, b) => a.x - b.x || a.y - b.y);
      const used = new Set<number>();
      starts = new Array(tiles.length);
      flow.forEach((tileIndex, position) => {
        const slot = Math.floor((position * sorted.length) / tiles.length);
        used.add(slot);
        starts[tileIndex] = sorted[slot]!;
      });
      leftovers = sorted.filter((_, index) => !used.has(index));
      wrapLabels();
    };

    const drawLabel = (ctx: CanvasRenderingContext2D, lines: string[], color: string, x: number, y: number, w: number, viewW: number, alpha: number) => {
      // Füllt das Fenster fast den Bildschirm, ist die Beschriftung schon verschwunden.
      const visible = alpha * clamp((0.9 - w / viewW) / 0.3);
      if (visible <= 0) return;
      const size = (w / WINDOW_W) * 0.92;
      ctx.globalAlpha = visible;
      ctx.fillStyle = color;
      ctx.font = `800 ${size}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lineHeight = size * 1.12;
      lines.forEach((line, index) => ctx.fillText(line, x, y + (index - (lines.length - 1) / 2) * lineHeight + size * 0.08));
      ctx.globalAlpha = 1;
    };

    const paint = (ctx: CanvasRenderingContext2D, viewW: number, viewH: number, cam: Camera, now = performance.now()) => {
      const { assembled, grown } = scene;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);
      const scale = viewW / cam.w;
      const offsetX = viewW / 2 - cam.x * scale;
      const offsetY = viewH / 2 - cam.y * scale;
      const grout = Math.max(tile * GROUT, 1);

      if (assembled >= 1) {
        // Das fertige Haus steht still oder die Kamera bewegt sich: Pro Farbe ein Pfad, und nur was im Bild liegt.
        const still = scale === 1;
        const snap = (value: number) => (still ? Math.round(value * dpr) / dpr : value);
        for (const [hex, list] of buckets) {
          ctx.fillStyle = hex;
          ctx.beginPath();
          for (const item of list) {
            const left = offsetX + (originX + item.col * tile) * scale;
            const top = offsetY + (originY + item.row * tile) * scale;
            const w = (item.joinRight ? tile : tile - grout) * scale;
            const h = (item.joinDown ? tile : tile - grout) * scale;
            if (left > viewW || top > viewH || left + w < 0 || top + h < 0) continue;
            const x0 = snap(left);
            const y0 = snap(top);
            ctx.rect(x0, y0, snap(left + w) - x0, snap(top + h) - y0);
          }
          ctx.fill();
        }
      } else {
        const fromSize = city.size * (1 - GROUT);
        let current = "";
        for (let i = 0; i < tiles.length; i++) {
          const item = tiles[i]!;
          const extra = extras[i]!;
          const start = starts[i]!;
          const p = inOut(clamp(assembled * (1 + SPREAD) - extra.wave * SPREAD));
          const risen = (1 - smooth(clamp(grown * 1.5 - (start.x / width) * 0.5))) * (height - start.y + city.size);
          const homeX = originX + item.col * tile;
          const homeY = originY + item.row * tile;
          const x = start.x + (homeX - start.x) * p;
          const y = start.y + risen + (homeY - start.y) * p - Math.sin(Math.PI * p) * 0.05 * height;
          const w = fromSize + ((item.joinRight ? tile : tile - grout) - fromSize) * p;
          const h = fromSize + ((item.joinDown ? tile : tile - grout) - fromSize) * p;
          const color = p === 0
            ? start.lit && Math.sin(now * start.speed + start.phase) < -0.6 ? LIGHT_OFF : start.hex
            : ramp(start.hex, item.hex)[Math.round(clamp((p - 0.45) / 0.55) * RAMP_STEPS)]!;
          if (color !== current) {
            ctx.fillStyle = color;
            current = color;
          }
          ctx.fillRect(x, y, w, h);
        }
        // Stadtsteine, für die es im Haus keinen Platz hat, gehen im Boden auf.
        const sink = smooth(clamp(assembled * 2.4));
        for (const slot of leftovers) {
          const risen = (1 - smooth(clamp(grown * 1.5 - (slot.x / width) * 0.5))) * (height - slot.y + city.size);
          const color = slot.lit && Math.sin(now * slot.speed + slot.phase) < -0.6 ? LIGHT_OFF : slot.hex;
          if (color !== current) {
            ctx.fillStyle = color;
            current = color;
          }
          const size = fromSize * (1 - sink);
          if (size > 0) ctx.fillRect(slot.x + (fromSize - size) / 2, slot.y + risen + (fromSize - size) / 2, size, size);
        }
      }

      const labelAlpha = smooth(clamp((assembled - 0.86) / 0.14));
      if (labelAlpha > 0) {
        for (const item of WINDOWS) {
          const left = offsetX + (originX + item.col * tile) * scale;
          const top = offsetY + (originY + item.row * tile) * scale;
          const w = WINDOW_W * tile * scale;
          const h = WINDOW_H * tile * scale;
          if (left > viewW || top > viewH || left + w < 0 || top + h < 0) continue;
          drawLabel(ctx, labels.get(item.chapter.id) ?? [], item.chapter.fg, left + w / 2, top + h / 2, w, viewW, labelAlpha);
        }
        const left = offsetX + (originX + DOOR_COL * tile) * scale;
        const top = offsetY + (originY + (ROWS - DOOR_H) * tile) * scale;
        const w = DOOR_W * tile * scale;
        if (left < viewW && top < viewH && left + w > 0) drawLabel(ctx, labels.get("door") ?? [], "#ffffff", left + w / 2, top + (DOOR_H * tile * scale) / 2, (WINDOW_W * tile * scale), viewW, labelAlpha);
      }
    };

    const paintHero = (now?: number) => paint(heroCtx, width, height, { x: width / 2, y: height / 2, w: width }, now);

    const cameraFor = (chapter: string | null, viewW: number, viewH: number): Camera => {
      const target = WINDOWS.find((w) => w.chapter.id === chapter);
      if (!target) return { x: viewW / 2, y: viewH / 2, w: viewW };
      const winW = (WINDOW_W * tile);
      const winH = (WINDOW_H * tile);
      // Etwas mehr als bildfüllend, damit vom Rand der Fläche nichts zu sehen ist.
      return { x: originX + target.col * tile + winW / 2, y: originY + target.row * tile + winH / 2, w: viewW / (Math.max(viewW / winW, viewH / winH) * 1.04) };
    };

    const observer = new ResizeObserver(() => {
      layout();
      paintHero();
    });
    observer.observe(heroEl);
    observer.observe(box.current!);
    layout();
    paintHero();
    void document.fonts?.ready.then(() => {
      wrapLabels();
      paintHero();
    });

    // Die Stadt lebt nur, solange sie zu sehen ist: Ab und zu geht ein Licht an oder aus.
    const lights = window.setInterval(() => {
      if (scene.assembled === 0 && scene.grown === 1 && window.scrollY < height) paintHero();
    }, 500);

    let live = true;
    if (!reduce) {
      void animate(1400, (t) => {
        if (!live) return;
        scene.grown = t;
        if (scene.assembled === 0) paintHero();
      });
    }

    heroBridge.current = {
      stage: () => stageNow,
      assemble: () => {
        if (stageNow === "house") return assembling;
        scene.grown = 1;
        setStageNow("house");
        assembling = animate(ASSEMBLE_MS, (t) => {
          scene.assembled = t;
          paintHero();
        });
        return assembling;
      },
      disassemble: async () => {
        setStageNow("city");
        await animate(ASSEMBLE_MS * 0.8, (t) => {
          scene.assembled = 1 - t;
          paintHero();
        });
      },
      fly: async (from, to, arrive) => {
        await assembling;
        const viewW = document.documentElement.clientWidth;
        const header = document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
        const flightH = window.innerHeight - header;
        flightEl.style.top = `${header}px`;
        flightEl.style.height = `${flightH}px`;
        flightEl.width = Math.round(viewW * dpr);
        flightEl.height = Math.round(flightH * dpr);
        // Zwischen zwei Fenstern liegt das ganze Haus auf Verputz. Vom und zum Startscreen ist der Verputz schon da.
        flightEl.style.background = from && to ? PLASTER : "transparent";
        const path = zoomPath(cameraFor(from, viewW, flightH), cameraFor(to, viewW, flightH));
        paint(flightCtx, viewW, flightH, path(0));
        flightEl.style.opacity = "1";
        flightEl.classList.add("is-on");
        if (from) {
          await fade(flightEl, 0, 1, 140);
          if (!to) {
            setFlying(true);
            heroEl.style.visibility = "hidden";
            arrive();
          }
        } else {
          setFlying(true);
          heroEl.style.visibility = "hidden";
        }
        await animate(from && to ? HOP_MS : HUB_MS, (t) => paint(flightCtx, viewW, flightH, path(smooth(t))));
        if (to) {
          arrive();
          await nextFrame();
          await nextFrame();
          await fade(flightEl, 1, 0, 260);
        }
        setFlying(false);
        heroEl.style.visibility = "";
        flightEl.classList.remove("is-on");
      },
    };

    // Wer von Hand wegscrollt, ohne die Stadt zu verwandeln, sieht beim Zurückkommen das Haus.
    const onScroll = () => {
      if (stageNow === "house" || !root.current || window.scrollY < root.current.offsetHeight * 0.6) return;
      scene.grown = 1;
      scene.assembled = 1;
      setStageNow("house");
      paintHero();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      live = false;
      heroBridge.current = null;
      window.clearInterval(lights);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const position = (col: number, row: number, w: number, h: number): CSSProperties => ({
    left: `${(col / COLS) * 100}%`,
    top: `${(row / ROWS) * 100}%`,
    width: `${(w / COLS) * 100}%`,
    height: `${(h / ROWS) * 100}%`,
  });

  return (
    <>
      <canvas ref={flight} className="flight" aria-hidden="true" />
      <section id="start" ref={root} className="hero" data-stage={stage} data-flying="false" aria-labelledby="start-title">
        <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />

        <div className="hero-main">
          <div className="hero-text">
            <h1 id="start-title">Investiere ab CHF&nbsp;2&apos;000 in ein Schweizer Mehr&shy;familien&shy;haus, nicht erst ab CHF&nbsp;100&apos;000.</h1>
            <p>58 % der Menschen in der Schweiz wohnen zur Miete und profitieren nicht von steigenden Immobilienwerten. Hier wählst du das Haus selbst und erhältst deinen Teil der Mieten und des Wertzuwachses.</p>
            <div className="hero-action">
              <button type="button" className="button hero-start" onClick={() => void heroBridge.current?.assemble()}>Häuser ansehen</button>
              <p className="hero-hint">Klicke auf ein Fenster.</p>
            </div>
          </div>
          <div ref={box} className="hero-box">
            <nav className="hero-windows" aria-label="Abschnitte der Startseite">
              {WINDOWS.map(({ chapter, col, row }) => (
                <a
                  key={chapter.id}
                  href={`#${chapter.id}`}
                  data-goto={chapter.id}
                  className="hero-window"
                  style={{ ...position(col, row, WINDOW_W, WINDOW_H), "--bg": chapter.bg, "--fg": chapter.fg } as CSSProperties}
                >
                  {chapter.label}
                </a>
              ))}
              <Link href="/haeuser" className="hero-window hero-door" style={{ ...position(DOOR_COL, ROWS - DOOR_H, DOOR_W, DOOR_H), "--bg": DOOR, "--fg": "#ffffff" } as CSSProperties}>
                {DOOR_LABEL}
              </Link>
            </nav>
          </div>
        </div>
        <div className="hero-ticker"><Ticker /></div>
      </section>
    </>
  );
}
