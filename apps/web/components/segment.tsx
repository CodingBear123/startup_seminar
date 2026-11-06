import type { CSSProperties, ReactNode } from "react";
import { CHAPTERS } from "@/lib/pitch";

/** Ein bildschirmfüllender Abschnitt in seiner Farbe. Jedes Wort des Titels klappt beim Eintritt einzeln auf. */
export function Segment({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const chapter = CHAPTERS.find((item) => item.id === id)!;
  const style = { "--bg": chapter.bg, "--fg": chapter.fg } as CSSProperties;
  return (
    <section id={id} className="seg" style={style} aria-labelledby={`${id}-title`}>
      <div className="seg-inner">
        <h2 id={`${id}-title`}>
          {title.split(" ").map((word, index) => (
            <span key={index}>
              <span className="seg-word" style={{ "--i": index } as CSSProperties}>{word}</span>{" "}
            </span>
          ))}
        </h2>
        {children}
      </div>
    </section>
  );
}
