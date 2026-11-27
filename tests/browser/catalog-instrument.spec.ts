import { expect, test } from "@playwright/test";

test("the product index has localized controls, wraps and opens the selected listing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/de/");
  const instrument = page.getByRole("region", { name: "Produktindex" });
  const next = instrument.getByRole("button", { name: "Nächstes Produkt" });
  const previous = instrument.getByRole("button", { name: "Vorheriges Produkt" });
  const visibleLink = instrument.getByRole("link");
  await expect(visibleLink).toHaveText("Bayline");
  await previous.click();
  await expect(visibleLink).toHaveAttribute("href", "/de/products/signal-shelf/");
  await next.focus();
  await next.press("ArrowRight");
  await expect(visibleLink).toHaveAttribute("href", "/de/products/bayline/");
  await next.press("Enter");
  await expect(visibleLink).toHaveText("Fieldnote");
  const print = instrument.locator("img:visible");
  await expect(print).toHaveAttribute("src", "/plates/fieldnote-hero.svg");
  await expect(print).toHaveCSS("animation-name", "none");
  expect(await print.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth > 0))).toBe(true);
  await visibleLink.click();
  await expect(page).toHaveURL(/\/de\/products\/fieldnote\/$/u);
});

test("without JavaScript the first print and its listing are usable", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4376/fr/");
    const instrument = page.getByRole("region", { name: "Index des produits" });
    await expect(instrument.getByRole("button")).toHaveCount(0);
    await expect(instrument.locator("img:visible")).toHaveCount(1);
    await instrument.getByRole("link", { name: "Bayline" }).click();
    await expect(page).toHaveURL(/\/fr\/products\/bayline\/$/u);
  } finally {
    await context.close();
  }
});

test("automatic rotation starts on request, pauses and respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/de/");
  const instrument = page.getByRole("region", { name: "Produktindex" });
  const toggle = instrument.getByRole("button", { name: "Automatischer Produktwechsel" });
  const link = instrument.getByRole("link");

  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.clock.fastForward(6000);
  await expect(link).toHaveText("Bayline");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.clock.fastForward(6000);
  await expect(link).toHaveText("Fieldnote");

  await toggle.click();
  await page.clock.fastForward(6000);
  await expect(link).toHaveText("Fieldnote");
  await toggle.click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(toggle).toBeHidden();
  await page.clock.fastForward(6000);
  await expect(link).toHaveText("Fieldnote");
  await instrument.getByRole("button", { name: "Nächstes Produkt" }).click();
  await expect(link).toHaveText("Handoff Desk");
});
