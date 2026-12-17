"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Startet den Fall erst, wenn das Haus im Bild ist. */
export function FallOnView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const target = ref.current?.querySelector("svg");
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRunning(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ display: "contents" }} data-fall={running ? "run" : "wait"}>
      {children}
    </div>
  );
}
