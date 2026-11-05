/**
 * Geschäftsregeln des Akkreditivs. Ohne Abhängigkeit zu Datenbank oder Oberfläche,
 * damit sie später unverändert im eigenen Backend laufen können.
 */

export const DEAL_STATUSES = [
  "draft",
  "accepted",
  "funded",
  "documents_submitted",
  "checked",
  "paid",
  "refunded",
  "split",
  "disputed",
  "blocked",
  "expired",
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export const ROLES = ["buyer", "seller", "bank"] as const;
export type Role = (typeof ROLES)[number];

export const STATUS_LABELS: Record<DealStatus, string> = {
  draft: "Wartet auf Verkäufer",
  accepted: "Wartet auf Zahlung",
  funded: "Geld gesichert",
  documents_submitted: "Dokumente eingereicht",
  checked: "Geprüft",
  paid: "Ausbezahlt",
  refunded: "Zurückerstattet",
  split: "Aufgeteilt",
  disputed: "Streitfall",
  blocked: "Gesperrt",
  expired: "Abgelaufen",
};

export const TERMINAL_STATUSES: readonly DealStatus[] = ["paid", "refunded", "split", "expired"];

export type Tone = "neutral" | "secured" | "caution" | "danger";
export const STATUS_TONES: Record<DealStatus, Tone> = {
  draft: "neutral",
  accepted: "caution",
  funded: "secured",
  documents_submitted: "secured",
  checked: "secured",
  paid: "secured",
  refunded: "neutral",
  split: "neutral",
  disputed: "danger",
  blocked: "danger",
  expired: "neutral",
};

export type Action =
  | "accept"
  | "confirm_funding"
  | "submit_documents"
  | "approve"
  | "reject"
  | "release"
  | "dispute"
  | "resolve"
  | "block"
  | "unblock"
  | "expire";

interface Rule {
  from: readonly DealStatus[];
  role: Role;
}

const OPEN: readonly DealStatus[] = ["draft", "accepted", "funded", "documents_submitted", "checked", "disputed"];

const RULES: Record<Action, Rule> = {
  accept: { from: ["draft"], role: "seller" },
  confirm_funding: { from: ["accepted"], role: "bank" },
  submit_documents: { from: ["funded"], role: "seller" },
  approve: { from: ["documents_submitted"], role: "bank" },
  reject: { from: ["documents_submitted"], role: "bank" },
  release: { from: ["checked"], role: "bank" },
  dispute: { from: ["documents_submitted", "checked"], role: "buyer" },
  resolve: { from: ["disputed"], role: "bank" },
  block: { from: OPEN, role: "bank" },
  unblock: { from: ["blocked"], role: "bank" },
  expire: { from: ["draft", "accepted", "funded"], role: "bank" },
};

/** Wer eine Aktion ausführen darf. Verkäufer dürfen ebenfalls einen Streitfall eröffnen. */
export function canPerform(action: Action, status: DealStatus, role: Role): boolean {
  const rule = RULES[action];
  if (!rule.from.includes(status)) return false;
  if (action === "dispute") return role === "buyer" || role === "seller";
  return rule.role === role;
}

export class DomainError extends Error {}

export interface TransitionInput {
  action: Action;
  status: DealStatus;
  role: Role;
  actorId: string;
  /** Status vor der Sperre, nötig für "unblock". */
  previousStatus?: DealStatus | null;
  /** Wer die erste Freigabe erteilt hat, nötig für "release". */
  firstReviewerId?: string | null;
  /** Anteil des Verkäufers in Prozent, nötig für "resolve". */
  sellerSharePct?: number;
  /** Aktueller Zeitpunkt und Frist, nötig für "expire". */
  now?: Date;
  expiresOn?: Date;
  /** Bank bestätigt, dass das eBL an sie übertragen wurde, nötig für "release". */
  eblTransferred?: boolean;
  /** Begründung, nötig für Ablehnung, Streitfall und Sperre. */
  reason?: string;
}

export type LedgerKind = "lock" | "release" | "refund";
export interface LedgerMove {
  kind: LedgerKind;
  /** Anteil in Prozent am Betrag. */
  pct: number;
}

export interface TransitionResult {
  to: DealStatus;
  ledger: LedgerMove[];
}

/** Prüft eine Aktion und liefert neuen Status und Geldbewegungen. Wirft bei unzulässigen Aktionen. */
export function transition(input: TransitionInput): TransitionResult {
  const { action, status, role } = input;
  if (!canPerform(action, status, role)) {
    throw new DomainError(`Diese Aktion ist im Status „${STATUS_LABELS[status]}“ für deine Rolle nicht möglich.`);
  }
  const reasonRequired = action === "reject" || action === "dispute" || action === "block";
  if (reasonRequired && !input.reason?.trim()) {
    throw new DomainError("Gib eine Begründung an.");
  }

  switch (action) {
    case "accept":
      return { to: "accepted", ledger: [] };
    case "confirm_funding":
      return { to: "funded", ledger: [{ kind: "lock", pct: 100 }] };
    case "submit_documents":
      return { to: "documents_submitted", ledger: [] };
    case "approve":
      return { to: "checked", ledger: [] };
    case "reject":
      return { to: "funded", ledger: [] };
    case "release":
      if (input.firstReviewerId === input.actorId) {
        throw new DomainError("Die Auszahlung muss eine zweite Person freigeben (Vier-Augen-Prinzip).");
      }
      if (!input.eblTransferred) {
        throw new DomainError("Bestätige zuerst, dass das eBL an die Bank übertragen wurde.");
      }
      return { to: "paid", ledger: [{ kind: "release", pct: 100 }] };
    case "dispute":
      return { to: "disputed", ledger: [] };
    case "resolve": {
      const pct = input.sellerSharePct;
      if (pct === undefined || !Number.isInteger(pct) || pct < 0 || pct > 100) {
        throw new DomainError("Der Anteil des Verkäufers muss zwischen 0 und 100 Prozent liegen.");
      }
      if (pct === 100) return { to: "paid", ledger: [{ kind: "release", pct: 100 }] };
      if (pct === 0) return { to: "refunded", ledger: [{ kind: "refund", pct: 100 }] };
      return {
        to: "split",
        ledger: [
          { kind: "release", pct },
          { kind: "refund", pct: 100 - pct },
        ],
      };
    }
    case "block":
      return { to: "blocked", ledger: [] };
    case "unblock":
      if (!input.previousStatus || input.previousStatus === "blocked") {
        throw new DomainError("Der Status vor der Sperre ist nicht bekannt.");
      }
      return { to: input.previousStatus, ledger: [] };
    case "expire":
      if (!input.now || !input.expiresOn || input.now <= input.expiresOn) {
        throw new DomainError("Die Frist ist noch nicht abgelaufen.");
      }
      return status === "funded"
        ? { to: "refunded", ledger: [{ kind: "refund", pct: 100 }] }
        : { to: "expired", ledger: [] };
  }
}

/** Stationen der Route, in der Reihenfolge des normalen Ablaufs. */
export const ROUTE = [
  { status: "draft", label: "Konditionen" },
  { status: "accepted", label: "Angenommen" },
  { status: "funded", label: "Gesichert" },
  { status: "documents_submitted", label: "Dokumente" },
  { status: "checked", label: "Geprüft" },
  { status: "paid", label: "Ausbezahlt" },
] as const satisfies readonly { status: DealStatus; label: string }[];

/** Wie weit der Deal auf der Route ist. Abweichungen zählen ab dem letzten regulären Status. */
export function routeIndex(status: DealStatus, previousStatus?: DealStatus | null): number {
  const anchor: DealStatus =
    status === "blocked" || status === "disputed" ? (previousStatus ?? "documents_submitted") : status;
  if (anchor === "disputed") return 3;
  if (anchor === "refunded" || anchor === "split") return 2;
  if (anchor === "expired") return 1;
  return ROUTE.findIndex((s) => s.status === anchor);
}

export const DOCUMENT_KINDS = {
  ebl: "Elektronisches Konnossement (eBL)",
  invoice: "Handelsrechnung",
  packing_list: "Packliste",
  certificate_of_origin: "Ursprungszeugnis",
  insurance: "Versicherungsnachweis",
} as const;
export type DocumentKind = keyof typeof DOCUMENT_KINDS;
export const isDocumentKind = (v: string): v is DocumentKind => v in DOCUMENT_KINDS;

export interface Conditions {
  amountMinor: number;
  tolerancePct: number;
  portOfDischarge: string;
  latestShipment: string; // JJJJ-MM-TT
  requiredDocs: string[];
}

export interface SubmittedDocument {
  kind: string;
  statedAmountMinor: number | null;
  statedPort: string | null;
  statedShipment: string | null;
}

export type CheckResult = "ok" | "warn" | "fail";
export interface CheckItem {
  label: string;
  result: CheckResult;
  detail: string;
}

const norm = (s: string) => s.trim().toLocaleLowerCase("de-CH");

/**
 * Vergleicht die vom Verkäufer erfassten Angaben mit den Konditionen.
 * Liest den Inhalt der Dateien nicht. Die Bank muss die Dokumente deshalb selbst ansehen.
 */
export function checkDocuments(c: Conditions, docs: SubmittedDocument[]): CheckItem[] {
  const items: CheckItem[] = [];
  const missing = c.requiredDocs.filter((k) => !docs.some((d) => d.kind === k));
  items.push(
    missing.length === 0
      ? { label: "Dokumente vollständig", result: "ok", detail: `${c.requiredDocs.length} von ${c.requiredDocs.length} vorhanden` }
      : {
          label: "Dokumente vollständig",
          result: "fail",
          detail: `Es fehlt: ${missing.map((k) => (isDocumentKind(k) ? DOCUMENT_KINDS[k] : k)).join(", ")}`,
        },
  );

  const invoice = docs.find((d) => d.kind === "invoice");
  if (invoice?.statedAmountMinor == null) {
    items.push({ label: "Betrag", result: "fail", detail: "Kein Rechnungsbetrag erfasst" });
  } else {
    const allowed = Math.round((c.amountMinor * c.tolerancePct) / 100);
    const diff = Math.abs(invoice.statedAmountMinor - c.amountMinor);
    if (diff === 0) items.push({ label: "Betrag", result: "ok", detail: "Stimmt mit den Konditionen überein" });
    else if (diff <= allowed) items.push({ label: "Betrag", result: "warn", detail: `Weicht ab, liegt aber innerhalb von ±${c.tolerancePct} %` });
    else items.push({ label: "Betrag", result: "fail", detail: `Weicht mehr als ±${c.tolerancePct} % ab` });
  }

  const ebl = docs.find((d) => d.kind === "ebl");
  if (!ebl?.statedPort) {
    items.push({ label: "Bestimmungshafen", result: "fail", detail: "Kein Hafen im eBL erfasst" });
  } else if (norm(ebl.statedPort) === norm(c.portOfDischarge)) {
    items.push({ label: "Bestimmungshafen", result: "ok", detail: ebl.statedPort });
  } else {
    items.push({ label: "Bestimmungshafen", result: "fail", detail: `${ebl.statedPort} statt ${c.portOfDischarge}` });
  }

  if (!ebl?.statedShipment) {
    items.push({ label: "Verschiffungsdatum", result: "fail", detail: "Kein Datum im eBL erfasst" });
  } else if (ebl.statedShipment > c.latestShipment) {
    items.push({ label: "Verschiffungsdatum", result: "fail", detail: `Nach dem spätesten Datum ${c.latestShipment}` });
  } else {
    const daysLeft = Math.round((Date.parse(c.latestShipment) - Date.parse(ebl.statedShipment)) / 86_400_000);
    items.push(
      daysLeft <= 3
        ? { label: "Verschiffungsdatum", result: "warn", detail: `Nur ${daysLeft} Tage vor dem spätesten Datum` }
        : { label: "Verschiffungsdatum", result: "ok", detail: ebl.statedShipment },
    );
  }
  return items;
}

/** Wandelt eine Eingabe wie "1'250.50" sicher in die kleinste Einheit um. Nie über Kommazahlen rechnen. */
export function parseAmountToMinor(input: string): number | null {
  const cleaned = input.replace(/['’\s]/g, "");
  const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1]!;
  const cents = (match[2] ?? "").padEnd(2, "0");
  const value = Number(whole) * 100 + Number(cents);
  return Number.isSafeInteger(value) ? value : null;
}

export function formatMoney(amountMinor: number, currency: string): string {
  const abs = Math.abs(amountMinor);
  const whole = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(Math.trunc(abs / 100));
  const cents = String(abs % 100).padStart(2, "0");
  return `${currency} ${amountMinor < 0 ? "-" : ""}${whole}.${cents}`;
}

/** Rundet so, dass die Summe aller Anteile immer genau dem Gesamtbetrag entspricht. */
export function splitAmount(amountMinor: number, sellerPct: number): { seller: number; buyer: number } {
  const seller = Math.round((amountMinor * sellerPct) / 100);
  return { seller, buyer: amountMinor - seller };
}

export interface NextStep {
  /** Muss die angemeldete Rolle jetzt etwas tun? */
  mine: boolean;
  text: string;
}

const STEPS: Partial<Record<DealStatus, Record<Role, NextStep>>> = {
  draft: {
    buyer: { mine: false, text: "Der Verkäufer prüft die Konditionen." },
    seller: { mine: true, text: "Prüfe die Konditionen und nimm sie an." },
    bank: { mine: false, text: "Der Verkäufer prüft die Konditionen." },
  },
  accepted: {
    buyer: { mine: true, text: "Überweise den Betrag aufs Treuhandkonto." },
    seller: { mine: false, text: "Der Käufer überweist den Betrag aufs Treuhandkonto." },
    bank: { mine: true, text: "Bestätige den Zahlungseingang, sobald das Geld da ist." },
  },
  funded: {
    buyer: { mine: false, text: "Der Verkäufer verschifft die Ware und reicht die Dokumente ein." },
    seller: { mine: true, text: "Verschiffe die Ware und reiche die Dokumente ein." },
    bank: { mine: false, text: "Der Verkäufer reicht die Dokumente ein." },
  },
  documents_submitted: {
    buyer: { mine: false, text: "Die Bank prüft die Dokumente." },
    seller: { mine: false, text: "Die Bank prüft die Dokumente." },
    bank: { mine: true, text: "Prüfe die Dokumente." },
  },
  checked: {
    buyer: { mine: false, text: "Eine zweite Person der Bank gibt die Auszahlung frei." },
    seller: { mine: false, text: "Eine zweite Person der Bank gibt die Auszahlung frei." },
    bank: { mine: true, text: "Eine zweite Person gibt die Auszahlung frei." },
  },
  disputed: {
    buyer: { mine: false, text: "Die Bank entscheidet über den Streitfall." },
    seller: { mine: false, text: "Die Bank entscheidet über den Streitfall." },
    bank: { mine: true, text: "Entscheide über den Streitfall." },
  },
  blocked: {
    buyer: { mine: false, text: "Die Bank klärt den Deal ab. Bis dahin bewegt sich kein Geld." },
    seller: { mine: false, text: "Die Bank klärt den Deal ab. Bis dahin bewegt sich kein Geld." },
    bank: { mine: true, text: "Kläre die Sperre ab." },
  },
};

const DONE: Partial<Record<DealStatus, string>> = {
  paid: "Der Deal ist abgeschlossen. Das Geld wurde ausbezahlt.",
  refunded: "Der Deal ist abgeschlossen. Das Geld ging an den Käufer zurück.",
  split: "Der Deal ist abgeschlossen. Das Geld wurde gemäss Entscheid aufgeteilt.",
  expired: "Der Deal ist abgelaufen. Es wurde kein Geld bewegt.",
};

export function nextStep(status: DealStatus, role: Role): NextStep {
  return STEPS[status]?.[role] ?? { mine: false, text: DONE[status] ?? "" };
}
