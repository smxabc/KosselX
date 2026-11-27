import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { loadCatalog, loadProduct, searchProducts } from "@kosselx/sdk";
import { validateProduct } from "@kosselx/protocol";

test("buyer opens product, compares two listings and inspects gaps", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Great software deserves to be discovered.",
  );
  await page.getByRole("link", { name: "Explore software", exact: true }).first().click();
  await page.locator("#query").fill("workshop");
  await expect(page.locator("[data-product]:visible")).toHaveCount(1);
  await page.locator('[data-product="bayline"] a').first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bayline");
  await expect(page.getByText(/fictional example/i).first()).toBeVisible();
  await page.goto("/explore/");
  await page.locator('input[value="bayline"]').check();
  await page.locator('input[value="fieldnote"]').check();
  await page.locator("#compare-selection").click();
  await expect(page.locator("#comparison-table")).toContainText("Fieldnote");
  await expect(page.locator("#comparison-table")).toContainText("Bayline");
  await page.goto("/match/");
  await page.locator("#require-appointment-booking").selectOption("required");
  await page.locator("#require-data-export").selectOption("required");
  await page.locator("#match-form button[type=submit]").click();
  const bayline = page
    .locator("#match-results article")
    .filter({ has: page.getByRole("heading", { name: "Bayline" }) });
  await expect(bayline).toContainText("Required capability missing: data-export");
  await expect(bayline).toContainText("Functional evidence missing");
});
test("developer exports an authorized listing draft that passes the protocol", async ({ page }) => {
  await page.goto("/submit/");
  const f = page.locator("#submission-form");
  await f.locator("[name=name]").fill("Workshop review fixture");
  await f.locator("[name=id]").fill("workshop-fixture");
  await f.locator("[name=description]").fill("A fictional workflow listed for local acceptance testing.");
  await f.locator("[name=category]").selectOption("booking-systems");
  await f.locator("[name=publisher-name]").fill("Fixture publisher");
  await f.locator("[name=publisher-id]").fill("fixture-publisher");
  await f.locator("[name=ownership]").fill("I authored this fictional fixture and authorize its review.");
  await f.locator("[name=fictional]").check();
  const download = page.waitForEvent("download");
  await f.locator("button[type=submit]").click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("kosselx.json");
  const filename = await file.path();
  if (!filename) throw new Error("Missing downloaded manifest.");
  const product = JSON.parse(await readFile(filename, "utf8"));
  expect(validateProduct(product)).toEqual({ ok: true, errors: [] });
  expect(product.publisher.name).toBe("Fixture publisher");
  expect(page.url()).not.toContain("publisher");
});
test("production HTTP discovery, schema, CORS and SDK agree", async ({ request, baseURL }) => {
  if (!baseURL) throw new Error("Missing preview origin");
  const catalog = await loadCatalog(baseURL);
  const bayline = await loadProduct(baseURL, "bayline");
  expect(searchProducts(catalog, { query: "workshop" })).toContainEqual(bayline);
  const report = await request.get("/schemas/kosselx-report.schema.json");
  expect(report.headers()["access-control-allow-origin"]).toBe("*");
  expect(report.headers()["content-type"]).toContain("application/json");
  expect((await report.json()).properties.checks).toBeTruthy();
  const raw = await request.get("/manifests/bayline/kosselx.json");
  expect(await raw.json()).toEqual(bayline);
  expect((await request.get("/api/v1/products/missing.json")).status()).toBe(404);
  expect((await request.post("/requests/")).status()).toBe(405);
});
test("public pages load under production CSP at viewport width", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  for (const path of [
    "/",
    "/explore/",
    "/categories/",
    "/products/bayline/",
    "/compare/",
    "/match/",
    "/requests/",
    "/submit/",
    "/developers/",
    "/docs/agents/",
    "/docs/protocol/",
    "/docs/verify/",
    "/about/",
    "/roadmap/",
    "/legal/",
    "/report/",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    expect(response?.headers()["content-security-policy"], path).toContain("script-src 'self'");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      path,
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
test("key journeys have no automated WCAG A/AA violations", async ({ page }) => {
  for (const path of [
    "/",
    "/explore/",
    "/products/bayline/",
    "/compare/?product=bayline&product=fieldnote",
    "/match/",
    "/requests/",
    "/submit/",
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) })),
      path,
    ).toEqual([]);
  }
});

test("private buyer requirements download can be replayed by an agent", async ({ page }) => {
  await page.goto("/requests/");
  await page.locator("#description").fill("Private local brief");
  await page.locator("#require-data-export").selectOption("required");
  await page.locator("#request-form button[type=submit]").first().click();
  await expect(page.locator("#match-results")).toContainText("Ledgerleaf");
  const download = page.waitForEvent("download");
  await page.locator("#download-request").click();
  const path = await (await download).path();
  if (!path) throw new Error("Missing downloaded brief.");
  const req = JSON.parse(await readFile(path, "utf8"));
  expect(req.required).toEqual(["data-export"]);
  expect(req.description).toBe("Private local brief");
  expect(page.url()).not.toContain("Private");
  await page.goto("/products/ledgerleaf/");
  const evidence = page.locator('a[href="/evidence/ledgerleaf-csv.json"]');
  await expect(evidence.first()).toBeVisible();
  const response = await page.request.get("/evidence/ledgerleaf-csv.json");
  expect((await response.json()).status).toBe("PASS");
});
test("with JavaScript disabled the draft forms remain inert", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    for (const route of ["/requests/", "/match/", "/submit/", "/report/"]) {
      await page.goto(route);
      await expect(page.locator("main form button[type=submit]").first()).toBeDisabled();
    }
  } finally {
    await context.close();
  }
});
