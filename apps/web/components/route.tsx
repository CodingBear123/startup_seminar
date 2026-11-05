import { ROUTE, routeIndex, STATUS_LABELS, type DealStatus } from "@akkreditiv/domain";

const OFF: DealStatus[] = ["blocked", "disputed"];
const ENDED: DealStatus[] = ["refunded", "split", "expired"];

function state(i: number, at: number, status: DealStatus) {
  if (status === "paid") return i <= at ? "passed" : "";
  if (i < at) return "passed";
  if (i > at) return "";
  if (OFF.includes(status)) return "off";
  if (ENDED.includes(status)) return "ended";
  return "current";
}

/** Der Ablauf eines Deals als Route. Abweichungen zeigt die Station, an der der Deal steht. */
export function Route({ status, previousStatus }: { status: DealStatus; previousStatus?: DealStatus | null }) {
  const at = routeIndex(status, previousStatus);
  const deviates = OFF.includes(status) || ENDED.includes(status);
  return (
    <div className="route-wrap">
    <ol className="route" aria-label={`Ablauf des Deals, aktueller Stand: ${STATUS_LABELS[status]}`}>
      {ROUTE.map((stop, i) => {
        const s = state(i, at, status);
        return (
          <li key={stop.status} className={s} aria-current={i === at ? "step" : undefined}>
            {i === at && deviates ? STATUS_LABELS[status] : stop.label}
          </li>
        );
      })}
    </ol>
    </div>
  );
}

export function RouteMini({ status, previousStatus }: { status: DealStatus; previousStatus?: DealStatus | null }) {
  const at = routeIndex(status, previousStatus);
  return (
    <span className="route-mini" aria-hidden="true">
      {ROUTE.map((stop, i) => {
        const s = state(i, at, status);
        return (
          <span key={stop.status} style={{ display: "contents" }}>
            {i > 0 && <i className={i <= at ? "passed" : ""} />}
            <b className={s} />
          </span>
        );
      })}
    </span>
  );
}
