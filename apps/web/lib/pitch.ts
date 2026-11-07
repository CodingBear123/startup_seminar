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
  { title: "Produkt", lines: ["Echte Aktien an einzelnen Schweizer Mehrfamilienhäusern, Bestand und Neubau.", "Du wählst das Haus selbst und erhältst deinen Teil der Mieten."] },
  { title: "Promotion", lines: ["Warteliste mit unverbindlichen Zusagen, Empfehlungsprogramm, soziale Medien und Finanz-Podcasts.", "Ziel 2027: 1'000 Personen auf der Warteliste."] },
  { title: "Preis", lines: ["Ab CHF 100, ohne fixe Gebühren und ohne Agio.", "1,5 % beim Kauf, 1 % im Sparplan, 0,75 % pro Jahr."] },
  { title: "Place", lines: ["In der App und auf der Website, von der Identitätsprüfung bis zur Dividende.", "Heute gibt es den Prototyp."] },
];

export const MARKET = [
  { value: "CHF 326 Mrd.", label: "Marktgrösse: So viel sind die Renditeliegenschaften im IAZI-Benchmark wert. Jedes Jahr fliessen rund CHF 7,5 Mrd. neues Kapital hinein." },
  { value: "CHF 375 Mio.", label: "Unser Kernmarkt: digitale Immobilienanlagen für Private, mit 10–15 % Wachstum pro Jahr. Immobilien-Crowdlending legte 2025 um 38 % zu." },
  { value: "70 Häuser", label: "Unser Ziel 2031: CHF 363 Mio. Immobilienwert, 45'600 Anleger und die Gewinnschwelle erreicht." },
];
export const MARKET_SOURCE = "Quellen: IAZI Swiss Property Benchmark 2025, Crowdfunding Monitor Schweiz 2026 (Hochschule Luzern), eigener Finanzplan.";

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
  { name: "Tessera", x: 88, y: 10, own: true, minimum: "CHF 100, Sparplan ab CHF 50", form: "Echte Aktien einer AG pro Haus", objects: "Bestand und Neubau, selbst gewählt", market: "Ab 2028" },
  { name: "Direktkauf", x: 12, y: 9, minimum: "Das Eigenkapital für ein ganzes Haus", form: "Eigenes Haus oder eigene Wohnung", objects: "Frei wählbar", market: "Verkauf über Makler" },
  { name: "Crowdhouse", x: 16, y: 27, minimum: "CHF 100'000", form: "Miteigentum im Grundbuch", objects: "Laut Produktseite Bestand, auf der Startseite auch Neubauten", market: "Über die Plattform, mit Warteliste" },
  { name: "Crowdhouse kotiert", x: 62, y: 27, minimum: "Laut Crowdhouse ab wenigen Tausend Franken", form: "Kotierte Aktien", objects: "Bestand", market: "BX Swiss, über das eigene Bankdepot" },
  { name: "Foxstone", x: 37, y: 13, minimum: "CHF 25'000", form: "Miteigentum", objects: "Bestehend und vermietet", market: "Laut ImmoScout24 (2024) ja" },
  { name: "Crowdli", x: 37, y: 31, minimum: "CHF 25'000", form: "Miteigentum, seit April 2025 Teil von Finexity", objects: "Ein vollvermietetes Haus gelistet, ausfinanziert", market: "Nicht genannt" },
  { name: "Imvesters", x: 40, y: 44, minimum: "CHF 20'000", form: "Miteigentum", objects: "Renditeobjekte", market: "Nicht genannt" },
  { name: "Raizers", x: 80, y: 86, minimum: "Ab EUR 100, auf Projektkarten EUR 1'000", form: "Finanzierung von Bauträgern, kein Eigentum", objects: "Entwicklungsprojekte. Zugang aus der Schweiz nicht bestätigt", market: "Nicht geprüft" },
  { name: "Immobilienfonds", x: 72, y: 66, minimum: "Tief, ein Fondsanteil", form: "Fondsanteile", objects: "Breit gestreut, kein gewähltes Haus", market: "Bei kotierten Fonds täglich an der Börse" },
];

export const COMPETITION_TEXT = [
  { title: "Unsere Konkurrenz", text: "Crowdhouse, Foxstone, Crowdli und Imvesters mit Miteigentum, Raizers mit Geld für Bauprojekte, dazu Immobilienfonds." },
  { title: "Ihr Vorsprung", text: "Crowdhouse und Foxstone haben Anleger, Objekte und einen Zweitmarkt. Crowdhouse bietet seit 2025 kotierte Aktien ab wenigen Tausend Franken über das Bankdepot. Fonds sind etabliert und einfach zu kaufen." },
  { title: "Unser Unterschied", text: "Ab CHF 100 für ein selbst gewähltes Haus, Sparplan ab CHF 50, kein Agio, keine fixen Gebühren, alles in einer App. Miteigentum beginnt bei den laufenden Angeboten bei CHF 20'000." },
];
export const COMPETITION_SOURCE = "Angaben der Anbieter-Websites, zu Imvesters von Swisspeers, zu Foxstones Zweitmarkt von ImmoScout24, zu den kotierten Crowdhouse-Aktien ein Markenbericht von Crowdhouse im Beobachter (2025). Stand: 7. November 2026.";

export const TIMELINE = [
  { area: "Marketing", first: "Marke, Website und Warteliste mit 1'000 Personen", second: "Empfehlungsprogramm, 900 bis 1'300 Anleger" },
  { area: "Produkt", first: "Rechtsgutachten, App in der Grundversion", second: "Erste Zeichnung und Ausschüttung, Sparplan live" },
  { area: "Finanzierung", first: "Venture Kick, Ankeranleger gewinnen", second: "Pilothaus CHF 2 Mio. finanziert, zweites Haus CHF 5 Mio., Seed vorbereiten" },
  { area: "Lieferanten", first: "Partnerbank, Anwalt und Steuerberatung", second: "Identitätsprüfung, Tokenisierung, Verwaltung, Revision, Generalunternehmer für den ersten Neubau" },
  { area: "Personal", first: "Vier Gründer", second: "Erste Anstellungen ab 2028 vorbereitet" },
];
