import {
  test,
  expect,
  listing,
  type FakeHost,
  type Locator,
  type Page,
} from "./fake-host";
import { RARE_BOW } from "./items";

const WIDGET = "Saved searches";
const EMPTY =
  "Nothing saved yet. Star a search in the price check to keep it here.";

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** The config the page last sent to the host to be saved. */
function saved(host: FakeHost) {
  const event = host.received.findLast(
    (e) => e.name === "CLIENT->MAIN::save-config",
  );
  if (event?.name !== "CLIENT->MAIN::save-config") return undefined;
  return JSON.parse(event.payload.contents);
}

const savedSearches = (host: FakeHost) =>
  saved(host)?.widgets.find(
    (w: { wmType: string }) => w.wmType === "saved-searches",
  )?.searches;

const searches = (host: FakeHost) =>
  host.proxied.filter((r) => r.url.includes("/api/trade2/search/"));
const fetches = (host: FakeHost) =>
  host.proxied.filter((r) => r.url.includes("/api/trade2/fetch/"));

const widget = (page: Page) =>
  page.locator('[id^="widget-"]', {
    has: page.getByText(WIDGET, { exact: true }),
  });
const row = (page: Page, name: string): Locator =>
  widget(page).getByLabel(name, { exact: true });

/** A saved search as the app stores it, with a price from an earlier check. */
const entry = (name: string, time: number, lastPrice?: number) => ({
  time,
  league: "Standard",
  request: { query: { name }, sort: { price: "asc" } },
  name,
  rarity: "Unique",
  stats: ["+80 to maximum Life"],
  checks:
    lastPrice === undefined
      ? []
      : [
          {
            time: Date.now() - 60_000,
            total: 4,
            inexact: false,
            price: { amount: lastPrice, currency: "divine" },
            typical: true,
          },
        ],
});

/** Starts the app again from its saved config with these searches and the widget shown. */
async function restartWith(page: Page, host: FakeHost, list: unknown[]) {
  await loseFocus(page);
  await expect.poll(() => saved(host)).toBeTruthy();
  const config = saved(host);
  const own = config.widgets.find(
    (w: { wmType: string }) => w.wmType === "saved-searches",
  );
  own.searches = list;
  own.wmWants = "show";
  host.config = JSON.stringify(config);
  await host.restart(page);
}

test("a search is starred in the price check, listed in the widget and unstarred again", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  const star = page.getByRole("button", { name: "Save search" });
  await expect(star).toHaveAttribute("aria-pressed", "false");

  await star.click();
  const unstar = page.getByRole("button", { name: "Saved: click to remove" });
  await expect(unstar).toHaveAttribute("aria-pressed", "true");
  // saving sends nothing to the trade site
  expect(searches(host)).toEqual([]);

  await page
    .locator("#price-window")
    .getByRole("button", { name: "Close" })
    .click();
  await page.getByRole("button", { name: /^Saved searches/ }).click();
  await expect(row(page, "Rider Bow")).toBeVisible();
  await expect(
    row(page, "Rider Bow").getByText("Not checked yet"),
  ).toBeVisible();
  await expect
    .poll(() => savedSearches(host))
    .toMatchObject([{ name: "Rider Bow", league: "Standard", checks: [] }]);
  expect(JSON.stringify(savedSearches(host))).not.toContain("seller_");

  // the same item again: its search is the saved one, and a click removes it
  host.copyItem(RARE_BOW);
  await expect(unstar).toBeVisible();
  await unstar.click();
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await page
    .locator("#price-window")
    .getByRole("button", { name: "Close" })
    .click();
  await expect(widget(page).getByText(EMPTY)).toBeVisible();
});

test("the star beside the results keeps the price on screen as the first check", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted").first()).toBeVisible();
  await page.getByRole("button", { name: "Save search" }).click();
  await expect(
    page.getByRole("button", { name: "Saved: click to remove" }),
  ).toBeVisible();

  // the config is not saved while the price check is open
  await page
    .locator("#price-window")
    .getByRole("button", { name: "Close" })
    .click();
  await loseFocus(page);
  // two sellers are too few for a typical price: the cheapest is kept
  await expect
    .poll(() => savedSearches(host)?.[0].checks)
    .toMatchObject([
      { total: 2, typical: false, price: { amount: 5, currency: "exalted" } },
    ]);
});

test("checking a price sends one search and one fetch, shows the change and survives a restart", async ({
  page,
  host,
}) => {
  await restartWith(page, host, [entry("Adonia's Ego", 1, 12)]);
  host.listings = [
    listing("a", 8, "divine"),
    listing("b", 9, "divine"),
    listing("c", 10, "divine"),
  ];
  const bow = row(page, "Adonia's Ego");
  await expect(bow.getByText("+80 to maximum Life")).toBeVisible();
  // nothing is checked by itself
  expect(searches(host)).toEqual([]);

  await bow.getByRole("button", { name: "Check price" }).click();
  await expect(
    bow.getByText("Typical price 9 divine", { exact: true }),
  ).toBeVisible();
  await expect(bow.getByText(/^3 matched/)).toBeVisible();
  await expect(bow.getByText("was 12 divine")).toBeVisible();
  expect(searches(host)).toHaveLength(1);
  expect(searches(host)[0].body).toEqual(entry("Adonia's Ego", 1).request);
  expect(fetches(host)).toHaveLength(1);

  await loseFocus(page);
  await expect.poll(() => savedSearches(host)?.[0].checks.length).toBe(2);
  host.config = JSON.stringify(saved(host));
  await host.restart(page);
  await expect(
    bow.getByText("Typical price 9 divine", { exact: true }),
  ).toBeVisible();
  await expect(bow.getByText("was 12 divine")).toBeVisible();
  expect(searches(host)).toHaveLength(1);
});

// The app starts with one search allowed in 5 s and takes the real limits from
// each answer: these allow many, so two rows can be checked one after the other.
const ROOMY_LIMITS = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

test("the site's error shows on its row only, and the row can still be removed", async ({
  page,
  host,
}) => {
  await restartWith(page, host, [
    entry("Old League Ring", 2),
    entry("Adonia's Ego", 1, 5),
  ]);
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.request().postDataJSON().query.name === "Old League Ring"
      ? route.fulfill({
          status: 400,
          headers: ROOMY_LIMITS,
          json: { error: { code: 2, message: "Unknown stat provided" } },
        })
      : route.fulfill({
          headers: ROOMY_LIMITS,
          json: { id: "q2", result: [], total: 0 },
        }),
  );

  const broken = row(page, "Old League Ring");
  await broken.getByRole("button", { name: "Check price" }).click();
  await expect(broken.getByText("Unknown stat provided")).toBeVisible();

  const good = row(page, "Adonia's Ego");
  await good.getByRole("button", { name: "Check price" }).click();
  await expect(good.getByText("No listings match")).toBeVisible();
  await expect(good.getByText("Unknown stat provided")).toBeHidden();

  await broken.getByRole("button", { name: "Remove" }).click();
  await expect(broken).toBeHidden();
  await expect(good).toBeVisible();
});

test("checking a search the site sorted only in part searches again under a price ceiling", async ({
  page,
  host,
}) => {
  await restartWith(page, host, [entry("Adonia's Ego", 1, 12)]);
  const all = [listing("r1", 5, "exalted"), listing("cheap", 1, "exalted")];
  const ceilings: unknown[] = [];
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const { query } = route.request().postDataJSON();
    const ceiling = query.filters?.trade_filters?.filters?.price?.max;
    ceilings.push(ceiling);
    return route.fulfill({
      headers: ROOMY_LIMITS,
      json:
        ceiling == null
          ? // 100,000 matches or more: the cheapest one is not in the answer
            { id: "all", result: ["r1"], total: 100_000, inexact: true }
          : { id: "under", result: ["cheap"], total: 1 },
    });
  });
  host.onProxy(/\/api\/trade2\/fetch\//, (route) => {
    const ids = new URL(route.request().url()).pathname
      .split("/")
      .pop()!
      .split(",");
    return route.fulfill({
      headers: ROOMY_LIMITS,
      json: { result: ids.map((id) => all.find((l) => l.id === id)) },
    });
  });

  const bow = row(page, "Adonia's Ego");
  await bow.getByRole("button", { name: "Check price" }).click();

  // the price of the cheapest listing, as the price check shows it
  await expect(bow.getByText(/1 exalted/)).toBeVisible();
  await expect(bow.getByText(/^100000\+ matched/)).toBeVisible();
  // the first listing was at 5 exalted, so the second search asked for at most that
  expect(ceilings).toEqual([undefined, 5]);
});

test("searches are put in a folder, shown per league and copied out and back in", async ({
  page,
  host,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await restartWith(page, host, [
    entry("Adonia's Ego", 1),
    { ...entry("Old League Ring", 2), league: "Hardcore" },
  ]);
  const bow = row(page, "Adonia's Ego");
  const ring = row(page, "Old League Ring");
  await expect(bow).toBeVisible();
  await expect(ring).toBeHidden();
  await widget(page).getByText("All leagues").click();
  await expect(ring.getByText(/Hardcore/)).toBeVisible();

  await bow.getByRole("combobox", { name: "Folder" }).fill("  Bows ");
  await bow.getByRole("combobox", { name: "Folder" }).press("Enter");
  await expect(
    widget(page).getByRole("heading", { name: "Bows" }),
  ).toBeVisible();

  await widget(page).getByRole("button", { name: "Copy all" }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  await bow.getByRole("button", { name: "Remove" }).click();
  await expect(bow).toBeHidden();

  await widget(page).getByLabel("Paste copied searches here").fill(text);
  await widget(page).getByRole("button", { name: "Import" }).click();
  await expect(widget(page).getByText("Searches added: 1.")).toBeVisible();
  await expect(bow.getByRole("combobox", { name: "Folder" })).toHaveValue(
    "Bows",
  );
  expect(searches(host)).toEqual([]);
});
