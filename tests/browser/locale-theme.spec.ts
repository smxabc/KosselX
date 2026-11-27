import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const languages = [
  { locale: "en", lang: "en", name: "English" },
  { locale: "de", lang: "de", name: "Deutsch" },
  { locale: "es", lang: "es", name: "Español" },
  { locale: "fr", lang: "fr", name: "Français" },
  { locale: "zh", lang: "zh-Hans", name: "简体中文" },
] as const;

type Language = (typeof languages)[number];

function at(locale: Language["locale"], path: string): string {
  return locale === "en" ? path : `/${locale}${path}`;
}

async function openPicker(page: Page, id: "theme-picker" | "language-picker") {
  const picker = page.locator(`#${id}`);
  const mobileMenu = page.locator("[data-mobile-menu]");
  if (await mobileMenu.locator(`#${id}`).count() && !await mobileMenu.evaluate((menu: HTMLDetailsElement) => menu.open)) {
    await mobileMenu.locator(":scope > summary").click();
  }
  if (!await picker.evaluate((details: HTMLDetailsElement) => details.open)) {
    await picker.locator("summary").click();
  }
  return picker;
}

async function chooseTheme(page: Page, value: "light" | "dark" | "system") {
  const picker = await openPicker(page, "theme-picker");
  await picker.locator(`[data-theme-choice="${value}"]`).click();
  await expect(picker.locator(`[data-theme-choice="${value}"]`)).toHaveAttribute("aria-pressed", "true");
}

async function inspectAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
}

for (const { locale, lang, name } of languages) {
  test(`${name} software discovery, comparison and matching in both appearances`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(at(locale, "/"));

    const root = page.locator("html");
    const language = page.locator("#language-picker");
    await expect(root).toHaveAttribute("lang", lang);
    await expect(root).toHaveAttribute("data-theme", "light");
    await expect(root).toHaveAttribute("data-theme-preference", "system");
    await expect(language.locator("[aria-current=page]")).toHaveAttribute("data-locale-link", locale);
    await expect(page.locator(".plot-field img:visible")).toHaveAttribute("src", "/plates/bayline-hero.svg");
    await expect(root).toHaveCSS("background-color", "rgb(247, 246, 242)");
    await expect(page.locator(`footer a[href="${at(locale, "/legal/")}"]`)).toBeVisible();
    await inspectAccessibility(page);

    await chooseTheme(page, "dark");
    await expect(root).toHaveAttribute("data-theme", "dark");
    await expect(page.locator(".plot-field img:visible")).toBeVisible();
    await expect(root).toHaveCSS("background-color", "rgb(16, 18, 25)");
    await inspectAccessibility(page);

    const homeQuery = page.locator("#home-query");
    await homeQuery.fill("Ledgerleaf");
    await homeQuery.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${at(locale, "/explore/")}\\?q=Ledgerleaf$`, "u"));
    await expect(root).toHaveAttribute("data-theme-preference", "dark");
    await expect(root).toHaveAttribute("data-theme", "dark");

    const listing = page.locator('[data-product="ledgerleaf"]');
    await expect(page.locator("[data-product]:visible")).toHaveCount(1);
    await listing.locator(`a[href="${at(locale, "/products/ledgerleaf/")}"]`).click();
    await expect(page.locator('[itemtype="https://schema.org/Product"]')).toBeVisible();
    await expect(page.locator('a[href="/evidence/ledgerleaf-csv.json"]')).toBeVisible();

    await page.locator(`a[href="${at(locale, "/compare/")}?product=ledgerleaf"]`).click();
    await expect(page.locator('#compare-form input[value="ledgerleaf"]')).toBeChecked();
    await page.locator('#compare-form input[value="bayline"]').check();
    await expect(page.locator("#comparison-table")).toContainText("Bayline");

    await page.goto(at(locale, "/match/"));
    await page.locator("#require-data-export").selectOption("required");
    await page.locator('#match-form button[type="submit"]').click();
    await expect(page.locator(`#match-results h3 a[href="${at(locale, "/products/ledgerleaf/")}"]`)).toBeVisible();
    await expect(page.locator("#download-matches")).toBeEnabled();
    await inspectAccessibility(page);

    await chooseTheme(page, "light");
    await expect(root).toHaveAttribute("data-theme", "light");
    await inspectAccessibility(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("language selection preserves the current search and fragment", async ({ page }) => {
  const path = "/explore/?q=workshop#result-count";
  await page.goto(path);
  for (const { locale, lang } of [...languages.slice(1), languages[0]]) {
    const picker = await openPicker(page, "language-picker");
    await picker.locator(`[data-locale-link="${locale}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${at(locale, "/explore/")}\\?q=workshop#result-count$`, "u"));
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(picker.locator("[aria-current=page]")).toHaveAttribute("data-locale-link", locale);
    await expect(page.locator("#query")).toHaveValue("workshop");
  }

  const picker = await openPicker(page, "language-picker");
  await expect(picker.locator(".utility-option > span:nth-child(2)")).toHaveText(languages.map(({ name }) => name));
});

test("system appearance responds to operating system changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(root).toHaveAttribute("data-theme-preference", "system");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await chooseTheme(page, "dark");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await chooseTheme(page, "system");
  await expect(root).toHaveAttribute("data-theme", "light");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "dark" });

  test("system appearance and navigation links remain available", async ({ page }) => {
    await page.goto("/de/products/ledgerleaf/");
    await expect(page.locator("#theme-picker")).toBeHidden();
    const language = page.locator("#language-picker");
    await expect(language.locator("summary")).toContainText("Deutsch");
    await language.locator("summary").click();
    await expect(language.locator('[data-locale-link="en"]')).toHaveAttribute("href", "/products/ledgerleaf/");
    await language.locator('[data-locale-link="en"]').click();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light dark");
    await expect(page.locator("html")).toHaveCSS("background-color", "rgb(16, 18, 25)");
  });
});
