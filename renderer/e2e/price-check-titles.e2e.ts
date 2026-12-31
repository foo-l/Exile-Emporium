import type { Page, Route } from "@playwright/test";
import {
  test,
  expect,
  listing,
  PRICE_OVERVIEW,
  turnBulkListingsOn,
} from "./fake-host";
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
  const search = page.getByRole("button", { name: /^(Search|Suchen)$/ });
  // the item data of the new language loads after Save: an item copied before that is unknown
  await expect(async () => {
    host.copyItem(GERMAN_ITEM);
    await expect(search).toBeVisible({ timeout: 1000 });
  }).toPass();
  await search.click();

  // the fake listings are an hour old
  await expect(page.getByText(/^vor 1 Std\./).first()).toBeVisible();
  await expect(page.getByText(/\bago$/)).toHaveCount(0);
});

test("the bulk header titles the status marks, and the rate button names its price", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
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
  await turnBulkListingsOn(page, host);
  fakeBulkListings(host, {
    exalted: [10, 20, 40],
    chaos: [1, 9, 2, 4],
    divine: [0.5],
  });
  host.copyItem(ALCHEMY_STACK);

  const line = page.getByTitle(/^Median of the/);
  await expect(line).toHaveText(
    "1 × Orb of Alchemy = 20≈ 0.0667 div, 2.67 chaos",
  );
  await expect(line).toHaveAttribute(
    "title",
    "Median of the listings shown (3). The cheapest listings can be price fixing.",
  );
  await expect(line.locator("img")).toHaveAttribute("src", "/images/exa.png");

  await page.locator('button:has(img[src="/images/chaos.png"])').click();
  await expect(line).toHaveText("1 × Orb of Alchemy = 3≈ 0.075 div, 22.5 ex");
  await expect(line).toHaveAttribute(
    "title",
    /^Median of the listings shown \(4\)/,
  );
  await expect(line.locator("img")).toHaveAttribute("src", "/images/chaos.png");

  await page.locator('button:has(img[src="/images/divine.png"])').click();
  await expect(line).toHaveText("1 × Orb of Alchemy = 0.5≈ 150 ex, 20 chaos");
  await expect(line).toHaveAttribute(
    "title",
    /^Median of the listings shown \(1\)/,
  );
});

test("the single-unit line keeps the table where it is while the listings load", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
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
  await turnBulkListingsOn(page, host);
  host.copyItem(GERMAN_ITEM);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('select:has(option[value="ru"])').selectOption("ru");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  fakeBulkListings(host, { exalted: [1 / 3], chaos: [1], divine: [1] }, held);
  const table = page.locator("table.table-stripped");
  // the item data of the new language loads after Save: an item copied before that is unknown
  await expect(async () => {
    host.copyItem(`Класс предмета: Stackable Currency
Редкость: Валюта
Древнее концентрированное жидкое отчуждение
--------
`);
    await expect(table).toBeVisible({ timeout: 1000 });
  }).toPass();
  const before = await table.boundingBox();

  release();
  const line = page.getByTitle(/^Медиана/);
  await expect(line).toContainText(
    "1 × Древнее концентрированное жидкое отчуждение = 0.3333",
  );
  expect((await table.boundingBox())!.y).toBe(before!.y);
});

const ASKING = /^The middle price of the first/;
const row = (page: Page, name: RegExp) => page.getByRole("row", { name });

test("the item listings show the typical asking price and dim the bait", async ({
  page,
  host,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  host.listings = [1, 2, 11, 12, 14, 15].map((amount) =>
    listing(`a${amount}`, amount, "exalted"),
  );
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const line = page.getByTitle(ASKING);
  await expect(line).toHaveText("Typical asking price: 12 exalted");
  await expect(line).toHaveAttribute(
    "title",
    "The middle price of the first 6 sellers, each counted once at their lowest price. Offline sellers and your own listings are left out.",
  );
  await expect(line.locator("img")).toHaveAttribute("src", "/images/exa.png");

  // the same line: the range, the sellers and the note to copy
  await expect(page.getByText("1–15 · sellers: 6")).toBeVisible();
  await expect(page.getByText("few listings")).toHaveCount(0);
  await page
    .getByRole("button", { name: 'Copy the price note "~b/o 12 exalted"' })
    .click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "~b/o 12 exalted",
  );

  const mark = "Under half the typical asking price: likely price fixing";
  await expect(row(page, /^1 exalted/).getByTitle(mark)).toHaveText("low");
  await expect(row(page, /^2 exalted/).getByTitle(mark)).toHaveText("low");
  await expect(row(page, /^1 exalted/)).toHaveClass(/text-gray-500/);
  await expect(row(page, /^11 exalted/)).toBeVisible();
  await expect(row(page, /^11 exalted/)).not.toHaveClass(/text-gray-500/);
  await expect(page.getByTitle(mark)).toHaveCount(2);
});

test("with fewer than three sellers the line is empty", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(row(page, /^5 exalted/)).toBeVisible();
  await expect(page.getByTitle(ASKING)).toHaveCount(0);
});

test("the typical price line keeps the table where it is while the listings load", async ({
  page,
  host,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  host.listings = [1, 2, 11, 12, 14, 15].map((amount) =>
    listing(`t${amount}`, amount, "exalted"),
  );
  host.onProxy(/\/api\/trade2\/fetch\//, async (route) => {
    await held;
    await route.fulfill({ json: { result: host.listings } });
  });
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const table = page.locator("table.table-stripped");
  await expect(table).toBeVisible();
  await expect(page.getByTitle(ASKING)).toHaveCount(0);
  const before = await table.boundingBox();

  release();
  await expect(page.getByTitle(ASKING)).toBeVisible();
  const after = await table.boundingBox();
  expect(after!.y).toBe(before!.y);
});

test("a mixed list fills in when the prices arrive", async ({ page, host }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  host.onProxy(/overviewData/, async (route) => {
    await held;
    await route.fulfill({ json: PRICE_OVERVIEW });
  });
  await host.restart(page);
  host.listings = [
    listing("m1", 1, "exalted"),
    listing("m2", 250, "exalted"),
    listing("m3", 1, "divine"),
    listing("m4", 1.5, "divine"),
  ];
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(row(page, /^250 exalted/)).toBeVisible();
  await expect(page.getByTitle(ASKING)).toHaveCount(0);
  await expect(page.getByText("low", { exact: true })).toHaveCount(0);

  release();
  await expect(page.getByTitle(ASKING)).toHaveText(
    "Typical asking price: 1 divine",
  );
  await expect(row(page, /^1 exalted/).getByText("low")).toBeVisible();
  await expect(row(page, /^250 exalted/).getByText("low")).toHaveCount(0);
});
