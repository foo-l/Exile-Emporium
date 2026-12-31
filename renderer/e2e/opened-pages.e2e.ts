import {
  test,
  expect,
  recordOpenedPages,
  type FakeHost,
  type Page,
} from "./fake-host";
import { RARE_BOW } from "./items";

const NOTED_BOW = `${RARE_BOW}--------\nNote: ~b/o 10 divine\n`;

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** Gives a widget of the saved config new fields and starts the app again with it. */
async function restartWith(
  page: Page,
  host: FakeHost,
  wmType: string,
  fields: Record<string, unknown>,
) {
  await loseFocus(page);
  await expect
    .poll(() =>
      host.received.some((event) => event.name === "CLIENT->MAIN::save-config"),
    )
    .toBe(true);
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") throw new Error("no config");
  const config = JSON.parse(saved.payload.contents);
  Object.assign(
    config.widgets.find((w: { wmType: string }) => w.wmType === wmType),
    fields,
  );
  host.config = JSON.stringify(config);
  await host.restart(page);
}

const stashSearches = (host: FakeHost) =>
  host.received.filter(
    (event) =>
      event.name === "CLIENT->MAIN::user-action" &&
      event.payload.action === "stash-search",
  );

test("the item hotkeys open the item's pages or search the stash without showing a window", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  const encoded = encodeURIComponent(RARE_BOW);

  host.copyItem(RARE_BOW, { target: "open-poedb" });
  await expect
    .poll(opened)
    .toEqual(["https://poe2db.tw/us/Bows#ModifiersCalc"]);

  host.copyItem(RARE_BOW, { target: "open-craft-of-exile" });
  await expect
    .poll(async () => (await opened()).at(-1))
    .toBe(`https://craftofexile.com/?game=poe2&eimport=${encoded}`);

  host.copyItem(RARE_BOW, { target: "open-filterblade" });
  await expect
    .poll(async () => (await opened()).at(-1))
    .toBe(`https://filterblade.xyz/?game=Poe2&importItem=${encoded}`);

  host.copyItem(RARE_BOW, { target: "search-similar" });
  await expect
    .poll(() => stashSearches(host).at(-1))
    .toEqual({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "stash-search", text: '"Rider Bow"' },
    });

  // without a price note there is nothing to search for; by default the name follows the note
  const searches = stashSearches(host).length;
  host.copyItem(RARE_BOW, { target: "search-same-priced" });
  host.copyItem(NOTED_BOW, { target: "search-same-priced" });
  await expect.poll(() => stashSearches(host).length).toBe(searches + 1);
  expect(stashSearches(host).at(-1)).toEqual({
    name: "CLIENT->MAIN::user-action",
    payload: {
      action: "stash-search",
      text: '"~b/o 10 divine""Rider Bow"',
    },
  });

  // none of them showed the item check
  await expect(page.getByRole("button", { name: "wiki" })).toBeHidden();
  await expect(page.getByRole("button", { name: "poedb" })).toBeHidden();

  // the item check's setting leaves the name out
  await restartWith(page, host, "item-check", { samePricedType: "price" });
  host.copyItem(NOTED_BOW, { target: "search-same-priced" });
  await expect
    .poll(() => stashSearches(host).at(-1))
    .toEqual({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "stash-search", text: '"~b/o 10 divine"' },
    });
});

test("the filter, CoE and price buttons of the item check open the pages and search the stash", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  const encoded = encodeURIComponent(RARE_BOW);
  const priceButton = page.getByRole("button", {
    name: "Find in Stash by price note, or by price note and name",
  });

  host.copyItem(RARE_BOW, { target: "item-check" });
  await page.getByRole("button", { name: "FilterBlade", exact: true }).click();
  expect((await opened()).at(-1)).toBe(
    `https://filterblade.xyz/?game=Poe2&importItem=${encoded}`,
  );
  await page.getByRole("button", { name: "CoE", exact: true }).click();
  expect((await opened()).at(-1)).toBe(
    `https://craftofexile.com/?game=poe2&eimport=${encoded}`,
  );
  // no note, no price button
  await expect(priceButton).toBeHidden();

  // a corrupted item cannot be modified
  host.copyItem(`${RARE_BOW}--------\nCorrupted\n`, { target: "item-check" });
  await expect(page.getByRole("button", { name: "poedb" })).toBeVisible();
  await expect(page.getByRole("button", { name: "CoE" })).toBeHidden();

  host.copyItem(NOTED_BOW, { target: "item-check" });
  await priceButton.click();
  await expect
    .poll(() => host.received.at(-1))
    .toEqual({
      name: "CLIENT->MAIN::user-action",
      payload: {
        action: "stash-search",
        text: '"~b/o 10 divine""Rider Bow"',
      },
    });
});

test("a left click on Trade opens the trade site's page for this search", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  const requests = host.proxied.length;

  await page.getByRole("button", { name: /^Trade/ }).click();

  expect(await opened()).toEqual([
    "https://www.pathofexile.com/trade2/search/poe2/Standard/query1",
  ]);
  // the click only opens the page: the app asks the site for nothing more
  expect(host.proxied).toHaveLength(requests);
});
