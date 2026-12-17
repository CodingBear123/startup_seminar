"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FLOOR_PLAN, HOUSES_SLOT } from "@/lib/house-plan";
import { PALETTES, buildFacade, buildHeroFacade, mortar, pieceFill, rng, type Piece } from "@/lib/facade";
import { heroBridge } from "./show-bridge";
import { Ticker } from "./ticker";
import { useReducedMotion } from "./use-motion-allowed";

// Das Haus des Startscreens in Hauseinheiten: drei Stockwerke mit je drei Fenstern, jedes Fenster ist ein Kapitel.
const HOUSE_W = 290;
const HOUSE_H = 344;
const ROOF_H = 38;
const WINDOW_W = 70;
const WINDOW_H = 48;
const PITCH_X = 90;
const PITCH_Y = 74;
const FIRST_X = 20;
const FIRST_Y = 58;
const DOOR_W = 90;
const DOOR_H = 48;
const DOOR_X = (HOUSE_W - DOOR_W) / 2;
const DOOR_Y = 289;

const WINDOWS = FLOOR_PLAN.map(({ chapter, floor, column }) => ({
  chapter,
  x: FIRST_X + column * PITCH_X,
  y: FIRST_Y + floor * PITCH_Y,
}));

// Das Fenster nach dem letzten Kapitel führt zu den Häusern.
const HOUSES_WINDOW = { x: FIRST_X + HOUSES_SLOT.column * PITCH_X, y: FIRST_Y + HOUSES_SLOT.floor * PITCH_Y };

const CAST = 7;
const CAST_COLOR = "rgba(22, 32, 43, 0.2)";
const DOOR = "#8a2c35";
const ENTRANCE = "#2f3a42";
const PLASTER = "#f3f5f1";
const DOOR_LABEL = "Immobilien ansehen";
const CITY_PALETTES = ["verdigris", "brick", "slate", "ochre"];

const ASSEMBLE_MS = 1900;
const HOP_MS = 1150;
const HUB_MS = 1350;
const SPREAD = 0.8;
const RAMP_STEPS = 24;
// Bahn der Kamera nach van Wijk und Nuij: Sie zoomt gerade so weit heraus, wie der Weg es verlangt.
const RHO = Math.SQRT2;

type Rgb = [number, number, number];
interface Camera { x: number; y: number; w: number }
interface Batch { fill: string; path: Path2D }
interface Lamp { path: Path2D; off: string; phase: number; speed: number }
interface CityHouse { x: number; y: number; scale: number; batches: Batch[]; lamps: Lamp[]; mortar: string; outline: Path2D }
interface Slot { x: number; y: number; size: number; fill: string }

const toRgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(Math.max(t, 0), 1);
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function fade(el: HTMLElement, from: number, to: number, duration: number) {
  el.style.opacity = String(to);
  return el.animate([{ opacity: from }, { opacity: to }], { duration, easing: "ease-out" }).finished;
}

function heroFacade() {
  return buildHeroFacade(
    HOUSE_W,
    HOUSE_H,
    [
      ...WINDOWS.map((w) => ({ id: w.chapter.id, fill: w.chapter.bg, x: w.x, y: w.y, w: WINDOW_W, h: WINDOW_H })),
      { id: "haeuser", fill: DOOR, x: HOUSES_WINDOW.x, y: HOUSES_WINDOW.y, w: WINDOW_W, h: WINDOW_H },
      { id: "door", fill: ENTRANCE, x: DOOR_X, y: DOOR_Y, w: DOOR_W, h: DOOR_H },
    ],
    ROOF_H,
  );
}

const batchesOf = (palette: string, pieces: Piece[]) => {
  const groups = new Map<string, string[]>();
  for (const piece of pieces) {
    const fill = pieceFill(palette, piece);
    const list = groups.get(fill);
    if (list) list.push(piece.d);
    else groups.set(fill, [piece.d]);
  }
  return [...groups].map(([fill, parts]): Batch => ({ fill, path: new Path2D(parts.join("")) }));
};

/** Die Stadt: eine Häuserzeile aus denselben Bauarten wie die Inserate, auf einer gemeinsamen Strasse. */
function buildCity(width: number, height: number) {
  const random = rng("stadt");
  const scale = Math.max(height / 900, 0.42);
  const houses: CityHouse[] = [];
  const slots: Slot[] = [];
  let x = -12 * scale;
  let index = 0;
  while (x < width) {
    const palette = CITY_PALETTES[index % CITY_PALETTES.length]!;
    const units = 2 + (random() < 0.5 ? 1 : 0);
    // Links oben bleibt Platz für den Text, deshalb sind die Häuser dort niedriger.
    const limit = (x < width * 0.62 || width < 900 ? 0.3 : 0.66) * height;
    let floors = 2 + Math.floor(random() * 5);
    while (floors > 1 && buildFacade(floors, units, palette).height * scale > limit) floors -= 1;
    const facade = buildFacade(floors, units, palette);
    const y = height - facade.height * scale;
    // Immer das ganze Fenster: Alle Scheiben eines Fensters gehen zusammen aus.
    const lamps: Lamp[] = [];
    if (palette !== "ochre") {
      const windows = new Map<string, string[]>();
      for (const piece of facade.pieces) {
        if (piece.kind !== "window") continue;
        const key = `${Math.round((piece.x - 4) / 50)}-${Math.round((piece.y - 10) / 60)}`;
        windows.set(key, [...(windows.get(key) ?? []), piece.d]);
      }
      for (const parts of windows.values()) {
        lamps.push({ path: new Path2D(parts.join("")), off: PALETTES[palette]!.roof[1]!, phase: random() * 6.28, speed: 0.0003 + random() * 0.0005 });
      }
    }
    houses.push({ x, y, scale, batches: batchesOf(palette, facade.pieces), lamps, mortar: mortar(palette), outline: new Path2D(facade.outline) });
    for (const piece of facade.pieces) {
      slots.push({ x: x + (piece.x + piece.w / 2) * scale, y: y + (piece.y + piece.h / 2) * scale, size: Math.max(piece.w, piece.h) * scale, fill: pieceFill(palette, piece) });
    }
    x += facade.width * scale + (random() < 0.35 ? 8 * scale : 0);
    index += 1;
  }
  return { houses, slots };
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
    const facade = heroFacade();
    const pieces = facade.pieces;
    const piecePaths = pieces.map((piece) => new Path2D(piece.d));
    const pieceFills = pieces.map((piece) => pieceFill("verdigris", piece));
    const houseBatches = batchesOf("verdigris", pieces);
    const houseOutline = new Path2D(facade.outline);
    const houseMortar = facade.mortar ?? mortar("verdigris");
    const houseOverlay = (facade.overlay ?? []).map(({ fill, d }) => ({ fill, path: new Path2D(d) }));
    const houseGlass = (facade.glass ?? []).map(({ fill, d }) => ({ fill, path: new Path2D(d) }));
    const random = rng("drehung");
    // Das Haus wächst von unten nach oben, wie auf dem Bau.
    const extras = pieces.map((piece) => ({ wave: ((HOUSE_H - piece.y) / HOUSE_H) * 0.88 + random() * 0.12 }));
    // Von links nach rechts sortiert: Die Stücke kreuzen sich nicht und fliessen wie ein Strom zum Haus.
    const flow = pieces.map((_, index) => index).sort((a, b) => pieces[a]!.x - pieces[b]!.x || pieces[a]!.y - pieces[b]!.y);
    const scene = { assembled: reduce ? 1 : 0, grown: reduce ? 1 : 0 };
    let stageNow: "city" | "house" = reduce ? "house" : "city";
    let assembling = Promise.resolve();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let unit = 1;
    let originX = 0;
    let originY = 0;
    let city = buildCity(800, 600);
    let starts: Slot[] = [];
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
      labels = new Map([...WINDOWS.map((w) => [w.chapter.id, fit(w.chapter.label.replace(/ (\S{1,2})$/, "\u00A0$1"), 760)] as const), ["door", fit(DOOR_LABEL, 760)] as const]);
    };

    const layout = () => {
      const area = heroEl.getBoundingClientRect();
      const house = box.current!.getBoundingClientRect();
      width = area.width;
      height = area.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      heroEl.width = Math.round(width * dpr);
      heroEl.height = Math.round(height * dpr);
      unit = house.width / HOUSE_W;
      originX = house.left - area.left;
      originY = house.top - area.top;
      city = buildCity(width, height);
      const sorted = [...city.slots].sort((a, b) => a.x - b.x || a.y - b.y);
      starts = new Array(pieces.length);
      flow.forEach((pieceIndex, position) => {
        starts[pieceIndex] = sorted[Math.floor((position * sorted.length) / pieces.length)]!;
      });
      wrapLabels();
    };

    const drawLabel = (ctx: CanvasRenderingContext2D, lines: string[], color: string, x: number, y: number, w: number, viewW: number, alpha: number) => {
      // Füllt das Fenster fast den Bildschirm, ist die Beschriftung schon verschwunden.
      const visible = alpha * clamp((0.9 - w / viewW) / 0.3);
      if (visible <= 0) return;
      const size = w / 9;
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
      const houseAt = () => ctx.setTransform(dpr * scale * unit, 0, 0, dpr * scale * unit, dpr * (offsetX + originX * scale), dpr * (offsetY + originY * scale));

      // Fährt die Kamera ins Fenster, wird die Tiefe zur reinen Farbe des Kapitels.
      const glassAlpha = clamp((0.55 - (WINDOW_W * scale * unit) / viewW) / 0.25);
      const paintLight = () => {
        for (const { fill, path } of houseOverlay) {
          ctx.fillStyle = fill;
          ctx.fill(path);
        }
        if (glassAlpha <= 0) return;
        const outer = ctx.globalAlpha;
        ctx.globalAlpha = outer * glassAlpha;
        for (const { fill, path } of houseGlass) {
          ctx.fillStyle = fill;
          ctx.fill(path);
        }
        ctx.globalAlpha = outer;
      };
      // Das Haus wirft einen harten Schatten nach rechts: So hebt es sich von der Seite ab.
      const paintCast = () => {
        ctx.save();
        ctx.translate(CAST, 0);
        ctx.fillStyle = CAST_COLOR;
        ctx.fill(houseOutline);
        ctx.restore();
      };

      if (assembled >= 1) {
        // Das fertige Haus steht still oder die Kamera bewegt sich: Pro Farbe ein einziger Pfad.
        houseAt();
        paintCast();
        ctx.fillStyle = houseMortar;
        ctx.fill(houseOutline);
        for (const { fill, path } of houseBatches) {
          ctx.fillStyle = fill;
          ctx.fill(path);
        }
        paintLight();
      } else {
        // Die Stadt löst sich auf, während ihre Stücke zum Haus fliegen.
        const cityAlpha = 1 - smooth(clamp(assembled / 0.5));
        if (cityAlpha > 0) {
          ctx.globalAlpha = cityAlpha;
          for (const house of city.houses) {
            const risen = (1 - smooth(clamp(grown * 1.5 - (house.x / width) * 0.5))) * (height - house.y + 20);
            ctx.setTransform(dpr * house.scale, 0, 0, dpr * house.scale, dpr * house.x, dpr * (house.y + risen));
            ctx.fillStyle = house.mortar;
            ctx.fill(house.outline);
            for (const { fill, path } of house.batches) {
              ctx.fillStyle = fill;
              ctx.fill(path);
            }
            if (assembled === 0) {
              for (const lamp of house.lamps) {
                if (Math.sin(now * lamp.speed + lamp.phase) < -0.72) {
                  ctx.fillStyle = lamp.off;
                  ctx.fill(lamp.path);
                }
              }
            }
          }
          ctx.globalAlpha = 1;
        }
        const baseAlpha = smooth(clamp((assembled - 0.72) / 0.28));
        if (baseAlpha > 0) {
          houseAt();
          ctx.globalAlpha = baseAlpha;
          paintCast();
          ctx.fillStyle = houseMortar;
          ctx.fill(houseOutline);
          ctx.globalAlpha = 1;
        }
        let current = "";
        for (let i = 0; i < pieces.length; i++) {
          const piece = pieces[i]!;
          const start = starts[i]!;
          const p = inOut(clamp(assembled * (1 + SPREAD) - extras[i]!.wave * SPREAD));
          if (p <= 0) continue;
          const centerX = piece.x + piece.w / 2;
          const centerY = piece.y + piece.h / 2;
          const from = start.size / Math.max(piece.w, piece.h);
          const k = from + (unit - from) * p;
          const x = start.x + (originX + centerX * unit - start.x) * p;
          const y = start.y + (originY + centerY * unit - start.y) * p - Math.sin(Math.PI * p) * 0.05 * height;
          const color = ramp(start.fill, pieceFills[i]!)[Math.round(clamp((p - 0.45) / 0.55) * RAMP_STEPS)]!;
          if (color !== current) {
            ctx.fillStyle = color;
            current = color;
          }
          ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (x - k * centerX), dpr * (y - k * centerY));
          ctx.fill(piecePaths[i]!);
        }
        const lightAlpha = smooth(clamp((assembled - 0.85) / 0.15));
        if (lightAlpha > 0) {
          houseAt();
          ctx.globalAlpha = lightAlpha;
          paintLight();
          ctx.globalAlpha = 1;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const labelAlpha = smooth(clamp((assembled - 0.86) / 0.14));
      if (labelAlpha > 0) {
        const px = unit * scale;
        const placeX = (value: number) => offsetX + (originX + value * unit) * scale;
        const placeY = (value: number) => offsetY + (originY + value * unit) * scale;
        for (const item of WINDOWS) {
          const left = placeX(item.x);
          const top = placeY(item.y);
          const w = WINDOW_W * px;
          const h = WINDOW_H * px;
          if (left > viewW || top > viewH || left + w < 0 || top + h < 0) continue;
          drawLabel(ctx, labels.get(item.chapter.id) ?? [], item.chapter.fg, left + w / 2, top + h / 2, w, viewW, labelAlpha);
        }
        const left = placeX(HOUSES_WINDOW.x);
        const top = placeY(HOUSES_WINDOW.y);
        const w = WINDOW_W * px;
        if (left < viewW && top < viewH && left + w > 0) drawLabel(ctx, labels.get("door") ?? [], "#ffffff", left + w / 2, top + (WINDOW_H * px) / 2, w, viewW, labelAlpha);
      }
    };

    const paintHero = (now?: number) => paint(heroCtx, width, height, { x: width / 2, y: height / 2, w: width }, now);

    const cameraFor = (chapter: string | null, viewW: number, viewH: number): Camera => {
      const target = WINDOWS.find((w) => w.chapter.id === chapter);
      if (!target) return { x: viewW / 2, y: viewH / 2, w: viewW };
      const winW = WINDOW_W * unit;
      const winH = WINDOW_H * unit;
      // Etwas mehr als bildfüllend, damit vom Rand der Fläche nichts zu sehen ist.
      return { x: originX + target.x * unit + winW / 2, y: originY + target.y * unit + winH / 2, w: viewW / (Math.max(viewW / winW, viewH / winH) * 1.04) };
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

  const position = (x: number, y: number, w: number, h: number): CSSProperties => ({
    left: `${(x / HOUSE_W) * 100}%`,
    top: `${(y / HOUSE_H) * 100}%`,
    width: `${(w / HOUSE_W) * 100}%`,
    height: `${(h / HOUSE_H) * 100}%`,
  });

  return (
    <>
      <canvas ref={flight} className="flight" aria-hidden="true" />
      <section id="start" ref={root} className="hero" data-stage={stage} data-flying="false" aria-labelledby="start-title">
        <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />

        <div className="hero-main">
          <div className="hero-text">
            <h1 id="start-title" className="hero-title">Ab CHF&nbsp;50 zum<br />Immobilieninvestor.</h1>
            <p>Knapp zwei Drittel der Haushalte in der Schweiz (64 %) wohnen zur Miete und profitieren nicht von steigenden Immobilienwerten. Hier wählst du die Immobilie selbst und erhältst deinen Teil der Mieten und des Wertzuwachses.</p>
            <div className="hero-action">
              <button type="button" className="button hero-start" onClick={() => void heroBridge.current?.assemble()}>Immobilien ansehen</button>
              <p className="hero-hint">Klicke auf ein Fenster.</p>
            </div>
          </div>
          <div ref={box} className="hero-box">
            <nav className="hero-windows" aria-label="Abschnitte der Startseite">
              {WINDOWS.map(({ chapter, x, y }) => (
                <a
                  key={chapter.id}
                  href={`#${chapter.id}`}
                  data-goto={chapter.id}
                  className="hero-window"
                  style={{ ...position(x, y, WINDOW_W, WINDOW_H), "--bg": chapter.bg, "--fg": chapter.fg } as CSSProperties}
                >
                  {chapter.label}
                </a>
              ))}
              <Link href="/haeuser" className="hero-window hero-door" style={{ ...position(HOUSES_WINDOW.x, HOUSES_WINDOW.y, WINDOW_W, WINDOW_H), "--bg": DOOR, "--fg": "#ffffff" } as CSSProperties}>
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
