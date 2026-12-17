// Inhalte der Pitch-Abschnitte auf der Startseite. Leere Felder erscheinen nicht auf der Seite.

/** Die Fenster des Startscreens, zugleich die Abschnitte der Startseite. Verputz und Emailblau wechseln sich ab, damit jeder Wechsel auffällt. */
export const CHAPTERS = [
  { id: "so-funktioniert", label: "So funktioniert es", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "inserate", label: "Inserate", bg: "#f3f5f1", fg: "#16202b" },
  { id: "haeuser", label: "Die Immobilien", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "kosten", label: "Kosten", bg: "#f3f5f1", fg: "#16202b" },
  { id: "marketing", label: "Marketing", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "markt", label: "Markt", bg: "#f3f5f1", fg: "#16202b" },
  { id: "wettbewerb", label: "Wettbewerb", bg: "#123a6b", fg: "#f3f5f1" },
  { id: "ueber-uns", label: "Über uns", bg: "#f3f5f1", fg: "#16202b" },
];

export const CONTACT = {
  /** Kontaktadresse des Teams, zum Beispiel "hallo@tessera.ch". */
  email: "",
  affiliation: "Team 3, Startup Seminar, Universität Zürich",
};

export const TEAM: { name: string; role: string; career: string; email: string }[] = [
  { name: "Leopold Speidel", role: "Technik", career: "", email: "" },
  { name: "Eman Podbicanin", role: "Recht", career: "", email: "" },
  { name: "Leon Sendlinger", role: "Finanzen", career: "", email: "" },
  { name: "Linus Schmucki", role: "Marketing", career: "", email: "" },
];

export const FOUR_PS = [
  { title: "Produkt", lines: ["Echte Aktien an einzelnen Schweizer Mehrfamilienhäusern, Bestand und Neubau.", "Du wählst die Immobilie selbst und erhältst deinen Teil der Mieten."] },
  { title: "Promotion", lines: ["Warteliste mit unverbindlichen Zusagen, Empfehlungsprogramm, soziale Medien und Finanz-Podcasts.", "Ziel 2027: 1'000 Personen auf der Warteliste."] },
  { title: "Preis", lines: ["Ab CHF 1'000 oder im Sparplan ab CHF 50 im Monat, ohne fixe Gebühren und ohne Agio."] },
  { title: "Place", lines: ["In der App und auf der Website, von der Identitätsprüfung bis zur Dividende.", "Heute gibt es den Prototyp."] },
];

export const MARKET = [
  { value: "CHF 326 Mrd.", label: "Marktgrösse: So viel sind die Renditeliegenschaften im IAZI-Benchmark wert. Jedes Jahr fliessen rund CHF 7,5 Mrd. neues Kapital hinein." },
  { value: "CHF 375 Mio.", label: "Unser Kernmarkt: digitale Immobilienanlagen für Private, mit 10–15 % Wachstum pro Jahr. Immobilien-Crowdlending legte 2025 um 38 % zu." },
  { value: "70 Immobilien", label: "Unser Ziel 2031: CHF 363 Mio. Immobilienwert, 45'600 Anleger und die Gewinnschwelle erreicht." },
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

/** Stand der Recherche: November 2026. Die Angaben sind gerundet und stammen aus öffentlichen Anbieterangaben. */
export const COMPETITORS: Competitor[] = [
  { name: "Tessera", x: 88, y: 10, own: true, minimum: "CHF 1'000 oder Sparplan ab CHF 50 im Monat", form: "Echte Aktien einer AG pro Immobilie", objects: "Bestand und Neubau, selbst gewählt", market: "Ab 2028" },
  { name: "Direktkauf", x: 12, y: 9, minimum: "Das Eigenkapital für eine ganze Immobilie", form: "Eigene Immobilie", objects: "Frei wählbar", market: "Verkauf über Makler" },
  { name: "Miteigentum, grosse Beträge", x: 16, y: 27, minimum: "Rund CHF 100'000", form: "Miteigentum im Grundbuch", objects: "Vor allem Bestandsobjekte", market: "Über die Plattform, teils mit Warteliste" },
  { name: "Miteigentum, mittlere Beträge", x: 38, y: 30, minimum: "Rund CHF 20'000 bis 25'000", form: "Miteigentum", objects: "Vermietete Renditeobjekte, kleine Auswahl", market: "Meist nicht angeboten" },
  { name: "Kotierte Immobilienaktien", x: 62, y: 27, minimum: "Wenige tausend Franken", form: "An der Börse kotierte Aktien", objects: "Bestand", market: "Börse, über das eigene Bankdepot" },
  { name: "Bauprojekt-Crowdfunding", x: 80, y: 86, minimum: "Ab rund 100 Euro", form: "Finanzierung von Bauträgern, kein Eigentum", objects: "Entwicklungsprojekte", market: "Meist nicht angeboten" },
  { name: "Immobilienfonds", x: 72, y: 66, minimum: "Tief, ein Fondsanteil", form: "Fondsanteile", objects: "Breit gestreut, keine gewählte Immobilie", market: "Bei kotierten Fonds täglich an der Börse" },
];

export const COMPETITION_TEXT = [
  { title: "Unsere Konkurrenz", text: "Plattformen für Miteigentum, kotierte Immobilienaktien, Crowdfunding für Bauprojekte und Immobilienfonds." },
  { title: "Ihr Vorsprung", text: "Etablierte Anbieter haben Anleger, Objekte und teils einen Zweitmarkt. Kotierte Aktien sind schon ab wenigen tausend Franken über das Bankdepot erhältlich. Fonds sind bewährt und einfach zu kaufen." },
  { title: "Unser Unterschied", text: "Ab CHF 1'000 für eine selbst gewählte Immobilie oder per Sparplan ab CHF 50 im Monat, kein Agio, keine fixen Gebühren, alles in einer App. Miteigentum beginnt bei den meisten Angeboten bei mehreren zehntausend Franken." },
];
export const COMPETITION_SOURCE = "Öffentliche Angaben der Anbieter, gerundet. Stand: November 2026.";

