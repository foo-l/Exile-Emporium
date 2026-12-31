import { readFileSync } from "node:fs";
import {
  test,
  expect,
  type FakeHost,
  type Page,
  turnBulkListingsOn,
} from "./fake-host";
import { ALCHEMY_STACK, GERMAN_ITEM, RARE_BOW } from "./items";

// the button in the results header that names the listing type
const filterButton = (page: Page) => page.locator("button:has(.fa-history)");

// a high limit: these tests change filters, and every change searches again
const MANY_SEARCHES = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

/** Answers searches with the fake listings, after `before` is done. */
function answerSearches(
  host: FakeHost,
  before: Promise<void> = Promise.resolve(),
) {
  const headers = MANY_SEARCHES;
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers, json: { result: host.listings } }),
  );
  host.onProxy(/\/api\/trade2\/search\//, async (route) => {
    await before;
    await route.fulfill({
      headers,
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: host.listings.length,
      },
    });
  });
}

async function openPopover(page: Page) {
  await filterButton(page).hover();
  await expect(page.getByRole("radio").first()).toBeVisible();
}

test("the default search names the listing type and no currency", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const button = filterButton(page);
  await expect(button).toHaveText("Instant");
  await expect(button).toHaveAttribute("title", "Instant");
});

test("a chosen currency, league and listed time show in the button and its title", async ({
  page,
  host,
}) => {
  answerSearches(host);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();

  await openPopover(page);
  await page.getByRole("radio", { name: "Chaos Orb" }).click();
  // the currency is a lit icon beside the button
  await expect(filterButton(page)).toHaveText("Instant");
  await expect(filterButton(page)).toHaveAttribute(
    "title",
    "Instant, Chaos Orb",
  );

  await openPopover(page);
  await page.getByRole("radio", { name: "1 Day Ago" }).click();
  await expect(filterButton(page)).toHaveAttribute(
    "title",
    "Instant, Chaos Orb, 1 Day Ago",
  );
  await openPopover(page);
  await page.getByRole("radio", { name: "Hardcore" }).click();
  await expect(filterButton(page)).toHaveText("Instant, Hardcore");
  await expect(filterButton(page)).toHaveAttribute(
    "title",
    "Instant, Chaos Orb, 1 Day Ago, Hardcore",
  );
});

test("the button is in the header while the list loads, cannot be used then, and does not move", async ({
  page,
  host,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  answerSearches(host, gate);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const button = filterButton(page);
  await expect(page.locator(".fa-dna")).toBeVisible();
  await expect(button).toHaveText("Instant");
  await expect(button).toBeDisabled();
  // the popover cannot open: a filter change now would start another search
  type TippyRef = { _tippy: { state: { isEnabled: boolean } } };
  const popoverEnabled = () =>
    button.evaluate(
      (el) => (el.parentElement as unknown as TippyRef)._tippy.state.isEnabled,
    );
  expect(await popoverEnabled()).toBe(false);
  const loading = (await button.boundingBox())!;

  release();
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(button).toBeEnabled();
  expect(await popoverEnabled()).toBe(true);
  const loaded = (await button.boundingBox())!;
  expect(loaded.y).toBe(loading.y);
  expect(loaded.height).toBe(loading.height);
});

test("the bulk header has the button while it loads, with the bulk listing types", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  host.onProxy(/\/api\/trade2\/exchange\//, async (route) => {
    await gate;
    const have: string[] = route.request().postDataJSON().query.have;
    await route.fulfill({
      json: {
        id: "bulk1",
        total: have.length,
        result: Object.fromEntries(
          have.map((currency) => [
            currency,
            {
              id: currency,
              listing: {
                indexed: new Date().toISOString(),
                offers: [
                  {
                    exchange: { currency, amount: 7 },
                    item: { amount: 2, stock: 40 },
                  },
                ],
                account: {
                  name: `seller_${currency}`,
                  online: { league: "Standard" },
                  lastCharacterName: `char_${currency}`,
                  current: true,
                },
              },
            },
          ]),
        ),
      },
    });
  });
  host.copyItem(ALCHEMY_STACK);

  const button = filterButton(page);
  await expect(button).toHaveText("Online");
  await expect(button).toBeDisabled();
  release();
  await expect(button).toBeEnabled();
});

const WIDTH_CASES = [
  { lang: "de", item: GERMAN_ITEM },
  {
    lang: "ru",
    item: `Класс предмета: Луки
Редкость: Редкий
Oblivion Strike
Лук наездника
--------
Уровень предмета: 80
`,
  },
  {
    lang: "th",
    item: `ชนิดไอเทม: Bows
ความหายาก: แรร์
Oblivion Strike
Rider Bow
--------
เลเวลไอเทม: 80
`,
  },
];

for (const { lang, item } of WIDTH_CASES) {
  test(`${lang}: with a currency and a league named, the header stays on one line and keeps the Trade buttons`, async ({
    page,
    host,
  }) => {
    const words = JSON.parse(
      readFileSync(`public/data/${lang}/app_i18n.json`, "utf8"),
    ).online_filter;
    answerSearches(host);
    host.copyItem(item);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page
      .locator(`select:has(option[value="${lang}"])`)
      .selectOption(lang);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const search = page.getByRole("button", {
      name: /^(Search|Suchen|Поиск|ค้นหา)$/,
    });
    // the item data of the new language loads after Save: an item copied before that is unknown
    await expect(async () => {
      host.copyItem(item);
      await expect(search).toBeVisible({ timeout: 1000 });
    }).toPass();
    await search.click();
    await expect(page.getByText("5 exalted")).toBeVisible();

    await openPopover(page);
    await page.getByRole("radio", { name: "Hardcore" }).click();
    await expect(filterButton(page)).toContainText("Hardcore");
    await openPopover(page);
    await page
      .getByRole("radio", { name: words.currency_only_exalted })
      .click();

    const button = filterButton(page);
    await expect(
      page.getByRole("button", {
        name: words.currency_only_exalted,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    const title = await button.getAttribute("title");
    expect(title).toContain("Hardcore");
    expect(title).toContain(words.currency_only_exalted);

    const header = button.locator(
      "xpath=ancestor::div[contains(@class,'mb-2')][1]",
    );
    const box = (await header.boundingBox())!;
    const own = (await button.boundingBox())!;
    // the Trade button is the last one of the row
    const trade = (await header.locator("button").last().boundingBox())!;
    const windowBox = (await page.locator("#price-window").boundingBox())!;
    // one line: the row is no taller than a line of text with its margin
    expect(box.height).toBeLessThan(34);
    // the filter button ends before the Trade button begins, on the same line
    expect(own.x + own.width).toBeLessThanOrEqual(trade.x);
    expect(Math.abs(own.y - trade.y)).toBeLessThan(6);
    // there is room for its icon and the start of its text
    expect(own.width).toBeGreaterThan(50);
    // the Trade button is inside the window
    expect(trade.x + trade.width).toBeLessThanOrEqual(
      windowBox.x + windowBox.width,
    );
  });
}
