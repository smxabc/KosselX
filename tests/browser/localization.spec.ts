import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Dictionary } from "../../apps/marketplace/src/i18n/messages.ts";

const localized = [
  ["de", "de"],
  ["es", "es"],
  ["fr", "fr"],
  ["zh", "zh-Hans"],
] as const;
const dictionary = (locale: string): Dictionary =>
  JSON.parse(readFileSync(new URL(`../../apps/marketplace/src/i18n/translations/${locale}.json`, import.meta.url), "utf8"));

test("localized routes declare equivalents and retain root resource paths", async ({ page }) => {
  for (const [locale, lang] of localized) {
    const words = dictionary(locale);
    const response = await page.goto(`/${locale}/explore/`);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-security-policy"]).toContain("script-src 'self'");
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("h1")).toHaveText(words["Explore software"]);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${locale}/explore/$`));
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(6);
    await expect(page.locator(`a[href="/${locale}/products/bayline/"]`).first()).toBeVisible();
    await expect(page.locator('a[href="/api/v1/products.json"]').last()).toBeAttached();
  }
});

test("localized matching renders translated reasons, exports stable fields and links to local results", async ({ page }) => {
  const words = dictionary("de");
  await page.goto("/de/match/");
  const form = page.locator("#match-form");
  const submit = form.locator('button[value="match"]');
  await expect(submit).toBeEnabled();
  await form.locator("#require-appointment-booking").selectOption("required");
  await form.locator("#require-data-export").selectOption("required");
  await submit.click();
  const bayline = page.locator("#match-results article").filter({ has: page.getByRole("heading", { name: "Bayline", exact: true }) });
  await expect(bayline).toContainText(words["Missing requirements"]);
  await expect(bayline).toContainText(words["Required capability missing: {capability}"].replace("{capability}", words["Data export"]));
  await expect(bayline.getByRole("heading", { name: "Bayline" }).getByRole("link"))
    .toHaveAttribute("href", "/de/products/bayline/");
  const event = page.waitForEvent("download");
  await page.locator("#download-matches").click();
  const filename = await (await event).path();
  if (!filename) throw new Error("Missing local match export.");
  const report = JSON.parse(readFileSync(filename, "utf8"));
  expect(report.requirements.required).toEqual(expect.arrayContaining(["appointment-booking", "data-export"]));
  expect(report.matches.find((entry: { product: { id: string } }) => entry.product.id === "bayline").missing).toEqual(["data-export"]);
});

test("localized filtering and comparison keep route and selection state", async ({ page }) => {
  const words = dictionary("fr");
  await page.goto("/fr/explore/");
  await page.locator("#query").fill(words["Workshop operations"]);
  await expect(page.locator("#result-count")).toHaveText(words["{count} product"].replace("{count}", "1"));
  expect(new URL(page.url()).searchParams.get("q")).toBe(words["Workshop operations"]);
  await page.locator("#query").fill("");
  const filter = page.locator("#category");
  await filter.selectOption("workshop-operations");
  await expect(page.locator("#result-count")).toHaveText(words["{count} product"].replace("{count}", "1"));
  await expect(page).toHaveURL(/\/fr\/explore\/\?category=workshop-operations$/);
  await page.goto("/fr/compare/?product=bayline&product=ledgerleaf");
  const bayline = page.locator('#comparison-table a[href="/fr/products/bayline/"]');
  await expect(bayline).toHaveText("Bayline");
  await expect(page.locator("#comparison-status")).toHaveText(words["Comparing {count} products."].replace("{count}", "2"));
});

test("filtering keeps text entered before scripts finish loading", async ({ page }) => {
  let allowScript!: () => void;
  const gate = new Promise<void>((resolve) => { allowScript = resolve; });
  await page.route("**/_astro/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/fr/explore/", { waitUntil: "commit" });
    await page.locator("#query").fill("Ledgerleaf");
  } finally {
    allowScript();
  }
  await expect(page.locator("#query")).toHaveValue("Ledgerleaf");
  await expect(page.locator("[data-product]:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/\?q=Ledgerleaf$/u);
});
