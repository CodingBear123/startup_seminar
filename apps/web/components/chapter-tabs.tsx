import Link from "next/link";
import { CHAPTERS } from "@/lib/pitch";

/** Die Abschnitte der Präsentation als Tabs, auf jeder Seite. Auf der Startseite fährt die Kamera hin, sonst führt der Link zurück zur Startseite. */
export function ChapterTabs() {
  return (
    <nav className="chapter-tabs" aria-label="Abschnitte der Präsentation">
      <ol>
        {CHAPTERS.map((chapter) => (
          <li key={chapter.id}>
            <Link href={`/#${chapter.id}`} data-goto={chapter.id}>{chapter.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
