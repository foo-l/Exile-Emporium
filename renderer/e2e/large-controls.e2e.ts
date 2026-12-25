import { test, expect, type Locator } from "./fake-host";
import { RARE_BOW } from "./items";

/** 2.75rem at the default font size of 16 px. */
const TARGET = 44;

const height = async (target: Locator) =>
  (await target.boundingBox())?.height ?? 0;

test("large controls give bigger targets and need no hover", async ({
  page,
  host,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  const setting = page.getByRole("checkbox", { name: "Large controls" });
  await setting.click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\blarge-controls\b/);

  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  expect(await height(setting)).toBeGreaterThanOrEqual(TARGET);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  // the icon buttons of the menu say what they do
  await expect(page.locator("button:has(i.fa-cog)").first()).toHaveText(
    "Settings",
  );

  // a widget's frame buttons, with the pointer away from every widget
  await page.mouse.move(0, 0);
  await expect(
    page.getByRole("button", { name: "move", exact: true }).first(),
  ).toBeVisible();

  host.copyItem(RARE_BOW);
  const search = page.getByRole("button", { name: "Search", exact: true });
  expect(await height(search)).toBeGreaterThanOrEqual(TARGET);
  await search.click();
  // the listings are below the taller stats: the window scrolls to them
  await expect(page.getByText("5 exalted")).toBeInViewport();

  // the header menu of the listings opens and closes by a click
  const header = page.locator("button:has(.fa-history)");
  const option = page.getByRole("radio", { name: "Chaos Orb" });
  await header.click();
  await expect(option).toBeVisible();
  expect(await height(option)).toBeGreaterThanOrEqual(TARGET);
  await header.click();
  await expect(option).toBeHidden();
});
