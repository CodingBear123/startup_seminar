# Schnittstellen

Vertrag zwischen Frontend, Backend und externen Diensten. Änderungen im selben PR wie der betroffene Code.

Es gibt keine öffentliche Schnittstelle und keine externen Dienste. Die Website schreibt nur über Server Actions in `apps/web/lib/actions.ts`:

| Action | Eingaben | Wirkung |
|---|---|---|
| `buyAction` | `slug`, `shares`, `displayName`, `requestKey` | Kauft Anteile (mindestens CHF 1'000) und setzt den Namen auf das Klingelschild |
| `sellAction` | `slug`, `shares`, `requestKey` | Verkauft Anteile an einen simulierten Käufer, erst ab 2028 |
| `savingsPlanAction` | `slug`, `rate` (50, 100, 200 oder 500), `displayName` | Richtet den Sparplan für ein Haus ein |
| `stopSavingsAction` | keine | Beendet den Sparplan |
| `advanceYearAction` | keine | Spult ein Jahr vor: bucht Miete, kauft Anteile im Sparplan, lässt eigene Häuser das Mindestziel erreichen |
| `resetAction` | keine | Löscht alle Käufe und stellt die Demodaten wieder her |
