import { expect, test, type Page } from "@playwright/test";

const waitForHydration = (page: Page) =>
  page.waitForFunction(() => {
    const button = document.querySelector(".listing-like");
    return button !== null && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });

test("Startseite zeigt die Häuser", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ab CHF 50 zum Immobilieninvestor");
  await expect(page.getByRole("link", { name: /Lindenhof/ }).first()).toBeVisible();
});

test("Klick auf ein Inserat startet die Zusagen, danach fliessen die Zahlungen", async ({ page }) => {
  await page.goto("/");
  const listing = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Bergli" }) });
  const like = listing.getByRole("button", { name: "Ich würde investieren" });
  await expect(listing.getByText("Tag 1 von 30")).toBeVisible();
  await expect(listing.locator(".tile-fall")).toHaveCount(0);
  await waitForHydration(page);
  await like.click();
  await expect(listing.getByRole("button", { name: "Du hast zugesagt" })).toBeVisible();
  await expect(listing.getByText(/^Neu:/)).toBeVisible();
  await expect(listing.getByText(/Ziel erreicht\. Jetzt/)).toBeVisible({ timeout: 12_000 });
  await expect(listing.getByText(/Bezahlt an Tag 12, 18 Tage vor Ablauf/)).toBeVisible({ timeout: 8_000 });
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Sonnmatt" }) }).getByRole("button", { name: "Ich würde investieren" })).toBeVisible();
  await listing.getByRole("button", { name: "Nochmals abspielen" }).click();
  await expect(listing.getByText(/Bezahlt an Tag/)).toHaveCount(0);
});

test("Die Pitch-Abschnitte stehen auf der Startseite", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Unsere Marketingstrategie", "Der Markt ist gross und wächst", "Über uns"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.getByText("Linus Schmucki")).toBeVisible();
});

test("Stadt wird Haus, Fenster und Pfeiltasten führen durch die Abschnitte", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForHydration(page);
  const hero = page.locator(".hero");
  await expect(hero).toHaveAttribute("data-stage", "city");
  // Der Beobachter meldet erst, wenn die Tastensteuerung bereitsteht.
  await expect(hero).toHaveClass(/is-active/);
  const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
  const topOf = (id: string) =>
    page.evaluate((target) => Math.round(document.getElementById(target)!.getBoundingClientRect().top + window.scrollY - document.querySelector<HTMLElement>(".site-header")!.offsetHeight), id);
  const first = await topOf("so-funktioniert");
  const second = await topOf("inserate");

  await page.keyboard.press("ArrowDown");
  await expect(hero).toHaveAttribute("data-stage", "house");
  expect(await scrollY()).toBe(0);
  await page.waitForTimeout(2200);

  const windows = page.getByRole("navigation", { name: "Abschnitte der Startseite" });
  await windows.getByRole("link", { name: "So funktioniert es" }).click();
  await expect.poll(scrollY, { timeout: 4000 }).toBe(first);
  await expect(page.locator("#so-funktioniert")).toHaveClass(/is-active/);

  await page.keyboard.press("ArrowDown");
  await expect.poll(scrollY, { timeout: 4000 }).toBe(second);
  await expect(page.locator(".wipe, .flight.is-on")).toHaveCount(0);
  await page.keyboard.press("ArrowUp");
  await expect.poll(scrollY, { timeout: 4000 }).toBe(first);
  await expect(page.locator(".wipe, .flight.is-on")).toHaveCount(0);

  await page.keyboard.press("t");
  await expect(page.getByText("Übergang: Überblendung")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect.poll(scrollY, { timeout: 4000 }).toBe(second);
  await expect(page.locator(".wipe, .flight.is-on")).toHaveCount(0);
  await page.keyboard.press("t");

  await page.keyboard.press("Escape");
  await expect.poll(scrollY, { timeout: 4000 }).toBe(0);
  await expect(hero).toHaveAttribute("data-flying", "false", { timeout: 4000 });
  await expect(windows.getByRole("link", { name: "Über uns" })).toBeVisible();

  // Das kleine Haus in der Kopfzeile zeigt das Kapitel und führt zurück. Nach dem letzten Kapitel endet die Fahrt beim ganzen Haus.
  await windows.getByRole("link", { name: "Über uns" }).click();
  await expect(page.getByRole("link", { name: /Du bist hier: Über uns, Kapitel 8 von 8/ })).toBeVisible();
  await expect(page.locator("#ueber-uns")).toHaveClass(/is-active/, { timeout: 4000 });
  await expect(page.locator(".flight.is-on")).toHaveCount(0, { timeout: 4000 });
  await page.keyboard.press("ArrowDown");
  await expect.poll(scrollY, { timeout: 4000 }).toBe(0);
  await expect(hero).toHaveAttribute("data-flying", "false", { timeout: 4000 });
  await expect(page.getByRole("link", { name: /Du bist hier: Übersicht/ })).toBeVisible();
});

test("Klick auf ein Haus klappt die Fassade auf, Klick im Kreuz zeigt den Anbieter", async ({ page }) => {
  await page.goto("/");
  await waitForHydration(page);
  const houses = page.locator("#haeuser");
  await houses.getByRole("link", { name: /Fassade von Lindenhof/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(houses.getByRole("heading", { name: "Lindenhof" })).toBeVisible();
  await expect(houses.getByText("12 Wohnungen")).toBeVisible();
  await houses.getByRole("button", { name: "Zurück zur Karte" }).click();
  await expect(houses.getByRole("heading", { name: "Lindenhof" })).toHaveCount(0);

  const rivals = page.locator("#wettbewerb");
  await rivals.getByRole("button", { name: "Crowdhouse", exact: true }).click();
  await expect(rivals.getByText("CHF 100'000")).toBeVisible();
  await rivals.getByRole("button", { name: "Tessera" }).click();
  await expect(rivals.getByRole("heading", { name: "Unser Unterschied" })).toBeVisible();
});

test("Herz zählt die Merkliste, Filter blendet Inserate aus, Suche filtert die Häuser", async ({ page }) => {
  await page.goto("/");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Ich würde investieren" }).first().click();
  await expect(page.locator(".watchlist-count")).toHaveText("1");
  await page.getByRole("button", { name: "Beliebt" }).click();
  await expect(page.getByRole("heading", { name: "Kirchgasse" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bergli" })).toBeHidden();

  await page.getByRole("searchbox", { name: /suchen/ }).fill("Biel");
  await page.getByRole("button", { name: "Suchen" }).click();
  await expect(page).toHaveURL(/q=Biel/);
  await expect(page.getByRole("link", { name: /Seevorstadt/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Lindenhof/ })).toHaveCount(0);
});

test("Ein voll finanziertes Haus lässt sich nicht kaufen", async ({ page }) => {
  await page.goto("/haeuser/seevorstadt");
  await expect(page.getByText("Alle Anteile sind verkauft.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Anteile kaufen" })).toHaveCount(0);
});

test("Kaufen, Miete verdienen, verkaufen und zurücksetzen", async ({ page }) => {
  await page.goto("/haeuser/lindenhof");
  await expect(page.getByText("Klingelschild")).toBeVisible();
  await expect(page.getByText("Testperson")).toHaveCount(0);
  await page.getByRole("button", { name: "Anteile kaufen" }).click();

  await expect(page.getByRole("heading", { name: "Anteile an Lindenhof kaufen" })).toBeVisible();
  await expect(page.getByLabel(/^Anteile/)).toHaveValue("10");
  await expect(page.getByRole("row", { name: /Du bezahlst/ })).toContainText("1'015.00");
  await page.getByLabel(/^Anteile/).fill("15");
  await expect(page.getByRole("row", { name: /Du bezahlst/ })).toContainText("1'522.50");
  await page.getByLabel("Dein Name auf dem Klingelschild").fill("Testperson");
  await page.getByRole("button", { name: "Anteile kaufen" }).click();

  await expect(page).toHaveURL(/\/portfolio/);
  const drop = page.getByRole("dialog", { name: /Zahlung eingegangen: 15 Anteile an Lindenhof/ });
  await expect(drop).toBeVisible();
  await expect(drop.getByText("1'750'000.00 bezahlt")).toBeVisible();
  await drop.getByRole("button", { name: "Weiter zum Portfolio" }).click();
  await expect(drop).toHaveCount(0);
  await expect(page).toHaveURL("/portfolio");
  await expect(page.getByRole("status")).toContainText("15 Anteile an Lindenhof gekauft");
  await expect(page.getByTestId("earned")).toHaveText("CHF 0.00");

  await page.getByRole("button", { name: "Ein Jahr vorspulen" }).click();
  await expect(page.getByRole("status")).toContainText("Ein Jahr später, Anfang 2028");
  await expect(page.getByTestId("earned")).toHaveText("CHF 38.98");

  // Nach der Investition geht es mit einem Klick zurück in die Präsentation.
  await page.getByRole("link", { name: "Weiter zu «Kosten»" }).click();
  await expect(page).toHaveURL(/\/#kosten$/);
  await expect(page.getByRole("heading", { level: 2, name: "Was dich das kostet und was es dir bringt" })).toBeInViewport();

  await page.goto("/haeuser/lindenhof");
  await expect(page.getByText("Testperson (du)")).toBeVisible();

  await page.goto("/portfolio/lindenhof/verkaufen");
  await page.getByLabel(/^Anteile/).fill("2");
  await expect(page.getByRole("row", { name: /Du erhältst/ })).toContainText("199.00");
  await page.getByRole("button", { name: "Anteile verkaufen" }).click();
  await expect(page.getByRole("status")).toContainText("2 Anteile an Lindenhof verkauft");
  await expect(page.getByTestId("earned")).toHaveText("CHF 38.98");

  await page.getByRole("button", { name: "Demo zurücksetzen" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/portfolio");
  await expect(page.getByText("Du besitzt noch keine Anteile.")).toBeVisible();
});

test("Ohne Bewegung bleibt das Haus sichtbar und der Kauf läuft ohne Zwischenbild", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/haeuser/lindenhof/kaufen");
  await page.getByLabel(/^Anteile/).fill("12");
  await page.getByLabel("Dein Name auf dem Klingelschild").fill("Testperson");
  await page.getByRole("button", { name: "Anteile kaufen" }).click();

  await expect(page.getByRole("status")).toContainText("12 Anteile an Lindenhof gekauft");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Demo zurücksetzen" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".tile-courses").first()).toHaveCSS("animation-name", "none");
  await waitForHydration(page);
  await page.getByRole("button", { name: "Ich würde investieren" }).first().click();
  await expect(page.getByText(/Bezahlt an Tag/)).toBeVisible();
});

test("Sparplan kauft im vorgespulten Jahr Anteile, der Neubau schüttet ab Bezug aus", async ({ page }) => {
  await page.goto("/haeuser/wiesenhof");
  await expect(page.getByText(/Neubau, Bezug 2029/).first()).toBeVisible();
  await page.getByLabel("CHF 100").check();
  await page.getByLabel("Dein Name für den Sparplan").fill("Test Sparerin");
  await page.getByRole("button", { name: "Sparplan starten" }).click();
  await expect(page).toHaveURL(/\/portfolio/);
  await expect(page.getByRole("status")).toContainText("Sparplan gestartet: CHF 100.00 pro Monat für Wiesenhof");
  await page.getByRole("button", { name: "Ein Jahr vorspulen" }).click();
  await expect(page.getByRole("status")).toContainText("Dein Sparplan hat 12 Anteile dazugekauft");
  await page.getByRole("button", { name: "Sparplan beenden" }).click();
  await expect(page.getByText(/Sparplan: CHF/)).toHaveCount(0);
  await page.getByRole("button", { name: "Demo zurücksetzen" }).click();
});

test("Die Tabs oben führen von jeder Seite in einen Abschnitt", async ({ page }) => {
  await page.goto("/haeuser/lindenhof");
  const tabs = page.getByRole("navigation", { name: "Abschnitte der Präsentation" });
  await tabs.getByRole("link", { name: "Wettbewerb" }).click();
  await expect(page).toHaveURL(/\/#wettbewerb$/);
  await expect(page.getByRole("heading", { level: 2, name: /Dein gewähltes Haus/ })).toBeInViewport();
  await waitForHydration(page);
  await tabs.getByRole("link", { name: "Markt" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Der Markt ist gross und wächst" })).toBeInViewport();
  await expect(tabs.getByRole("link", { name: "Markt" })).toHaveAttribute("aria-current", "location");
});
