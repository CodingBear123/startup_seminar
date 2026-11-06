"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CHAPTERS } from "@/lib/pitch";
import { rng } from "./mosaic";
import { heroBridge } from "./show-bridge";
import { Ticker } from "./ticker";
import { useReducedMotion } from "./use-motion-allowed";

// Das Haus des Startscreens: drei Stockwerke mit je drei Fenstern, jedes Fenster führt zu einem Abschnitt.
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

const WINDOWS = CHAPTERS.map((chapter, index) => ({
  chapter,
  col: GAP + (index % 3) * (WINDOW_W + GAP),
  row: ROOF + 1 + Math.floor(index / 3) * (WINDOW_H + GAP),
}));

const WALL = ["#3f8577", "#357668", "#4c9283"];
const ROOF_COLORS = ["#22343d", "#2b3f49"];
// Dieselben Fassaden wie bei den Häusern der Inserate.
const CITY = [["#3f8577", "#357668", "#4c9283"], ["#94403a", "#853531", "#a14d45"], ["#55779b", "#4a6b8e", "#6285a8"], ["#c99f4a", "#bb913d", "#d5ad5c"]];
const LIGHT = "#e9e6cf";
const DOOR = "#8a2c35";
const FIRST = CHAPTERS[0]!.id;

const ASSEMBLE_MS = 2000;
const FLY_MS = 1250;
const SPREAD = 0.9;

type Rgb = [number, number, number];
const toRgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(Math.max(t, 0), 1);

interface HouseTile {
  col: number;
  row: number;
  color: Rgb;
  hex: string;
}

function houseTiles(): HouseTile[] {
  const random = rng("startscreen");
  const pick = (list: string[]) => list[Math.floor(random() * list.length)]!;
  const tiles: HouseTile[] = [];
  const add = (col: number, row: number, hex: string) => tiles.push({ col, row, hex, color: toRgb(hex) });
  for (let row = 0; row < ROWS; row++) {
    if (row < ROOF) {
      const inset = (ROOF - 1 - row) * 2;
      for (let col = inset; col < COLS - inset; col++) add(col, row, pick(ROOF_COLORS));
      continue;
    }
    for (let col = 0; col < COLS; col++) {
      const window = WINDOWS.find((w) => col >= w.col && col < w.col + WINDOW_W && row >= w.row && row < w.row + WINDOW_H);
      const isDoor = col >= DOOR_COL && col < DOOR_COL + DOOR_W && row >= ROWS - DOOR_H;
      add(col, row, window ? window.chapter.bg : isDoor ? DOOR : pick(WALL));
    }
  }
  return tiles;
}

/** Plätze der Stadt: eine Häuserreihe über die ganze Breite, unten am Rand. */
function citySlots(width: number, height: number, count: number) {
  const random = rng("stadt");
  const size = Math.max(Math.sqrt((width * height * 0.34) / count), 7);
  const slots: { x: number; y: number; hex: string; lit: boolean }[] = [];
  let x = -size;
  let towerIndex = 0;
  while (x < width + size) {
    const cols = 4 + Math.floor(random() * 6);
    const center = Math.abs(x / width - 0.5) * 2;
    // Links oben bleibt Platz für den Text, deshalb sind die Häuser dort niedriger.
    const maxShare = x < width * 0.62 || width < 900 ? 0.34 : 0.68;
    const rows = Math.max(Math.round(((0.2 + random() * (maxShare - 0.2)) * height) / size), 5) + (center > 0.8 ? 1 : 0);
    const shades = CITY[(towerIndex + Math.floor(random() * 2)) % CITY.length]!;
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const isWindow = col % 2 === 1 && col < cols - 1 && row % 2 === 1 && row < rows - 1;
        slots.push({
          x: x + col * size,
          y: height - (row + 1) * size,
          hex: isWindow ? LIGHT : shades[Math.floor(random() * shades.length)]!,
          lit: isWindow,
        });
      }
    }
    x += (cols + (random() < 0.5 ? 1 : 0)) * size;
    towerIndex += 1;
  }
  // Mischen, damit die Steine von überall her kommen und nicht zeilenweise.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  return { slots, size };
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

/** Startscreen: Aus einer Stadt wird ein Haus, und jedes Fenster führt per Flug in einen Abschnitt. */
export function HeroCity() {
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [chosenStage, setStage] = useState<"city" | "house">("city");
  const stage = reducedMotion ? "house" : chosenStage;
  const stageRef = useRef<"city" | "house">("city");
  const scene = useRef({ assembled: 0, camera: 0, chapter: FIRST, grown: 0 });
  const drawRef = useRef<(now?: number) => void>(() => {});
  const assembling = useRef<Promise<void>>(Promise.resolve());
  const inFlight = useRef(false);

  const changeStage = useCallback((next: "city" | "house") => {
    stageRef.current = next;
    setStage(next);
  }, []);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const tiles = houseTiles();
    const spin = rng("drehung");
    const extras = tiles.map(() => ({ wave: spin(), lift: 0.08 + spin() * 0.3, turn: (spin() - 0.5) * 7, phase: spin() * 6.28, speed: 0.0015 + spin() * 0.002 }));
    let width = 0;
    let height = 0;
    let dpr = 1;
    let tile = 10;
    let originX = 0;
    let originY = 0;
    let city = citySlots(800, 600, tiles.length);
    let starts: { x: number; y: number; color: Rgb; lit: boolean }[] = [];

    const layout = () => {
      const area = el.getBoundingClientRect();
      const house = box.current!.getBoundingClientRect();
      width = area.width;
      height = area.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      tile = house.width / COLS;
      originX = house.left - area.left;
      originY = house.top - area.top;
      city = citySlots(width, height, tiles.length);
      starts = tiles.map((_, index) => {
        const slot = city.slots[index % city.slots.length]!;
        return { x: slot.x, y: slot.y, color: toRgb(slot.hex), lit: slot.lit };
      });
    };

    const draw = (now = performance.now()) => {
      const { assembled, camera, chapter, grown } = scene.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const target = WINDOWS.find((w) => w.chapter.id === chapter) ?? WINDOWS[0]!;
      const winX = originX + target.col * tile;
      const winY = originY + target.row * tile;
      const winW = WINDOW_W * tile;
      const winH = WINDOW_H * tile;
      const eased = inOut(camera);
      const zoom = Math.max(width / winW, height / winH) * 1.12;
      const scale = zoom ** eased;
      const focusX = winX + winW / 2;
      const focusY = winY + winH / 2;
      const centerX = focusX + (width / 2 - focusX) * eased;
      const centerY = focusY + (height / 2 - focusY) * eased;
      const px = (x: number) => centerX + (x - focusX) * scale;
      const py = (y: number) => centerY + (y - focusY) * scale;
      const gap = Math.max(tile * 0.08, 1);

      for (let i = 0; i < tiles.length; i++) {
        const house = tiles[i]!;
        const extra = extras[i]!;
        const start = starts[i]!;
        const local = clamp(assembled * (1 + SPREAD) - extra.wave * SPREAD);
        const p = inOut(local);
        const fromSize = city.size - 1.5;
        const toSize = tile - gap;
        const size = (fromSize + (toSize - fromSize) * p) * scale;
        const homeX = originX + house.col * tile;
        const homeY = originY + house.row * tile;
        const risen = (1 - smooth(clamp(grown * 1.6 - extra.wave * 0.6))) * (height - start.y + city.size);
        const x = start.x + (homeX - start.x) * p;
        const y = start.y + risen + (homeY - start.y) * p - Math.sin(Math.PI * p) * extra.lift * height;

        let [r, g, b] = start.color;
        if (p > 0) {
          r += (house.color[0] - r) * p;
          g += (house.color[1] - g) * p;
          b += (house.color[2] - b) * p;
        } else if (start.lit && Math.sin(now * extra.speed + extra.phase) < -0.55) {
          // In der Stadt gehen Lichter an und aus.
          r = 34;
          g = 52;
          b = 61;
        }
        ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        const turn = extra.turn * Math.sin(Math.PI * p);
        if (Math.abs(turn) > 0.01) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.translate(px(x) + size / 2, py(y) + size / 2);
          ctx.rotate(turn);
          ctx.fillRect(-size / 2, -size / 2, size, size);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else {
          ctx.fillRect(px(x), py(y), size, size);
        }
      }

      // Fertig gebaut schliessen sich die Fugen der Fenster, damit die Beschriftung gut lesbar bleibt.
      const settled = smooth(clamp((assembled - 0.9) / 0.1));
      if (settled > 0) {
        ctx.globalAlpha = settled * 0.8;
        for (const item of WINDOWS) {
          ctx.fillStyle = item.chapter.bg;
          ctx.fillRect(px(originX + item.col * tile), py(originY + item.row * tile), (WINDOW_W * tile - gap) * scale, (WINDOW_H * tile - gap) * scale);
        }
        ctx.fillStyle = DOOR;
        ctx.fillRect(px(originX + DOOR_COL * tile), py(originY + (ROWS - DOOR_H) * tile), (DOOR_W * tile - gap) * scale, (DOOR_H * tile - gap) * scale);
        ctx.globalAlpha = 1;
      }

      // Beim Flug wird das Fenster zur Fläche, und die Fläche ist der nächste Abschnitt.
      const fill = smooth(clamp((camera - 0.45) / 0.45));
      if (fill > 0) {
        ctx.globalAlpha = fill;
        ctx.fillStyle = target.chapter.bg;
        ctx.fillRect(px(winX), py(winY), winW * scale, winH * scale);
        ctx.globalAlpha = 1;
      }
    };
    drawRef.current = draw;

    const observer = new ResizeObserver(() => {
      layout();
      draw();
    });
    observer.observe(el);
    observer.observe(box.current!);
    layout();

    let idle = 0;
    let last = 0;
    const loop = (now: number) => {
      idle = requestAnimationFrame(loop);
      const { assembled, camera, grown } = scene.current;
      // Die Stadt lebt nur, solange sie zu sehen ist. Danach steht die Zeichnung still.
      if (assembled === 0 && camera === 0 && grown === 1 && now - last > 90) {
        last = now;
        draw(now);
      }
    };
    idle = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(idle);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scene.current.grown = 1;
      scene.current.assembled = 1;
      stageRef.current = "house";
      drawRef.current();
      return;
    }
    let live = true;
    void animate(1500, (t) => {
      if (!live) return;
      scene.current.grown = t;
      drawRef.current();
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const paint = (run: (t: number) => void) => (t: number) => {
      run(t);
      drawRef.current();
    };
    const flying = (value: boolean) => {
      if (root.current) root.current.dataset.flying = value ? "true" : "false";
    };
    heroBridge.current = {
      stage: () => stageRef.current,
      assemble: () => {
        if (stageRef.current === "house") return assembling.current;
        scene.current.grown = 1;
        changeStage("house");
        assembling.current = animate(ASSEMBLE_MS, paint((t) => { scene.current.assembled = t; }));
        return assembling.current;
      },
      disassemble: async () => {
        changeStage("city");
        await animate(ASSEMBLE_MS * 0.7, paint((t) => { scene.current.assembled = 1 - t; }));
      },
      flyIn: async (chapter) => {
        await assembling.current;
        scene.current.chapter = chapter;
        inFlight.current = true;
        flying(true);
        await animate(FLY_MS, paint((t) => { scene.current.camera = t; }));
        inFlight.current = false;
      },
      flyOut: async (chapter) => {
        scene.current.chapter = chapter;
        scene.current.assembled = 1;
        scene.current.camera = 1;
        inFlight.current = true;
        changeStage("house");
        flying(true);
        drawRef.current();
        await animate(FLY_MS, paint((t) => { scene.current.camera = 1 - t; }));
        flying(false);
        inFlight.current = false;
      },
      reset: () => {
        scene.current.camera = 0;
        flying(false);
        drawRef.current();
      },
    };
    return () => {
      heroBridge.current = null;
    };
  }, [changeStage]);

  // Wer wegscrollt, ohne die Stadt zu verwandeln, sieht beim Zurückkommen das Haus.
  useEffect(() => {
    const onScroll = () => {
      const hero = root.current;
      if (!hero) return;
      // Nach einem Flug steht die Kamera im Fenster. Wer von Hand zurückscrollt, sieht wieder das ganze Haus.
      if (scene.current.camera === 1 && !inFlight.current && window.scrollY < hero.offsetHeight) {
        scene.current.camera = 0;
        hero.dataset.flying = "false";
        drawRef.current();
      }
      if (stageRef.current === "house" || window.scrollY < hero.offsetHeight * 0.6) return;
      scene.current.grown = 1;
      scene.current.assembled = 1;
      changeStage("house");
      drawRef.current();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [changeStage]);

  const position = (col: number, row: number, w: number, h: number): CSSProperties => ({
    left: `${(col / COLS) * 100}%`,
    top: `${(row / ROWS) * 100}%`,
    width: `${(w / COLS) * 100}%`,
    height: `${(h / ROWS) * 100}%`,
  });

  return (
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
              Häuser ansehen
            </Link>
          </nav>
        </div>
      </div>
      <div className="hero-ticker"><Ticker /></div>
    </section>
  );
}
