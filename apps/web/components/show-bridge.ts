/** Verbindung zwischen der Tastensteuerung und dem Haus des Startscreens. Das Haus trägt sich beim Laden ein. */
export interface HeroControls {
  stage: () => "city" | "house";
  assemble: () => Promise<void>;
  disassemble: () => Promise<void>;
  /** Fährt die Kamera von Fenster zu Fenster. null ist das ganze Haus. arrive springt zum Ziel, solange die Fläche es verdeckt. */
  fly: (from: string | null, to: string | null, arrive: () => void) => Promise<void>;
}

export const heroBridge: { current: HeroControls | null } = { current: null };
