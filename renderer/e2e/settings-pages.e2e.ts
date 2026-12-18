import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

const SAVE = { name: "Save", exact: true } as const;

/** The payload of the last event of this name the page sent to the host. */
function lastPayload(host: FakeHost, name: string): Record<string, unknown> {
  const event = host.received.findLast((received) => received.name === name);
  return event?.payload as Record<string, unknown>;
}

/** The shortcuts the page last asked the host to register. */
function shortcuts(host: FakeHost) {
  const pushed = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::update-host-config",
  );
  if (pushed?.name !== "CLIENT->MAIN::update-host-config") return [];
  return pushed.payload.shortcuts;
}

const hostConfigs = (host: FakeHost) =>
  host.received.filter(
    (event) => event.name === "CLIENT->MAIN::update-host-config",
  ).length;

/** The price check settings the page last asked the host to save. */
function savedPriceCheck(host: FakeHost): Record<string, unknown> {
  const saved = lastPayload(host, "CLIENT->MAIN::save-config");
  const widgets: Array<Record<string, unknown>> = JSON.parse(
    saved.contents as string,
  ).widgets;
  return widgets.find((widget) => widget.wmType === "price-check")!;
}

async function openSettings(page: Page, pageName?: string): Promise<void> {
  // an open price check hides the menu
  const close = page.getByRole("button", { name: "Close", exact: true });
  if (await close.isVisible()) await close.click();
  await page.locator("button:has(i.fa-cog)").first().click();
  if (pageName) {
    await page.getByRole("button", { name: pageName, exact: true }).click();
  }
}

// A key press in a hotkey field is read on key up, and only while it is focused.
async function setKey(
  page: Page,
  field: ReturnType<Page["locator"]>,
  key: string,
) {
  await field.click();
  await page.keyboard.press(key);
}

test("chat commands added in settings are registered with the host, and a removed one is dropped", async ({
  page,
  host,
}) => {
  const hideout = {
    shortcut: "F5",
    action: { type: "paste-in-chat", text: "/hideout", send: true },
  };
  const added = {
    shortcut: "F7",
    action: { type: "paste-in-chat", text: "/trade 1", send: false },
  };
  expect(shortcuts(host)).toContainEqual(hideout);

  await openSettings(page, "Chat");
  const removes = page.getByRole("button", { name: "Remove", exact: true });
  const rows = await removes.count();
  await page.getByRole("button", { name: "Add command" }).click();
  await expect(removes).toHaveCount(rows + 1);
  // a row is its remove button's parent block: the text, the toggle, the key
  const newRow = removes.last().locator("xpath=ancestor::div[2]");
  await newRow.getByRole("textbox").first().fill("/trade 1");
  await newRow.getByRole("switch", { name: "press Enter" }).click();
  await setKey(page, newRow.getByRole("textbox").last(), "F7");
  await page.getByRole("button", SAVE).click();

  await expect.poll(() => shortcuts(host)).toContainEqual(added);
  expect(shortcuts(host)).toContainEqual(hideout);

  await openSettings(page, "Chat");
  await removes.first().click();
  await expect(removes).toHaveCount(rows);
  // the rows moved up: each still shows its own key
  await expect(page.getByPlaceholder("F9")).toBeVisible();
  await expect(page.getByPlaceholder("F7")).toBeVisible();
  await expect(page.getByPlaceholder("F5")).toBeHidden();
  await page.getByRole("button", SAVE).click();

  await expect.poll(() => shortcuts(host)).not.toContainEqual(hideout);
  expect(shortcuts(host)).toContainEqual(added);
});

test("a league chosen in the price check settings is the one searched", async ({
  page,
  host,
}) => {
  await openSettings(page, "Price check");
  await page.getByRole("radio", { name: /Hardcore/, disabled: false }).click();
  await page.getByRole("button", SAVE).click();

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();
  const search = host.proxied.find((request) => request.method === "POST");
  expect(search?.url).toBe("www.pathofexile.com/api/trade2/search/Hardcore");
  await expect(page.getByRole("button", { name: /Hardcore/ })).toBeVisible();

  // the list can be loaded again, also after a failure
  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) =>
    route.fulfill({ status: 503, body: "" }),
  );
  await openSettings(page, "Price check");
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  // the page's own error box (the price check behind it has one too)
  const help = page.getByText(
    "Price check an Item, and follow the instructions in the error description there.",
  );
  await expect(help).toBeVisible();
  await expect(
    page.getByRole("radio", { name: /Hardcore/, disabled: false }),
  ).toBeHidden();

  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) =>
    route.fulfill({
      json: { result: [{ id: "Standard", realm: "poe2", text: "Standard" }] },
    }),
  );
  await help
    .locator("xpath=ancestor::*[.//button[normalize-space()='Retry']][1]")
    .getByRole("button", { name: "Retry", exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: /Standard/, disabled: false }),
  ).toBeVisible();
  await expect(help).toBeHidden();
});

test("keys set on the Item info page are registered with the host, and the English-only rows go away in German", async ({
  page,
  host,
}) => {
  const targets = [
    ["Open item on wiki", "F6", "open-wiki"],
    ["Open item on PoEDB", "F7", "open-poedb"],
    ["Open base item on Craft of Exile", "F8", "open-craft-of-exile"],
    ["Open item in FilterBlade.xyz", "F10", "open-filterblade"],
    ["Find in Stash", "Shift+F6", "search-similar"],
  ] as const;
  const entry = (shortcut: string, target: string) => ({
    shortcut,
    action: { type: "copy-item", target },
  });
  const field = (label: string) =>
    page
      .getByText(label, { exact: true })
      .locator("xpath=following-sibling::*[1]");

  await openSettings(page, "Item info");
  for (const [label, key] of targets) await setKey(page, field(label), key);
  await setKey(
    page,
    page.locator("select:has(option[value='both']) + input"),
    "Shift+F7",
  );
  await page.getByRole("button", SAVE).click();

  await expect
    .poll(() => shortcuts(host))
    .toContainEqual(entry("F6", "open-wiki"));
  for (const [, key, target] of targets) {
    expect(shortcuts(host)).toContainEqual(
      entry(key.replace("+", " + "), target),
    );
  }
  expect(shortcuts(host)).toContainEqual(
    entry("Shift + F7", "search-same-priced"),
  );

  // Backspace clears an optional key
  await openSettings(page, "Item info");
  await setKey(page, field("Open item on wiki"), "Backspace");
  await page.getByRole("button", SAVE).click();
  await expect
    .poll(() => shortcuts(host))
    .not.toContainEqual(entry("F6", "open-wiki"));
  expect(shortcuts(host)).toContainEqual(entry("F7", "open-poedb"));

  // in German the rows for the English-only sites are not offered
  await openSettings(page, "General");
  await page
    .locator('select:has(option[value="en"]) >> nth=0')
    .selectOption("de");
  await page
    .getByRole("button", { name: "Gegenstandsinformationen", exact: true })
    .click();
  await expect(page.getByText("Gegenstand im Wiki öffnen")).toBeVisible();
  await expect(page.getByText("Open base item on Craft of Exile")).toBeHidden();
  await expect(page.getByText("Open item in FilterBlade.xyz")).toBeHidden();
  // the default is "both", so choose the other one
  await page.locator("select:has(option[value='both'])").selectOption("price");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();

  await expect
    .poll(() => {
      const saved = lastPayload(host, "CLIENT->MAIN::save-config");
      const widgets: Array<Record<string, unknown>> = JSON.parse(
        saved.contents as string,
      ).widgets;
      return widgets.find((widget) => widget.wmType === "item-check")
        ?.samePricedType;
    })
    .toBe("price");
});

test("turning on Client.txt reading sends the path, and turning it off keeps the XP tracker in the menu", async ({
  page,
  host,
}) => {
  const xp = page.getByRole("button", { name: "XP", exact: true });
  // today the button is there from the start, with reading off (its widget explains the frozen numbers)
  await expect(xp).toBeVisible();
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    readClientLog: false,
  });

  await openSettings(page, "General");
  await page
    .getByRole("checkbox", { name: "Allow reading of Client.txt file" })
    .click();
  await page
    .getByPlaceholder(/logs\/Client\.txt$/)
    .fill("C:/PoE/logs/Client.txt");
  await page.getByRole("button", SAVE).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({
      readClientLog: true,
      clientLog: "C:/PoE/logs/Client.txt",
    });
  await expect(xp).toBeVisible();

  await openSettings(page, "General");
  await page
    .getByRole("checkbox", { name: "Allow reading of Client.txt file" })
    .click();
  await page.getByRole("button", SAVE).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({ readClientLog: false });
  await expect(xp).toBeVisible();
});

test("turning on Client.txt reading puts back an XP tracker that an older version took out of the menu", async ({
  page,
  host,
}) => {
  // the overlay window loses the focus to the game, which is when the config is saved
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::save-config"))
    .toBeTruthy();
  const config = JSON.parse(
    lastPayload(host, "CLIENT->MAIN::save-config").contents as string,
  );
  Object.assign(
    config.widgets.find(
      (widget: { wmType: string }) => widget.wmType === "experience-tracker",
    ),
    { wmWants: "hide", wmFlags: ["menu::skip"] },
  );
  host.config = JSON.stringify(config);
  await host.restart(page);

  const xp = page.getByRole("button", { name: "XP", exact: true });
  await expect(xp).toBeHidden();

  await openSettings(page, "General");
  await page
    .getByRole("checkbox", { name: "Allow reading of Client.txt file" })
    .click();
  await page.getByRole("button", SAVE).click();

  await expect(xp).toBeVisible();
});

test("item copy mode, OCR language, key logging and stash scroll reach the host config, and the overlay key cannot be cleared", async ({
  page,
  host,
}) => {
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    itemCopyMode: "plain",
    logKeys: false,
    stashScroll: true,
    overlayKey: "Shift + Space",
  });

  await openSettings(page, "General");
  await page
    .locator('select:has(option[value="advanced"])')
    .selectOption("advanced");
  await page
    .getByRole("checkbox", { name: "Experimental screen OCR fallback" })
    .click();
  await page.locator('select:has(option[value="auto"])').selectOption("de");
  await page.getByRole("button", { name: "Debug", exact: true }).click();
  await page.getByRole("checkbox", { name: "Record all key presses" }).click();
  await page.getByRole("button", { name: "Hotkeys", exact: true }).click();
  await page.getByRole("radio", { name: "Disabled" }).click();

  // the overlay key is required: Backspace does not clear it
  const overlayKey = page
    .locator("label", { hasText: /^Overlay/ })
    .locator("xpath=following-sibling::*[1]");
  await setKey(page, overlayKey, "Backspace");
  await expect(overlayKey).toHaveAttribute("placeholder", "Press a key");
  await page.getByRole("button", { name: "General", exact: true }).click();
  await page.getByRole("button", { name: "Hotkeys", exact: true }).click();
  await expect(page.getByPlaceholder("Shift + Space")).toBeVisible();
  await page.getByRole("button", SAVE).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({
      itemCopyMode: "advanced",
      screenOcrEnabled: true,
      screenOcrLanguage: "de",
      logKeys: true,
      stashScroll: false,
      overlayKey: "Shift + Space",
    });
});

/** Sets the stat range in the price check settings, saves, and searches the bow's accuracy line. */
async function searchAccuracy(
  page: Page,
  host: FakeHost,
  range: () => Promise<void>,
) {
  await openSettings(page, "Price check");
  await range();
  await page.getByRole("button", SAVE).click();
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "57 to Accuracy Rating" }).click();
  // forced: the page rebuilds the button while Playwright checks what is under it
  await page
    .getByRole("button", { name: "Search", exact: true })
    .click({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  const search = host.proxied.findLast((request) => request.method === "POST");
  const body = search?.body as {
    query: { stats: Array<{ filters: Array<{ value: { min?: number } }> }> };
  };
  return body.query.stats[0].filters[0].value.min;
}

test("the stat range set in the price check settings is used for the search", async ({
  page,
  host,
}) => {
  const range = page
    .getByText("Fill stat values", { exact: true })
    .locator("xpath=following-sibling::*[1]//input");

  const percent = await searchAccuracy(page, host, () => range.fill("20"));
  // 57 less 20 percent
  expect(percent).toBe(45);
  await expect
    .poll(() => savedPriceCheck(host))
    .toMatchObject({ searchStatRange: 20 });

  // a value above 50 is refused: the range stays 20
  await openSettings(page, "Price check");
  await range.fill("99");
  await page.getByRole("button", SAVE).click();
  await openSettings(page, "Price check");
  await expect(range).toHaveValue("20");
});

// a second test: the app allows one search in 5 s, so each search needs its own page
test("the Exact setting in the price check settings searches a stat at its own value", async ({
  page,
  host,
}) => {
  const exact = await searchAccuracy(page, host, () =>
    page.getByRole("radio", { name: "Exact value" }).click(),
  );
  expect(exact).toBe(57);
  await expect
    .poll(() => savedPriceCheck(host))
    .toMatchObject({ searchStatRange: 0 });
});

test("the league name in the price check opens only the price check settings", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: /Change league/ }).click();

  await expect(
    page.getByRole("radio", { name: /Hardcore/, disabled: false }),
  ).toBeVisible();
  for (const name of ["Hotkeys", "General", "Quit"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeHidden();
  }
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("radio", { name: /Hardcore/, disabled: false }),
  ).toBeHidden();

  await openSettings(page);
  for (const name of ["Hotkeys", "General", "Quit"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  }
});

test("the settings x closes without saving and Quit asks the host to quit", async ({
  page,
  host,
}) => {
  const before = hostConfigs(host);
  await openSettings(page, "General");
  await page
    .getByRole("checkbox", { name: "Allow reading of Client.txt file" })
    .click();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("button", SAVE)).toBeHidden();

  await openSettings(page, "General");
  await expect(
    page.getByRole("checkbox", { name: "Allow reading of Client.txt file" }),
  ).not.toBeChecked();
  expect(hostConfigs(host)).toBe(before);

  expect(
    host.received.filter((event) => event.name === "CLIENT->MAIN::user-action"),
  ).toEqual([]);
  await page.getByRole("button", { name: "Quit", exact: true }).click();
  await expect
    .poll(() =>
      host.received.filter(
        (event) => event.name === "CLIENT->MAIN::user-action",
      ),
    )
    .toEqual([
      { name: "CLIENT->MAIN::user-action", payload: { action: "quit" } },
    ]);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  // the settings of one widget have no Quit
  await page.getByRole("button", { name: "Item search", exact: true }).click();
  const widget = page
    .getByPlaceholder("Search by name…")
    .locator("xpath=ancestor::div[.//button[normalize-space()='edit']][1]");
  await widget.hover();
  await widget.getByRole("button", { name: "edit", exact: true }).click();
  await expect(page.getByRole("button", SAVE)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Quit", exact: true }),
  ).toBeHidden();
});

test("turning on the Library feature puts its widget in the menu", async ({
  page,
  host,
}) => {
  const library = page.locator("button:has(i.fa-book)");
  await expect(library).toBeHidden();

  await openSettings(page, "General");
  await page
    .getByRole("checkbox", { name: "Enable experimental features" })
    .click();
  await page.getByRole("checkbox", { name: "Item Data Collection" }).click();
  await page.getByRole("button", SAVE).click();
  await expect(library).toBeVisible();

  await library.click();
  const widget = page
    .locator('[id^="widget-"]')
    .filter({ hasText: "Session Rolls" });
  await widget.locator(":scope > div").first().hover();
  await widget.getByRole("button", { name: "edit", exact: true }).click();
  await expect(page.getByRole("button", SAVE)).toBeVisible();
  await expect(page.getByText("Output folder", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  await openSettings(page, "General");
  await page.getByRole("checkbox", { name: "Item Data Collection" }).click();
  await page.getByRole("button", SAVE).click();
  await expect(library).toBeHidden();
  // the menu lists only closed widgets, so the button alone does not show it was taken out
  await expect
    .poll(() => {
      const saved = lastPayload(host, "CLIENT->MAIN::save-config");
      const widgets: Array<Record<string, unknown>> = JSON.parse(
        saved.contents as string,
      ).widgets;
      return widgets.find((saved) => saved.wmType === "library");
    })
    .toMatchObject({
      wmWants: "hide",
      wmFlags: expect.arrayContaining(["menu::skip"]),
    });
});
