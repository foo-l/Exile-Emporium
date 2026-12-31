import {
  test,
  expect,
  type FakeHost,
  type Page,
  recordOpenedPages,
  turnBulkListingsOn,
} from "./fake-host";
import { ALCHEMY_STACK } from "./items";

const REASON = "The trade site shows bulk listings only after a login.";
const HOW = /^To see them here: in Settings > Price check turn on/;

const exchangeRequests = (host: FakeHost) =>
  host.proxied.filter(({ url }) => url.includes("/api/trade2/exchange/"));

const priceWindow = (page: Page) => page.locator("#price-window");

async function closePriceCheck(page: Page) {
  await priceWindow(page).getByRole("button", { name: "Close" }).click();
  await expect(priceWindow(page)).toBeHidden();
}

/** The notices left in the config the page last sent to be saved. */
function savedNotices(host: FakeHost): number | undefined {
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") return undefined;
  return JSON.parse(saved.payload.contents).widgets.find(
    (widget: { wmType: string }) => widget.wmType === "price-check",
  ).bulkApiHintShow;
}

test("by default the trade link of a stack asks for every currency but the item itself", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  for (const [name, want, have] of [
    ["Orb of Alchemy", "alch", ["divine", "exalted", "chaos"]],
    ["Exalted Orb", "exalted", ["divine", "chaos"]],
  ] as const) {
    host.copyItem(ALCHEMY_STACK.replace("Orb of Alchemy", name));
    await expect(priceWindow(page).getByText(name).first()).toBeVisible();
    await priceWindow(page).getByRole("button", { name: "Trade" }).click();
    const query = new URL((await opened()).at(-1)!).searchParams.get("q")!;
    expect(JSON.parse(query).exchange).toMatchObject({ want: [want], have });
  }
});

test("by default one item uses one notice, and no way of checking it again sends a search", async ({
  page,
  host,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  await page
    .getByRole("checkbox", {
      name: "Keep the item text of the last 5 price checks",
    })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.copyItem(ALCHEMY_STACK);
  await expect(page.getByText(HOW)).toBeVisible();
  await page.getByRole("button", { name: "Stock:" }).click();
  await expect(page.getByText(REASON)).toBeHidden();
  // forced: the pointer coming from the filters searches too, and the button goes
  await page
    .getByRole("button", { name: "Search", exact: true })
    .click({ force: true });
  await expect(page.getByText(HOW)).toBeVisible();
  await closePriceCheck(page);
  await expect.poll(() => savedNotices(host)).toBe(9);

  await page.getByRole("button", { name: "Orb of Alchemy" }).click();
  await expect(page.getByText(REASON)).toBeVisible();
  expect(exchangeRequests(host)).toEqual([]);
});

test("the bulk option can be turned off while the built-in browser is off", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Enable builtin browser" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("checkbox", {
      name: "Use bulk exchange API (requires login)",
    }),
  ).toBeChecked();
});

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
