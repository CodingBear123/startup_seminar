import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Auf dem Server immer false: Ohne JavaScript bleibt der Endzustand stehen. */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(subscribe, () => !window.matchMedia(REDUCED_MOTION).matches, () => false);
}

/** Auf dem Server immer false, damit die Stadt ohne Sprung im ersten Bild steht. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}
