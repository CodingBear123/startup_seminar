import type { CSSProperties } from "react";
import Link from "next/link";
import { distributionYieldBp, formatMoney, formatPercent, fundingStatus, type FundingStatus } from "@seminar/domain";
import type { Property } from "@/lib/store";
import { FallOnView } from "./fall-on-view";
import { BUILD_MS, Mosaic } from "./mosaic";

const STATUS_TEXT: Record<FundingStatus, string> = {
  collecting: "Sammelt bis zum Mindestziel",
  minimum_reached: "Mindestziel erreicht",
  fully_funded: "Voll finanziert",
};

export function statusText(property: Property): string {
  return STATUS_TEXT[fundingStatus(property)];
}

/** Bestand mit Baujahr, Neubau mit dem Jahr des Bezugs. */
export function ageText(property: Property): string {
  return property.kind === "neubau" ? `Neubau, Bezug ${property.builtYear}` : `Baujahr ${property.builtYear}`;
}

/** Kurzstatus unter dem Haus: Beim Neubau zählt der Bezug. */
export function streetStatus(property: Property): string {
  return property.kind === "neubau" ? `Neubau, Bezug ${property.builtYear}` : statusText(property);
}

export function fundedPercent(property: Property): string {
  return formatPercent(Math.floor((property.sharesSold / property.sharesOffered) * 10_000), 0);
}

export function minimumPercent(property: Property): string {
  return formatPercent(Math.round((property.sharesMinimum / property.sharesOffered) * 10_000), 0);
}

export function HouseMosaic({
  property,
  ownShares,
  fall,
  fallFromShares,
  fallDelay,
  className,
}: {
  property: Property;
  ownShares?: number;
  fall?: boolean;
  fallFromShares?: number;
  fallDelay?: number;
  className?: string;
}) {
  const own = ownShares ? `, davon ${ownShares} deine eigenen Anteile` : "";
  return (
    <Mosaic
      seed={property.slug}
      floors={property.floors}
      unitsPerFloor={property.unitsPerFloor}
      palette={property.palette}
      sharesSold={property.sharesSold}
      sharesMinimum={property.sharesMinimum}
      sharesOffered={property.sharesOffered}
      ownShares={ownShares}
      fall={fall}
      fallFromShares={fallFromShares}
      fallDelay={fallDelay}
      className={className}
      label={`Fassade von ${property.name} aus Steinchen: ${fundedPercent(property)} finanziert, Mindestziel ${minimumPercent(property)}${own}`}
    />
  );
}

/** Das Haus baut sich Reihe für Reihe aus den bezahlten Steinchen auf, sobald es im Bild ist. Die Zahl läuft im gleichen Takt mit. */
export function FallingHouse({
  property,
  ownShares,
  fallDelay = 0,
  showCount = false,
  className,
}: {
  property: Property;
  ownShares?: number;
  fallDelay?: number;
  showCount?: boolean;
  className?: string;
}) {
  const percent = Math.round((property.sharesSold / property.sharesOffered) * 100);
  const countStyle = { "--count-to": percent, "--count-duration": `${BUILD_MS}ms`, animationDelay: `${fallDelay}ms` } as CSSProperties;
  return (
    <FallOnView>
      {showCount ? (
        <p className="fall-count" aria-hidden="true"><span style={countStyle} /> bezahlt</p>
      ) : null}
      <HouseMosaic property={property} ownShares={ownShares} fall fallDelay={fallDelay} className={className} />
    </FallOnView>
  );
}

/** Die Häuser stehen wie in einer Strasse auf einer gemeinsamen Grundlinie. */
export function Street({ properties }: { properties: Property[] }) {
  return (
    <ul className="street">
      {properties.map((property, index) => (
        <li key={property.id}>
          <Link href={`/haeuser/${property.slug}`} className="street-house">
            <FallingHouse property={property} fallDelay={index * 220} className="mosaic-street" />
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
  );
}

export function Doorbell({ names, ownName }: { names: string[]; ownName?: string | null }) {
  return (
    <figure className="doorbell">
      <figcaption>Klingelschild</figcaption>
      <ul>
        {ownName ? (
          <li className="doorbell-own"><span className="bell" aria-hidden="true" />{ownName} (du)</li>
        ) : null}
        {names.map((name) => (
          <li key={name}><span className="bell" aria-hidden="true" />{name}</li>
        ))}
      </ul>
    </figure>
  );
}
