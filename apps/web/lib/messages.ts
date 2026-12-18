export const BUY_ERRORS: Record<string, string> = {
  anteile: "Die Anzahl Anteile ist ungültig. Gib eine ganze Zahl ab 1 ein.",
  name: "Der Name fehlt oder ist zu lang. Gib 2 bis 40 Zeichen ein.",
  formular: "Das Formular ist abgelaufen. Prüfe die Angaben und kaufe nochmals.",
  ausverkauft: "So viele Anteile sind nicht mehr frei. Wähle weniger Anteile.",
  minimum: "Ein Direktkauf beginnt bei CHF 1'000. Für kleinere Beträge starte einen Sparplan ab CHF 50 im Monat.",
};

export const SAVINGS_ERRORS: Record<string, string> = {
  sparplan: "Wähle eine Rate ab CHF 50 pro Monat.",
  name: "Der Name fehlt oder ist zu lang. Gib 2 bis 40 Zeichen ein.",
};

export const SELL_ERRORS: Record<string, string> = {
  anteile: "Die Anzahl Anteile ist ungültig. Gib eine ganze Zahl ab 1 ein.",
  formular: "Das Formular ist abgelaufen. Prüfe die Angaben und verkaufe nochmals.",
  bestand: "So viele Anteile besitzt du nicht. Wähle weniger Anteile.",
  zweitmarkt: "Der Zweitmarkt öffnet 2028. Spule im Portfolio ein Jahr vor, dann kannst du verkaufen.",
};
