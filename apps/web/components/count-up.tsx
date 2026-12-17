"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 1700;

/** Zählt die Zahl in einem Text hoch, sobald er im Bild ist. Ohne JavaScript und ohne Bewegung steht der Endwert da. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState(value);

  useEffect(() => {
    const match = /\d+(?:,\d+)?/.exec(value);
    const el = ref.current;
    if (!match || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const decimals = match[0].split(",")[1]?.length ?? 0;
    const end = parseFloat(match[0].replace(",", "."));
    const render = (number: number) => setText(value.replace(match[0], number.toFixed(decimals).replace(".", ",")));
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry?.isIntersecting) return;
      const started = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - started) / DURATION, 1);
        render(end * (1 - (1 - t) ** 4));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [value]);

  return <p ref={ref} className="market-value">{text}</p>;
}
