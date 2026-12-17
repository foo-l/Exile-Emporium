import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

const MANY_SEARCHES = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

type Query = { query: { filters?: { trade_filters?: { filters: object } } } };

/** Answers every search with `found` listings and records the price filter of each. */
function recordSearches(host: FakeHost, found = true) {
  const prices: unknown[] = [];
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers: MANY_SEARCHES, json: { result: host.listings } }),
  );
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const body = route.request().postDataJSON() as Query;
    prices.push(
      (body.query.filters?.trade_filters?.filters as { price?: unknown })
        ?.price,
    );
    return route.fulfill({
      headers: MANY_SEARCHES,
      json: {
        id: "query1",
        result: found ? host.listings.map(({ id }) => id) : [],
        total: found ? host.listings.length : 0,
      },
    });
  });
  return prices;
}

const filterButton = (page: Page) => page.locator("button:has(.fa-history)");

const field = (page: Page) =>
  page.getByRole("textbox", { name: /Max\. price/ });

/** Opens the popover once the button can be used (not while a search runs). */
async function openField(page: Page) {
  await expect(filterButton(page)).toBeEnabled();
  // a popover opens on entering the button, so leave it first
  await page.mouse.move(0, 0);
  await filterButton(page).hover();
  await expect(field(page)).toBeVisible();
}

async function search(page: Page, host: FakeHost, found = true) {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    found ? page.getByText("5 exalted") : page.getByText("No listings match."),
  ).toBeVisible();
  await openField(page);
}

test("typing a price sends one search, when Enter is pressed", async ({
  page,
  host,
}) => {
  const prices = recordSearches(host);
  await search(page, host);
  expect(prices).toEqual([undefined]);

  await field(page).click();
  await page.keyboard.type("150", { delay: 80 });
  await page.waitForTimeout(500);
  expect(prices).toHaveLength(1);

  await page.keyboard.press("Enter");
  await expect.poll(() => prices).toEqual([undefined, { max: 150 }]);
  await expect(filterButton(page)).toContainText("≤ 150 ex");
  await page.waitForTimeout(500);
  expect(prices).toHaveLength(2);
});

test("leaving the field commits, the currency names the unit, and an empty field removes the limit", async ({
  page,
  host,
}) => {
  const prices = recordSearches(host);
  await search(page, host);

  await page.getByRole("radio", { name: "Divine Orb" }).click();
  await expect.poll(() => prices).toEqual([undefined, { option: "divine" }]);
  await openField(page);
  await field(page).fill("20");
  await field(page).press("Tab");
  await expect.poll(() => prices.at(-1)).toEqual({ option: "divine", max: 20 });
  await expect(filterButton(page)).toContainText("≤ 20 div");

  await openField(page);
  await field(page).fill("");
  await field(page).press("Tab");
  // the search without a limit was made before, so the cache answers it
  await expect(filterButton(page)).not.toContainText("≤");
  await openField(page);
  await expect(field(page)).toHaveValue("");
});

test("Escape puts the committed value back", async ({ page, host }) => {
  const prices = recordSearches(host);
  await search(page, host);

  await field(page).fill("30");
  await field(page).press("Enter");
  await expect.poll(() => prices.at(-1)).toEqual({ max: 30 });
  await openField(page);
  await field(page).fill("99");
  await field(page).press("Escape");
  await expect(field(page)).toHaveValue("30");
});

test("an invalid text sends no limit, and a search without matches names the price", async ({
  page,
  host,
}) => {
  const prices = recordSearches(host, false);
  await search(page, host, false);

  await field(page).fill("abc");
  await field(page).press("Enter");
  await page.waitForTimeout(500);
  expect(prices).toEqual([undefined]);
  await expect(field(page)).toHaveValue("");

  await field(page).fill("20");
  await field(page).press("Enter");
  await expect(page.getByText("No listings up to 20 ex.")).toBeVisible();
});
