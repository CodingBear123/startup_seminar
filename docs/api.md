# Schnittstellen

Vertrag zwischen Frontend, Backend und Geldweg. Änderungen im selben PR wie der betroffene Code.

Noch gibt es keine öffentliche API. Das Frontend ruft die Fachlogik über Server Actions auf.

| Schnittstelle | Ort | Zweck |
|---|---|---|
| Fachlogik | `packages/domain/src/index.ts` | `canPerform`, `transition`, `checkDocuments`, `nextStep`, Beträge |
| Statuswechsel | `applyAction` in `apps/web/lib/engine.ts` | Sperrt den Deal, prüft Rolle und Status, schreibt Ereignis und Geldbewegung in einer Transaktion |
| Server Actions | `apps/web/lib/actions.ts` | Formulare des Frontends |
| Dokument abrufen | `GET /documents/:id` | Nur für Beteiligte, sonst 404 |

Status: `draft`, `accepted`, `funded`, `documents_submitted`, `checked`, `paid`, `refunded`, `split`, `disputed`, `blocked`, `expired`.

Der `SettlementAdapter` wird festgelegt, sobald der Blockchain-Entscheid gefallen ist.
