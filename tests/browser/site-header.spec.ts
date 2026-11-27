import { expect, test } from "@playwright/test";

test("the transparent header gains a surface on scroll without moving the toolbar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/de/explore/");
  const header = page.locator("[data-site-header]");
  await expect(header).not.toHaveAttribute("data-scrolled", "");
  const top = await header.boundingBox();

  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(header).toHaveAttribute("data-scrolled", "");
  expect(await header.boundingBox()).toEqual(top);
  expect(await header.evaluate((element) => getComputedStyle(element, "::before").opacity)).toBe("1");

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).not.toHaveAttribute("data-scrolled", "");
});

test("the compact navigation closes with Escape or outside taps and opens localized routes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/de/explore/");
  const menu = page.locator("[data-mobile-menu]");
  const trigger = menu.locator("summary");
  const navigation = menu.getByRole("navigation");
  await expect(navigation).toBeHidden();

  await trigger.focus();
  await trigger.press("Enter");
  await expect(navigation).toBeVisible();
  await navigation.getByRole("link", { name: "Kategorien" }).focus();
  await page.keyboard.press("Escape");
  await expect(navigation).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.mouse.click(5, 125);
  await expect(navigation).toBeHidden();

  await trigger.click();
  await navigation.getByRole("link", { name: "Kategorien" }).click();
  await expect(page).toHaveURL(/\/de\/categories\/$/u);
  await expect(navigation).toBeHidden();
});
