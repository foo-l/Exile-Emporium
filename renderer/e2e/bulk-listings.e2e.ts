import { test, expect, type FakeHost, turnBulkListingsOn } from "./fake-host";
import { ALCHEMY_STACK } from "./items";

const REASON = "The trade site shows bulk listings only after a login.";
const HOW = /^To see them here: in Settings > Price check turn on/;

const exchangeRequests = (host: FakeHost) =>
  host.proxied.filter(({ url }) => url.includes("/api/trade2/exchange/"));

test("by default a currency stack says why there are no listings, and sends no search", async ({
  page,
  host,
}) => {
  host.copyItem(ALCHEMY_STACK);

  await expect(page.getByText("Last 7 days")).toBeVisible();
  await expect(page.getByText(REASON)).toBeVisible();
  await expect(page.getByText(HOW)).toBeVisible();
  await expect(
    page.locator("#price-window").getByRole("button", { name: "Trade" }),
  ).toBeVisible();
  expect(exchangeRequests(host)).toEqual([]);

  // after the ten notices one line with the reason is left
  for (let i = 1; i <= 10; i++) {
    const name = i % 2 ? "Regal Orb" : "Orb of Alchemy";
    host.copyItem(ALCHEMY_STACK.replace("Orb of Alchemy", name));
    await expect(
      page.locator("#price-window").getByText(name).first(),
    ).toBeVisible();
  }
  await expect(page.getByText(REASON)).toBeVisible();
  await expect(page.getByText(HOW)).toBeHidden();
  expect(exchangeRequests(host)).toEqual([]);
});

test("with the bulk listings on, a refused search says that a login is needed", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  host.onProxy(/\/api\/trade2\/exchange\//, (route) =>
    route.fulfill({
      status: 401,
      json: { error: { code: 8, message: "Unauthorized" } },
    }),
  );
  host.copyItem(ALCHEMY_STACK);

  await expect(
    page.getByText(
      "The trade site asks for a login for this search (status 401).",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(/^Turn on "Enable builtin browser" in Settings/),
  ).toBeVisible();
  await expect(page.getByText("Unauthorized")).toBeHidden();
  await expect(page.getByRole("button", { name: "Retry" })).toBeEnabled();
});
