import type { Db } from "./index";
import { holdings, investors, properties, trades } from "./schema";

/** Ohne Login gibt es genau eine Anlegerin oder einen Anleger: die Person, die die Demo bedient. */
export const DEMO_INVESTOR_ID = "00000000-0000-4000-8000-000000000001";

const CHF = 100;

// Alle Häuser, Adressen, Namen und Zahlen sind erfunden.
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
    valueMinor: 5_000_000 * CHF,
    mortgageMinor: 2_500_000 * CHF,
    mortgageRateBp: 160,
    sellerStakeMinor: 1_000_000 * CHF,
    annualRentMinor: 215_000 * CHF,
    annualCostsMinor: 43_000 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 15_000,
    sharesMinimum: 9_000,
    sharesSold: 9_870,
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
    valueMinor: 3_600_000 * CHF,
    mortgageMinor: 1_800_000 * CHF,
    mortgageRateBp: 170,
    sellerStakeMinor: 400_000 * CHF,
    annualRentMinor: 150_000 * CHF,
    annualCostsMinor: 30_000 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 14_000,
    sharesMinimum: 9_800,
    sharesSold: 5_320,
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
    valueMinor: 4_200_000 * CHF,
    mortgageMinor: 2_100_000 * CHF,
    mortgageRateBp: 150,
    sellerStakeMinor: 0,
    annualRentMinor: 172_000 * CHF,
    annualCostsMinor: 34_400 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 21_000,
    sharesMinimum: 12_600,
    sharesSold: 21_000,
    bellNames: ["J. Favre", "P. Weber", "C. Baumann", "E. Roth", "T. Schmid"],
  },
  {
    position: 4,
    slug: "bachstrasse",
    name: "Bachstrasse",
    street: "Bachstrasse 22",
    postalCode: "5000",
    city: "Aarau",
    summary: "Kleines Haus von 1971 mit sechs Familienwohnungen und Garten. Die Heizung ist 2022 ersetzt worden.",
    builtYear: 1971,
    floors: 3,
    unitsPerFloor: 2,
    palette: "ochre",
    valueMinor: 3_000_000 * CHF,
    mortgageMinor: 1_500_000 * CHF,
    mortgageRateBp: 160,
    sellerStakeMinor: 300_000 * CHF,
    annualRentMinor: 132_000 * CHF,
    annualCostsMinor: 28_000 * CHF,
    sharePriceMinor: 100 * CHF,
    sharesOffered: 12_000,
    sharesMinimum: 6_000,
    sharesSold: 1_440,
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
