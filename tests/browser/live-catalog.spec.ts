import { expect, test } from "@playwright/test";

test.skip(process.env.PUBLIC_CATALOG_MODE !== "live", "Requires a live-profile build");

test("the live catalog excludes fictional entries and exposes the genuine review path", async ({ page, request }) => {
  const response = await request.get("/api/v1/products.json");
  expect(response.ok()).toBe(true);
  const { products } = await response.json() as { products: { id: string; fictional: boolean }[] };
  expect(products.every((product) => product.fictional === false)).toBe(true);
  expect((await request.get("/api/v1/products/minutesheet.json")).status()).toBe(404);
  expect((await request.get("/manifests/minutesheet/kosselx.json")).status()).toBe(404);
  expect((await request.get("/reports/minutesheet.json")).status()).toBe(404);

  await page.goto("/de/");
  await expect(page.locator('main a[href*="/demo/"]')).toHaveCount(0);
  await expect(page.locator('main a[href="/de/submit/"]').first()).toBeVisible();
  await page.goto("/de/explore/");
  if (products.length === 0) await expect(page.getByRole("heading", { name: "Noch keine freigegebenen Angebote" })).toBeVisible();
  await page.goto("/de/submit/");
  await expect(page.getByRole("heading", { name: "Listungsprüfung anfragen" })).toBeVisible();
  await expect(page.locator('a[href="https://github.com/smxabc/KosselX/issues/new?template=product-listing.yml"]')).toBeVisible();
  await expect(page.locator('[name="fictional"]')).toHaveCount(0);
});

test("buyers can download a private brief while the live catalog awaits listings", async ({ page }) => {
  await page.goto("/de/match/?demo=minutesheet#match-heading");
  await expect(page.locator("#require-data-export")).toBeEnabled();
  await expect(page.locator("#require-data-export")).toHaveValue("");
  await expect(page.locator("#match-results article")).toHaveCount(0);

  await page.goto("/de/requests/");
  await page.locator("#require-data-export").selectOption("required");
  const pending = page.waitForEvent("download");
  await page.locator("#request-form button[value=download]").click();
  expect((await pending).suggestedFilename()).toBe("kosselx-buyer-request.json");
});
