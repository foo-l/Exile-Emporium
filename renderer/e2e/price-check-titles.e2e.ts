import { test, expect } from "./fake-host";
import { GERMAN_ITEM, RARE_BOW } from "./items";

test("right-click on Trade copies the link and shows Copied for a moment", async ({
  page,
  host,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const trade = page.getByRole("button", { name: /^Trade/ });

  await trade.click({ button: "right" });

  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Trade/ })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain("pathofexile.com/trade2/search");
  await expect(page.getByRole("button", { name: "Copied" })).toBeHidden();
});

test("the trade button says what it opens and the listing legend names the marks", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByTitle(/^Open in your web browser/)).toBeVisible();
  await expect(
    page.getByTitle("Online, Away, Offline, Instant buyout"),
  ).toBeVisible();
});

test("the league name is a button with a title, and Close has its title in the app language", async ({
  page,
  host,
}) => {
  host.copyItem(GERMAN_ITEM);
  await expect(page.getByRole("button", { name: "Standard" })).toHaveAttribute(
    "title",
    "Change league",
  );
  await expect(page.getByTitle("Close").first()).toBeAttached();

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('select:has(option[value="de"])').selectOption("de");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  host.copyItem(GERMAN_ITEM);

  await expect(page.getByTitle("Schließen").first()).toBeAttached();
  await expect(page.getByTitle("Close")).toHaveCount(0);
});
