"use client";

import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "@/lib/pitch";
import { heroBridge } from "./show-bridge";

const GLIDE = 700;
const TOLERANCE = 4;
const KEYS: Record<string, 1 | -1> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
const ACCENTS = ["#3f8577", "#94403a", "#55779b", "#c99f4a", "#f3f5f1", "#16202b"];
const STYLE_KEY = "tessera-uebergang";

type Transition = "mosaik" | "flut";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sectionsOf = () => [...document.querySelectorAll<HTMLElement>(".segments > section")];
const headerHeight = () => document.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;

function topOf(section: HTMLElement) {
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  return Math.max(Math.min(section.getBoundingClientRect().top + window.scrollY - headerHeight(), limit), 0);
}

function currentIndex(sections: HTMLElement[]) {
  const y = window.scrollY;
  const index = sections.findLastIndex((section) => topOf(section) <= y + TOLERANCE);
  return Math.max(index, 0);
}

/** Bedeckt den Bildschirm mit Steinen in der Farbe des Ziels, springt darunter hin und klappt die Steine weg. */
async function mosaicWipe(color: string, direction: 1 | -1, arrive: () => void) {
  const cols = window.innerWidth < 700 ? 8 : 16;
  const rows = Math.ceil((cols * window.innerHeight) / window.innerWidth);
  const overlay = document.createElement("div");
  overlay.className = "wipe";
  overlay.style.gridTemplate = `repeat(${rows}, 1fr) / repeat(${cols}, 1fr)`;
  const tiles: { el: HTMLElement; wave: number }[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const el = document.createElement("i");
      const accent = Math.random() < 0.16 ? ACCENTS[Math.floor(Math.random() * ACCENTS.length)]! : color;
      el.style.background = accent;
      overlay.append(el);
      const fromEdge = direction === 1 ? rows - 1 - row : row;
      tiles.push({ el, wave: (fromEdge / rows) * 0.75 + (col / cols) * 0.25 + Math.random() * 0.06 });
    }
  }
  document.body.append(overlay);
  await Promise.all(tiles.map(({ el, wave }) =>
    el.animate(
      [{ transform: "scale(0) rotate(-70deg)" }, { transform: "scale(1.06) rotate(0deg)" }],
      { duration: 340, delay: wave * 420, easing: "cubic-bezier(.3,1.4,.5,1)", fill: "both" },
    ).finished));
  arrive();
  await Promise.all(tiles.map(({ el, wave }) =>
    el.animate(
      [{ transform: "perspective(600px) rotateY(0deg)", background: el.style.background }, { transform: "perspective(600px) rotateY(90deg)", background: color }],
      { duration: 300, delay: wave * 380, easing: "ease-in", fill: "both" },
    ).finished));
  overlay.remove();
}

/** Die Reserve, falls der Beamer beim Mosaik ruckelt: eine Farbe breitet sich als Kreis aus. Nur eine einzige Fläche wird bewegt. */
async function colorFlood(color: string, direction: 1 | -1, arrive: () => void) {
  const overlay = document.createElement("div");
  overlay.className = "wipe";
  overlay.style.background = color;
  document.body.append(overlay);
  const at = direction === 1 ? "50% 100%" : "50% 0%";
  await overlay.animate(
    [{ clipPath: `circle(0% at ${at})` }, { clipPath: `circle(130% at ${at})` }],
    { duration: 620, easing: "cubic-bezier(.6,0,.3,1)", fill: "both" },
  ).finished;
  arrive();
  await overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "both" }).finished;
  overlay.remove();
}

/**
 * Führt durch die Präsentation. Pfeile und Bild hoch/runter (auch Presenter) wechseln den Abschnitt, Pos1 und Esc führen zum Startscreen.
 * Die Taste T wechselt zwischen Mosaik und Farbflut.
 */
export function SegmentShow() {
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState("");
  const transition = useRef<Transition>("mosaik");
  const busy = useRef(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STYLE_KEY) === "flut") transition.current = "flut";
    } catch {
      // Ohne Speicher gilt das Mosaik.
    }

    const sections = sectionsOf();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-active", entry.isIntersecting);
          if (entry.isIntersecting) setActive(sections.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach((section) => observer.observe(section));

    let frame = 0;
    const glide = (to: number) => {
      cancelAnimationFrame(frame);
      const from = window.scrollY;
      const started = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - started) / GLIDE, 1);
        jump(from + (to - from) * ease(t));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const run = async (work: () => Promise<void>) => {
      busy.current = true;
      try {
        await work();
      } finally {
        busy.current = false;
      }
    };

    const goTo = (target: number) => {
      const hero = heroBridge.current;
      const from = currentIndex(sections);
      if (target === from) return;
      const section = sections[target]!;
      const chapter = section.id;
      const arrive = () => {
        if (target === 0) hero?.reset();
        jump(topOf(section));
      };
      if (reduced()) {
        arrive();
        return;
      }
      void run(async () => {
        if (from === 0 && hero) {
          if (hero.stage() === "city") await hero.assemble();
          await hero.flyIn(chapter);
          arrive();
          return;
        }
        if (target === 0 && hero && sections[from]?.id) {
          const flight = hero.flyOut(sections[from]!.id);
          jump(0);
          await flight;
          return;
        }
        const color = getComputedStyle(section).getPropertyValue("--bg").trim() || "#123a6b";
        const direction = target > from ? 1 : -1;
        await (transition.current === "flut" ? colorFlood : mosaicWipe)(color, direction, arrive);
      });
    };

    const step = (direction: 1 | -1) => {
      const hero = heroBridge.current;
      const index = currentIndex(sections);
      const y = window.scrollY;
      if (index === 0 && hero) {
        if (direction === 1 && hero.stage() === "city") {
          void run(hero.assemble);
          return;
        }
        if (direction === -1 && y <= TOLERANCE) {
          if (hero.stage() === "house") void run(hero.disassemble);
          return;
        }
      }
      const section = sections[index]!;
      const top = topOf(section);
      const bottom = section.getBoundingClientRect().top + y + section.offsetHeight;
      const height = window.innerHeight;
      if (direction === 1 && bottom > y + height + TOLERANCE) {
        glide(Math.min(y + height * 0.8, bottom - height));
        return;
      }
      if (direction === -1 && y > top + TOLERANCE) {
        glide(Math.max(y - height * 0.8, top));
        return;
      }
      const target = index + direction;
      if (target >= 0 && target < sections.length) goTo(target);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, select, textarea")) return;
      const direction = KEYS[event.key];
      if (direction) {
        event.preventDefault();
        if (!event.repeat && !busy.current) step(direction);
      } else if (event.key === "Home" || event.key === "Escape") {
        event.preventDefault();
        if (!busy.current) goTo(0);
      } else if (event.key.toLowerCase() === "t") {
        transition.current = transition.current === "mosaik" ? "flut" : "mosaik";
        setNotice(transition.current === "mosaik" ? "Übergang: Mosaik" : "Übergang: Farbflut");
        try {
          window.localStorage.setItem(STYLE_KEY, transition.current);
        } catch {
          // Die Wahl gilt dann nur bis zum Neuladen.
        }
      }
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[data-goto], a.wordmark");
      if (!link) return;
      const id = link.dataset.goto;
      const target = id ? sections.findIndex((section) => section.id === id) : 0;
      if (target < 0) return;
      event.preventDefault();
      if (!busy.current) goTo(target);
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <>
      <nav className="rail" aria-label="Abschnitte">
        <a href="#start" data-goto="start" aria-label="Startscreen" aria-current={active === 0 ? "true" : undefined} />
        {CHAPTERS.map((chapter, index) => (
          <a key={chapter.id} href={`#${chapter.id}`} data-goto={chapter.id} aria-label={chapter.label} title={chapter.label} aria-current={active === index + 1 ? "true" : undefined} />
        ))}
      </nav>
      {notice ? <p className="show-notice">{notice}</p> : null}
    </>
  );
}
