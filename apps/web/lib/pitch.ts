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

/** Position im Kreuz in Prozent: x von hohem zu tiefem Einstieg, y von oben nach unten. */
export const COMPETITORS = [
  { name: "Tessera", x: 68, y: 12, own: true },
  { name: "Direktkauf", x: 12, y: 16, own: false },
  { name: "Crowdhouse", x: 84, y: 55, own: false },
  { name: "Finexity, Crowdli", x: 50, y: 42, own: false },
  { name: "Raizers", x: 34, y: 80, own: false },
  { name: "Immobilienfonds", x: 72, y: 84, own: false },
];

export const COMPETITION_TEXT = [
  { title: "Unsere Konkurrenz", text: "Crowdhouse, Finexity, Crowdli und Raizers sowie Immobilienfonds." },
  { title: "Ihr Vorsprung", text: "Crowdhouse ist bekannt und bietet Neubauprojekte ab CHF 100. Fonds sind etabliert und einfach zu kaufen." },
  { title: "Unser Unterschied", text: "Bestand statt Baustelle, Eigentum statt Kredit, freie Wahl des Hauses, kein Aufpreis und ein Zweitmarkt." },
];

export const TIMELINE = [
  { area: "Marketing", first: "Warteliste aufbauen", second: "300 Anleger für das erste Haus" },
  { area: "Produkt", first: "Kauf mit echter Identitätsprüfung", second: "Erstes Haus live, Zweitmarkt vorbereiten" },
  { area: "Finanzierung", first: "Startkapital sichern", second: "Erstes Haus: CHF 5 Mio. mit Hypothek und Ankeranleger" },
  { area: "Lieferanten", first: "Recht und Steuern klären, Treuhandkonto", second: "Hypothekarbank und Liegenschaftsverwaltung" },
  { area: "Personal", first: "Fachperson für Recht beiziehen", second: "Erste Person für den Hauseinkauf" },
];
