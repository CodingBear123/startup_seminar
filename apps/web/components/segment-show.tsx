"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FLOOR_PLAN, HOUSES_SLOT } from "@/lib/house-plan";
import { CHAPTERS } from "@/lib/pitch";
import { heroBridge } from "./show-bridge";

const GLIDE = 700;
const TOLERANCE = 4;
const KEYS: Record<string, 1 | -1> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };
const STYLE_KEY = "tessera-uebergang";

type Transition = "fahrt" | "blende";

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

// Der Platz in der Kopfzeile ändert sich nie, nur auf dem Server gibt es ihn noch nicht.
const subscribeNever = () => () => {};
const findSlot = () => document.getElementById("show-slot");
const noSlot = () => null;

/** Die Reserve, falls ein Beamer bei der Kamerafahrt ruckelt: Die Zielfarbe blendet über und wieder weg. */
async function colorFade(color: string, arrive: () => void) {
  const overlay = document.createElement("div");
  overlay.className = "wipe";
  overlay.style.background = color;
  document.body.append(overlay);
  await overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out", fill: "both" }).finished;
  arrive();
  await overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-out", fill: "both" }).finished;
  overlay.remove();
}

/** Das Haus im Kleinen in der Kopfzeile: gefüllt ist gezeigt, gelb ist hier, umrandet kommt noch. Der Klick führt zurück zum ganzen Haus. */
function FloorPlan({ active }: { active: number }) {
  const chapter = active > 0 ? CHAPTERS[active - 1] : null;
  const status = chapter ? `${chapter.label}, Kapitel ${active} von ${CHAPTERS.length}` : "Übersicht";
  return (
    <a href="#start" data-goto="start" className="floorplan" aria-label={`Zurück zum ganzen Haus. Du bist hier: ${status}`}>
      {chapter ? (
        <span className="floorplan-text">
          <b key={chapter.id}>{chapter.label}</b>
          <small>{active} von {CHAPTERS.length}</small>
        </span>
      ) : null}
      <svg viewBox="0 0 38 40" aria-hidden="true">
        <path d="M0 7h38v3H0zM27 1h8v6h-8z" className="floorplan-roof" />
        {FLOOR_PLAN.map((item, index) => (
          <rect
            key={item.chapter.id}
            x={1 + item.column * 13}
            y={12 + item.floor * 10}
            width="10"
            height="8"
            className={index + 1 === active ? "is-here" : index + 1 < active ? "is-done" : undefined}
          />
        ))}
        <rect x={1 + HOUSES_SLOT.column * 13} y={12 + HOUSES_SLOT.floor * 10} width="10" height="8" className="floorplan-houses" />
      </svg>
    </a>
  );
}

/**
 * Führt durch die Präsentation. Pfeile und Bild hoch/runter (auch Presenter) fahren zum nächsten Fenster, Pos1 und Esc zum ganzen Haus.
 * Nach dem letzten Kapitel fährt die Kamera ebenfalls hinaus: Das ganze Haus ist der Schluss. Die Taste T wechselt zur Überblendung.
 */
export function SegmentShow() {
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState("");
  const slot = useSyncExternalStore(subscribeNever, findSlot, noSlot);
  const transition = useRef<Transition>("fahrt");
  const busy = useRef(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STYLE_KEY) === "blende") transition.current = "blende";
    } catch {
      // Ohne Speicher gilt die Kamerafahrt.
    }

    const sections = sectionsOf();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("is-active", entry.isIntersecting);
          if (entry.isIntersecting && !busy.current) setActive(sections.indexOf(entry.target as HTMLElement));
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
      const arrive = () => jump(topOf(section));
      if (reduced()) {
        arrive();
        return;
      }
      setActive(target);
      void run(async () => {
        // Kommt man über einen Link mitten in die Seite, steht oben noch die Stadt. Dann blendet es über, statt erst das Haus zu bauen.
        const cityAbove = from !== 0 && hero?.stage() === "city";
        if (transition.current === "blende" || !hero || cityAbove) {
          if (target !== 0 && !cityAbove && hero?.stage() === "city") await hero.assemble();
          const color = getComputedStyle(section).getPropertyValue("--bg").trim() || "#f3f5f1";
          await colorFade(color, arrive);
          return;
        }
        if (hero.stage() === "city") await hero.assemble();
        await hero.fly(from === 0 ? null : sections[from]!.id, target === 0 ? null : section.id, arrive);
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
      // Nach dem letzten Fenster geht es wieder hinaus zum ganzen Haus.
      const target = index + direction;
      goTo(target >= sections.length ? 0 : Math.max(target, 0));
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
        transition.current = transition.current === "fahrt" ? "blende" : "fahrt";
        setNotice(transition.current === "fahrt" ? "Übergang: Kamerafahrt" : "Übergang: Überblendung");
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
    // In der Capture-Phase, damit Next.js die Tabs nicht selbst als Seitenwechsel behandelt.
    document.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  // Der Tab des sichtbaren Abschnitts ist markiert.
  useEffect(() => {
    const id = active > 0 ? CHAPTERS[active - 1]?.id : undefined;
    for (const tab of document.querySelectorAll<HTMLAnchorElement>(".chapter-tabs a")) {
      if (tab.dataset.goto === id) tab.setAttribute("aria-current", "location");
      else tab.removeAttribute("aria-current");
    }
  }, [active]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <>
      {slot ? createPortal(<FloorPlan active={active} />, slot) : null}
      {notice ? <p className="show-notice">{notice}</p> : null}
    </>
  );
}
