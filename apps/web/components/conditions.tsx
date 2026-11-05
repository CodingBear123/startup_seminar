import { DOCUMENT_KINDS, formatMoney, isDocumentKind } from "@akkreditiv/domain";
import type { DealRow } from "@/lib/engine";
import { Box, formatDate } from "./bits";

export function Conditions({ deal, buyerName, sellerName, bankName, cols = 4 }: { deal: DealRow; buyerName: string; sellerName: string; bankName: string; cols?: number }) {
  return (
    <dl className="boxes" style={{ "--cols": cols } as React.CSSProperties}>
      <Box label="Käufer" wide>{buyerName}</Box>
      <Box label="Verkäufer" wide>{sellerName}</Box>
      <Box label="Ware" full>{deal.goods}</Box>
      <Box label="Betrag">{formatMoney(deal.amountMinor, deal.currency)}</Box>
      <Box label="Toleranz">±{deal.tolerancePct} %</Box>
      <Box label="Verschiffungshafen">{deal.portOfLoading}</Box>
      <Box label="Bestimmungshafen">{deal.portOfDischarge}</Box>
      <Box label="Spätestes Verschiffungsdatum">{formatDate(deal.latestShipment)}</Box>
      <Box label="Verfallsdatum">{formatDate(deal.expiresOn)}</Box>
      <Box label="Vorlagefrist">{deal.presentationDays} Tage</Box>
      <Box label="Teilverschiffung">{deal.partialShipment ? "Erlaubt" : "Nicht erlaubt"}</Box>
      <Box label="Verlangte Dokumente" full>{deal.requiredDocs.map((k) => (isDocumentKind(k) ? DOCUMENT_KINDS[k] : k)).join(", ")}</Box>
      <Box label="Bank" full>{bankName}</Box>
    </dl>
  );
}
