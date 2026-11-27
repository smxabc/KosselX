import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Dictionary } from "../../apps/marketplace/src/i18n/messages.ts";

const locales = ["en", "de", "es", "fr", "zh"] as const;
const prefix = (locale: (typeof locales)[number]) => (locale === "en" ? "" : `/${locale}`);
const dictionary = (locale: (typeof locales)[number]): Dictionary =>
  locale === "en"
    ? {}
    : JSON.parse(
        readFileSync(
          new URL(`../../apps/marketplace/src/i18n/translations/${locale}.json`, import.meta.url),
          "utf8",
        ),
      );

test("buyers can download a private, replayable brief from mandatory gaps", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start a private buyer request" }).click();
  await expect(page).toHaveURL(/\/requests\/$/u);
  const submit = page.getByRole("button", { name: "Find matches" });
  await expect(submit).toBeEnabled();
  const network: string[] = [];
  page.on("request", (request) => network.push(`${request.method()} ${request.url()}`));
  const draft = "Local buyer fixture only";
  await page.getByLabel("What are you looking for?").fill(draft);
  await page.locator("#require-appointment-booking").selectOption("required");
  await page.getByText("Budget, rights and deployment", { exact: true }).click();
  await page.getByLabel("Rights type").selectOption("project-acquisition");
  await page.getByLabel("Maximum budget").fill("2000");
  await page.getByLabel("Billing period").selectOption("source-acquisition");
  await submit.click();

  await expect(page.locator("#match-status")).toHaveText("No product meets all mandatory requirements.");
  const gaps = page.getByRole("region", { name: "Unmet mandatory requirements" });
  await expect(gaps).toContainText("Bayline");
  await expect(gaps).toContainText("Rights type missing or unknown: Project acquisition");
  await expect(gaps).toContainText("Budget is exceeded or cannot be confirmed");
  await expect(gaps).not.toContainText("Functional evidence missing");

  const pending = page.waitForEvent("download");
  await gaps.getByRole("button", { name: "Download this request" }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("kosselx-buyer-request.json");
  const path = await file.path();
  if (!path) throw new Error("No downloaded request.");
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual({
    description: draft,
    required: ["appointment-booking"],
    optional: [],
    rightsType: "project-acquisition",
    technologies: [],
    support: [],
    budget: { max: 2000, currency: "EUR", model: "source-acquisition" },
  });
  expect(network).toEqual([]);
  await expect(page).toHaveURL(/\/requests\/$/u);
  await page.getByLabel("Rights type").selectOption("subscription");
  await expect(gaps).toBeHidden();
  await expect(page.locator("#download-matches")).toBeDisabled();
});

for (const locale of locales) {
  test(`buyer status, rights, publisher and card are usable in ${locale}`, async ({ page, request }) => {
    const words = dictionary(locale);
    const phrase = (english: string) => words[english] ?? english;
    const root = prefix(locale);

    await page.goto(`${root}/`);
    await expect(page.getByRole("link", { name: phrase("Start a private buyer request") })).toHaveAttribute(
      "href", `${root}/requests/`,
    );
    await page.goto(`${root}/requests/`);
    await page.locator("#require-appointment-booking").selectOption("required");
    await page.locator("#require-data-export").selectOption("required");
    await page.locator('#request-form button[value="match"]').click();
    await expect(page.locator("#match-status")).toHaveText(phrase("No product meets all mandatory requirements."));
    await expect(page.getByRole("heading", { name: phrase("Unmet mandatory requirements") })).toBeVisible();
    await expect(page.locator("#download-gap-request")).toHaveText(phrase("Download this request"));

    await page.goto(`${root}/compare/?product=bayline&product=signal-shelf`);
    const table = page.locator("#comparison-table");
    const comparisonRow = (name: string) =>
      table.getByRole("row").filter({ has: page.getByRole("rowheader", { name: phrase(name), exact: true }) });
    await expect(comparisonRow("Price")).toBeVisible();
    await expect(comparisonRow("Rights type")).toContainText(phrase("Subscription"));
    await expect(comparisonRow("Rights type")).toContainText(phrase("Project acquisition"));
    await expect(comparisonRow("Rights disclosure")).toContainText(phrase("Terms to be negotiated"));
    await expect(page.locator("#comparison-disclosure")).toHaveText(
      phrase("Prices and rights are publisher declarations. Fictional examples show illustrative terms."),
    );

    await page.goto(`${root}/products/signal-shelf/`);
    await expect(page.locator(".facts")).toContainText(phrase("Project acquisition"));
    await expect(page.getByText(phrase("Fictional example with illustrative pricing and rights."))).toBeVisible();
    await expect(page.getByRole("link", { name: phrase("Publisher contact") })).toHaveCount(0);
    const publisher = page.locator(".facts a");
    await expect(publisher).toHaveAttribute("href", new RegExp(`^${root}/publishers/[^/]+/$`, "u"));
    await publisher.click();
    await expect(page.getByText(phrase("Fictional publisher for catalog examples."))).toBeVisible();
    await page.getByRole("link", { name: "Signal Shelf", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${root}/products/signal-shelf/$`, "u"));

    const asset = `/cards/${locale}/signal-shelf.svg`;
    await page.getByRole("link", { name: phrase("Share this product"), exact: true }).click();
    await expect(page).toHaveURL(/#share-product$/u);
    const card = page.getByRole("link", { name: phrase("Download card (SVG)") });
    await expect(card).toHaveAttribute("href", asset);
    const response = await request.get(asset);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/svg+xml");
    const svg = await response.text();
    expect(svg).toContain(phrase("Fictional example"));
    expect(svg).toContain(`xml:lang="${locale === "zh" ? "zh-Hans" : locale}"`);
    expect(svg).not.toMatch(/<(?:script|foreignObject|image)\b|\b(?:href|src)=/iu);

    const embed = page.getByLabel(phrase("Embed HTML"));
    const snippet = await embed.inputValue();
    const canonical = await page.locator('link[rel="canonical"]').evaluate((link: HTMLLinkElement) => link.href);
    expect(snippet).toContain(`href="${canonical}" rel="noreferrer"`);
    expect(snippet).toContain('src="./kosselx-signal-shelf.svg"');
    expect(snippet).toContain(phrase("Fictional example"));
  });
}

test("a self-hosted embed loads its only asset locally and can open the listing", async ({ page, request }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      get: () => ({ writeText: () => Promise.reject(new Error("Clipboard disabled")) }),
    });
  });
  await page.goto("/products/bayline/");
  await page.getByRole("button", { name: "Copy embed HTML" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Copy the selected HTML." })).toBeVisible();
  const source = page.getByLabel("Embed HTML");
  const snippet = await source.inputValue();
  await expect(source).toBeFocused();
  expect(await source.evaluate((element: HTMLTextAreaElement) => element.selectionEnd)).toBe(snippet.length);

  const event = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download card (SVG)" }).click();
  const downloaded = await event;
  expect(downloaded.suggestedFilename()).toBe("kosselx-bayline.svg");
  const path = await downloaded.path();
  if (!path) throw new Error("No downloaded embed image.");
  expect(readFileSync(path, "utf8")).toBe(await (await request.get("/cards/en/bayline.svg")).text());

  const host = "https://embed-fixture.test";
  const image = `${host}/kosselx-bayline.svg`;
  const listing = await page.locator('link[rel="canonical"]').evaluate((link: HTMLLinkElement) => link.href);
  let listingReferrer: string | undefined;
  const visits: string[] = [];
  page.on("request", (entry) => visits.push(entry.url()));
  await page.route(`${host}/**`, async (route) => {
    if (route.request().url() === image) {
      await route.fulfill({ path, contentType: "image/svg+xml" });
    } else {
      await route.fulfill({ contentType: "text/html; charset=utf-8", body: snippet });
    }
  });
  await page.route(listing, (route) => {
    listingReferrer = route.request().headers().referer;
    return route.fulfill({ body: "Listing target", contentType: "text/html" });
  });
  await page.goto(host);
  const link = page.getByRole("link", { name: "Bayline on KosselX · Fictional example" });
  await expect(link).toBeVisible();
  expect(visits).toEqual([`${host}/`, image]);
  await link.click();
  await expect(page).toHaveURL(listing);
  expect(visits).toEqual([`${host}/`, image, listing]);
  expect(listingReferrer).toBeUndefined();
});
