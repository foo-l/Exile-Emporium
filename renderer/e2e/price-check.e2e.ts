import { readFileSync } from "node:fs";
import {
  test,
  expect,
  PRICE_OVERVIEW,
  turnBulkListingsOn,
  recordOpenedPages,
} from "./fake-host";
import type { FakeHost, Page } from "./fake-host";
import {
  ALCHEMY_STACK,
  GERMAN_ITEM,
  MAGIC_MAUL,
  OCR_WINDOW_TEXT,
  RARE_BOW,
  RARE_GLOVES,
  RARE_RING,
  UNREVEALED_JEWEL,
} from "./items";

test("price check of a rare item searches the trade site and lists the results", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByText("Total DPS: 173").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(page.getByText("1 divine")).toBeVisible();
  await expect(page.getByText("No price data")).toBeHidden();

  const search = host.proxied.find((request) => request.method === "POST");
  expect(search?.url).toBe("www.pathofexile.com/api/trade2/search/Standard");
  // a rare is searched by category and total damage, not by its base type
  expect(search?.body).toMatchObject({
    query: {
      filters: {
        type_filters: { filters: { category: { option: "weapon.bow" } } },
        equipment_filters: { filters: { dps: { min: 155 } } },
      },
    },
  });
  expect(host.proxied.at(-1)?.url).toBe(
    "www.pathofexile.com/api/trade2/fetch/r1,r2?query=query1",
  );
});

test("an advanced copy shows the tier range and the affix of each stat", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);

  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  await expect(page.getByTitle("Tier 1", { exact: true })).toHaveText("41–60");
  await expect(
    page.getByTitle("Suffix Modifier", { exact: true }).first(),
  ).toHaveText("Suffix");
  // 57 in 41–60, the only row with a range
  await expect(page.getByTitle("Roll within its tier")).toHaveCount(1);
  await expect(page.getByTitle("Roll within its tier: 84%")).toBeVisible();
  await expect(page.getByText("Open: 0 prefixes, 2 suffixes")).toBeVisible();
});

test("a click on the tier tag lists every tier of the modifier", async ({
  page,
  host,
}) => {
  host.copyItem(
    RARE_BOW.replace(
      /\{ Suffix[^]*/,
      '{ Prefix Modifier "Test" (Tier: 2) }\n+500(451-550) to Accuracy Rating\n',
    ),
  );

  await page.getByRole("button", { name: "Tier 2: show all tiers" }).click();

  const own = page.locator('li[aria-current="true"]');
  await expect(own).toHaveCount(1);
  await expect(own).toContainText("451–550");
  await expect(own).toContainText("Item Level: 76");
  await expect(
    page.getByRole("listitem").filter({ hasText: "551–650" }),
  ).toContainText("Item Level: 82");
});

test("a plain copy shows no tier detail as certain", async ({ page, host }) => {
  host.copyItem(
    RARE_BOW.replace(/^\{.*\}\n/gm, "").replace(/\(\d+-\d+\)/g, ""),
  );

  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  await expect(page.getByTitle("Tier 1", { exact: true })).toHaveCount(0);
  await expect(page.getByTitle("Suffix Modifier", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.getByTitle("Roll within its tier")).toHaveCount(0);
  await expect(page.getByText("Open:")).toHaveCount(0);
});

test("a plain copy shows the tier its value fits, marked as an estimate", async ({
  page,
  host,
}) => {
  host.copyItem(
    RARE_GLOVES.replace(/^\{.*\}\n/gm, "").replace(/\(\d+-\d+\)/g, ""),
  );

  const tag = page.getByRole("button", {
    name: "Tier 1, worked out from the value",
  });
  await expect(tag).toHaveText("≈ Tier 1");
  await expect(tag).toHaveCSS("border-top-style", "dashed");
  await expect(page.getByTitle("≈ Tier 1", { exact: true })).toHaveText(
    "451–550",
  );

  await tag.click();
  const own = page.locator('li[aria-current="true"]');
  await expect(own).toHaveCount(1);
  await expect(own).toContainText("451–550");
  await expect(own).toContainText("Tier 1");

  // the advanced text of the same item names its tiers
  host.copyItem(RARE_GLOVES);
  await expect(
    page.getByRole("button", { name: "Tier 1: show all tiers" }).first(),
  ).toHaveText("Tier 1");
  await expect(page.getByText("≈ Tier")).toHaveCount(0);
});

test("a screen read estimates no tier for a stat that a rune gives too", async ({
  page,
  host,
}) => {
  const text = RARE_GLOVES.replace(/^\{.*\}\n/gm, "").replace(
    /\(\d+-\d+\)/g,
    "",
  );
  const cold = page.locator(".stat-row").filter({ hasText: "Cold Resistance" });
  const accuracy = page.locator(".stat-row").filter({ hasText: "Accuracy" });

  host.copyItem(text);
  await expect(cold.getByText("≈ Tier 3")).toBeVisible();

  host.copyItem(text, { ocrDraft: true });
  await expect(page.getByRole("button", { name: "Review text" })).toBeVisible();
  await expect(accuracy.getByText("≈ Tier 1")).toBeVisible();
  await expect(cold).toHaveCount(1);
  await expect(cold.getByText("Tier")).toHaveCount(0);
});

test("the rarity chips pick which rarity the search asks for", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const chip = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const border = (name: string) =>
    chip(name).evaluate((el) => getComputedStyle(el).borderTopColor);
  await expect(chip("Normal")).toBeVisible();
  await expect(chip("Magic")).toBeVisible();

  const off = await border("Rare");
  await chip("Rare").click();
  await expect.poll(() => border("Rare")).not.toBe(off);
  // a second chip replaces the first
  await chip("Magic").click();
  await expect.poll(() => border("Rare")).toBe(off);
  await expect.poll(() => border("Magic")).not.toBe(off);

  // moving the pointer from the filters to the Search area starts the search
  // (the button is gone at once, so there is no hit target to wait for)
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  const search = host.proxied.find((request) => request.method === "POST");
  expect(search?.body).toMatchObject({
    query: {
      filters: { type_filters: { filters: { rarity: { option: "magic" } } } },
    },
  });
});

test("Search is the primary button and reacts to the pointer", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const search = page.getByRole("button", { name: "Search", exact: true });
  await expect(search).toHaveClass(/\bbtn-primary\b/);

  const background = () =>
    search.evaluate((el) => getComputedStyle(el).backgroundColor);
  const resting = await background();
  await search.hover();
  await expect.poll(background).not.toBe(resting);
});

test("the ticked modifiers are copied as a text for the stash search", async ({
  page,
  host,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  host.copyItem(RARE_BOW);
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  const copy = page.getByRole("button", { name: "Copy stash search text" });
  const text = () => page.evaluate(() => navigator.clipboard.readText());

  await copy.click();
  await expect(copy.locator("i.fa-check")).toBeVisible();
  expect(await text()).toContain('"to Accuracy Rating"');
  // the damage per second is no line of the item
  await expect(page.getByText(/^\d+ not in the text$/)).toBeVisible();

  await accuracy.click();
  await copy.click();
  await expect.poll(text).not.toContain("Accuracy Rating");
  expect(
    host.received.filter((event) => event.name === "CLIENT->MAIN::user-action"),
  ).toEqual([]);
});

test("price check of a currency stack shows its price trend and the bulk listings", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  host.copyItem(ALCHEMY_STACK);

  // the price service lists it at 0.01 divine, with 300 exalted to a divine
  await expect(page.getByText("Last 7 days")).toBeVisible();
  // the 7 day graph is drawn by the chart library, which is loaded on demand
  await expect(page.locator(".vue-apexcharts svg")).toBeVisible();
  await expect(page.getByText("15 exalted")).toBeVisible();
  // the seller asks 7 exalted for 2
  await expect(page.getByText("7 / 2")).toBeVisible();

  expect(host.proxied.at(-1)).toMatchObject({
    url: "www.pathofexile.com/api/trade2/exchange/Standard",
    body: { query: { want: ["alch"] } },
  });
});

test("the price trend appears when the prices arrive after the item is shown", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  let sendPrices = () => {};
  const itemIsShown = new Promise<void>((resolve) => (sendPrices = resolve));
  host.onProxy(/overviewData/, async (route) => {
    await itemIsShown;
    await route.fulfill({ json: PRICE_OVERVIEW });
  });
  await host.restart(page);

  host.copyItem(ALCHEMY_STACK);
  await expect(page.getByText("7 / 2")).toBeVisible();
  await expect(page.getByText("Last 7 days")).toBeHidden();

  sendPrices();
  await expect(page.getByText("Last 7 days")).toBeVisible();
});

test("price check works while the price service cannot be reached", async ({
  page,
  host,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  host.onProxy(/^api\.exiledexchange2\.dev\//, (route) => route.abort());
  await host.restart(page);

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the price check window says when no prices could be loaded for the league", async ({
  page,
  host,
}) => {
  host.onProxy(/overviewData/, (route) =>
    route.fulfill({ status: 404, body: "<html>Not Found</html>" }),
  );
  await host.restart(page);

  host.copyItem(RARE_BOW);

  const label = page.locator("#price-window").getByText("No price data");
  await expect(label).toBeVisible();
  await expect(label).toHaveAttribute(
    "title",
    "No prices could be loaded for this league. This is usual on a league's first day. Searches on the trade site are not affected.",
  );
});

test("the overlay starts and checks an item while the trade site does not answer", async ({
  page,
  host,
}) => {
  host.onProxy(
    /\/api\/trade2\/data\/(stats|items)$/,
    () => new Promise(() => {}),
  );
  await host.restart(page);

  host.copyItem(RARE_BOW);

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
});

test("an error from the trade site is shown instead of results", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      json: { error: { code: 2, message: "Invalid query" } },
    }),
  );
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("Invalid query")).toBeVisible();
  await expect(page.getByText("Error: Invalid query")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Open in browser" }),
  ).toBeVisible();
});

test("a search the trade site finds too complex comes with advice that can be followed", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      status: 400,
      headers: ROOMY_LIMITS,
      json: {
        error: {
          code: 2,
          message: "Query is too complex. Please reduce the number of filters.",
        },
      },
    }),
  );
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("Query is too complex.")).toBeVisible();
  await expect(
    page.getByText("Use fewer filters or log in with builtin browser"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "More info" })).toHaveAttribute(
    "href",
    "https://foo-l.github.io/Exile-Emporium/troubleshooting/complex-query",
  );

  // the built-in browser is off: the player's own browser
  const opened = await recordOpenedPages(page);
  await page.getByRole("button", { name: "Open in browser" }).click();
  expect((await opened()).at(-1)).toMatch(
    /^https:\/\/www\.pathofexile\.com\/trade2\/search\/poe2\/Standard/,
  );
  await expect(page.locator("webview")).toBeHidden();
});

test("a search that is too complex only with the site's grouping by seller is answered without it", async ({
  page,
  host,
}) => {
  const grouping: unknown[] = [];
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const { query } = route.request().postDataJSON();
    const collapse = query.filters?.trade_filters?.filters?.collapse;
    grouping.push(collapse?.option);
    return collapse
      ? route.fulfill({
          status: 400,
          headers: ROOMY_LIMITS,
          json: {
            error: {
              code: 2,
              message:
                "Query is too complex. Please reduce the amount of filters used.",
            },
          },
        })
      : route.fulfill({
          headers: ROOMY_LIMITS,
          json: {
            id: "query1",
            result: host.listings.map(({ id }) => id),
            total: host.listings.length,
            complexity: 100,
          },
        });
  });
  host.copyItem(RARE_RING);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  // the listings are shown, not the error
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(page.getByText("Query is too complex.")).toBeHidden();
  expect(grouping).toEqual(["true", undefined]);
  await expect(
    page
      .locator("span", { hasText: /^Matched/ })
      .first()
      .locator("xpath=following-sibling::span[1]"),
  ).toHaveAttribute(
    "title",
    /The full search is too complex for the trade site without a login\. It was sent without/,
  );
});

// Listed on the trade site on 2026-12-31: with every row ticked the site
// refused its search, also without the grouping by seller.
const RICH_BOW = `Item Class: Bows
Rarity: Rare
Corpse Volley
Warbow
--------
Physical Damage: 65-110 (augmented)
Lightning Damage: 9-234
Critical Hit Chance: 5.00%
Attacks per Second: 1.31 (augmented)
--------
Requires: Level 75, 41 Str, 153 Dex
--------
Sockets: S S
--------
Item Level: 81
--------
{ Implicit Modifier \u2014 Attack }
+20% to Maximum Quality (implicit)
{ Implicit Modifier \u2014 Attack }
50% reduced Projectile Range (implicit)
--------
{ Prefix Modifier "Ranger's" (Tier: 3) \u2014 Attack }
+401(347-450) to Accuracy Rating
{ Prefix Modifier "Vapourising" (Tier: 1) \u2014 Damage, Elemental, Lightning, Attack }
Adds 9(1-12) to 234(202-234) Lightning Damage
{ Suffix Modifier "of Acclaim" (Tier: 1) \u2014 Attack, Speed }
19(17-19)% increased Attack Speed
{ Suffix Modifier "of the Lamprey" (Tier: 2) \u2014 Life, Physical, Attack }
Leeches 8.76(8-8.9)% of Physical Damage as Life
{ Suffix Modifier "of Nourishment" (Tier: 1) \u2014 Life, Attack }
Grants 5 Life per Enemy Hit
{ Prefix Modifier "Razor-sharp" (Tier: 3) \u2014 Damage, Physical, Attack }
Adds 19(16-24) to 33(28-42) Physical Damage
`;

test("an item with more rows than the trade site accepts starts with the least telling rows unticked, and is searched once", async ({
  page,
  host,
}) => {
  const sent: Array<{ query: Record<string, any> }> = [];
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({
      headers: ROOMY_LIMITS,
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: host.listings.length,
        complexity: 100,
      },
    });
  });
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers: ROOMY_LIMITS, json: { result: host.listings } }),
  );
  host.copyItem(RICH_BOW);

  await expect(
    page.getByText("Left unticked to fit the trade site's limit: 4"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();

  // one request, without the speed and the critical hit chance
  expect(sent).toHaveLength(1);
  expect(
    Object.keys(sent[0].query.filters.equipment_filters.filters).sort(),
  ).toEqual(["dps", "edps"]);
  expect(
    sent[0].query.stats[0].filters.filter(
      (stat: { disabled?: boolean }) => !stat.disabled,
    ),
  ).toHaveLength(3);

  // the room that was kept: a currency picked in the listings is not refused,
  // and that search goes without the site's grouping at once
  await page.getByRole("button", { name: "Divine Orb", exact: true }).click();
  await expect.poll(() => sent.length).toBe(2);
  const { trade_filters: trade } = sent[1].query.filters;
  expect(trade.filters.collapse).toBeUndefined();
  expect(trade.filters.price.option).toBe("divine");
  await expect(page.getByText("Query is too complex.")).toBeHidden();
});

test("an inexact result is marked, and its title gives the reason and the complexity", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: 2,
        inexact: true,
        complexity: 21,
      },
    }),
  );
  host.copyItem(RARE_RING);
  await searchButton(page).click();

  await expect(page.getByText("2+", { exact: true })).toHaveAttribute(
    "title",
    "Result list is inexact, lower-priced items may be missing\nSearch complexity: 21 (highest seen: 21)",
  );
});

test("a result at the trade site's counting limit is marked as inexact", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: 100_000,
      },
    }),
  );
  host.copyItem(RARE_RING);
  await searchButton(page).click();
  await expect(page.getByText("100000+", { exact: true })).toHaveAttribute(
    "title",
    "Result list is inexact, lower-priced items may be missing",
  );
});

test("Shift goes to the next ten in a filter's box, until it is released or the window loses the focus", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await expect(searchButton(page)).toBeVisible();
  const box = page
    .locator('#price-window input[placeholder="min"]:not([min])')
    .first();
  await box.fill("37");
  await page.keyboard.down("Shift");
  await expect(box).toHaveAttribute("step", "10");
  await page.keyboard.press("ArrowUp");
  await expect(box).toHaveValue("40");
  await page.keyboard.up("Shift");
  await expect(box).toHaveAttribute("step", "1");

  // the overlay key holds Shift too, and its release goes to the game
  await page.keyboard.down("Shift");
  await expect(box).toHaveAttribute("step", "10");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(box).toHaveAttribute("step", "1");
  await page.keyboard.press("ArrowUp");
  await expect(box).toHaveValue("41");
  await page.keyboard.up("Shift");
});

test("an item copied in another game language names both languages and opens General", async ({
  page,
  host,
}) => {
  host.copyItem(GERMAN_ITEM);

  await expect(
    page.getByText("The game and the app use different languages"),
  ).toBeVisible();
  await expect(
    page.getByText(
      "The game is in Deutsch, the app in English. Choose the same language in Settings > General.",
    ),
  ).toBeVisible();
  // reloading item data cannot fix a language mismatch, so the box offers only Settings
  const errorBox = page
    .getByRole("heading", {
      name: "The game and the app use different languages",
    })
    .locator("..");
  await expect(
    errorBox.getByRole("button", {
      name: /Reload fallback data|Update item data/,
    }),
  ).toHaveCount(0);
  await expect(
    errorBox.getByRole("button", { name: "Settings", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.locator('select:has(option[value="de"])')).toBeVisible();
});

test("the Trade button is shown in the app language", async ({
  page,
  host,
}) => {
  host.copyItem(GERMAN_ITEM);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('select:has(option[value="de"])').selectOption("de");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  // the item data of the new language loads after Save: an item copied before that is unknown
  await expect(async () => {
    host.copyItem(GERMAN_ITEM);
    await expect(page.getByRole("button", { name: /^Handel/ })).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  await expect(page.getByRole("button", { name: /^Trade/ })).toHaveCount(0);
});

test("text that is not an item says it could not be read and what to do", async ({
  page,
  host,
}) => {
  host.copyItem("this is not an item");

  await expect(
    page.getByText("This text could not be read as an item"),
  ).toBeVisible();
  await expect(page.getByText("Press the item hotkey again")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Update item data" }),
  ).toBeVisible();
});

test("text recognized from the screen is price checked at once, and can be reviewed and searched again", async ({
  page,
  host,
}) => {
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  // a line that is no stat is not offered as a filter
  await expect(page.getByText("Not recognized modifier")).toHaveCount(0);
  await expect(page.getByText("Read from the screen")).toBeVisible();
  // a read rare is searched without a click: the read ends after the hotkey is released
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(host.proxied.find((request) => request.method === "POST")?.url).toBe(
    "www.pathofexile.com/api/trade2/search/Standard",
  );

  await page.getByRole("button", { name: "Review text" }).click();

  await expect(page.getByText("OCR is experimental")).toBeVisible();
  const draft = page.getByLabel("Recognized text");
  await expect(draft).toHaveCSS("font-family", /mono/i);
  // only the tooltip is kept, not the interface text around it
  await expect(draft).toHaveValue(
    /^\[Name\]\nOBLIVION STRIKE\n\n\[Base type\]\nRider Bow\n\n\[Properties\]\n/,
  );
  await expect(draft).not.toHaveValue(/Clearfell|@From/);

  // a corrected value is what the second search uses
  await draft.fill((await draft.inputValue()).replace("+57", "+58"));
  await page.getByRole("button", { name: "Continue to price check" }).click();

  await expect(
    page.getByRole("button", { name: "58 to Accuracy Rating" }),
  ).toBeVisible();
});

test("a screen read without modifiers says so and is still searched", async ({
  page,
  host,
}) => {
  host.copyItem("OBLIVION STRIKE\nRIDER BOW\nBow\nPhysical Damage: 36-61", {
    ocrDraft: true,
  });

  await expect(page.getByText("No modifiers were read")).toBeVisible();
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByText("5 exalted")).toBeVisible();

  // a full read and a copied item say nothing of the kind
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await expect(page.getByText("Read from the screen")).toBeVisible();
  await expect(page.getByText("No modifiers were read")).toHaveCount(0);
});

test("Fix text corrects the reviewed text, and the search counts the lines it could not read", async ({
  page,
  host,
}) => {
  host.copyItem(
    OCR_WINDOW_TEXT.replace(
      "Adds 9 to 13 Cold Damage",
      "Adds 9 to 13 Cqld Domoge Qxz",
    ),
    { ocrDraft: true },
  );
  const unread = page.getByText("Lines that could not be read: 1");
  await expect(unread).toBeVisible();
  await expect(page.getByText("5 exalted")).toBeVisible();

  await page.getByRole("button", { name: "Review text" }).click();
  const draft = page.getByLabel("Recognized text");
  await expect(draft).toHaveValue(
    /\[Not recognized\]\nAdds 9 to 13 Cqld Domoge Qxz/,
  );

  // the correction needs no care for case, marks or letters read for digits
  await draft.fill(
    (await draft.inputValue()).replace(
      "Adds 9 to 13 Cqld Domoge Qxz",
      "ADDS 9 TO 1S C0LD. DAMAGE",
    ),
  );
  await page.getByRole("button", { name: "Fix text" }).click();
  await expect(draft).toHaveValue(/\[Modifiers\][^[]*Adds 9 to 15 Cold Damage/);

  await page.getByRole("button", { name: "Continue to price check" }).click();
  await expect(page.getByText("Read from the screen")).toBeVisible();
  await expect(unread).toHaveCount(0);
  await expect(page.getByText("Not recognized modifier")).toHaveCount(0);
});

test("the review marks the lines to check and offers the closest modifiers for them", async ({
  page,
  host,
}) => {
  host.copyItem(
    OCR_WINDOW_TEXT.replace(
      "Adds 9 to 13 Cold Damage",
      "Adds 9 to 13 Cqld Domoge Qxz",
    ).replace("+57 to Accuracy Rating", "+S7 TO ACCURACY RATlNG"),
    { ocrDraft: true },
  );
  await page.getByRole("button", { name: "Review text" }).click();
  const draft = page.getByLabel("Recognized text");
  const suggest = (line: string) =>
    page.getByRole("button", { name: `modifiers for: ${line}` });

  // a line read as it is has no button, a corrected one and an unknown one do
  await expect(draft).toHaveValue(/Adds 27 to 36 Fire Damage/);
  await expect(suggest("Adds 27 to 36 Fire Damage")).toHaveCount(0);
  await expect(suggest("+57 to Accuracy Rating")).toBeVisible();

  const unknown = suggest("Adds 9 to 13 Cqld Domoge Qxz");
  const requests = host.proxied.length;
  await unknown.click();
  await page
    .getByRole("button", { name: "Adds 9 to 13 Cold Damage", exact: true })
    .click();

  await expect(draft).toHaveValue(/\nAdds 9 to 13 Cold Damage/);
  await expect(draft).not.toHaveValue(/Cqld/);
  await expect(unknown).toHaveCount(0);
  await expect(suggest("Adds 9 to 13 Cold Damage")).toHaveCount(0);
  expect(host.proxied).toHaveLength(requests);
});

test("recognized text with no known item is shown for review", async ({
  page,
  host,
}) => {
  host.copyItem("Clearfell Encampment\nsome words", { ocrDraft: true });

  await expect(page.getByText("No known item was found")).toBeVisible();
  // a form that says where the name and the base type go
  await expect(page.getByLabel("Recognized text")).toHaveValue(
    "[Name]\n\n\n[Base type]\n\n\n[Not recognized]\nClearfell Encampment\nsome words",
  );
});

test("an item copied after a screen read offers no review", async ({
  page,
  host,
}) => {
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await expect(page.getByRole("button", { name: "Review text" })).toBeVisible();

  host.copyItem(RARE_BOW);

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByRole("button", { name: "Review text" })).toHaveCount(
    0,
  );
});

test("the record of a screen read gets the text the player corrected and the filters they searched with", async ({
  page,
  host,
}) => {
  const sent = (name: string) =>
    host.received.filter((event) => event.name === name);
  allowManySearches(host);
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true, ocrLogId: "ocr-1" });
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(sent("CLIENT->MAIN::ocr-log-result")).toHaveLength(1);
  // the search that started by itself changed nothing
  expect(sent("CLIENT->MAIN::ocr-log-correction")).toEqual([]);

  await page.getByRole("button", { name: "Review text" }).click();
  const draft = page.getByLabel("Recognized text");
  const text = (await draft.inputValue()).replace("+57 to", "+75 to");
  await draft.fill(text);
  await page.getByRole("button", { name: "Continue to price check" }).click();

  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect
    .poll(() => sent("CLIENT->MAIN::ocr-log-correction").length)
    .toBe(2);
  const [corrected, searched] = sent("CLIENT->MAIN::ocr-log-correction").map(
    (event) => event.payload as Record<string, unknown>,
  );
  expect(corrected).toEqual({ id: "ocr-1", text });
  expect(searched.id).toBe("ocr-1");
  expect(JSON.stringify(searched.filters)).toContain('"value":75');

  // a review left as it was adds nothing
  await page.getByRole("button", { name: "Review text" }).click();
  await page.getByRole("button", { name: "Continue to price check" }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(sent("CLIENT->MAIN::ocr-log-correction")).toHaveLength(2);

  // a number changed by hand is kept with the next search
  await page.getByRole("spinbutton", { name: "min" }).first().fill("1");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect
    .poll(() => sent("CLIENT->MAIN::ocr-log-correction").length)
    .toBe(3);
});

test("the OCR review box fills the free height and keeps the button in view at a large font size", async ({
  page,
  host,
}) => {
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "30px";
  });
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await page.getByRole("button", { name: "Review text" }).click();

  const draft = page.getByLabel("Recognized text");
  await expect(draft).toBeVisible();
  // eight rows at 30px are about 400px with padding; the box now takes the free height
  const box = await draft.boundingBox();
  expect(box?.height).toBeGreaterThan(450);
  await expect(
    page.getByRole("button", { name: "Continue to price check" }),
  ).toBeInViewport();
});

test("a failed copy with OCR on asks for a second press, which reads the screen", async ({
  page,
  host,
}) => {
  const pressAgain = page.getByText("Press the same hotkey again within 15");
  const reading = page.getByText("Reading the item from the screen");

  host.copyItem("", { ocrNotice: "press-again" });
  await expect(pressAgain).toBeVisible();

  host.copyItem("", { ocrNotice: "reading" });
  await expect(reading).toBeVisible();
  await expect(pressAgain).toBeHidden();

  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await expect(
    page.getByText("Read from the screen with experimental OCR"),
  ).toBeVisible();
  await expect(reading).toBeHidden();
});

test("item text typed into the widget menu is price checked", async ({
  page,
}) => {
  await page.getByPlaceholder(/^Paste the item text here/).fill(RARE_BOW);
  await page.getByRole("button", { name: "Price check", exact: true }).click();

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByPlaceholder(/^Paste the item text here/)).toHaveValue(
    "",
  );
});

test("a gone listing is marked Gone with the seller column on", async ({
  page,
  host,
}) => {
  host.listings = host.listings.map((listing) => ({
    ...listing,
    gone: true,
  }));
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  await page.getByRole("radio", { name: "Account name" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("seller_r1")).toBeVisible();
  await expect(page.getByText("Gone", { exact: true })).toHaveCount(2);
});

test("a search with no result says what to change", async ({ page, host }) => {
  host.listings = [];
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(
    page.getByText("No listings match. Untick a stat or widen min and max."),
  ).toBeVisible();
});

test("the marks in a listing row carry titles", async ({ page, host }) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(page.getByTitle("Online", { exact: true })).toHaveCount(2);
  await expect(page.getByTitle("No price note")).toHaveCount(2);
});

test("the hidden stats toggle shows how many stats it holds and what the toggles do", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);

  const hidden = page.getByRole("switch", { name: "Show hidden only (2)" });
  await expect(hidden).toBeVisible();
  await expect(hidden).toHaveAttribute("title", /hidden/i);
  await expect(page.getByRole("switch", { name: "Mods" })).toHaveAttribute(
    "title",
    /.+/,
  );
});

test("two unknown modifiers show one Update item data button", async ({
  page,
  host,
}) => {
  host.copyItem(
    `${RARE_BOW}{ Suffix Modifier "of Nonsense" (Tier: 3) }
Gains 7 Banana Charges per Zorp
{ Suffix Modifier "of Gibberish" (Tier: 2) }
Wibbles 12% more Frobnicators
`,
  );

  await expect(page.getByText("Not recognized modifier")).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Update item data" }),
  ).toHaveCount(1);
});

test.describe("in the overlay window", () => {
  // by this user agent the page takes itself for the overlay window
  test.use({ userAgent: "Mozilla/5.0 Chrome/130.0.0.0 Electron/33.0.0" });

  test("recognized text takes the focus, with or without an item in it", async ({
    page,
    host,
  }) => {
    const sent = (name: string) =>
      host.received.filter((event) => event.name === name).length;
    // the host closes the window on pointer moves only while it tracks them
    const tracked = () => sent("OVERLAY->MAIN::track-area");
    const focusRequests = () => sent("OVERLAY->MAIN::focus-overlay");

    host.copyItem(OCR_WINDOW_TEXT, { focusOverlay: false, ocrDraft: true });
    await expect(page.getByText("Category: Bow")).toBeVisible();
    await expect.poll(focusRequests).toBe(1);

    host.copyItem("some words", { focusOverlay: false, ocrDraft: true });
    await expect(page.getByLabel("Recognized text")).toBeVisible();
    await expect.poll(focusRequests).toBe(2);

    // the exact text of a QR code: no review, but a screen read too
    host.copyItem(RARE_BOW, { focusOverlay: false, fromScreen: true });
    await expect(page.getByLabel("Recognized text")).toBeHidden();
    await expect.poll(focusRequests).toBe(3);
    expect(tracked()).toBe(0);
  });
});

test("unrevealed modifiers are searched by their count", async ({
  page,
  host,
}) => {
  host.copyItem(UNREVEALED_JEWEL);

  await expect(
    page.getByRole("button", { name: "Unrevealed Modifiers", exact: true }),
  ).toBeVisible();

  // a unique is searched at once, without a click on Search
  await expect
    .poll(() => host.proxied.some((request) => request.method === "POST"))
    .toBe(true);
  const search = host.proxied.find((request) => request.method === "POST");
  expect(search?.body).toMatchObject({
    query: {
      filters: { misc_filters: { filters: { veiled: { option: "true" } } } },
      stats: [
        {
          filters: expect.arrayContaining([
            expect.objectContaining({
              id: "pseudo.pseudo_number_of_unrevealed_mods",
              value: { min: 4 },
            }),
          ]),
        },
      ],
    },
  });
});

test("the price trend of a Currency Exchange item names its source and load time", async ({
  page,
  host,
}) => {
  host.copyItem(ALCHEMY_STACK);

  const source = page.getByText(
    /Currency Exchange via poe\.ninja · updated \d/,
  );
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute(
    "title",
    /^Trades on the game's Currency Exchange/,
  );
});

test("a price from stash listings names no Currency Exchange", async ({
  page,
  host,
}) => {
  host.onProxy(/namespaceMap/, (route) =>
    route.fulfill({
      json: {
        schemaVersion: 1,
        map: [{ ns: "ITEM", cx: false, url: "currency", type: "Currency" }],
      },
    }),
  );
  await host.restart(page);

  host.copyItem(ALCHEMY_STACK);
  await expect(page.getByText("Last 7 days")).toBeVisible();
  await expect(page.getByText(/Currency Exchange via poe\.ninja/)).toBeHidden();
});

const searchButton = (page: Page) =>
  page.getByRole("button", { name: "Search", exact: true });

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
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers: ROOMY_LIMITS, json: { result: host.listings } }),
  );
}

const TWO_UNKNOWN_MODIFIERS = `${RARE_BOW}{ Suffix Modifier "of Nonsense" (Tier: 3) }
Gains 7 Banana Charges per Zorp
{ Suffix Modifier "of Gibberish" (Tier: 2) }
Wibbles 12% more Frobnicators
`;

function ndjson<T>(file: string): T[] {
  return readFileSync(`public/data/en/${file}`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

// The trade site's item and stat lists as the app's own data has them, with one
// base type and one stat more: the lists a game update would bring.
function biggerTradeLists() {
  const items = ndjson<{ refName: string }>("items.ndjson").map((item) => ({
    type: item.refName,
  }));
  const statsByType = new Map<string, Array<{ id: string; text: string }>>();
  for (const stat of ndjson<{
    ref: string;
    trade?: { ids?: Record<string, string[]> };
  }>("stats.ndjson")) {
    for (const [type, ids] of Object.entries(stat.trade?.ids ?? {})) {
      const entries = statsByType.get(type) ?? [];
      statsByType.set(type, entries);
      for (const id of ids) entries.push({ id, text: stat.ref });
    }
  }
  statsByType.get("explicit")!.push({
    id: "explicit.stat_1",
    text: "# to Test Stat",
  });
  return {
    items: {
      result: [{ id: "all", entries: [...items, { type: "Test Base" }] }],
    },
    stats: {
      result: [...statsByType].map(([id, entries]) => ({ id, entries })),
    },
  };
}

// The trade site's lists a game update would bring, served from now on.
function answerWithBiggerLists(host: FakeHost) {
  const lists = biggerTradeLists();
  host.onProxy(/\/api\/trade2\/data\/items$/, (route) =>
    route.fulfill({ json: lists.items }),
  );
  host.onProxy(/\/api\/trade2\/data\/stats$/, (route) =>
    route.fulfill({ json: lists.stats }),
  );
}

test("Update item data loads the trade data again and offers Retry Item", async ({
  page,
  host,
}) => {
  answerWithBiggerLists(host);
  const loads = (name: string) =>
    host.proxied.filter((request) => request.url.endsWith(`/data/${name}`))
      .length;
  expect(loads("items")).toBe(1);
  expect(loads("stats")).toBe(1);

  host.copyItem(TWO_UNKNOWN_MODIFIERS);
  await page.getByRole("button", { name: "Update item data" }).click();

  await expect(page.getByText("Found 1 items and 1 stats")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry Item" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Update item data" }),
  ).toBeHidden();
  expect(loads("items")).toBe(2);
  expect(loads("stats")).toBe(2);
});

test("Retry Item checks the item once more without starting a search", async ({
  page,
  host,
}) => {
  answerWithBiggerLists(host);
  host.copyItem(TWO_UNKNOWN_MODIFIERS);
  await page.getByRole("button", { name: "Update item data" }).click();
  await expect(page.getByText("Found 1 items and 1 stats")).toBeVisible();

  // a stat unticked in the meantime is ticked again, as in a new check
  const accuracy = page.getByRole("button", {
    name: "57 to Accuracy Rating",
  });
  await accuracy.click();
  await expect(accuracy.locator("i")).toHaveClass(/fa-square/);
  await page.getByRole("button", { name: "Retry Item" }).click();

  await expect(accuracy.locator("i")).toHaveClass(/fa-check-square/);
  await expect(page.getByText("Not recognized modifier")).toHaveCount(2);
  // the modifiers are still unknown, so the box keeps its answer
  await expect(page.getByText("Found 1 items and 1 stats")).toBeVisible();
  // a copied rare item is not searched before Search is asked for
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toBeVisible();
  expect(host.proxied.filter((request) => request.method === "POST")).toEqual(
    [],
  );
});

test("Update item data says when the trade site has no new data", async ({
  page,
  host,
}) => {
  host.copyItem(TWO_UNKNOWN_MODIFIERS);
  await page.getByRole("button", { name: "Update item data" }).click();

  await expect(page.getByText("No new data found")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry Item" })).toHaveCount(0);
});

test("Update item data says when the trade data could not be loaded", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/data\/items$/, (route) =>
    route.fulfill({ status: 503, body: "" }),
  );
  host.copyItem(TWO_UNKNOWN_MODIFIERS);
  await page.getByRole("button", { name: "Update item data" }).click();

  await expect(
    page.getByText("Loading fallback data failed, try again later"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry Item" })).toHaveCount(0);
});

test("the same item keeps its chosen currency, another item has the default", async ({
  page,
  host,
}) => {
  allowManySearches(host);
  host.copyItem(RARE_BOW);
  await searchButton(page).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  const header = page.locator("button:has(.fa-history)");
  await expect(header).toHaveText("Instant");

  await header.hover();
  await page.getByRole("radio", { name: "Chaos Orb" }).click();
  await expect(header).toHaveAttribute("title", "Instant, Chaos Orb");

  // the same item again: the choice stays
  // a pointer that comes onto Search from the filters starts the search itself
  await page.mouse.move(0, 0);
  host.copyItem(RARE_BOW);
  await expect(searchButton(page)).toBeVisible();
  await searchButton(page).click();
  await expect(header).toHaveAttribute("title", "Instant, Chaos Orb");

  // another item starts with the default
  await page.mouse.move(0, 0);
  host.copyItem(MAGIC_MAUL);
  await expect(searchButton(page)).toBeVisible();
  await searchButton(page).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(header).toHaveText("Instant");
});

test.describe("the host and the price check window", () => {
  // by this user agent the page takes itself for the overlay window
  test.use({ userAgent: "Mozilla/5.0 Chrome/130.0.0.0 Electron/33.0.0" });

  test("the host can hide the price check", async ({ page, host }) => {
    host.copyItem(RARE_BOW, { focusOverlay: false });
    await expect(page.getByText("Category: Bow")).toBeVisible();

    host.emit({
      name: "MAIN->OVERLAY::hide-exclusive-widget",
      payload: undefined,
    });

    await expect(page.getByText("Category: Bow")).toBeHidden();
    await expect(page.locator("#price-window")).toBeHidden();
  });
});

test("the OCR review keeps the text when it still holds no item, and uses the chosen rarity", async ({
  page,
  host,
}) => {
  const words = "Clearfell Encampment\nsome words";
  host.copyItem(words, { ocrDraft: true });
  const draft = page.getByLabel("Recognized text");
  const rarity = page.getByLabel("Rarity");
  const notFound = page.getByText("No known item was found");
  const proceed = page.getByRole("button", { name: "Continue to price check" });
  await expect(notFound).toBeVisible();
  // an item that was not found is taken for a rare one
  await expect(rarity).toHaveValue("Rare");

  // another rarity does not make words an item: the box, its message and the text stay
  await rarity.selectOption({ label: "Normal" });
  await proceed.click();
  await expect(notFound).toBeVisible();
  await expect(draft).toHaveValue(/Clearfell Encampment\nsome words$/);
  await expect(rarity).toHaveValue("Normal");

  // a rare item takes its base type from the first line when its name is missing
  const item = [
    "Rider Bow",
    "Physical Damage: 36-61",
    "Attacks per Second: 1.20",
    "+57 to Accuracy Rating",
  ].join("\n");
  await draft.fill(item);
  await rarity.selectOption({ label: "Magic" });
  await proceed.click();
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  await expect(draft).toBeHidden();
});

// The row of one stat: the innermost block that holds its text button.
function statRow(page: Page, text: string) {
  return page
    .locator('div[class*="filter"]')
    .filter({ has: page.getByRole("button", { name: text }) })
    .last();
}
const ACCURACY_ROW = "57 to Accuracy Rating";

test("a stat row offers its tier's worst roll and its value", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const row = statRow(page, ACCURACY_ROW);
  await expect(row.getByRole("spinbutton").first()).toHaveValue("51");

  await row.hover();
  await expect(
    row.getByRole("button", { name: "41", exact: true }),
  ).toBeVisible();
  await row.getByRole("button", { name: "57", exact: true }).click();

  await expect(row.getByRole("spinbutton").first()).toHaveValue("57");
  await expect(row.getByRole("button", { name: ACCURACY_ROW })).toContainText(
    "57",
  );
  // the pick checks the row but does not search
  expect(host.proxied.some((request) => request.method === "POST")).toBe(false);

  // the pointer coming from the filters to Search starts the search
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  const search = host.proxied.find((request) => request.method === "POST");
  expect(JSON.stringify(search?.body)).toContain('"min":57');
});

test("a picked value is remembered and can be forgotten", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  let row = statRow(page, ACCURACY_ROW);
  await row.hover();
  const picked = row.getByRole("button", { name: "57", exact: true });
  await picked.click();
  // neither the pointer nor the focus stays in the row
  await picked.blur();
  await page.mouse.move(0, 0);

  host.copyItem(RARE_BOW);
  row = statRow(page, ACCURACY_ROW);
  const lit = row.getByRole("button", { name: "57", exact: true });
  // the lit value shows without the pointer and says it is remembered
  await expect(lit).toBeVisible();
  await expect(lit).toHaveAttribute("aria-pressed", "true");
  await expect(row.getByRole("spinbutton").first()).toHaveValue("57");

  await lit.click();
  await expect(row.getByRole("spinbutton").first()).toHaveValue("51");
  // the value shows while the pointer or the focus is in the row
  await lit.blur();
  await page.mouse.move(0, 0);

  host.copyItem(RARE_BOW);
  row = statRow(page, ACCURACY_ROW);
  await expect(row.getByRole("spinbutton").first()).toHaveValue("51");
  await expect(
    row.getByRole("button", { name: "57", exact: true }),
  ).toBeHidden();
});

test("a plain copy offers only the item's value; a level stat offers none", async ({
  page,
  host,
}) => {
  host.copyItem(
    RARE_BOW.replace(/^\{.*\}\n/gm, "")
      .replace(/\(\d+-\d+\)/g, "")
      .replace(
        "15% increased Light Radius",
        "+3 to Level of all Attack Skills",
      ),
  );
  let row = statRow(page, ACCURACY_ROW);
  await row.hover();
  await expect(
    row.getByRole("button", { name: "57", exact: true }),
  ).toBeVisible();
  await expect(
    row.getByRole("button", { name: "41", exact: true }),
  ).toHaveCount(0);

  row = statRow(page, "3 to Level of all Attack Skills");
  await row.hover();
  await expect(row.getByRole("spinbutton").first()).toHaveValue("3");
  await expect(row.getByRole("button", { name: /^\d+$/ })).toHaveCount(0);
});

test("settings forget the remembered values", async ({ page, host }) => {
  host.copyItem(RARE_BOW);
  const row = statRow(page, ACCURACY_ROW);
  await row.hover();
  await row.getByRole("button", { name: "57", exact: true }).click();
  // closing the price check saves the config, as in the game
  await page
    .locator("#price-window")
    .getByRole("button", { name: "Close" })
    .click();
  await expect(page.locator("#price-window")).toBeHidden();
  await expect
    .poll(() =>
      host.received.findLast((e) => e.name === "CLIENT->MAIN::save-config"),
    )
    .toBeTruthy();
  const save = host.received.findLast(
    (e) => e.name === "CLIENT->MAIN::save-config",
  );
  host.config =
    save?.name === "CLIENT->MAIN::save-config" ? save.payload.contents : null;
  await host.restart(page);

  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  const forget = page.getByRole("button", {
    name: "Forget remembered stat values (1)",
  });
  await forget.click();
  await expect(forget).toBeHidden();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.copyItem(RARE_BOW);
  await expect(
    statRow(page, ACCURACY_ROW).getByRole("spinbutton").first(),
  ).toHaveValue("51");
});

test("a rule made on a stat row decides whether it starts ticked, until it is deleted in the settings", async ({
  page,
  host,
}) => {
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  const ticked = accuracy.locator("i.fa-check-square");
  const row = page.locator("form > div").filter({ has: accuracy });
  const close = page.getByRole("button", { name: "Close", exact: true });

  host.copyItem(RARE_BOW);
  await expect(ticked).toBeVisible();
  await row.hover();
  await row.getByTitle("Rule for this stat").click();
  await expect(
    row.getByRole("button", { name: "Always tick for Bow" }),
  ).toBeVisible();
  await row.getByRole("button", { name: "Never tick" }).click();
  await expect(ticked).toHaveCount(0);

  await close.click();
  host.copyItem(RARE_BOW);
  await expect(
    row.getByTitle("Rule: Never tick. Click to change."),
  ).toBeVisible();
  await expect(ticked).toHaveCount(0);

  await close.click();
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  // the row's menu, still open, has a button with the same text
  const listed = page.locator('div:text-is("Never tick")');
  await expect(listed).toBeVisible();
  await page.getByTitle("Delete rule").click();
  await expect(listed).toHaveCount(0);
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.copyItem(RARE_BOW);
  await expect(ticked).toBeVisible();
});
