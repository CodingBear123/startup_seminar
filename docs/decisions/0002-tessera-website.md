# 0002 Tessera-Website

**Status:** Vorgeschlagen, Website und Stack vom Team entschieden
**Datum:** 2026-11-06
**Verantwortlich:** CodingBear123

## Frage

Wie bauen wir das Produkt zuerst?

## Entscheid und Begründung

- **Zuerst die Website, eine mobile App wahrscheinlich später.** Vom Team entschieden.
- **Stack bleibt wie in 0001,** also auch PostgreSQL. Das Team hat damit den früheren Vorschlag verworfen, die Demo ohne Datenbank zu bauen.

Folgende Punkte sind Annahmen dieser Umsetzung und vom Team noch zu bestätigen:

- **Kein Login:** Es gibt eine einzige Demo-Person, damit die Demo kurz bleibt.
- **Mindestbetrag:** CHF 100 pro Haus. Der vorgeschlagene Ersteinstieg von CHF 500 ist nicht umgesetzt.
- **Miete erst ab Mindestziel:** Vorher gehört das Haus der Gesellschaft noch nicht.
- **Ausschüttung:** Mieten minus Betrieb, Hypothekarzins und 0,5 % Verwaltung auf dem Eigenkapital. Gewinnsteuern der Gesellschaft und Amortisation sind nicht abgezogen.
- **Verkauf zum Kaufpreis an einen simulierten Käufer,** ohne Wertveränderung.

## Folgen

- Die Fachregeln liegen in `packages/domain`, eine mobile App kann sie wiederverwenden.
- Eine mobile App braucht eine Schnittstelle. Server Actions reichen dafür nicht.
