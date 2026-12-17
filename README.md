# Tessera

**Anteile an Schweizer Mehrfamilienhäusern, ab CHF 50 im Monat.**
Tessera ist der Arbeitstitel einer Plattform, auf der Privatpersonen ein einzelnes Haus auswählen, Anteile daran kaufen und ihren Teil der Mieten erhalten. Dieses Repository enthält die Demo-Website dazu.

> **Demo, kein Produkt.** Die Häuser sind erfunden, es fliesst kein echtes Geld, und es gibt keinen Login. Die Seite ist für die lokale Präsentation gedacht und darf so nicht öffentlich betrieben werden (siehe [docs/security.md](docs/security.md)).

![Startseite mit der Stadt aus Fassaden](docs/screenshots/start.png)

## Worum es geht

Knapp zwei Drittel der Haushalte in der Schweiz wohnen zur Miete und profitieren nicht von steigenden Immobilienwerten. Tessera macht einzelne Häuser für kleine Beträge zugänglich: Man sieht Adresse, Mieten und Kosten, aus denen sich die Ausschüttung ergibt, und kauft Anteile entweder einmalig oder per Sparplan.

Das Projekt entstand im Startup-Seminar der Universität Zürich (HS26) als Teamarbeit. Die Website, das Finanzmodell, die rechtlichen Grundlagen und die Positionierung haben wir gemeinsam erarbeitet. Die Zahlen in der Demo sind Annahmen.

## Team

| Name | Bereich |
|---|---|
| Leopold Speidel | Technik |
| Leon Sendlinger | Finanzen |
| Eman Podbicanin | Recht |
| Linus Schmucki | Marketing |

## Was die Demo kann

- **Marktplatz** mit Häusern, Finanzierungsstand und Mindestziel. Ab dem Mindestziel gilt ein Haus als gekauft, bis dahin sind die Zahlungen nur Zusagen.
- **Anteile kaufen und verkaufen** mit Gebührenrechnung, Mindesteinsatz (CHF 1'000 direkt, Sparplan ab CHF 50) und Prüfung auf dem Server.
- **Portfolio** mit Anteilen, Mietertrag und Auszahlung nach Verrechnungssteuer.
- **Zeitraffer:** Die Demo bucht auf Knopfdruck einen Monat Miete auf alle Häuser.
- **Pitch-Seite** mit einer einzigen Kamerafahrt über ein Haus, in dem jedes Fenster ein Kapitel ist.

| Kamerafahrt | Marktplatz |
|---|---|
| ![Kapitel «So funktioniert es» nach der Kamerafahrt](docs/screenshots/kamerafahrt.png) | ![Marktplatz mit vier Häusern](docs/screenshots/marktplatz.png) |

![Detailseite eines Hauses mit Rechner](docs/screenshots/haus.png)

## Technik

| Bereich | Umsetzung |
|---|---|
| Frontend | Next.js (App Router) mit Server Actions, TypeScript |
| Fachlogik | Eigenes Paket `packages/domain` ohne Abhängigkeiten |
| Datenbank | PostgreSQL mit Drizzle, versionierte Migrationen |
| Grafik | Häuser als SVG aus Formen, erzeugt in `apps/web/lib/facade.ts` |
| Tests | Vitest für die Fachlogik, Playwright für den Browser |
| CI | GitHub Actions: Lint, Typecheck, Tests, Build, Browser-Tests |

```
apps/web         Seiten, Komponenten, Server Actions
packages/domain  Beträge, Gebühren, Rendite, Kauf- und Verkaufsregeln
packages/db      Schema, Migrationen, Demodaten
e2e              Browser-Tests
docs/            Stack-Entscheid, Schnittstellen, Sicherheit
DESIGN.md        Gestaltungsgrundlage
```

### Technische Entscheide

- **Fachregeln im eigenen Paket.** Gebühren, Mindestbeträge und Renditeberechnung liegen in `packages/domain` und sind getestet. Die Oberfläche rechnet nichts selbst, und das Paket liesse sich später in einen eigenen Dienst übernehmen. Begründung in [docs/decisions/0001-stack.md](docs/decisions/0001-stack.md).
- **Beträge sind ganze Zahlen** in der kleinsten Einheit, nie Fliesskommazahlen.
- **Buchungen sind gegen Fehler abgesichert.** Ein Kauf sperrt das Haus (`for update`), die Datenbank prüft die Grenze zusätzlich mit einem Check, und jedes Formular trägt einen eindeutigen `requestKey` gegen doppeltes Absenden. Die Server Actions prüfen alle Werte erneut. Details in [docs/security.md](docs/security.md).
- **Bewusst begrenzt.** Wo die Demo etwas vereinfacht oder erfindet, steht das in [docs/decisions/0002-tessera-website.md](docs/decisions/0002-tessera-website.md).

### Gestaltung

Eine Tessera ist ein Steinchen eines Mosaiks, und daraus ist die Seite gebaut: Die Häuser sind Mosaike aus Platten, Backstein, Fenstern, Balkonen und Sonnenstoren, die Farben bleiben bei Verputz, Emailblau und den Fassaden. Die Bewegung ist reduziert, es gibt eine einzige Kamerafahrt statt vieler kleiner Effekte, und mit der Taste `T` lässt sich auf eine Überblendung umschalten. Die Regeln dazu stehen in [DESIGN.md](DESIGN.md).

## Lokal starten

Voraussetzungen: Node.js 22 oder neuer und eine lokale PostgreSQL-Datenbank.

```bash
npm install
cp .env.example .env          # DATABASE_URL anpassen, falls nötig
createdb startup_seminar
npm run db:migrate
npm run db:seed
npm run dev                   # http://localhost:3000
```

Tests:

```bash
npm test                      # Fachlogik
npm run typecheck
npm run test:e2e              # Browser-Tests, brauchen die Datenbank startup_seminar_test
```

Auf einem Mac startet `npm run present` die gebaute Demo in Chrome im Vollbild, so wie sie im Pitch lief.

## Stand

Entstanden im November 2026. Die Website ist als Demo fertig. Eine mobile App, ein Login, echte Zahlungen und die rechtliche Prüfung (Geldwäscherei, FINMA, Lex Koller) sind nicht umgesetzt.
