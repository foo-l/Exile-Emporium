import { test, expect, type FakeHost, type Page } from "./fake-host";
import { MAGIC_MAUL, RARE_BOW } from "./items";

// An identified unique whose name and base type are in the item data.
const unique = (
  itemClass: string,
  name: string,
  base: string,
) => `Item Class: ${itemClass}
Rarity: Unique
${name}
${base}
--------
Item Level: 80
`;
const UNIQUE_WAND = unique("Wands", "Adonia's Ego", "Siphoning Wand");
const UNIQUE_SHIELD = unique("Shields", "Alkem Eira", "Blazon Crest Shield");
const UNIQUE_BOOTS = unique("Boots", "Ab Aeterno", "Grand Cuisses");
const UNIQUE_SHOES = unique("Boots", "Beetlebite", "Velour Shoes");

// The app starts with one search allowed in 5 s and takes the real limits from
// the first answer: this one allows many, so a test can search again and again.
const ROOMY_LIMITS = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

function allowManySearches(host: FakeHost) {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      headers: ROOMY_LIMITS,
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: host.listings.length,
      },
    }),
  );
  host.onProxy(/\/api\/trade2\/fetch\//, (route) => {
    const ids = new URL(route.request().url()).pathname.split("/").pop()!;
    return route.fulfill({
      headers: ROOMY_LIMITS,
      json: {
        result: host.listings.filter(({ id }) => ids.split(",").includes(id)),
      },
    });
  });
}

const searchButton = (page: Page) =>
  page.getByRole("button", { name: "Search", exact: true });

// The search starts when the pointer moves from the filters onto the Search
// area; the button is gone at once, so there is no click target.
async function startSearch(page: Page) {
  await page.getByRole("switch", { name: "Mods" }).hover();
  await searchButton(page).hover({ force: true });
}

test("a unique item is searched at once, and not when the automatic search is turned off", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  const searches = () =>
    host.proxied.filter((request) => request.method === "POST");

  // the default pressed hotkey is the locked one: focusOverlay is true
  host.copyItem(UNIQUE_WAND);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(searches()).toHaveLength(1);
  expect(searches()[0].url).toBe(
    "www.pathofexile.com/api/trade2/search/Standard",
  );
  expect(searches()[0].body).toMatchObject({
    query: { name: "Adonia's Ego", type: "Siphoning Wand" },
  });

  // the quick hotkey does not focus the overlay and has its own setting
  host.copyItem(UNIQUE_SHIELD, { focusOverlay: false });
  await expect.poll(() => searches().length).toBe(2);
  await expect(page.getByText("5 exalted")).toBeVisible();

  // turn both settings off
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  const autoSearch = page
    .getByText("Perform an auto search, when pressing")
    .locator("..")
    .getByRole("switch");
  await expect(autoSearch).toHaveCount(2);
  for (const toggle of await autoSearch.all()) await toggle.click();
  await expect(autoSearch.first()).toHaveAttribute("aria-checked", "false");
  await expect(autoSearch.last()).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  // each copy is another item: the same one again would be answered from the cache
  host.copyItem(UNIQUE_BOOTS);
  await expect(page.getByText("Ab Aeterno")).toBeVisible();
  await expect(searchButton(page)).toBeVisible();
  host.copyItem(UNIQUE_SHOES, { focusOverlay: false });
  await expect(page.getByText("Beetlebite")).toBeVisible();
  await expect(searchButton(page)).toBeVisible();
  await expect(page.getByText("5 exalted")).toBeHidden();
  expect(searches()).toHaveLength(2);

  await searchButton(page).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(searches()).toHaveLength(3);
});

// The accuracy line of RARE_BOW is in the trade site's list as this stat.
const ACCURACY_ID = "explicit.stat_691932474";

const posts = (host: FakeHost) =>
  host.proxied.filter((request) => request.method === "POST");

// The stat filter the n-th search sent for a stat id.
const statFilter = (host: FakeHost, nth: number, id: string) =>
  (
    posts(host)[nth].body as {
      query: {
        stats: Array<{
          filters: Array<{
            id: string;
            disabled: boolean;
            value?: { min?: number };
          }>;
        }>;
      };
    }
  ).query.stats
    .flatMap((group) => group.filters)
    .find((filter) => filter.id === id);

test("unticking a stat and changing its minimum changes the search the trade site gets", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.copyItem(RARE_BOW);
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  const minimum = page
    .locator("form > div")
    .filter({ has: accuracy })
    .getByPlaceholder("min");
  await expect(accuracy).toBeVisible();
  const box = accuracy.locator("i");
  // the stat starts ticked, with the minimum its roll suggests
  await expect(box).toHaveClass(/fa-check-square/);
  await expect(minimum).toHaveValue("51");

  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(statFilter(host, 0, ACCURACY_ID)).toMatchObject({
    disabled: false,
    value: { min: 51 },
  });

  // a change takes the listing away and offers Search again
  await accuracy.click();
  await expect(box).toHaveClass(/fa-square/);
  await expect(searchButton(page)).toBeVisible();
  await expect(page.getByText("5 exalted")).toBeHidden();
  expect(posts(host)).toHaveLength(1);
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(posts(host)).toHaveLength(2);
  expect(statFilter(host, 1, ACCURACY_ID)).toMatchObject({ disabled: true });

  // Enter in a minimum field submits the form
  await accuracy.click();
  await expect(searchButton(page)).toBeVisible();
  await minimum.fill("40");
  await minimum.press("Enter");
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(posts(host)).toHaveLength(3);
  expect(statFilter(host, 2, ACCURACY_ID)).toMatchObject({
    disabled: false,
    value: { min: 40 },
  });
});

test("a search that finds nothing can be broadened, one search per click", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.listings = [];
  host.copyItem(RARE_BOW);
  await searchButton(page).click();
  const row = page.getByRole("group", { name: "Broaden the search:" });
  const choice = (name: string) => row.getByRole("button", { name });
  await expect(choice("Exact")).toHaveAttribute("aria-pressed", "true");
  expect(posts(host)).toHaveLength(1);

  await choice("−10 %").click();
  await expect(choice("−10 %")).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText(/^Minimums lowered by 10 % on \d stats$/),
  ).toBeVisible();
  await expect.poll(() => posts(host).length).toBe(2);
  expect(statFilter(host, 1, ACCURACY_ID)).toMatchObject({
    value: { min: 45 },
  });

  // from the exact values, not from the lowered ones
  await choice("−20 %").click();
  await expect.poll(() => posts(host).length).toBe(3);
  expect(statFilter(host, 2, ACCURACY_ID)).toMatchObject({
    value: { min: 40 },
  });

  // the first search again: its answer is cached, so nothing is sent
  await choice("Exact").click();
  await expect(choice("Exact")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/^Minimums lowered/)).toBeHidden();
  await expect(
    page
      .locator("form > div")
      .filter({ has: page.getByRole("button", { name: "57 to Accuracy" }) })
      .getByPlaceholder("min"),
  ).toHaveValue("51");
  await expect(page.getByText("No listings match.")).toBeVisible();
  expect(posts(host)).toHaveLength(3);
});

// The filters group the n-th search sent for a trade filter section.
const searchFilters = (host: FakeHost, nth: number, group: string) =>
  (
    posts(host)[nth].body as {
      query: { filters: Record<string, { filters: Record<string, unknown> }> };
    }
  ).query.filters[group]?.filters ?? {};

test("the item level filter can be turned on, changed and cleared, and the search follows", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.copyItem(RARE_BOW);
  const chip = page.getByRole("button", { name: "Item Level:" });
  const input = chip.locator("..").getByRole("spinbutton");
  const isOn = () =>
    chip.locator("..").evaluate((el) => /active/.test(el.className));
  await expect(chip).toBeVisible();
  await expect.poll(isOn).toBe(false);

  await chip.click();
  await expect.poll(isOn).toBe(true);
  await input.fill("70");
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(searchFilters(host, 0, "type_filters")).toMatchObject({
    ilvl: { min: 70 },
  });

  // a new value is searched as it is
  await input.fill("60");
  await expect(searchButton(page)).toBeVisible();
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(posts(host)).toHaveLength(2);
  expect(searchFilters(host, 1, "type_filters")).toMatchObject({
    ilvl: { min: 60 },
  });

  // switching it off takes the listing away and drops the filter from the next search
  await chip.click();
  await expect.poll(isOn).toBe(false);
  await expect(searchButton(page)).toBeVisible();
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(posts(host)).toHaveLength(3);
  expect(searchFilters(host, 2, "type_filters")).not.toHaveProperty("ilvl");
});

test("results that are mostly priced in other currencies offer an Exalt and Divine only search", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.copyItem(RARE_BOW);
  const notice = page.getByText("Mostly non-standard currency:");

  // two listings are no reason to doubt the price
  await searchButton(page).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(notice).toBeHidden();

  // twenty listings, all but two in an odd currency, each at its own price
  const [first] = host.listings;
  host.listings = Array.from({ length: 20 }, (_, index) => ({
    ...first,
    id: `n${index}`,
    listing: {
      ...first.listing,
      // listings of one seller next to each other are shown as one row
      account: { ...first.listing.account, name: `seller_n${index}` },
      price: {
        amount: index + 1,
        currency: index < 18 ? "chance" : "exalted",
        type: "~price",
      },
    },
  }));
  // a changed filter makes the next search a new one, not the cached answer
  await page.getByRole("button", { name: "57 to Accuracy Rating" }).click();
  await expect(searchButton(page)).toBeVisible();
  await startSearch(page);
  await expect(notice).toBeVisible();
  expect(posts(host)).toHaveLength(2);

  await page.getByRole("button", { name: "Filter by Exalt/Divine" }).click();
  await expect.poll(() => posts(host).length).toBe(3);
  expect(searchFilters(host, 2, "trade_filters")).toMatchObject({
    price: { option: "exalted_divine" },
  });
  expect(searchFilters(host, 1, "trade_filters")).not.toHaveProperty("price");
});

test("switching to the Base item tab changes the stats that are searched", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.copyItem(RARE_BOW);
  const pseudo = page.getByRole("button", { name: "Pseudo", exact: true });
  const base = page.getByRole("button", { name: "Base item", exact: true });
  const totalDps = page.getByRole("button", { name: "Total DPS: 173" });
  const lightning = page.getByRole("button", {
    name: "43 to 43 Lightning Damage",
  });
  await expect(pseudo).toHaveClass(/active/);
  await expect(base).not.toHaveClass(/active/);
  await expect(totalDps).toBeVisible();
  await expect(lightning).toBeHidden();

  await base.click();
  await expect(base).toHaveClass(/active/);
  await expect(pseudo).not.toHaveClass(/active/);
  await expect(lightning).toBeVisible();
  await expect(totalDps).toBeHidden();
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  // the exact item: its base type and its own stats, no category and no damage per second
  expect(posts(host)[0].body).toMatchObject({
    query: { type: "Rider Bow" },
  });
  expect(searchFilters(host, 0, "type_filters")).not.toHaveProperty("category");
  expect(searchFilters(host, 0, "equipment_filters")).toEqual({});

  await pseudo.click();
  await expect(totalDps).toBeVisible();
  await expect(lightning).toBeHidden();
  await expect(searchButton(page)).toBeVisible();
  await startSearch(page);
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(posts(host)).toHaveLength(2);
  expect(searchFilters(host, 1, "type_filters")).toMatchObject({
    category: { option: "weapon.bow" },
  });
  expect(searchFilters(host, 1, "equipment_filters")).toMatchObject({
    dps: { min: 155 },
  });
});

test("the hidden stats toggle lists the hidden stats and the Mods toggle shows their sources", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const totalDps = page.getByRole("button", { name: "Total DPS: 173" });
  const physicalDps = page.getByRole("button", { name: "Physical DPS: 69" });
  const hidden = page.getByRole("switch", { name: "Show hidden only (2)" });
  await expect(totalDps).toBeVisible();
  await expect(physicalDps).toBeHidden();

  // the list shows only the hidden stats until the toggle is switched back
  await hidden.click();
  await expect(hidden).toHaveAttribute("aria-checked", "true");
  await expect(physicalDps).toBeVisible();
  await expect(totalDps).toBeHidden();
  await hidden.click();
  await expect(totalDps).toBeVisible();
  await expect(physicalDps).toBeHidden();

  // a stat tells which modifiers it adds up while the pointer is on it
  const mods = page.getByRole("switch", { name: "Mods" });
  const source = page.getByText('Explicit "Shocking" (Tier: 4)').first();
  await totalDps.hover();
  await expect(source).toBeHidden();
  await mods.click();
  await expect(mods).toHaveAttribute("aria-checked", "true");
  // shown under the stat the pointer is on
  await totalDps.hover();
  await expect(source).toBeVisible();
  await mods.click();
  await totalDps.hover();
  await expect(source).toBeHidden();

  // the list folds away and the chip with the number of ticked stats brings it back
  await page.getByRole("button", { name: "Collapse" }).click();
  await expect(totalDps).toBeHidden();
  await page.getByRole("button", { name: "6 of 8 stats" }).click();
  await expect(totalDps).toBeVisible();
});
