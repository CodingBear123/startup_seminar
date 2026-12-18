# Tessera

**Ab CHF 50 im Monat zum Immobilieninvestor.**
Tessera macht einzelne Schweizer Mehrfamilienhäuser für kleine Beträge zugänglich. Man wählt ein Haus, kauft Anteile daran und erhält seinen Teil der Mieten.

> Seminar-Prototyp mit erfundenen Häusern und ohne echtes Geld. Tessera ist kein reales Angebot.

![Startseite: eine Stadt aus Fassaden](docs/screenshots/start.png)

## Das Projekt

**Startup-Seminar der Universität Zürich (HS26), Team 3.** Im Seminar bauten wir in 48 Stunden ein Startup: von der Idee über Finanzplan, Rechtsprüfung und Marketing bis zu einem lauffähigen Prototyp, den wir live vor Investoren gepitcht haben. Tessera ist das Ergebnis.

| Name | Bereich |
|---|---|
| Leopold Speidel | Technik |
| Leon Sendlinger | Finanzen |
| Eman Podbicanin | Recht |
| Linus Schmucki | Marketing |

Die Website wurde parallel zu Finanzmodell, Rechtsnotiz und Pitch-Inhalten gebaut und laufend an deren Stand angepasst.

## Die Idee

Knapp zwei Drittel der Haushalte in der Schweiz wohnen zur Miete und profitieren nicht von steigenden Immobilienwerten. Wer investieren will, braucht meist ein grosses Vermögen oder muss sich mit Fonds begnügen, bei denen man nicht weiss, welche Häuser dahinterstehen.

Bei Tessera sieht man jede Adresse, die Mieten und die Kosten, aus denen sich die Ausschüttung ergibt. Ein Anteil gehört zu genau einem Haus. Man kann einmalig ab CHF 1'000 einsteigen oder per Sparplan ab CHF 50 im Monat, und ab 2028 Anteile an andere Anleger weitergeben.

Der Name kommt vom Mosaik: Eine Tessera ist ein einzelnes Steinchen, und aus vielen kleinen Beiträgen entsteht ein ganzes Haus.

## So funktioniert es

1. **Immobilie wählen.** Jede Adresse, die Mieten und die Kosten sind sichtbar.
2. **Anteile kaufen.** Einmalig oder per Sparplan. Jeder Anteil ist eine Aktie der Gesellschaft, der die Immobilie gehört.
3. **Miete verdienen.** Der Anteil an den Mieten wächst jeden Monat, die Auszahlung erfolgt einmal im Jahr.
4. **Weitergeben, wenn man will.** Anteile lassen sich später im Zweitmarkt an andere Anleger verkaufen.

![Kapitel «So funktioniert es» in der Präsentation](docs/screenshots/kamerafahrt.png)

## Die Demo

Zum Projekt gehört eine lauffähige Website mit erfundenen Häusern und ohne echtes Geld.

- **Marktplatz** mit Häusern, Finanzierungsstand und Mindestziel. Ein Haus wird gekauft, sobald das Mindestziel erreicht ist.
- **Rechner** auf jeder Hausseite: Man wählt den Betrag und sieht sofort Anteile, Ertrag pro Monat und Jahr sowie die Gebühren.
- **Kaufen und verkaufen** mit Portfolio und Auszahlung.
- **Zeitraffer:** Auf Knopfdruck vergeht ein Jahr. Die Mieten werden gebucht, der Sparplan kauft Anteile, und ab 2028 lassen sich Anteile im Zweitmarkt verkaufen.
- **Pitch-Präsentation** als eine einzige Kamerafahrt über ein Haus, in dem jedes Fenster ein Kapitel ist.

| Marktplatz | Hausseite mit Rechner |
|---|---|
| ![Marktplatz mit vier Häusern](docs/screenshots/marktplatz.png) | ![Detailseite eines Hauses](docs/screenshots/haus.png) |

Die Häuser sind aus Mosaikformen gezeichnet: Platten, Backstein, Fensterbänder, Balkone und Sonnenstoren. Die Farben bleiben ruhig, und die Bewegung beschränkt sich auf eine Kamerafahrt statt vieler kleiner Effekte.

## Stand

Der Prototyp entstand für die Pitches im Seminar. Die Zahlen darin sind Annahmen des Teams. Nicht umgesetzt sind eine mobile App, Login, echte Zahlungen und die rechtliche Prüfung (Geldwäscherei, FINMA, Lex Koller). Die Seite ist für die lokale Präsentation gedacht und nicht für den öffentlichen Betrieb.

## Demo selbst starten

Gebaut mit Next.js, TypeScript und PostgreSQL. Voraussetzung sind Node.js 22 oder neuer und eine lokale PostgreSQL-Datenbank.

```bash
npm install
cp .env.example .env
createdb startup_seminar
npm run db:migrate
npm run db:seed
npm run dev                   # http://localhost:3000
```

Tests: `npm test` prüft Fachlogik und Datenbankzugriffe gegen die lokale Datenbank `startup_seminar_test` (vorher `createdb startup_seminar_test`), `npm run test:e2e` die Website im Browser.

Weitere Hintergründe stehen in [DESIGN.md](DESIGN.md) und im Ordner [docs](docs).
