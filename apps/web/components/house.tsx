import Link from "next/link";
import { distributionYieldBp, formatMoney, formatPercent, fundingStatus, type FundingStatus } from "@seminar/domain";
import type { Property } from "@/lib/store";
import { Mosaic } from "./mosaic";

const STATUS_TEXT: Record<FundingStatus, string> = {
  collecting: "Sammelt bis zum Mindestziel",
  minimum_reached: "Mindestziel erreicht",
  fully_funded: "Voll finanziert",
};

export function statusText(property: Property): string {
  return STATUS_TEXT[fundingStatus(property)];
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
  animate,
  highlightOwn,
  className,
}: {
  property: Property;
  ownShares?: number;
  animate?: boolean;
  highlightOwn?: boolean;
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
      animate={animate}
      highlightOwn={highlightOwn}
      className={className}
      label={`Fassade von ${property.name} aus Steinchen: ${fundedPercent(property)} finanziert, Mindestziel ${minimumPercent(property)}${own}`}
    />
  );
}

/** Die Häuser stehen wie in einer Strasse auf einer gemeinsamen Grundlinie. */
export function Street({ properties }: { properties: Property[] }) {
  return (
    <ul className="street">
      {properties.map((property) => (
        <li key={property.id}>
          <Link href={`/haeuser/${property.slug}`} className="street-house">
            <HouseMosaic property={property} className="mosaic-street" />
            <span className="street-name">{property.name}</span>
            <span className="street-city">{property.postalCode} {property.city}</span>
            <dl className="facts">
              <div><dt>Ausschüttung</dt><dd>{formatPercent(distributionYieldBp(property))}</dd></div>
              <div><dt>Pro Anteil</dt><dd>{formatMoney(property.sharePriceMinor, "CHF")}</dd></div>
              <div><dt>Finanziert</dt><dd>{fundedPercent(property)}</dd></div>
            </dl>
            <span className="street-status">{statusText(property)}</span>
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
