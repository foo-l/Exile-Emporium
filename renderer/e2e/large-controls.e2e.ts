import { test, expect, type Locator, type Page } from "./fake-host";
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
  // pinned to the bottom of the window while the stats are taller than it
  await expect(search).toBeInViewport({ ratio: 1 });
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

async function turnOn(page: Page) {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  await page.getByRole("checkbox", { name: "Large controls" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\blarge-controls\b/);
}

test("with large controls a stat row opens by a click and never by the pointer alone", async ({
  page,
  host,
}) => {
  await turnOn(page);
  host.copyItem(RARE_BOW);
  const rows = page.locator("form > div");
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  const radius = page.getByRole("button", { name: "increased Light Radius" });
  const change = (name: Locator) =>
    rows
      .filter({ has: name })
      .getByRole("button", { name: "Change this stat" });
  // from the first row: the hover of a test scrolls the window by itself
  const tops = () =>
    rows.evaluateAll((els) =>
      els.map(
        (el) =>
          el.getBoundingClientRect().top - els[0].getBoundingClientRect().top,
      ),
    );
  await expect(accuracy).toBeVisible();

  const resting = await tops();
  for (const row of await rows.all()) {
    await row.hover();
    expect(await tops()).toEqual(resting);
  }
  await expect(change(accuracy)).toBeHidden();

  // the line under the name opens the row and leaves its tick alone
  await page.getByTitle("Tier 1", { exact: true }).click();
  await expect(change(accuracy)).toBeVisible();
  await expect(accuracy).toHaveAttribute("aria-pressed", "true");

  // the open row above closes after the click, so the click is not lost
  await radius.click();
  await expect(radius).toHaveAttribute("aria-pressed", "false");
  await expect(change(accuracy)).toBeHidden();
  await expect(change(radius)).toBeVisible();

  // a row without a second line has a button for it
  const speed = rows.filter({ hasText: "Attacks per Second" });
  await speed.getByRole("button", { name: "More for this stat" }).click();
  await expect(speed.getByTitle("Rule for this stat")).toBeVisible();
  await expect(
    speed.getByRole("button", { name: "Attacks per Second" }),
  ).toHaveAttribute("aria-pressed", "true");

  // the focus of the keyboard opens a row too
  await accuracy.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(change(accuracy)).toBeVisible();
});
