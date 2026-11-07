// Inhalte der Pitch-Abschnitte auf der Startseite. Leere Felder erscheinen nicht auf der Seite.

/** Die Fenster des Startscreens, zugleich die Abschnitte der Startseite. Verputz und Emailblau wechseln sich ab, damit jeder Wechsel auffällt. */
export const CHAPTERS = [
  { id: "so-funktioniert", label: "So funktioniert es", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "inserate", label: "Inserate", bg: "#f3f5f1", fg: "#16202b" },
  { id: "haeuser", label: "Die Häuser", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "kosten", label: "Kosten", bg: "#f3f5f1", fg: "#16202b" },
  { id: "marketing", label: "Marketing", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "markt", label: "Markt", bg: "#f3f5f1", fg: "#16202b" },
  { id: "wettbewerb", label: "Wettbewerb", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "ziele", label: "Ziele 2027", bg: "#f3f5f1", fg: "#16202b" },
  { id: "ueber-uns", label: "Über uns", bg: "#123a6b", fg: "#f3f5f1" },
];

export const CONTACT = {
  /** Kontaktadresse des Teams, zum Beispiel "hallo@tessera.ch". */
  email: "",
  affiliation: "Team 3, Startup Seminar, Universität Zürich",
};

export const TEAM: { name: string; role: string; career: string }[] = [
  { name: "Leopold Speidel", role: "Technik", career: "" },
  { name: "Eman Podbicanin", role: "", career: "" },
  { name: "Leon Sendlinger", role: "", career: "" },
  { name: "Linus Schmucki", role: "", career: "" },
];

export const FOUR_PS = [
  { title: "Produkt", lines: ["Anteile an einzelnen, vermieteten Häusern.", "Du wählst das Haus selbst und verdienst ab dem ersten Monat Miete."] },
  { title: "Promotion", lines: ["Warteliste mit unverbindlichen Zusagen, Inserate in sozialen Medien, Finanz-Podcasts.", "Bisher gab es noch keine Werbung."] },
  { title: "Preis", lines: ["2 % beim Kauf, 0,5 % pro Jahr, 1 % im Zweitmarkt und beim Verkauf.", "Kein Aufpreis wie bei Fonds, die oft 20–30 % über dem Wert liegen."] },
  { title: "Place", lines: ["Direkt über unsere Website, später auch per App.", "Heute gibt es den Prototyp."] },
];

export const MARKET = [
  { value: "CHF 326 Mrd.", label: "Marktgrösse: So viel sind die Renditeliegenschaften allein im IAZI-Benchmark wert." },
  { value: "+38 %", label: "Wachstum: Immobilien-Crowdlending legte 2025 auf CHF 275 Mio. zu, für 2026 erwartet die Studie rund 30 % mehr." },
  { value: "CHF 3,3 Mrd.", label: "Potenzial: So viel wäre 1 % des Benchmarks. Ein Rechenbeispiel, keine Prognose." },
];
export const MARKET_SOURCE = "Quellen: IAZI Swiss Property Benchmark 2025, Crowdfunding Monitor Schweiz 2026 (Hochschule Luzern).";

export interface Competitor {
  name: string;
  /** Position im Kreuz in Prozent: x von hohem zu tiefem Einstieg, y von oben nach unten. */
  x: number;
  y: number;
  own?: boolean;
  /** Angekündigt, aber ohne belegten Start. */
  planned?: boolean;
  minimum: string;
  form: string;
  objects: string;
  market: string;
}

/** Stand der Recherche: 2026-11-06, siehe Abschnitt 8 der Projektnotiz. */
export const COMPETITORS: Competitor[] = [
  { name: "Tessera", x: 66, y: 10, own: true, minimum: "CHF 2'000", form: "Aktien einer Gesellschaft pro Haus", objects: "Einzelne, vermietete Häuser", market: "Geplant" },
  { name: "Direktkauf", x: 12, y: 9, minimum: "Das Eigenkapital für ein ganzes Haus", form: "Eigenes Haus oder eigene Wohnung", objects: "Frei wählbar", market: "Verkauf über Makler" },
  { name: "Crowdhouse", x: 16, y: 27, minimum: "CHF 100'000", form: "Miteigentum im Grundbuch", objects: "Laut Produktseite Bestand, auf der Startseite auch Neubauten", market: "Über die Plattform, mit Warteliste" },
  { name: "Crowdhouse kotiert", x: 82, y: 27, planned: true, minimum: "Keiner", form: "Kotierte Aktien, ohne Einschränkung", objects: "Bestand", market: "BX Swiss. Angekündigt, ein Start ist nicht belegt" },
  { name: "Foxstone", x: 37, y: 13, minimum: "CHF 25'000", form: "Miteigentum", objects: "Bestehend und vermietet", market: "Laut ImmoScout24 (2024) ja" },
  { name: "Crowdli", x: 37, y: 31, minimum: "CHF 25'000", form: "Miteigentum, seit April 2025 Teil von Finexity", objects: "Ein vollvermietetes Haus gelistet, ausfinanziert", market: "Nicht genannt" },
  { name: "Imvesters", x: 40, y: 44, minimum: "CHF 20'000", form: "Miteigentum", objects: "Renditeobjekte", market: "Nicht genannt" },
  { name: "Raizers", x: 80, y: 86, minimum: "Ab EUR 100, auf Projektkarten EUR 1'000", form: "Finanzierung von Bauträgern, kein Eigentum", objects: "Entwicklungsprojekte. Zugang aus der Schweiz nicht bestätigt", market: "Nicht geprüft" },
  { name: "Immobilienfonds", x: 72, y: 66, minimum: "Tief, ein Fondsanteil", form: "Fondsanteile", objects: "Breit gestreut, kein gewähltes Haus", market: "Bei kotierten Fonds täglich an der Börse" },
];

export const COMPETITION_TEXT = [
  { title: "Unsere Konkurrenz", text: "Crowdhouse, Foxstone, Crowdli und Imvesters mit Miteigentum, Raizers mit Geld für Bauprojekte, dazu Immobilienfonds." },
  { title: "Ihr Vorsprung", text: "Crowdhouse und Foxstone haben Anleger, Objekte und einen Zweitmarkt. Crowdhouse hat kotierte Aktien ohne Mindestbetrag angekündigt, das wäre dieselbe Idee wie unsere. Fonds sind etabliert und einfach zu kaufen." },
  { title: "Unser Unterschied", text: "CHF 2'000 für ein selbst gewähltes, vermietetes Haus. Miteigentum beginnt bei den laufenden Angeboten heute bei CHF 20'000." },
];
export const COMPETITION_SOURCE = "Angaben der Anbieter-Websites, zu Imvesters von Swisspeers, zu Foxstones Zweitmarkt von ImmoScout24. Stand: 6. November 2026.";

export const TIMELINE = [
  { area: "Marketing", first: "Warteliste aufbauen", second: "300 Anleger für das erste Haus" },
  { area: "Produkt", first: "Kauf mit echter Identitätsprüfung", second: "Erstes Haus live, Zweitmarkt vorbereiten" },
  { area: "Finanzierung", first: "Startkapital sichern", second: "Erstes Haus: CHF 5 Mio. mit Hypothek und Ankeranleger" },
  { area: "Lieferanten", first: "Recht und Steuern klären, Treuhandkonto", second: "Hypothekarbank und Liegenschaftsverwaltung" },
  { area: "Personal", first: "Fachperson für Recht beiziehen", second: "Erste Person für den Hauseinkauf" },
];
