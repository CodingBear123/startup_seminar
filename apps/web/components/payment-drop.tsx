"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { formatMoney, formatPercent } from "@seminar/domain";
import type { Property } from "@/lib/store";
import { HouseMosaic } from "./house";
import { fallPlan, filledTiles, sharesPerTile } from "./mosaic";
import { useMotionAllowed } from "./use-motion-allowed";

const START_DELAY = 520;
const COUNT_DURATION = 700;

/** Ganzseitiger Moment nach dem Kauf: Die bezahlten Steinchen fallen auf das Haus, der Stand läuft mit. */
export function PaymentDrop({ property, shares, ownShares }: { property: Property; shares: number; ownShares: number }) {
  const motionAllowed = useMotionAllowed();
  const [closed, setClosed] = useState(false);
  const open = motionAllowed && !closed;
  const [shown, setShown] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  const before = Math.max(0, property.sharesSold - shares);
  const { floors, unitsPerFloor, palette, sharesOffered, sharesMinimum, sharePriceMinor } = property;
  const filledBefore = filledTiles(floors, unitsPerFloor, palette, before, sharesOffered);
  const filledAfter = filledTiles(floors, unitsPerFloor, palette, property.sharesSold, sharesOffered);
  const plan = fallPlan(Math.max(1, filledAfter - filledBefore));
  const landing = START_DELAY + plan.landing;
  const reachedMinimum = before < sharesMinimum && property.sharesSold >= sharesMinimum;
  const perTile = sharesPerTile(floors, unitsPerFloor, palette, sharesOffered);
  const current = Math.round(before + (property.sharesSold - before) * shown);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - started - landing) / COUNT_DURATION));
      setShown(1 - (1 - progress) ** 3);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.style.overflow = "";
    };
  }, [open, landing]);

  if (!open) return null;

  const close = () => {
    setClosed(true);
    // Ein Neuladen soll den Moment nicht wiederholen.
    window.history.replaceState(null, "", "/portfolio");
  };

  return (
    <div
      className="drop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drop-title"
      style={{ "--land": `${landing}ms` } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
        if (event.key === "Tab") event.preventDefault();
      }}
    >
      <div className="drop-house">
        <HouseMosaic property={property} ownShares={ownShares} fall fallFromShares={before} fallDelay={START_DELAY} className="mosaic-drop" />
      </div>
      <div className="drop-text">
        <h2 id="drop-title">Zahlung eingegangen: {shares} {shares === 1 ? "Anteil" : "Anteile"} an {property.name}</h2>
        <p className="drop-amount" aria-hidden="true">{formatPercent(Math.floor((current / sharesOffered) * 10_000), 1)}</p>
        <p className="drop-sum">{formatMoney(current * sharePriceMinor, "CHF")} von {formatMoney(sharesOffered * sharePriceMinor, "CHF")} bezahlt</p>
        {reachedMinimum ? <p className="drop-goal drop-after">Mindestziel erreicht</p> : null}
        <p className="drop-note drop-after">Ein Steinchen steht für rund {perTile} Anteile, gelb sind deine. In der Demo fliesst kein Geld.</p>
        <button ref={closeRef} type="button" className="button drop-after" onClick={close}>Weiter zum Portfolio</button>
      </div>
    </div>
  );
}
