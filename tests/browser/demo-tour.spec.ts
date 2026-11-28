import { expect, test } from "@playwright/test";

test("the localized demo runs both buyer scenarios with the real matcher", async ({ page }) => {
  await page.goto("/de/demo/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vom Eintrag zum passenden Produkt.");
  await expect(page.getByText(/Das Studio und der Eintrag sind fiktiv/)).toBeVisible();
  await expect(page.getByText(/project,minutes/)).toContainText('"Studio",75');

  await page.getByRole("link", { name: "Beispielabgleich starten" }).first().click();
  await expect(page).toHaveURL(/\/de\/match\/\?demo=minutesheet#match-heading$/);
  await expect(page.locator("#require-data-export")).toHaveValue("required");
  await expect(page.locator("#require-offline-work")).toHaveValue("required");
  await expect(page.locator("#budget-max")).toHaveValue("0");
  await expect(page.locator("#match-results article").first().getByRole("heading", { name: "MinuteSheet" })).toBeVisible();
  await expect(page.locator("#match-results article").first().locator(".status-label.positive")).toBeVisible();

  await page.goto("/de/demo/");
  await page.getByRole("link", { name: "Rechnungserstellung als Pflicht testen" }).click();
  await expect(page).toHaveURL(/\/de\/match\/\?demo=minutesheet-invoicing#match-heading$/);
  await expect(page.locator("#require-invoice-generation")).toHaveValue("required");
  await expect(page.locator("#mandatory-gaps")).toBeVisible();
  await expect(page.locator("#match-results .status-label.positive")).toHaveCount(0);

  await page.locator("#require-invoice-generation").selectOption("");
  await page.locator('[data-requirements-form] button[value="match"]').click();
  await expect(page.locator("#mandatory-gaps")).toBeHidden();
  await expect(page.locator("#match-results article").first().locator(".status-label.positive")).toBeVisible();
});

test("a curated demo URL does not fill the private buyer-request form", async ({ page }) => {
  await page.goto("/requests/?demo=minutesheet");
  await expect(page.locator("[data-local-fields]")).toBeEnabled();
  await expect(page.locator("#require-data-export")).toHaveValue("");
  await expect(page.locator("#match-results article")).toHaveCount(0);
});
