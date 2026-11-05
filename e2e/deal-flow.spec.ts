import { expect, test, type Page } from "@playwright/test";

const PDF = { name: "beleg.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%Test\n") };

async function loginAs(page: Page, name: string) {
  await page.context().clearCookies();
  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByRole("button", { name: "Person wechseln" })).toBeVisible();
}

const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test("kompletter Ablauf vom neuen Deal bis zur Auszahlung", async ({ page }) => {
  await loginAs(page, "Nora Keller");
  await page.goto("/deals/new");
  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.locator("p.alert")).toContainText("Wähle einen Verkäufer");
  await page.getByLabel("Verkäufer").selectOption({ label: "Porto Vela Têxteis Lda, Portugal" });
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("textbox", { name: "Betrag" }).fill("100000");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByLabel("Ware").fill("Testgewebe E2E");
  await page.getByLabel("Verschiffungshafen").fill("Leixões");
  await page.getByLabel("Bestimmungshafen").fill("Rotterdam");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByLabel("Spätestes Verschiffungsdatum").fill(future(30));
  await page.getByLabel("Verfallsdatum").fill(future(60));
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByRole("button", { name: "Deal anlegen" }).click();
  await expect(page.getByRole("heading", { name: "Testgewebe E2E" })).toBeVisible();
  const dealUrl = new URL(page.url()).pathname;

  await loginAs(page, "Rui Matos");
  await page.goto(dealUrl);
  await page.getByRole("button", { name: "Konditionen annehmen" }).click();
  await expect(page.getByRole("heading", { name: "Der Käufer überweist den Betrag aufs Treuhandkonto." })).toBeVisible();

  await loginAs(page, "Lea Frei");
  await page.goto(dealUrl);
  await page.getByRole("button", { name: "Zahlungseingang bestätigen" }).click();
  await expect(page.getByRole("img", { name: /Geld gesichert/ })).toBeVisible();

  await loginAs(page, "Rui Matos");
  await page.goto(dealUrl);
  await page.getByLabel("Elektronisches Konnossement (eBL)").setInputFiles(PDF);
  await page.getByLabel("Handelsrechnung").setInputFiles(PDF);
  await page.getByLabel("Packliste").setInputFiles(PDF);
  await page.getByLabel("Rechnungsbetrag").fill("100000");
  await page.getByLabel("Bestimmungshafen im eBL").fill("Rotterdam");
  await page.getByLabel("Verschiffungsdatum im eBL").fill(future(10));
  await page.getByRole("button", { name: "Dokumente einreichen" }).click();
  await expect(page.getByRole("heading", { name: "Die Bank prüft die Dokumente." })).toBeVisible();

  await loginAs(page, "Lea Frei");
  await page.goto(`${dealUrl}/review`);
  await expect(page.getByText("Abweichung")).toHaveCount(0);
  await page.getByRole("button", { name: "Dokumente freigeben" }).click();
  await expect(page.getByText("Die Auszahlung muss eine zweite Person freigeben.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Auszahlung freigeben" })).toHaveCount(0);

  await loginAs(page, "Jan Rüegg");
  await page.goto(`${dealUrl}/review`);
  await page.getByLabel(/eBL wurde an die Bank übertragen/).check();
  await page.getByRole("button", { name: "Auszahlung freigeben" }).click();
  await page.waitForURL((url) => url.pathname === dealUrl);
 await expect(page.getByRole("img", { name: /Ausbezahlt/ })).toBeVisible();
  await expect(page.getByText("An Verkäufer ausbezahlt")).toBeVisible();
});

test("Dateien, die kein Dokument sind, werden abgelehnt", async ({ page }) => {
  await loginAs(page, "Rui Matos");
  await page.goto("/deals");
  await page.getByRole("link", { name: /Schutzbezüge/ }).click();
  const bad = { name: "boese.pdf", mimeType: "application/pdf", buffer: Buffer.from("<script>alert(1)</script>") };
  await page.getByLabel("Elektronisches Konnossement (eBL)").setInputFiles(bad);
  await page.getByLabel("Handelsrechnung").setInputFiles(bad);
  await page.getByLabel("Packliste").setInputFiles(bad);
  await page.getByLabel("Rechnungsbetrag").fill("265000");
  await page.getByLabel("Bestimmungshafen im eBL").fill("Rotterdam");
  await page.getByLabel("Verschiffungsdatum im eBL").fill(future(5));
  await page.getByRole("button", { name: "Dokumente einreichen" }).click();
  await expect(page.locator("p.alert")).toContainText("muss eine PDF-, PNG- oder JPEG-Datei sein");
});

test("fremde Deals und Bankseiten sind geschützt", async ({ page, request }) => {
  await loginAs(page, "Lea Frei");
  await page.goto("/bank");
  await page.getByRole("link", { name: "AK-2026-0029" }).click();
  await page.waitForURL(/\/deals\/[0-9a-f-]{36}$/);
  const foreignDeal = new URL(page.url()).pathname;
  await page.goto("/bank");
  await page.getByRole("link", { name: "AK-2026-0036" }).click();
  await page.getByRole("link", { name: "Dokumente prüfen" }).click();
  const docPath = await page.locator("iframe").getAttribute("src");
  expect(docPath).toBeTruthy();
  expect((await page.request.get(docPath!)).status()).toBe(200);

  expect((await request.get(docPath!, { headers: { cookie: "" } })).status()).toBe(401);

  await loginAs(page, "Nora Keller");
  await page.goto(foreignDeal);
  await expect(page.getByRole("heading", { name: "Diese Seite gibt es nicht" })).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain("AK-2026-0029");
  expect(html).not.toContain("CNC-Fräsmaschine");

  await loginAs(page, "Mia Brunner");
  expect((await page.request.get(docPath!)).status()).toBe(404);
  await page.goto("/deals");
  await expect(page.getByText("AK-2026-0029")).toBeVisible();
  await expect(page.getByText("AK-2026-0036")).toHaveCount(0);
  await page.goto("/bank");
  await expect(page).toHaveURL(/\/deals$/);

  await page.goto("/");
  await page.context().clearCookies();
  await page.goto("/deals");
  await expect(page).toHaveURL(/\/$/);
});

test("Sperre, Streitfall und abgelaufene Frist", async ({ page }) => {
  await loginAs(page, "Lea Frei");
  await page.goto("/bank");
  await page.getByRole("button", { name: "Abgelaufene Deals abschliessen" }).click();
  await expect(page.getByRole("button", { name: "Abgelaufene Deals abschliessen" })).toHaveCount(0);
  await page.getByRole("link", { name: "AK-2026-0029" }).click();
  await expect(page.getByRole("img", { name: /Zurückerstattet/ })).toBeVisible();

  await page.goto("/bank");
  await page.getByRole("link", { name: "AK-2026-0017" }).click();
  await expect(page.getByRole("heading", { name: "Kläre die Sperre ab." })).toBeVisible();
  await page.getByRole("button", { name: "Sperre aufheben" }).click();
  await expect(page.getByRole("heading", { name: "Der Verkäufer reicht die Dokumente ein." })).toBeVisible();
  await expect(page.getByText("Sperre aufgehoben")).toBeVisible();

  await loginAs(page, "Nora Keller");
  await page.goto("/deals");
  await page.getByRole("link", { name: /Beschichtete Gewebe/ }).click();
  await page.waitForURL(/\/deals\/[0-9a-f-]{36}$/);
  const dealUrl = new URL(page.url()).pathname;
  await page.getByText("Einwand erheben").first().click();
  await page.getByLabel("Was stimmt nicht?").fill("Die Paletten fehlen.");
  await page.getByRole("button", { name: "Einwand erheben" }).click();
  await expect(page.getByRole("heading", { name: "Die Bank entscheidet über den Streitfall." })).toBeVisible();

  await loginAs(page, "Jan Rüegg");
  await page.goto(dealUrl);
  await page.getByLabel("Anteil des Verkäufers in Prozent").fill("70");
  await page.getByLabel("Begründung des Entscheids").fill("Teillieferung belegt.");
  await page.getByRole("button", { name: "Entscheid festhalten" }).click();
  await expect(page.getByText("An Verkäufer ausbezahlt")).toBeVisible();
  await expect(page.getByText("An Käufer zurückerstattet")).toBeVisible();
  await expect(page.getByText("EUR 107’100.00").or(page.getByText("EUR 107'100.00"))).toBeVisible();
});
