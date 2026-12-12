import type { Route } from "@playwright/test";
import { test, expect } from "./fake-host";
import { ALCHEMY_STACK, GERMAN_ITEM, RARE_BOW } from "./items";

test("right-click on Trade copies the link and shows Copied for a moment", async ({
  page,
  host,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const trade = page.getByRole("button", { name: /^Trade/ });

  // the page clock: "Copied" lasts one second of it
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await trade.click({ button: "right" });

  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain("pathofexile.com/trade2/search");
  await page.clock.runFor(1000);
  await expect(page.getByRole("button", { name: "Copied" })).toBeHidden();
  await expect(trade).toBeVisible();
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

test("the listing times follow the app language", async ({ page, host }) => {
  host.copyItem(GERMAN_ITEM);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('select:has(option[value="de"])').selectOption("de");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  host.copyItem(GERMAN_ITEM);
  await page.getByRole("button", { name: /^(Search|Suchen)$/ }).click();

  // the fake listings are an hour old
  await expect(page.getByText(/^vor 1 Std\./).first()).toBeVisible();
  await expect(page.getByText(/\bago$/)).toHaveCount(0);
});

test("the bulk header titles the status marks, and the rate button names its price", async ({
  page,
  host,
}) => {
  host.copyItem(ALCHEMY_STACK);

  await expect(
    page.getByTitle("Online, Away, Offline", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTitle(/^Price of 1 Divine Orb/)).toBeVisible();
});

/** One listing per entry: [currency, amount of it asked for 1 item]. */
function fakeBulkListings(
  host: { onProxy: (p: RegExp, h: (r: Route) => unknown) => void },
  prices: Record<string, number[]>,
  hold?: Promise<void>,
) {
  host.onProxy(/\/api\/trade2\/exchange\//, async (route) => {
    await hold;
    const result: Record<string, unknown> = {};
    for (const [currency, amounts] of Object.entries(prices)) {
      amounts.forEach((amount, i) => {
        const id = `${currency}${i}`;
        result[id] = {
          id,
          listing: {
            indexed: new Date(Date.now() - 3_600_000).toISOString(),
            offers: [
              {
                exchange: { currency, amount },
                item: { amount: 1, stock: 40 },
              },
            ],
            account: {
              name: `seller_${id}`,
              online: { league: "Standard" },
              lastCharacterName: `char_${id}`,
            },
          },
        };
      });
    }
    await route.fulfill({
      json: { id: "bulk2", total: Object.keys(result).length, result },
    });
  });
}

test("the bulk view gives the median price of one unit, follows the currency button and says what it uses", async ({
  page,
  host,
}) => {
  fakeBulkListings(host, {
    exalted: [10, 20, 40],
    chaos: [1, 9, 2, 4],
    divine: [0.5],
  });
  host.copyItem(ALCHEMY_STACK);

  const line = page.getByTitle(/^Median of the/);
  await expect(line).toHaveText("1 × Orb of Alchemy = 20");
  await expect(line).toHaveAttribute(
    "title",
    "Median of the listings shown (3). The cheapest listings can be price fixing.",
  );
  await expect(line.locator("img")).toHaveAttribute("src", "/images/exa.png");

  await page.locator('button:has(img[src="/images/chaos.png"])').click();
  await expect(line).toHaveText("1 × Orb of Alchemy = 3");
  await expect(line).toHaveAttribute(
    "title",
    /^Median of the listings shown \(4\)/,
  );
  await expect(line.locator("img")).toHaveAttribute("src", "/images/chaos.png");

  await page.locator('button:has(img[src="/images/divine.png"])').click();
  await expect(line).toHaveText("1 × Orb of Alchemy = 0.5");
  await expect(line).toHaveAttribute(
    "title",
    /^Median of the listings shown \(1\)/,
  );
});

test("the single-unit line keeps the table where it is while the listings load", async ({
  page,
  host,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  fakeBulkListings(
    host,
    { exalted: [10, 20, 40], chaos: [1], divine: [1] },
    held,
  );
  host.copyItem(ALCHEMY_STACK);

  const table = page.locator("table.table-stripped");
  await expect(table).toBeVisible();
  await expect(page.getByTitle(/^Median of the/)).toHaveCount(0);
  const before = await table.boundingBox();

  release();
  await expect(page.getByTitle(/^Median of the/)).toBeVisible();
  const after = await table.boundingBox();
  expect(after!.y).toBe(before!.y);
});

test("a long item name does not wrap the single-unit line", async ({
  page,
  host,
}) => {
  host.copyItem(GERMAN_ITEM);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('select:has(option[value="ru"])').selectOption("ru");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  fakeBulkListings(host, { exalted: [1 / 3], chaos: [1], divine: [1] }, held);
  host.copyItem(`Класс предмета: Stackable Currency
Редкость: Валюта
Древнее концентрированное жидкое отчуждение
--------
`);

  const table = page.locator("table.table-stripped");
  await expect(table).toBeVisible();
  const before = await table.boundingBox();

  release();
  const line = page.getByTitle(/^Медиана/);
  await expect(line).toHaveText(
    "1 × Древнее концентрированное жидкое отчуждение = 0.3333",
  );
  expect((await table.boundingBox())!.y).toBe(before!.y);
});
