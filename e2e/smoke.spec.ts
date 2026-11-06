import { expect, test } from "@playwright/test";

test("Startseite zeigt die Häuser", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mehrfamilienhaus");
  await expect(page.getByRole("link", { name: /Lindenhof/ })).toBeVisible();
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
  await expect(page.getByLabel(/^Anteile/)).toHaveValue("50");
  await expect(page.getByRole("row", { name: /Du bezahlst/ })).toContainText("5'100.00");
  await page.getByLabel("Dein Name auf dem Klingelschild").fill("Testperson");
  await page.getByRole("button", { name: "Anteile kaufen" }).click();

  await expect(page).toHaveURL(/\/portfolio/);
  await expect(page.getByRole("status")).toContainText("50 Anteile an Lindenhof gekauft");
  await expect(page.getByTestId("earned")).toHaveText("CHF 0.00");

  await page.getByRole("button", { name: "1 Monat vorspulen" }).click();
  await expect(page.getByTestId("earned")).toHaveText("CHF 19.92");
  await page.getByRole("button", { name: "1 Monat vorspulen" }).click();
  await expect(page.getByTestId("earned")).toHaveText("CHF 39.84");

  await page.goto("/haeuser/lindenhof");
  await expect(page.getByText("Testperson (du)")).toBeVisible();

  await page.goto("/portfolio/lindenhof/verkaufen");
  await page.getByLabel(/^Anteile/).fill("10");
  await expect(page.getByRole("row", { name: /Du erhältst/ })).toContainText("990.00");
  await page.getByRole("button", { name: "Anteile verkaufen" }).click();
  await expect(page.getByRole("status")).toContainText("10 Anteile an Lindenhof verkauft");
  await expect(page.getByTestId("earned")).toHaveText("CHF 39.84");

  await page.getByRole("button", { name: "Demo zurücksetzen" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/portfolio");
  await expect(page.getByText("Du besitzt noch keine Anteile.")).toBeVisible();
});
