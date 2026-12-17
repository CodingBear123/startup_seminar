"use client";

import Link from "next/link";
import { useState, type MouseEvent, type ReactNode } from "react";
import { distributionYieldBp, formatMoney, formatPercent } from "@seminar/domain";
import { buildFacade, mortar } from "@/lib/facade";
import type { Property } from "@/lib/store";
import { FallingHouse, ageText, fundedPercent, statusText, streetStatus } from "./house";

const ROOM_COLORS = ["#F4E4BE", "#EFD3A8", "#E7DCC6", "#F2C8A0", "#DCE5D2"];
const FURNITURE = ["#8A2C35", "#123A6B", "#3F8577", "#6F3A2C"];

/** Ein Raum: Boden, Lampe und ein Möbelstück, immer dasselbe für dieselbe Wohnung. */
function roomPaths(x: number, y: number, w: number, h: number, kind: number) {
  const floor = y + h;
  const u = w / 10;
  const v = h / 10;
  const piece = [
    `M${x + u} ${floor - 2 * v}h${5 * u}v-${2 * v}h-${u}v${v}h-${3 * u}v-${v}h-${u}z`, // Sofa
    `M${x + 2 * u} ${floor - v}h${6 * u}v-${v}h-${4.6 * u}v-${v}h-${1.4 * u}z`, // Bett
    `M${x + 2 * u} ${floor - 3 * v}h${6 * u}v${0.6 * v}h-${0.6 * u}v${2.4 * v}h-${0.6 * u}v-${2.4 * v}h-${3.6 * u}v${2.4 * v}h-${0.6 * u}v-${2.4 * v}h-${0.6 * u}z`, // Tisch
    `M${x + 6 * u} ${floor}h${3 * u}v-${6 * v}h-${3 * u}z`, // Schrank
  ][kind % 4]!;
  const lamp = `M${x + w / 2 - 0.4} ${y}h0.8v${2 * v}h-0.8zM${x + w / 2 - 1.8 * u / 2} ${y + 3 * v}l${0.5 * u} -${v}h${0.8 * u}l${0.5 * u} ${v}z`;
  return { piece, lamp };
}

/** Das Innere eines Hauses mit allen Wohnungen, gleich gross wie die Fassade. */
function HouseInside({ property }: { property: Property }) {
  const facade = buildFacade(property.floors, property.unitsPerFloor, property.palette);
  const { x, y, w, h } = facade.interior!;
  const roomW = w / property.unitsPerFloor;
  const roomH = h / property.floors;
  const rooms = Array.from({ length: property.floors * property.unitsPerFloor }, (_, index) => {
    const column = index % property.unitsPerFloor;
    const floor = Math.floor(index / property.unitsPerFloor);
    const rx = x + column * roomW + 0.6;
    const ry = y + floor * roomH + 0.6;
    const rw = roomW - 1.2;
    const rh = roomH - 1.2;
    const kind = column * 3 + floor * 5;
    return { key: index, rx, ry, rw, rh, kind, ...roomPaths(rx, ry, rw, rh, kind) };
  });
  return (
    <svg viewBox={`-2 -2 ${facade.width + 4} ${facade.height + 4}`} className="mosaic mosaic-street swing-inner" style={{ "--cols": facade.width / 10 } as React.CSSProperties} aria-hidden="true">
      <path d={facade.outline} fill="#16202B" />
      {rooms.map((room) => (
        <g key={room.key}>
          <rect x={room.rx} y={room.ry} width={room.rw} height={room.rh} fill={ROOM_COLORS[room.kind % ROOM_COLORS.length]} />
          <path d={room.piece} fill={FURNITURE[room.kind % FURNITURE.length]} />
          <path d={room.lamp} fill="#16202B" />
        </g>
      ))}
      <rect x={x} y={y + h} width={w} height={facade.height - y - h} fill={mortar(property.palette)} />
    </svg>
  );
}

/** Die Häuser im Pitch: Ein Klick auf ein Haus oder einen Punkt auf der Karte klappt die Fassade auf und zeigt die Wohnungen. */
export function HouseExplorer({ properties, children }: { properties: Property[]; children: ReactNode }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const open = properties.find((property) => property.slug === openSlug);

  // In der Capture-Phase, damit der Link das Ziel gar nicht erst öffnet.
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    // Auf dem Handy liegt die Spalte mit den Angaben weit weg vom Haus: Dort führt der Klick direkt zum Haus.
    if (!window.matchMedia("(min-width: 56.01rem)").matches) return;
    const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href^='/haeuser/']:not(.explorer-go)");
    if (!link) return;
    const slug = link.getAttribute("href")!.split("/").pop()!;
    event.preventDefault();
    setOpenSlug((current) => (current === slug ? null : slug));
  };

  return (
    <div className={open ? "map-street explorer has-open" : "map-street explorer"} onClickCapture={onClick}>
      {open ? (
        <div className="explorer-panel" key={open.slug} aria-live="polite">
          <h3>{open.name}</h3>
          <p>{open.street}, {open.postalCode} {open.city}</p>
          <p className="explorer-facts">
            <span>{open.floors * open.unitsPerFloor} Wohnungen</span>
            <span>{ageText(open)}</span>
            <span>{open.floors} Stockwerke</span>
          </p>
          <p>{open.summary}</p>
          <p>{statusText(open)}.</p>
          <div className="explorer-actions">
            <Link href={`/haeuser/${open.slug}`} className="explorer-go">Immobilie ansehen</Link>
            <button type="button" className="explorer-back" onClick={() => setOpenSlug(null)}>Zurück zur Karte</button>
          </div>
        </div>
      ) : children}
      <ul className="street">
        {properties.map((property, index) => (
          <li key={property.id} className={property.slug === openSlug ? "is-open" : undefined}>
            <Link href={`/haeuser/${property.slug}`} className="street-house" aria-expanded={property.slug === openSlug}>
              <span className="swing">
                <HouseInside property={property} />
                <span className="swing-front">
                  <FallingHouse property={property} fallDelay={index * 220} className="mosaic-street" />
                </span>
              </span>
              <span className="street-name">{property.name}</span>
              <span className="street-city">{property.postalCode} {property.city}</span>
              <dl className="facts">
                <div><dt>Ausschüttung</dt><dd>{formatPercent(distributionYieldBp(property))}</dd></div>
                <div><dt>Pro Anteil</dt><dd>{formatMoney(property.sharePriceMinor, "CHF")}</dd></div>
                <div><dt>Finanziert</dt><dd>{fundedPercent(property)}</dd></div>
              </dl>
              <span className="street-status">{streetStatus(property)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
