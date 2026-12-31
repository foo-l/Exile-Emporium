import { test, expect, listing, recordOpenedPages } from "./fake-host";
import type { FakeHost } from "./fake-host";
import { RARE_BOW } from "./items";

/** `count` listings of different sellers, each page answered as the site does */
function sellers(host: FakeHost, count: number) {
  host.listings = Array.from({ length: count }, (_, i) =>
    listing(`r${i}`, i + 1, "exalted"),
  );
  host.onProxy(/\/api\/trade2\/fetch\//, (route) => {
    const ids = new URL(route.request().url()).pathname
      .split("/")
      .pop()!
      .split(",");
    return route.fulfill({
      json: { result: host.listings.filter(({ id }) => ids.includes(id)) },
    });
  });
}
// without rate limit headers the app waits 5 s between two pages
const SECOND_PAGE = { timeout: 12_000 };
const fetches = (host: FakeHost) =>
  host.proxied.filter(({ url }) => url.includes("/api/trade2/fetch/"));

test("a button loads the next listings, one request per click", async ({
  page,
  host,
}) => {
  sellers(host, 25);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("20 exalted", { exact: true })).toBeAttached(
    SECOND_PAGE,
  );
  await expect(page.getByText("21 exalted", { exact: true })).toHaveCount(0);
  expect(fetches(host)).toHaveLength(2);

  await page.getByRole("button", { name: "Load 5 more" }).click();

  await expect(page.getByText("25 exalted", { exact: true })).toBeAttached(
    SECOND_PAGE,
  );
  await expect(page.getByRole("button", { name: /^Load/ })).toHaveCount(0);
  expect(fetches(host)).toHaveLength(3);
});

test("the listings stay when the next page fails", async ({ page, host }) => {
  sellers(host, 25);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const more = page.getByRole("button", { name: "Load 5 more" });
  await expect(more).toBeVisible(SECOND_PAGE);
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ status: 500, body: "" }),
  );

  await more.click();

  await expect(page.getByRole("alert")).toContainText(
    "status 500",
    SECOND_PAGE,
  );
  await expect(page.getByText("1 exalted", { exact: true })).toBeAttached();
  await expect(more).toBeEnabled();
});

test("the results say how to see a listing's stats", async ({ page, host }) => {
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByText("Hold Shift: item details")).toHaveCount(0);

  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("Hold Shift: item details")).toBeVisible();
});

test("Search again asks the trade site for the listings of now", async ({
  page,
  host,
}) => {
  // these limits allow the second search at once
  const headers = {
    "x-rate-limit-rules": "Ip",
    "x-rate-limit-ip": "100:60:60",
    "x-rate-limit-ip-state": "1:60:0",
  };
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      headers,
      json: { id: "q", result: host.listings.map(({ id }) => id), total: 1 },
    }),
  );
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers, json: { result: host.listings } }),
  );
  host.listings = [listing("old", 7, "exalted")];
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("7 exalted")).toBeVisible();

  // the same listing, now cheaper
  host.listings = [listing("old", 3, "exalted")];
  await page.getByRole("button", { name: "Search again" }).click();

  await expect(page.getByText("3 exalted")).toBeVisible();
  await expect(page.getByText("7 exalted")).toHaveCount(0);
});

test("a search shows its listings, also below many stats", async ({
  page,
  host,
}) => {
  host.copyItem(
    RARE_BOW +
      ["Prefix", "Suffix", "Suffix"]
        .map((affix, i) => `{ ${affix} Modifier "Test" }\n+${20 + i} to `)
        .map((text, i) => text + ["Strength", "Dexterity", "Intelligence"][i])
        .join("\n"),
  );
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("5 exalted")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("1 divine")).toBeInViewport({ ratio: 1 });
  // the links are below the listings, inside the window
  await expect(page.getByRole("button", { name: "wiki" })).toBeInViewport({
    ratio: 1,
  });
});

test("scrolling the Search button under the pointer searches nothing", async ({
  page,
  host,
}) => {
  await page.setViewportSize({ width: 1600, height: 600 });
  host.copyItem(RARE_BOW);
  const search = page.getByRole("button", { name: "Search", exact: true });
  await expect(search).toBeInViewport({ ratio: 1 });

  const { x, y } = (await search.boundingBox())!;
  await page.mouse.move(x + 20, y - 60);
  await page.mouse.move(x + 20, y - 30);
  await page.mouse.wheel(0, 2000);
  await expect
    .poll(() => search.evaluate((el) => el.matches(":hover")))
    .toBe(true);
  expect(host.proxied.filter(({ method }) => method === "POST")).toEqual([]);

  // the pointer itself starts it
  await page.mouse.move(x + 20, y - 80);
  await page.mouse.move(x + 20, y - 30);
  await expect(page.getByText("5 exalted")).toBeInViewport({ ratio: 1 });
});

/** A search of 100,000 matches without the cheapest listings; under a price ceiling the site gives `sorted`. */
async function answerInPart(host: FakeHost, sorted: string[]) {
  const ROOMY = {
    "x-rate-limit-rules": "Ip",
    "x-rate-limit-ip": "100:60:60",
    "x-rate-limit-ip-state": "1:60:0",
  };
  const ceilings: unknown[] = [];
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const { query } = route.request().postDataJSON();
    const ceiling = query.filters?.trade_filters?.filters?.price?.max;
    ceilings.push(ceiling);
    return route.fulfill({
      headers: ROOMY,
      json:
        ceiling == null
          ? { id: "all", result: ["r1", "r2"], total: 100_000, inexact: true }
          : { id: "under", result: sorted, total: sorted.length },
    });
  });
  host.onProxy(/\/api\/trade2\/fetch\//, (route) => {
    const ids = new URL(route.request().url()).pathname
      .split("/")
      .pop()!
      .split(",");
    return route.fulfill({
      headers: ROOMY,
      json: {
        result: ids.map(
          (id) =>
            host.listings.find((l) => l.id === id) ?? listing(id, 1, "exalted"),
        ),
      },
    });
  });
  return ceilings;
}

test("a result the site sorted only in part shows the cheapest listings, found by a second search", async ({
  page,
  host,
}) => {
  const cheap = Array.from({ length: 20 }, (_, i) => `cheap${i}`);
  const ceilings = await answerInPart(host, cheap);
  const opened = await recordOpenedPages(page);

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  // the rows shown are all from the search the site sorted whole
  const prices = page.locator("tbody tr td:first-child");
  await expect(prices.filter({ hasText: "1 exalted" })).toHaveCount(20);
  await expect(prices.filter({ hasText: "5 exalted" })).toHaveCount(0);
  // the first listing was at 5 exalted, so the second search asked for at most that
  expect(ceilings).toEqual([undefined, 5]);

  // the count is the one of the player's search, and the mark says what was done
  const count = page.getByText("100000+");
  await expect(count).toHaveAttribute(
    "title",
    /The cheapest listings were found with a second search/,
  );
  await expect(count).not.toHaveClass(/text-orange-600/);

  // the trade site opens on the search whose listings are shown
  await page.getByRole("button", { name: "Trade" }).first().click();
  expect((await opened()).at(-1)).toMatch(/\/under$/);
});

test("a few listings under the ceiling come first, and the result stays marked as inexact", async ({
  page,
  host,
}) => {
  await answerInPart(host, ["cheap", "r1"]);

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  // the cheapest first, then what the site gave, each once
  const prices = page.locator("tbody tr td:first-child");
  await expect(prices.nth(0)).toContainText("1 exalted");
  await expect(prices.nth(1)).toContainText("5 exalted");
  await expect(prices.nth(2)).toContainText("1 divine");
  await expect(prices.filter({ hasText: "5 exalted" })).toHaveCount(1);

  // the rows after the two sorted ones can still miss cheaper listings
  const count = page.getByText("100000+");
  await expect(count).toHaveAttribute(
    "title",
    /lower-priced items may be missing/,
  );
  await expect(count).toHaveClass(/text-orange-600/);
});
