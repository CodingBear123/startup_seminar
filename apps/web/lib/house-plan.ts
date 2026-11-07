import { CHAPTERS } from "./pitch";

/**
 * Die Fenster sind die Kapitel, in Schlangenlinie von oben nach unten angeordnet.
 * So liegt das nächste Kapitel immer direkt neben dem aktuellen, und die Kamera fährt nur kurze Wege.
 */
export const FLOOR_PLAN = CHAPTERS.map((chapter, index) => {
  const floor = Math.floor(index / 3);
  const place = index % 3;
  return { chapter, floor, column: floor % 2 === 0 ? place : 2 - place };
});

/** Das letzte Fenster im Raster führt zu den Häusern. */
export const HOUSES_SLOT = (() => {
  const index = FLOOR_PLAN.length;
  const floor = Math.floor(index / 3);
  const place = index % 3;
  return { floor, column: floor % 2 === 0 ? place : 2 - place };
})();
