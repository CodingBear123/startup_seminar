"use client";

import { useEffect, useState } from "react";
import { WATCHLIST_EVENT } from "@/lib/brand";

/** Merkliste in der Kopfzeile. Sie zählt nur in dieser Sitzung, gespeichert wird nichts. */
export function WatchlistCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const add = () => setCount((current) => current + 1);
    window.addEventListener(WATCHLIST_EVENT, add);
    return () => window.removeEventListener(WATCHLIST_EVENT, add);
  }, []);

  return (
    <span className="watchlist">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12 20.5 4.2 12.6a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 6.9 0l.9.9.9-.9a4.9 4.9 0 0 1 6.9 0 4.9 4.9 0 0 1 0 7z" /></svg>
      <span className="sr-only">Merkliste:</span>
      <span key={count} className="watchlist-count">{count}</span>
    </span>
  );
}
