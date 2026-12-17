import type { Db } from "./index";
import { holdings, investors, properties, trades } from "./schema";

/** Ohne Login gibt es genau eine Anlegerin oder einen Anleger: die Person, die die Demo bedient. */
export const DEMO_INVESTOR_ID = "00000000-0000-4000-8000-000000000001";

const CHF = 100;

// Alle Häuser, Adressen, Namen und Zahlen sind erfunden. Die Rechnung folgt dem Finanz-Exposé vom 2026-11-06:
// 65 % Hypothek, Nettomiete rund 4,2 % des Kaufpreises, Kosten mit Leerstand, Verwaltung, Unterhalt, Steuern und Rückstellung.
// Ein Bestandshaus schüttet so rund 2,6 % aus, ein Neubau ab Bezug rund 5,3 %. Ein Anteil kostet CHF 100, ein Direktkauf beginnt bei 10 Anteilen.
const demoProperties: (typeof properties.$inferInsert)[] = [
  {
    position: 1,
    slug: "lindenhof",
    name: "Lindenhof",
    street: "Lindenweg 14",
    postalCode: "9000",
    city: "St. Gallen",
    summary: "Vollvermietetes Haus von 1962 mit zwölf Wohnungen, zehn Minuten zu Fuss vom Bahnhof. Die Fassade ist 2019 saniert worden.",
    builtYear: 1962,
    floors: 4,
    unitsPerFloor: 3,
    palette: "verdigris",
    kind: "bestand",
    valueMinor: 5_000_000 * CHF,
    mortgageMinor: 3_250_000 * CHF,
    mortgageRateBp: 180,
    sellerStakeMinor: 0,
    annualRentMinor: 210_000 * CHF,
    annualCostsMinor: 92_900 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 17_500,
    sharesMinimum: 10_500,
    sharesSold: 11_550,
    bellNames: ["M. Keller", "A. Brunner", "S. Rossi", "L. Meier"],
  },
  {
    position: 2,
    slug: "rebgasse",
    name: "Haus Rebgasse",
    street: "Rebgasse 7",
    postalCode: "8400",
    city: "Winterthur",
    summary: "Backsteinbau von 1934 mit neun Wohnungen im Tössfeld. Die Küchen sind 2016 erneuert worden.",
    builtYear: 1934,
    floors: 3,
    unitsPerFloor: 3,
    palette: "brick",
    kind: "bestand",
    valueMinor: 3_600_000 * CHF,
    mortgageMinor: 2_340_000 * CHF,
    mortgageRateBp: 175,
    sellerStakeMinor: 0,
    annualRentMinor: 151_000 * CHF,
    annualCostsMinor: 66_600 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 12_600,
    sharesMinimum: 8_820,
    sharesSold: 4_788,
    bellNames: ["R. Frei", "N. Huber"],
  },
  {
    position: 3,
    slug: "seevorstadt",
    name: "Seevorstadt",
    street: "Seevorstadt 31",
    postalCode: "2502",
    city: "Biel",
    summary: "Sechsgeschossiges Haus von 1958 mit 24 kleinen Wohnungen nahe am See. Die Mieterschaft wechselt selten.",
    builtYear: 1958,
    floors: 6,
    unitsPerFloor: 4,
    palette: "slate",
    kind: "bestand",
    valueMinor: 4_200_000 * CHF,
    mortgageMinor: 2_730_000 * CHF,
    mortgageRateBp: 170,
    sellerStakeMinor: 0,
    annualRentMinor: 176_400 * CHF,
    annualCostsMinor: 82_200 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 14_700,
    sharesMinimum: 8_820,
    sharesSold: 14_700,
    bellNames: ["J. Favre", "P. Weber", "C. Baumann", "E. Roth", "T. Schmid"],
  },
  {
    position: 4,
    slug: "wiesenhof",
    name: "Wiesenhof",
    street: "Wiesenweg 3",
    postalCode: "6010",
    city: "Kriens",
    summary: "Neubau mit zwölf Wohnungen am Waldrand, Bezug 2029. Die Baubewilligung liegt vor, gebaut wird zum Festpreis mit einem Generalunternehmer.",
    builtYear: 2029,
    floors: 4,
    unitsPerFloor: 3,
    palette: "sand",
    kind: "neubau",
    valueMinor: 5_000_000 * CHF,
    mortgageMinor: 3_250_000 * CHF,
    mortgageRateBp: 180,
    sellerStakeMinor: 0,
    annualRentMinor: 250_000 * CHF,
    annualCostsMinor: 85_600 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 17_500,
    sharesMinimum: 12_250,
    sharesSold: 5_250,
    bellNames: ["K. Wyss", "D. Gerber"],
  },
  {
    position: 5,
    slug: "bachstrasse",
    name: "Bachstrasse",
    street: "Bachstrasse 22",
    postalCode: "5000",
    city: "Aarau",
    summary: "Kleines Haus von 1971 mit sechs Familienwohnungen und Garten, unser Pilothaus. Die Heizung ist 2022 ersetzt worden.",
    builtYear: 1971,
    floors: 3,
    unitsPerFloor: 2,
    palette: "ochre",
    kind: "bestand",
    valueMinor: 2_000_000 * CHF,
    mortgageMinor: 1_300_000 * CHF,
    mortgageRateBp: 180,
    sellerStakeMinor: 0,
    annualRentMinor: 84_000 * CHF,
    annualCostsMinor: 37_150 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 7_000,
    sharesMinimum: 3_500,
    sharesSold: 840,
    bellNames: ["G. Lang"],
  },
];

export async function resetDemo(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(trades);
    await tx.delete(holdings);
    await tx.delete(investors);
    await tx.delete(properties);
    await tx.insert(properties).values(demoProperties);
    await tx.insert(investors).values({ id: DEMO_INVESTOR_ID });
  });
}
