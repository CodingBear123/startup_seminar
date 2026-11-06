# Schnittstellen

Vertrag zwischen Frontend, Backend und externen Diensten. Änderungen im selben PR wie der betroffene Code.

Es gibt keine öffentliche Schnittstelle und keine externen Dienste. Die Website schreibt nur über Server Actions in `apps/web/lib/actions.ts`:

| Action | Eingaben | Wirkung |
|---|---|---|
| `buyAction` | `slug`, `shares`, `displayName`, `requestKey` | Kauft Anteile und setzt den Namen auf das Klingelschild |
| `sellAction` | `slug`, `shares`, `requestKey` | Verkauft Anteile an einen simulierten Käufer |
| `advanceMonthAction` | keine | Bucht einen Monat Miete auf alle Häuser mit erreichtem Mindestziel |
| `resetAction` | keine | Löscht alle Käufe und stellt die Demodaten wieder her |
