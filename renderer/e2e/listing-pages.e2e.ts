import { test, expect, listing } from "./fake-host";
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
