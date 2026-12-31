import {
  test,
  expect,
  type FakeHost,
  type Page,
  turnBulkListingsOn,
} from "./fake-host";
import { ALCHEMY_STACK, RARE_BOW } from "./items";

const MANY_SEARCHES = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

/** Records the price filter of each item search. */
function recordPrices(host: FakeHost) {
  const prices: unknown[] = [];
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers: MANY_SEARCHES, json: { result: host.listings } }),
  );
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const { query } = route.request().postDataJSON();
    prices.push(query.filters?.trade_filters?.filters?.price);
    return route.fulfill({
      headers: MANY_SEARCHES,
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: host.listings.length,
      },
    });
  });
  return prices;
}

const filterButton = (page: Page) => page.locator("button:has(.fa-history)");
const currency = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function search(page: Page, host: FakeHost) {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
}

test("a currency beside the listing type searches only it, and a second click any", async ({
  page,
  host,
}) => {
  const prices = recordPrices(host);
  await search(page, host);
  const divine = currency(page, "Divine Orb");
  await expect(divine).toHaveAttribute("aria-pressed", "false");

  await divine.click();
  await expect(divine).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => prices.at(-1)).toEqual({ option: "divine" });
  await expect(filterButton(page)).toHaveAttribute(
    "title",
    "Instant, Divine Orb",
  );

  await currency(page, "Chaos Orb").click();
  await expect(divine).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => prices.at(-1)).toEqual({ option: "chaos" });

  await currency(page, "Chaos Orb").click();
  await expect(currency(page, "Chaos Orb")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  // any currency was searched before, so the stored answer is shown
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(prices).toHaveLength(3);
});

test("the currency icons keep their shape inside their buttons", async ({
  page,
  host,
}) => {
  recordPrices(host);
  await search(page, host);
  for (const name of ["Exalted Orbs", "Chaos Orb", "Divine Orb"]) {
    const button = (await currency(page, name).boundingBox())!;
    const icon = (await currency(page, name).locator("img").boundingBox())!;
    expect(icon.width, name).toBeCloseTo(icon.height, 1);
    expect(icon.x, name).toBeGreaterThanOrEqual(button.x);
    expect(icon.y, name).toBeGreaterThanOrEqual(button.y);
    expect(icon.x + icon.width, name).toBeLessThanOrEqual(
      button.x + button.width,
    );
    expect(icon.y + icon.height, name).toBeLessThanOrEqual(
      button.y + button.height,
    );
  }
});

test("the price limit keeps its worth in another currency", async ({
  page,
  host,
}) => {
  const prices = recordPrices(host);
  await search(page, host);
  await currency(page, "Divine Orb").click();
  await expect.poll(() => prices.length).toBe(2);
  await expect(filterButton(page)).toBeEnabled();

  await page.mouse.move(0, 0);
  await filterButton(page).hover();
  const limit = page.getByRole("textbox", { name: /Max\. price/ });
  await limit.fill("20");
  await limit.press("Enter");
  await expect.poll(() => prices.at(-1)).toEqual({ option: "divine", max: 20 });

  await page.mouse.move(0, 0);
  await expect(limit).toBeHidden();
  await currency(page, "Exalted Orbs").click();
  // the prices of the test: 300 exalted to a divine
  await expect
    .poll(() => prices.at(-1))
    .toEqual({ option: "exalted", max: 6000 });
  await expect(filterButton(page)).toHaveText("Instant, ≤ 6000 ex");
  // one search for each change
  expect(prices).toHaveLength(4);
});

test("a listing's price names its worth in the other currencies", async ({
  page,
  host,
}) => {
  await search(page, host);
  await expect(page.getByText("5 exalted")).toHaveAttribute(
    "title",
    "≈ 0.0167 div, 0.667 chaos",
  );
});

test("the picked currency of the bulk listings stays after another search", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  const statuses: string[] = [];
  host.onProxy(/\/api\/trade2\/exchange\//, (route) => {
    const { query } = route.request().postDataJSON();
    statuses.push(query.status.option);
    const offer = (currency: string) => ({
      id: currency,
      listing: {
        indexed: new Date().toISOString(),
        offers: [
          {
            exchange: { currency, amount: 7 },
            item: { amount: 2, stock: 40 },
          },
        ],
        account: { name: `seller_${currency}`, online: { league: "Standard" } },
      },
    });
    const have: string[] = query.have;
    return route.fulfill({
      headers: MANY_SEARCHES,
      json: {
        id: "bulk1",
        total: have.length,
        result: Object.fromEntries(have.map((tag) => [tag, offer(tag)])),
      },
    });
  });
  host.copyItem(ALCHEMY_STACK);
  await expect(page.getByText("7 / 2")).toBeVisible();
  const chaos = page.getByRole("button", { name: "Chaos Orb: 1" });
  await expect(chaos).toHaveAttribute(
    "title",
    /^Chaos Orb: 3\.5 ≈ 0\.0875 div/,
  );
  await chaos.click();
  await expect(page.getByText("≈ 0.0875 div, 26.3 ex")).toBeVisible();

  await page.mouse.move(0, 0);
  await filterButton(page).hover();
  await page.getByRole("radio", { name: "Offline" }).click();
  await expect.poll(() => statuses.at(-1)).toBe("any");
  await expect(page.getByText("7 / 2")).toBeVisible();
  await expect(chaos).toHaveAttribute("aria-pressed", "true");

  // another item starts with the default
  host.copyItem(ALCHEMY_STACK.replace("Orb of Alchemy", "Regal Orb"));
  await expect(page.getByTitle(/^Median of the/)).toContainText("Regal Orb");
  await expect(chaos).toHaveAttribute("aria-pressed", "false");
});
