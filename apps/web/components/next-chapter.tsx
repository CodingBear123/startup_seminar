"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CHAPTERS } from "@/lib/pitch";

/** Nach dem Kauf geht es mit einem Klick oder der Weiter-Taste des Presenters zum nächsten Abschnitt der Präsentation. */
export function NextChapter({ after }: { after: string }) {
  const router = useRouter();
  const index = CHAPTERS.findIndex((chapter) => chapter.id === after);
  const next = CHAPTERS[index + 1] ?? CHAPTERS[0]!;
  const href = `/#${next.id}`;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== "PageDown" && event.key !== "ArrowRight") return;
      if (event.target instanceof Element && event.target.closest("input, select, textarea")) return;
      // Erst zu Ende scrollen, dann weiter zur Präsentation.
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (event.key === "PageDown" && !atEnd) return;
      event.preventDefault();
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, href]);

  return <Link href={href} className="button next-chapter">Weiter zu «{next.label}»</Link>;
}
