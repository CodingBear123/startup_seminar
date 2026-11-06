/** Verbindung zwischen der Tastensteuerung und dem Startscreen. Der Startscreen trägt sich beim Laden ein. */
export interface HeroControls {
  stage: () => "city" | "house";
  assemble: () => Promise<void>;
  disassemble: () => Promise<void>;
  flyIn: (chapterId: string) => Promise<void>;
  flyOut: (chapterId: string) => Promise<void>;
  reset: () => void;
}

export const heroBridge: { current: HeroControls | null } = { current: null };
