# 0001 Stack

**Status:** Entschieden für Frontend und Datenbank, Backend offen
**Datum:** 2026-11-05
**Verantwortlich:** CodingBear123

## Frage

Mit welchem Stack bauen wir, solange der Blockchain-Entscheid offen ist?

## Optionen

Datenbank und Frontend braucht jede Variante. Für den Geldweg bleiben klassische Bank, Blockchain oder eine Auswahl offen.

## Entscheid und Begründung

- **TypeScript** in allen Paketen, damit Fachregeln überall gleich gelten.
- **Next.js** für das Frontend mit Server Actions, damit die Demo ohne eigenen Backend-Dienst läuft.
- **PostgreSQL mit Drizzle**, weil Transaktionen und Eindeutigkeitsregeln den Geldfluss absichern.
- **Fachlogik im eigenen Paket `packages/domain`**, damit sie sich später in einen eigenen Dienst übernehmen lässt.

## Folgen

- Ein eigener Backend-Dienst (Vorschlag: NestJS) und Rust/Anchor werden erst entschieden, wenn sie gebraucht werden.
- Das Design steht in `DESIGN.md`.
