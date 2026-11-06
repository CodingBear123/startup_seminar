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
- **Beteiligung:** Ein Anteil kostet CHF 2'000, das ist zugleich der Mindestbetrag. Der Betrag kommt vom Team, die Umsetzung über den Anteilspreis ist eine Annahme.
- **Zusagen:** Die Startseite zeigt sie nur als Simulation mit erfundenen Inseraten, ausgelöst per Klick. Die 30 Tage Reservation und die Dauer bis zum Ziel sind Annahmen, Zusagen speichert die Demo nicht.
- **Pitch-Inhalte auf der Startseite:** Die Texte zu Promotion, Zeitleiste, Mission und die Positionen im Wettbewerbskreuz sind Entwürfe und vom Team zu bestätigen. Rollen, Laufbahn und Kontakt werden in `apps/web/lib/pitch.ts` ergänzt, leere Felder erscheinen nicht.
- **Marktplatz-Elemente:** Besucherzahlen, Abzeichen, Investoren-Kürzel und das Laufband sind erfunden und als Simulation beschriftet. In einem echten Produkt dürften sie so nicht stehen.
- **Kein Demo-Balken:** Auf Wunsch entfernt, damit die Seite beim Pitch sauber aussieht. Die Seite ist nur für die Präsentation gedacht und darf so nicht öffentlich laufen.
- **Miete erst ab Mindestziel:** Vorher gehört das Haus der Gesellschaft noch nicht.
- **Ausschüttung:** Mieten minus Betrieb, Hypothekarzins und 0,5 % Verwaltung auf dem Eigenkapital. Gewinnsteuern der Gesellschaft und Amortisation sind nicht abgezogen.
- **Verkauf zum Kaufpreis an einen simulierten Käufer,** ohne Wertveränderung.

## Folgen

- Die Fachregeln liegen in `packages/domain`, eine mobile App kann sie wiederverwenden.
- Eine mobile App braucht eine Schnittstelle. Server Actions reichen dafür nicht.
