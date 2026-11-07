"use client";

import { useEffect } from "react";

/** Hält --header auf der echten Höhe der Kopfzeile, damit Abschnitte genau darunter beginnen, auch wenn die Zeile umbricht. */
export function HeaderHeight() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;
    const update = () => document.documentElement.style.setProperty("--header", `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return null;
}
