import { STATUS_LABELS, STATUS_TONES, type DealStatus } from "@akkreditiv/domain";

export function StatusTag({ status }: { status: DealStatus }) {
  return <span className={`tag tone-${STATUS_TONES[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function Box({ label, children, wide, full }: { label: string; children: React.ReactNode; wide?: boolean; full?: boolean }) {
  return (
    <div className={`box${wide ? " box-wide" : ""}${full ? " box-full" : ""}`}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export const formatDate = (iso: string | Date) =>
  new Intl.DateTimeFormat("de-CH", { dateStyle: "medium", timeZone: "UTC" }).format(typeof iso === "string" ? new Date(`${iso}T00:00:00Z`) : iso);

export const formatDateTime = (d: Date) => new Intl.DateTimeFormat("de-CH", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Zurich" }).format(d);

export function daysUntil(iso: string): number {
  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - today) / 86_400_000);
}

export function Deadline({ iso, open }: { iso: string; open: boolean }) {
  const days = daysUntil(iso);
  const note = !open ? null : days < 0 ? "abgelaufen" : days === 0 ? "heute" : days <= 7 ? `noch ${days} ${days === 1 ? "Tag" : "Tage"}` : null;
  return (
    <>
      {formatDate(iso)}
      {note && <span className={`small ${days < 0 ? "tone-danger" : "tone-caution"}`} style={{ display: "block", fontWeight: 600 }}>{note}</span>}
    </>
  );
}

/** Rosette im Stil von Sicherheitspapier, rein dekorativ und aus einer Formel berechnet. */
export function Guilloche() {
  const paths = Array.from({ length: 9 }, (_, k) => {
    const points: string[] = [];
    for (let i = 0; i <= 360; i += 2) {
      const a = (i * Math.PI) / 180;
      const r = 92 + 34 * Math.sin(12 * a + (k * Math.PI) / 9) + 6 * Math.sin(36 * a);
      points.push(`${(200 + r * Math.cos(a) * 1.7).toFixed(1)},${(200 + r * Math.sin(a) * 1.7).toFixed(1)}`);
    }
    return <polygon key={k} points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="0.6" />;
  });
  return (
    <svg className="guilloche" viewBox="0 0 400 400" aria-hidden="true">
      {paths}
    </svg>
  );
}
