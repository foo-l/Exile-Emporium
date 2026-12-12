import { test, expect, type FakeHost, type Page } from "./fake-host";
import { OCR_WINDOW_TEXT, RARE_BOW } from "./items";

const SETTING = "Keep the item text of the last 5 price checks";
const LABEL = "Recent price checks";
const EMPTY = "Items you price check appear here.";

/** The config of the last save the page sent to the host. */
function saved(host: FakeHost): Record<string, unknown> | undefined {
  const event = host.received.findLast(
    (e) => e.name === "CLIENT->MAIN::save-config",
  );
  if (event?.name !== "CLIENT->MAIN::save-config") return undefined;
  return JSON.parse(event.payload.contents);
}

async function openPriceCheckSettings(page: Page) {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
}

async function turnOn(page: Page) {
  await openPriceCheckSettings(page);
  await page.getByRole("checkbox", { name: SETTING }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
}

/** Closing the price check saves the config, as in the game. */
async function closePriceCheck(page: Page) {
  await page
    .locator("#price-window")
    .getByRole("button", { name: "Close" })
    .click();
  await expect(page.locator("#price-window")).toBeHidden();
}

test("off by default: a check keeps nothing", async ({ page, host }) => {
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await closePriceCheck(page);

  await expect(page.getByText(LABEL)).toBeHidden();
  await expect
    .poll(() => saved(host))
    .toMatchObject({ priceCheckHistory: null });
});

test("a checked item is listed and checks again on click", async ({
  page,
  host,
}) => {
  await turnOn(page);
  await expect(page.getByText(EMPTY)).toBeVisible();

  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await closePriceCheck(page);

  await expect(page.getByRole("button", { name: "Rider Bow" })).toBeVisible();
  await expect
    .poll(() => saved(host))
    .toMatchObject({
      priceCheckHistory: [
        { text: RARE_BOW, name: "Rider Bow", rarity: "Rare" },
      ],
    });

  host.config = JSON.stringify(saved(host));
  await host.restart(page);
  const searches = () =>
    host.proxied.filter((r) => r.url.includes("trade2/search"));
  expect(searches()).toEqual([]);

  await page.getByRole("button", { name: "Rider Bow" }).click();
  await expect(page.getByText("Category: Bow")).toBeVisible();
  expect(searches()).toEqual([]);
  // moving the pointer to the Search area starts the search (the button is gone at once)
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(searches()).toHaveLength(1);
});

test("Clear empties the list", async ({ page, host }) => {
  await turnOn(page);
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await closePriceCheck(page);
  await expect(page.getByRole("button", { name: "Rider Bow" })).toBeVisible();

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByText(EMPTY)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Clear", exact: true }),
  ).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect.poll(() => saved(host)).toMatchObject({ priceCheckHistory: [] });
});

test("unchecking the setting and saving deletes the list, Cancel keeps it", async ({
  page,
  host,
}) => {
  await turnOn(page);
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await closePriceCheck(page);
  await expect(page.getByRole("button", { name: "Rider Bow" })).toBeVisible();

  await openPriceCheckSettings(page);
  await page.getByRole("checkbox", { name: SETTING }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Rider Bow" })).toBeVisible();

  await openPriceCheckSettings(page);
  await page.getByRole("checkbox", { name: SETTING }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(LABEL)).toBeHidden();
  await expect
    .poll(() => saved(host))
    .toMatchObject({ priceCheckHistory: null });
});

test("a screen read is not kept", async ({ page, host }) => {
  await turnOn(page);
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await expect(
    page.getByText("Read from the screen with experimental OCR"),
  ).toBeVisible();
  await closePriceCheck(page);

  await expect(page.getByText(EMPTY)).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect.poll(() => saved(host)).toMatchObject({ priceCheckHistory: [] });
});

test("a long item name is cut and does not widen the menu", async ({
  page,
  host,
}) => {
  const menu = page.getByPlaceholder(/^Paste the item text here/).locator("..");
  await turnOn(page);
  const width = (await menu.boundingBox())!.width;

  const name = "Very Long Unique Name ".repeat(12).trim();
  host.config = JSON.stringify({
    ...saved(host),
    priceCheckHistory: [{ text: RARE_BOW, name, rarity: "Unique", time: 1 }],
  });
  await host.restart(page);
  await expect(page.getByRole("button", { name })).toBeVisible();
  expect((await menu.boundingBox())!.width).toBe(width);
  await expect(page.getByRole("button", { name: "Clear" })).toBeInViewport();
});
