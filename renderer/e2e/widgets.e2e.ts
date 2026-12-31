import {
  test,
  expect,
  type FakeHost,
  type Locator,
  type Page,
  PRICE_OVERVIEW,
  turnBulkListingsOn,
} from "./fake-host";
import { OCR_WINDOW_TEXT, RARE_BOW } from "./items";

/** The widgets in the config the page last sent to the host to be saved. */
function savedWidgets(host: FakeHost): Array<Record<string, unknown>> {
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") return [];
  return JSON.parse(saved.payload.contents).widgets;
}

/** The shortcuts the page last asked the host to register. */
function shortcuts(host: FakeHost) {
  const pushed = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::update-host-config",
  );
  if (pushed?.name !== "CLIENT->MAIN::update-host-config") return [];
  return pushed.payload.shortcuts;
}

/** What the page asked the host to do in the game: a stash search for each click on an entry. */
const userActions = (host: FakeHost) =>
  host.received
    .filter((event) => event.name === "CLIENT->MAIN::user-action")
    .map((event) => event.payload);

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** The widget that is or holds `part`, found again by its id: it stays the same widget while its content changes. */
async function widgetOf(part: Locator) {
  const id = await part
    .locator('xpath=ancestor-or-self::*[starts-with(@id, "widget-")]')
    .getAttribute("id");
  return part.page().locator(`[id="${id}"]`);
}

/** Moves the pointer over a widget, which shows its hide, edit, move and delete buttons. */
const pointAt = (widget: Locator) =>
  widget.locator(":scope > div").first().hover();

const action = (
  widget: Locator,
  name: "hide" | "edit" | "move" | "done" | "hold to delete",
) => widget.getByRole("button", { name, exact: true });

const inMenu = (page: Page, title: string) =>
  page.getByRole("button", { name: title, exact: true });

/** Adds a widget from the "add widget…" list behind the last button of the menu. */
async function addWidget(page: Page, name: string) {
  // the list opens under the pointer and closes when the pointer leaves it
  await page.locator("button:has(i.fa-ellipsis-h)").hover();
  await page.getByRole("button", { name, exact: true }).click();
  await page.mouse.move(0, 0);
  await expect(page.getByText("add widget…")).toBeHidden();
  return await widgetOf(page.locator('[id^="widget-"]').last());
}

/** Opens the stash search "Map rolling", which the default config has, and gives the widget. */
async function showMapRolling(page: Page) {
  await inMenu(page, "Map rolling").click();
  return await widgetOf(
    page.getByRole("button", { name: "Pack Size", exact: true }),
  );
}

test("a widget shown from the menu leaves the menu until it is hidden, and both are saved", async ({
  page,
  host,
}) => {
  const entry = page.getByRole("button", { name: "Pack Size", exact: true });
  const wants = () =>
    savedWidgets(host).find((widget) => widget.wmTitle === "Map rolling")
      ?.wmWants;
  await expect(entry).toBeHidden();

  const widget = await showMapRolling(page);
  await expect(entry).toBeVisible();
  // the menu lists only the widgets that are hidden
  await expect(inMenu(page, "Map rolling")).toBeHidden();
  await loseFocus(page);
  await expect.poll(wants).toBe("show");

  await pointAt(widget);
  await action(widget, "hide").click();
  await expect(entry).toBeHidden();
  await expect(inMenu(page, "Map rolling")).toBeVisible();
  await loseFocus(page);
  await expect.poll(wants).toBe("hide");
});

test('with "Show button for active widgets" on, the menu button of a shown widget hides it', async ({
  page,
  host,
}) => {
  const menu = await widgetOf(
    page.getByPlaceholder(/^Paste the item text here/),
  );
  await pointAt(menu);
  await action(menu, "edit").click();
  await page
    .getByRole("switch", { name: "Show button for active widgets" })
    .click();
  await action(menu, "edit").click();

  const entry = page.getByRole("button", { name: "Pack Size", exact: true });
  await inMenu(page, "Map rolling").click();
  await expect(entry).toBeVisible();
  await expect(inMenu(page, "Map rolling")).toBeVisible();

  await inMenu(page, "Map rolling").click();
  await expect(entry).toBeHidden();
  await loseFocus(page);
  await expect
    .poll(() => savedWidgets(host).find((widget) => widget.wmType === "menu"))
    .toMatchObject({ alwaysShow: true });
});

test("the buttons over a widget say that delete needs a hold, and move says done while moving", async ({
  page,
}) => {
  const widget = await showMapRolling(page);
  await pointAt(widget);
  await expect(action(widget, "hold to delete")).toBeVisible();
  await expect(action(widget, "done")).toBeHidden();

  await action(widget, "move").click();
  await expect(action(widget, "done")).toBeVisible();
  await expect(action(widget, "move")).toBeHidden();
  await action(widget, "done").click();
  await expect(action(widget, "move")).toBeVisible();
});

test("every button of the menu has a name, and the paste box says what to paste", async ({
  page,
}) => {
  await expect(
    page.getByRole("button", { name: "Settings - Exile Emporium" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Item search" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "More widgets" }),
  ).toBeVisible();
  await expect(
    page.getByPlaceholder(/^Paste the item text here/),
  ).toBeVisible();
});

test("a new notepad does not overlap the menu", async ({ page }) => {
  const menu = await widgetOf(page.locator("button:has(i.fa-ellipsis-h)"));
  const notepad = await addWidget(page, "Notepad");

  const menuBox = (await menu.locator(":scope > div").first().boundingBox())!;
  const notepadBox = (await notepad
    .locator(":scope > div")
    .first()
    .boundingBox())!;
  const overlaps =
    notepadBox.x < menuBox.x + menuBox.width &&
    menuBox.x < notepadBox.x + notepadBox.width &&
    notepadBox.y < menuBox.y + menuBox.height &&
    menuBox.y < notepadBox.y + notepadBox.height;
  expect(overlaps).toBe(false);
});

test("a notepad added from the menu keeps its text, and a one second press on delete removes it", async ({
  page,
  host,
}) => {
  const savedNotepads = () =>
    savedWidgets(host).filter((widget) => widget.wmType === "notepad");

  const notepad = await addWidget(page, "Notepad");
  const notes = notepad.getByPlaceholder("Type your notes here…");
  await notes.fill("a made-up note");
  await loseFocus(page);
  await expect.poll(savedNotepads).toMatchObject([
    {
      wmTitle: "Notepad",
      wmWants: "show",
      notepadBody: "a made-up note",
    },
  ]);

  // the clock is stopped for timers started from here on: time passes only with runFor
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await pointAt(notepad);
  await action(notepad, "hold to delete").hover();
  // a short press does not delete
  await page.mouse.down();
  await page.clock.runFor(900);
  await page.mouse.up();
  await page.clock.runFor(900);
  await expect(notes).toBeVisible();

  await page.mouse.down();
  await page.clock.runFor(1000);
  await expect(notepad).toHaveCount(0);
  await page.mouse.up();
  await loseFocus(page);
  await expect.poll(savedNotepads).toEqual([]);
});

test("the stopwatch counts while it runs, keeps its time while paused and resets to zero", async ({
  page,
  host,
}) => {
  await page.clock.install();
  const stopwatch = await addWidget(page, "Stopwatch");
  const face = stopwatch.getByText(/^\d\d:\d\d:\d\d$/);
  const paused = stopwatch.getByText("paused");
  // the buttons show while the pointer is over the stopwatch
  const press = async (icon: "play" | "pause" | "redo") => {
    await pointAt(stopwatch);
    await stopwatch.locator(`button:has(i.fa-${icon})`).click();
  };
  await expect(face).toHaveText("00:00:00");
  await expect(paused).toBeVisible();
  await page.clock.pauseAt(Date.now() + 1000);

  await press("play");
  await expect(paused).toBeHidden();
  await page.clock.runFor(65_000);
  // the display follows once a second, so it shows this second or the one before
  await expect(face).toHaveText(/^00:01:0[45]$/);
  await press("pause");
  await expect(face).toHaveText("00:01:05");
  await page.clock.runFor(30_000);
  await expect(face).toHaveText("00:01:05");

  // pausing reads the clock: two half seconds make a second, though the display's tick comes in only one of them
  await press("play");
  await page.clock.runFor(500);
  await press("pause");
  await press("play");
  await page.clock.runFor(500);
  await press("pause");
  await expect(face).toHaveText("00:01:06");

  // its hotkey, as the host reports the press
  const wmId = (await stopwatch.getAttribute("id"))!.slice("widget-".length);
  const pressHotkey = () =>
    host.emit({
      name: "MAIN->CLIENT::widget-action",
      payload: { target: `stopwatch-start-stop:${wmId}` },
    });
  pressHotkey();
  await expect(paused).toBeHidden();
  await page.clock.runFor(3_600_000);
  pressHotkey();
  await expect(paused).toBeVisible();
  await expect(face).toHaveText("01:01:06");

  await press("redo");
  await expect(face).toHaveText("00:00:00");
});

test("the stopwatch buttons have titles", async ({ page }) => {
  const stopwatch = await addWidget(page, "Stopwatch");
  await pointAt(stopwatch);
  await expect(stopwatch.locator("button:has(i.fa-play)")).toHaveAttribute(
    "title",
    "Start and Pause",
  );
  await expect(stopwatch.locator("button:has(i.fa-redo)")).toHaveAttribute(
    "title",
    "Reset",
  );
});

test("the image strip shows an image full size under the pointer; an added image is uploaded and saved", async ({
  page,
  host,
}) => {
  const sheet = page.locator('img[src$="/images/syndicate.jpg"]');
  const strip = await widgetOf(sheet);
  const added = strip.locator('img[src^="/uploads/"]');
  const onePixelPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  );

  await inMenu(page, "Cheat sheets").click();
  await expect(sheet).toHaveCount(1);
  await strip.locator("img").hover();
  // a second, full size copy is drawn over the overlay
  await expect(sheet).toHaveCount(2);

  await action(strip, "edit").click();
  await expect(sheet).toHaveCount(1);
  await strip.getByPlaceholder("widget title").fill("Boss notes");
  await strip.locator('input[type="file"]').setInputFiles({
    name: "notes.png",
    mimeType: "image/png",
    buffer: onePixelPng,
  });
  await expect(added).toHaveJSProperty("naturalWidth", 1);
  // the first image has the remove button of the default cheat sheet
  await strip.locator("button:has(i.fa-times)").first().click();
  await expect(strip.locator("img")).toHaveCount(1);
  await pointAt(strip);
  await action(strip, "edit").click();
  await expect(strip.getByText("Boss notes")).toBeVisible();

  // the config names the image as the host stored it
  const [stored] = host.uploads.keys();
  await loseFocus(page);
  await expect
    .poll(() =>
      savedWidgets(host).find((widget) => widget.wmType === "image-strip"),
    )
    .toMatchObject({ wmTitle: "Boss notes", images: [{ id: 2, url: stored }] });
});

test("the item search asks for three letters before it searches, and says too many only when a search finds too many", async ({
  page,
}) => {
  // an untitled widget is named by its type
  await page.getByRole("button", { name: "Item search", exact: true }).click();
  const search = page.getByPlaceholder("Search by name…");
  const tooShort = page.getByText("Type at least 3 letters of an item name.");
  const tooMany = page.getByText("Too many items found");
  await expect(tooShort).toBeVisible();
  await expect(tooMany).toBeHidden();
  await search.fill("or");
  await expect(tooShort).toBeVisible();
  await search.fill("orb");
  await expect(tooShort).toBeHidden();
  await expect(tooMany).toBeVisible();
});

test("an item found by name in the item search shows its price and is price checked with a click", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  await page.getByRole("button", { name: "Item search", exact: true }).click();
  const search = page.getByPlaceholder("Search by name…");
  await search.fill("nothing has this name");
  await expect(page.getByText("No items found.")).toBeVisible();

  const picked = page.getByRole("button", { name: /Orb of Alchemy/ });
  // an item keeps the price it had when it was picked, and has none before the prices arrived: pick it again until it has one
  await expect(async () => {
    await page.getByRole("button", { name: "Reset items" }).click();
    await search.fill("orb of alch");
    await page.getByRole("button", { name: "Select", exact: true }).click();
    await expect(search).toHaveValue("");
    // the price service lists it at 0.01 divine, with 300 exalted to a divine
    await expect(picked).toContainText("3 exalted", { timeout: 1000 });
  }).toPass();

  await picked.click();
  await expect(page.getByText("Last 7 days")).toBeVisible();
  await expect(page.getByText("7 / 2")).toBeVisible();
});

test("a stash search entry sends its text to the host, once for each click", async ({
  page,
  host,
}) => {
  await inMenu(page, "Dump sorting").click();
  await page.getByRole("button", { name: "Waystones", exact: true }).click();
  await page.getByRole("button", { name: "Currency", exact: true }).click();

  await expect
    .poll(() => userActions(host))
    .toEqual([
      { action: "stash-search", text: "Waystone" },
      { action: "stash-search", text: "Currency" },
    ]);
});

test("a stash search edited in its settings shows the new entries and is saved", async ({
  page,
  host,
}) => {
  const widget = await showMapRolling(page);
  await pointAt(widget);
  await action(widget, "edit").click();
  await page.getByPlaceholder("widget title").fill("Waystones");
  // the first entry has no search text: it is the heading of the first column
  await page.getByPlaceholder("friendly name").first().fill("Loot");
  await page.getByPlaceholder("friendly name").nth(1).fill("Rarity");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page
    .getByPlaceholder("search text or regex")
    .last()
    .fill('"A made-up modifier"');
  // other entries of the list are 20 characters long too
  await expect(
    page.getByText("20 / 250", { exact: true }).last(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(widget.getByText("Waystones")).toBeVisible();
  await expect(widget.getByText("Loot", { exact: true })).toBeVisible();
  await expect(widget.getByRole("button", { name: "Loot" })).toHaveCount(0);
  await expect(
    widget.getByRole("button", { name: '"A made-up modifier"' }),
  ).toBeVisible();
  // the friendly name is only a label: the search text is what is sent
  await widget.getByRole("button", { name: "Rarity", exact: true }).click();
  await expect
    .poll(() => userActions(host))
    .toEqual([{ action: "stash-search", text: '"Item Rarity"' }]);

  await loseFocus(page);
  await expect
    .poll(
      () =>
        savedWidgets(host).find((saved) => saved.wmTitle === "Waystones")
          ?.entries,
    )
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 1, name: "Loot", text: "" }),
        expect.objectContaining({
          id: 2,
          name: "Rarity",
          text: '"Item Rarity"',
        }),
        expect.objectContaining({ name: "", text: '"A made-up modifier"' }),
      ]),
    );
});

test('a stash search hotkey is registered with the host only while "Keys" is on', async ({
  page,
  host,
}) => {
  // F8 is free in the default config: the host drops a hotkey that two actions share
  const hotkey = {
    shortcut: "F8",
    action: { type: "stash-search", text: '"Item Rarity"' },
  };
  const widget = await showMapRolling(page);
  const keys = widget.getByRole("switch", { name: "Keys" });
  await expect(keys).toBeHidden();
  expect(shortcuts(host)).not.toContainEqual(hotkey);

  await pointAt(widget);
  await action(widget, "edit").click();
  await page.getByPlaceholder("Not Set").first().click();
  await page.keyboard.press("F8");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(widget.getByText("F8", { exact: true })).toBeVisible();
  await expect.poll(() => shortcuts(host)).toContainEqual(hotkey);

  await keys.click();
  await expect(widget.getByText("F8", { exact: true })).toBeHidden();
  await expect.poll(() => shortcuts(host)).not.toContainEqual(hotkey);
});

test.describe("in the overlay window", () => {
  // by this user agent the page takes itself for the overlay window; only then it obeys MAIN->OVERLAY::* events
  test.use({ userAgent: "Mozilla/5.0 Chrome/130.0.0.0 Electron/33.0.0" });

  test("the delve grid hotkey draws the grid over the game, and opening the overlay hides it", async ({
    page,
    host,
  }) => {
    const cells = page.locator("div.border.border-gray-600:visible");
    const pressHotkey = () =>
      host.emit({
        name: "MAIN->CLIENT::widget-action",
        payload: { target: "delve-grid" },
      });
    // what the page last told the host about drawing the overlay window
    const windowShown = () =>
      host.received.findLast(
        (event) => event.name === "OVERLAY->MAIN::render-state",
      )?.payload;

    await expect(cells).toHaveCount(0);
    pressHotkey();
    // 9 rows of 11 cells
    await expect(cells).toHaveCount(99);
    // a cell is 97 px in a 1080 px high game window; the test window is 900 px high
    await expect(cells.first()).toHaveCSS("width", "81px");
    await expect.poll(windowShown).toEqual({ shouldShow: true });

    pressHotkey();
    await expect(cells).toHaveCount(0);
    await expect.poll(windowShown).toEqual({ shouldShow: false });

    pressHotkey();
    await expect(cells).toHaveCount(99);
    host.emit({
      name: "MAIN->OVERLAY::focus-change",
      payload: { overlay: true, game: false, usingHotkey: true },
    });
    await expect(cells).toHaveCount(0);
    await expect(
      page.getByPlaceholder(/^Paste the item text here/),
    ).toBeVisible();
  });

  test("the ready card names the keys that are set, with the keycap first", async ({
    page,
    host,
  }) => {
    host.emit({
      name: "MAIN->OVERLAY::overlay-attached",
      payload: { gameVersion: "poe2" },
    });
    const card = page
      .getByText("Is ready and running in background")
      .locator("..");
    await expect(card.locator("kbd")).toHaveText(["Shift + Space", "Ctrl + D"]);
    await expect(card).toContainText("Overlay");
    await expect(card).toContainText("Price check");
    await expect(
      page.getByText("This is a Path of Exile 1 window"),
    ).toBeHidden();
  });

  test("a Path of Exile 1 window gets a warning, once per run", async ({
    page,
    host,
  }) => {
    const attach = () =>
      host.emit({
        name: "MAIN->OVERLAY::overlay-attached",
        payload: { gameVersion: "poe1" },
      });
    const warning = page.getByText("This is a Path of Exile 1 window");
    const ready = page.getByText("Is ready and running in background");
    await page.clock.install();

    attach();
    await expect(warning).toBeVisible();
    await expect(page.getByText("use Awakened PoE Trade")).toBeVisible();
    await expect(ready).toBeHidden();
    // it stays longer than the 4 seconds of the ready card
    await page.clock.fastForward(8000);
    await expect(warning).toBeVisible();
    await page.clock.fastForward(8000);
    await expect(warning).toBeHidden();

    attach();
    await expect(ready).toBeVisible();
    await expect(warning).toBeHidden();
  });
});

// The currency rates widget shows what the price data already holds. The fake
// host's data: 1 divine = 300 exalted = 40 chaos.
const RATES_TITLE: Record<string, string> = {
  en: "Currency rates",
  de: "Währungskurse",
  ru: "Курсы валют",
  th: "อัตราแลกเปลี่ยน",
};

/** The price service's files, which the app asks for to price an item. */
const priceRequests = (host: FakeHost) =>
  host.proxied.filter((request) =>
    request.url.startsWith("api.exiledexchange2.dev/"),
  ).length;

/** Starts the app again with the currency rates widget shown or hidden, in `language`. */
async function restartWithRates(
  page: Page,
  host: FakeHost,
  { shown, language = "en" }: { shown: boolean; language?: string },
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
  config.language = language;
  config.widgets.find(
    (widget: { wmType: string }) => widget.wmType === "currency-rates",
  ).wmWants = shown ? "show" : "hide";
  host.config = JSON.stringify(config);
  await host.restart(page);
}

const ratesWidget = (page: Page, language = "en") =>
  widgetOf(page.getByText(RATES_TITLE[language], { exact: true }));

test("the currency rates widget is in the menu, shows from it, and is saved", async ({
  page,
  host,
}) => {
  const entry = page.getByRole("button", { name: /^Currency rates/ });
  await expect(entry).toBeVisible();
  await expect(page.getByText("Currency rates", { exact: true })).toBeHidden();

  await entry.click();
  const widget = await ratesWidget(page);
  await expect(widget.locator(".widget-default-style")).toBeVisible();
  await expect(entry).toBeHidden();
  await loseFocus(page);
  await expect
    .poll(
      () =>
        savedWidgets(host).find((w) => w.wmType === "currency-rates")?.wmWants,
    )
    .toBe("show");

  await pointAt(widget);
  await action(widget, "hide").click();
  await expect(entry).toBeVisible();
});

test("the currency rates widget starts at the left edge, between 0.35 and 0.75 of the height, clear of the menu", async ({
  page,
  host,
}) => {
  await restartWithRates(page, host, { shown: true });
  const widget = await ratesWidget(page);
  const box = (await widget.locator(":scope > div").first().boundingBox())!;
  const menu = (await (
    await widgetOf(page.locator("button:has(i.fa-ellipsis-h)"))
  )
    .locator(":scope > div")
    .first()
    .boundingBox())!;
  const height = page.viewportSize()!.height;
  expect(box.x).toBeLessThan(40);
  expect(box.y).toBeGreaterThan(0.35 * height);
  expect(box.y + box.height).toBeLessThan(0.75 * height);
  expect(box.y).toBeGreaterThan(menu.y + menu.height);
});

test("the currency rates widget shows the rates of the loaded prices, the league and when they were loaded", async ({
  page,
  host,
}) => {
  await restartWithRates(page, host, { shown: true });
  const widget = await ratesWidget(page);
  await expect(widget.getByText("1 : 300")).toBeVisible();
  await expect(widget.getByText("1 : 40", { exact: true })).toBeVisible();
  await expect(widget.getByText("1 : 8", { exact: true })).toBeVisible();
  // the first currency of a row, then the ratio, then the second one
  const rows = widget.locator("div:has(> img)");
  await expect(rows).toHaveCount(3);
  const names = await rows.evaluateAll((elements) =>
    elements.map((row) =>
      [...row.querySelectorAll("img")].map((img) => img.alt),
    ),
  );
  expect(names).toEqual([
    ["Divine Orb", "Exalted Orb"],
    ["Divine Orb", "Chaos Orb"],
    ["Chaos Orb", "Exalted Orb"],
  ]);
  await expect(widget.getByText("Standard", { exact: true })).toBeVisible();
  await expect(widget.getByText(/^Updated \d{1,2}:\d{2}/)).toBeVisible();
});

test("the currency rates widget leaves out a row whose rate is missing", async ({
  page,
  host,
}) => {
  host.onProxy(/overviewData/, (route) =>
    route.fulfill({
      json: {
        ...PRICE_OVERVIEW,
        core: { ...PRICE_OVERVIEW.core, rates: { exalted: 300 } },
      },
    }),
  );
  await restartWithRates(page, host, { shown: true });
  const widget = await ratesWidget(page);

  await expect(widget.getByText("1 : 300")).toBeVisible();
  await expect(widget.locator("div:has(> img)")).toHaveCount(1);
});

test("the currency rates widget says in words that a league has no price data", async ({
  page,
  host,
}) => {
  host.onProxy(/overviewData/, (route) =>
    route.fulfill({ status: 404, body: "<html>Not Found</html>" }),
  );
  await restartWithRates(page, host, { shown: true });
  const widget = await ratesWidget(page);

  await expect(widget.getByText("No price data")).toBeVisible();
  await expect(widget.locator("img")).toHaveCount(0);
  await expect(widget.getByText(/^Updated/)).toBeHidden();
});

test("the currency rates widget says in words that the prices are loading", async ({
  page,
  host,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  host.onProxy(/overviewData/, async (route) => {
    await held;
    await route.fulfill({ json: PRICE_OVERVIEW });
  });
  await restartWithRates(page, host, { shown: true });
  const widget = await ratesWidget(page);

  await expect(widget.getByText("Loading prices…")).toBeVisible();

  release();
  await expect(widget.getByText("1 : 300")).toBeVisible();
  await expect(widget.getByText("Loading prices…")).toBeHidden();
});

test("a start asks the price service for the same files with the currency rates widget shown or hidden", async ({
  page,
  host,
}) => {
  const entry = page.getByRole("button", { name: /^Currency rates/ });
  // a hidden widget stays in the page, so its rows show when the data is in
  const loaded = page.getByText("1 : 300");
  /** The requests of one start with the widget `shown`, then a show, a hide and a price check. */
  const requestsOfAStart = async (shown: boolean) => {
    // the previous start's load is over, so none of its requests count here
    await expect(loaded).toBeAttached();
    const before = priceRequests(host);
    await restartWithRates(page, host, { shown });
    await expect(loaded).toBeAttached();
    const widget = await ratesWidget(page);
    if (!shown) await entry.click();
    await pointAt(widget);
    await action(widget, "hide").click();
    await entry.click();
    host.copyItem(RARE_BOW);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText("5 exalted")).toBeVisible();
    return priceRequests(host) - before;
  };

  const hidden = await requestsOfAStart(false);
  // one load of the price data is three files
  expect(hidden).toBe(3);
  expect(await requestsOfAStart(true)).toBe(hidden);
});

test("the currency rates widget writes the update time as the app's language does", async ({
  page,
  host,
}) => {
  // the browser's own language is English, which would write "7:22 AM"
  await restartWithRates(page, host, { shown: true, language: "de" });
  const widget = await ratesWidget(page, "de");
  await expect(widget.getByText(/^Aktualisiert \d{2}:\d{2}$/)).toBeVisible();
});

for (const language of ["de", "ru", "th"]) {
  test(`${language}: nothing in the currency rates widget is cut off, and every row is one line`, async ({
    page,
    host,
  }) => {
    await restartWithRates(page, host, { shown: true, language });
    const widget = await ratesWidget(page, language);
    const frame = widget.locator(".widget-default-style");

    await expect(widget.locator("img")).toHaveCount(6);

    const frameBox = (await frame.boundingBox())!;
    const inside = (box: {
      x: number;
      y: number;
      width: number;
      height: number;
    }) => {
      expect(box.x).toBeGreaterThanOrEqual(frameBox.x);
      expect(box.x + box.width).toBeLessThanOrEqual(
        frameBox.x + frameBox.width,
      );
      expect(box.y + box.height).toBeLessThanOrEqual(
        frameBox.y + frameBox.height,
      );
    };
    const rows = widget.locator("div:has(> img)");
    for (let i = 0; i < 3; i++) {
      const row = rows.nth(i);
      const first = (await row.locator("img").first().boundingBox())!;
      const last = (await row.locator("img").last().boundingBox())!;
      const ratio = (await row.locator("span").boundingBox())!;
      // the icons and the ratio are on one line, in this order
      expect(Math.abs(first.y - last.y)).toBeLessThan(2);
      expect(
        Math.abs(first.y + first.height / 2 - (ratio.y + ratio.height / 2)),
      ).toBeLessThan(4);
      expect(first.x + first.width).toBeLessThanOrEqual(ratio.x);
      expect(ratio.x + ratio.width).toBeLessThanOrEqual(last.x);
      inside(first);
      inside(last);
    }
    // every text fits: nothing is truncated and each line is one line of text
    const texts = widget.locator(
      "div.text-center, div.text-center > div, span",
    );
    const cut = await texts.evaluateAll((elements) =>
      elements.filter((el) => el.scrollWidth > el.clientWidth),
    );
    expect(cut).toHaveLength(0);
    for (const line of await widget.locator("div.text-center > div").all()) {
      const box = (await line.boundingBox())!;
      expect(box.height).toBeLessThan(24);
      inside(box);
    }
  });
}

/** Starts the app again from the config the page saved last. */
async function restartFromSaved(page: Page, host: FakeHost) {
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
  host.config = saved.payload.contents;
  await host.restart(page);
}

/** Drags a widget by the handle at its own anchor to `target`, in the move mode of its buttons. */
async function dragTo(
  page: Page,
  widget: Locator,
  target: { x: number; y: number },
) {
  await pointAt(widget);
  await action(widget, "move").click();
  // the handle at the widget's own anchor is the one with the active style
  const handle = widget.locator('div[class*="mover"][class*="active"]');
  const start = (await handle.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 5 });
  await page.mouse.up();
  await pointAt(widget);
  await action(widget, "done").click();
}

test("a deleted stash search no longer has its hotkey registered", async ({
  page,
  host,
}) => {
  const hotkey = {
    shortcut: "F8",
    action: { type: "stash-search", text: '"Item Rarity"' },
  };
  const savedTitles = () => savedWidgets(host).map((w) => w.wmTitle);
  await page.clock.install();
  const widget = await showMapRolling(page);
  await pointAt(widget);
  await action(widget, "edit").click();
  await page.getByPlaceholder("Not Set").first().click();
  await page.keyboard.press("F8");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(widget.getByText("F8", { exact: true })).toBeVisible();
  await expect.poll(() => shortcuts(host)).toContainEqual(hotkey);
  await loseFocus(page);
  await expect.poll(savedTitles).toContain("Map rolling");

  await page.clock.pauseAt(Date.now() + 1000);
  await pointAt(widget);
  await action(widget, "hold to delete").hover();
  await page.mouse.down();
  await page.clock.runFor(1000);
  await expect(widget).toHaveCount(0);
  await page.mouse.up();

  await expect.poll(() => shortcuts(host)).not.toContainEqual(hotkey);
  await loseFocus(page);
  await expect.poll(savedTitles).not.toContain("Map rolling");
});

test("the menu paste box price checks with Ctrl+Enter or Cmd+Enter and not while it is blank", async ({
  page,
}) => {
  const box = page.getByPlaceholder(/^Paste the item text here/);
  const menu = await widgetOf(box);
  const priceCheck = menu.getByRole("button", {
    name: "Price check",
    exact: true,
  });
  const bow = page.getByText("Category: Bow");
  await expect(priceCheck).toBeDisabled();
  await box.fill("   ");
  await expect(priceCheck).toBeDisabled();
  // a blank text is kept in the box and no price check opens
  await box.press("Control+Enter");
  await expect(box).toHaveValue("   ");
  await expect(bow).toBeHidden();

  await box.fill(RARE_BOW);
  await expect(priceCheck).toBeEnabled();
  await box.press("Control+Enter");
  await expect(bow).toBeVisible();
  await expect(box).toHaveValue("");

  await page.locator("#price-window").getByTitle("Close").click();
  await expect(bow).toBeHidden();
  await box.fill(RARE_BOW);
  await box.press("Meta+Enter");
  await expect(bow).toBeVisible();
  await expect(box).toHaveValue("");
});

// a 1 by 1 and a 2 by 1 picture: the width tells which one a strip shows
const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const TWO_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAD0lEQVR4nGP4z8DA8J8BAAf/Af8Bf4mnAAAAAElFTkSuQmCC",
  "base64",
);

/** Adds an image strip, moves it when asked, and opens its edit mode with a title. */
async function addTitledStrip(
  page: Page,
  title: string,
  movedTo?: { x: number; y: number },
) {
  const strip = await addWidget(page, "Image strip");
  // a new strip is drawn at the top, where an open strip would cover the menu's list
  if (movedTo) await dragTo(page, strip, movedTo);
  await pointAt(strip);
  await action(strip, "edit").click();
  await strip.getByPlaceholder("widget title").fill(title);
  return strip;
}

const uploaded = (strip: Locator) => strip.locator('img[src^="/uploads/"]');

test("a second image strip added from the menu gets its own uploaded picture, kept after a restart", async ({
  page,
  host,
}) => {
  const first = await addTitledStrip(page, "Strip A", { x: 300, y: 700 });
  await first.locator('input[type="file"]').setInputFiles({
    name: "a.png",
    mimeType: "image/png",
    buffer: ONE_PIXEL_PNG,
  });
  await expect(uploaded(first)).toHaveJSProperty("naturalWidth", 1);
  await action(first, "edit").click();

  const second = await addTitledStrip(page, "Strip B");
  await second.locator('input[type="file"]').setInputFiles({
    name: "b.png",
    mimeType: "image/png",
    buffer: TWO_PIXEL_PNG,
  });
  await expect(uploaded(second)).toHaveJSProperty("naturalWidth", 2);
  // the first strip did not get it
  await expect(uploaded(first)).toHaveJSProperty("naturalWidth", 1);
  await action(second, "edit").click();
  expect(host.uploads.size).toBe(2);

  await restartFromSaved(page, host);
  const strips = [
    await widgetOf(page.getByText("Strip A", { exact: true })),
    await widgetOf(page.getByText("Strip B", { exact: true })),
  ];
  await expect(uploaded(strips[0])).toHaveJSProperty("naturalWidth", 1);
  await expect(uploaded(strips[1])).toHaveJSProperty("naturalWidth", 2);
});

test("the choose file label of a second image strip being edited adds the picture to that strip", async ({
  page,
}) => {
  const first = await addTitledStrip(page, "Strip A", { x: 300, y: 700 });
  const second = await addTitledStrip(page, "Strip B");

  const chooser = page.waitForEvent("filechooser");
  await second.locator("label").click();
  await (
    await chooser
  ).setFiles({
    name: "b.png",
    mimeType: "image/png",
    buffer: TWO_PIXEL_PNG,
  });

  await expect(uploaded(second)).toHaveCount(1);
  await expect(uploaded(first)).toHaveCount(0);
});

test("a widget dragged by its handle stays where it was put after a restart", async ({
  page,
  host,
}) => {
  const size = page.viewportSize()!;
  const widget = await showMapRolling(page);
  const frame = widget.locator(":scope > div").first();
  const boxOf = async () => (await frame.boundingBox())!;
  const anchorOf = () =>
    savedWidgets(host).find((saved) => saved.wmTitle === "Map rolling")
      ?.anchor as { pos: string; x: number; y: number } | undefined;
  await loseFocus(page);
  await expect.poll(anchorOf).toBeDefined();
  const before = anchorOf()!;
  const boxBefore = await boxOf();

  const target = { x: 400, y: 500 };
  await dragTo(page, widget, target);

  const boxAfter = await boxOf();
  expect(Math.abs(boxAfter.x - boxBefore.x)).toBeGreaterThan(20);
  expect(boxAfter.x).toBeGreaterThanOrEqual(0);
  expect(boxAfter.y).toBeGreaterThanOrEqual(0);
  expect(boxAfter.x + boxAfter.width).toBeLessThanOrEqual(size.width);
  expect(boxAfter.y + boxAfter.height).toBeLessThanOrEqual(size.height);

  await loseFocus(page);
  // the anchor follows the pointer, as a share of the window
  await expect.poll(anchorOf).toMatchObject({
    pos: before.pos,
    x: expect.closeTo((target.x / size.width) * 100, 0),
    y: expect.closeTo((target.y / size.height) * 100, 0),
  });

  await restartFromSaved(page, host);
  const again = await widgetOf(
    page.getByRole("button", { name: "Pack Size", exact: true }),
  );
  const boxRestarted = (await again
    .locator(":scope > div")
    .first()
    .boundingBox())!;
  expect(boxRestarted.x).toBeCloseTo(boxAfter.x, 0);
  expect(boxRestarted.y).toBeCloseTo(boxAfter.y, 0);
});

test("gems read from the screen for the Heist are starred in the item search, and a failed read says so until a good one", async ({
  page,
  host,
}) => {
  await page.getByRole("button", { name: "Item search", exact: true }).click();
  const read = (extra: {
    paragraphs: string[];
    error?: "capture-failed" | "no-text";
  }) =>
    host.emit({
      name: "MAIN->CLIENT::ocr-text",
      payload: { target: "heist-gems", pressTime: 0, ocrTime: 0, ...extra },
    });
  const failure = page.getByText(
    "Could not capture or recognize text. Check capture permissions and OCR data.",
  );
  const gem = page.getByRole("button", { name: /Abiding Hex/ });
  await expect(gem).toHaveCount(0);

  read({ paragraphs: [], error: "capture-failed" });
  await expect(failure).toBeVisible();
  await expect(gem).toHaveCount(0);

  read({ paragraphs: [], error: "no-text" });
  await expect(
    page.getByText(
      "No text was recognized. Keep the tooltip visible and try again.",
    ),
  ).toBeVisible();
  await expect(failure).toBeHidden();

  // the game writes the quality before the gem's name
  read({ paragraphs: ["Anomalous Abiding Hex"] });
  await expect(gem).toBeVisible();
  await expect(page.getByText("No text was recognized.")).toBeHidden();
});

test("edit on the XP tracker opens its settings page; a widget with nothing to set has no edit", async ({
  page,
}) => {
  await inMenu(page, "XP").click();
  const tracker = await widgetOf(page.getByText("Exp:"));
  // this widget has one more element around it, so the pointer goes to its text
  await page.getByText("Exp:").hover();
  await action(tracker, "edit").click();
  await expect(page.getByPlaceholder(/Client\.txt$/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  for (const name of ["Currency rates", "Saved searches"]) {
    await inMenu(page, name).click();
    const widget = await widgetOf(
      page.locator(".widget-default-style").filter({ hasText: name }),
    );
    await pointAt(widget);
    await expect(action(widget, "hide")).toBeVisible();
    await expect(action(widget, "edit")).toHaveCount(0);
  }
});

test("a stopwatch can be hidden and comes back from the menu with its time", async ({
  page,
  host,
}) => {
  await page.clock.install();
  const stopwatch = await addWidget(page, "Stopwatch");
  const face = stopwatch.getByText(/^\d\d:\d\d:\d\d$/);
  await page.clock.pauseAt(Date.now() + 1000);
  await pointAt(stopwatch);
  await stopwatch.locator("button:has(i.fa-play)").click();
  await page.clock.runFor(5000);
  await expect(face).toHaveText("00:00:05");

  await pointAt(stopwatch);
  await action(stopwatch, "hide").click();
  await expect(face).toBeHidden();
  await page.clock.runFor(2000);
  // its hotkey still works while it is hidden: this one pauses it
  const wmId = (await stopwatch.getAttribute("id"))!.replace("widget-", "");
  host.emit({
    name: "MAIN->CLIENT::widget-action",
    payload: { target: `stopwatch-start-stop:${wmId}` },
  });
  await page.clock.runFor(3000);

  // two stopwatches without a title are told apart by their number
  await page.getByRole("button", { name: /^Stopwatch #\d+$/ }).click();
  await expect(face).toHaveText("00:00:07");
  await expect(stopwatch.getByText("paused")).toBeVisible();
});

/** Pastes a made-up screenshot into the element, as Ctrl+V with an image does. */
async function pastePicture(box: Locator) {
  await box.evaluate((element, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const clipboardData = new DataTransfer();
    clipboardData.items.add(
      new File([bytes], "item.png", { type: "image/png" }),
    );
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, ONE_PIXEL_PNG.toString("base64"));
}

test("a picture pasted into the menu box is sent once and its text is price checked, and needs OCR", async ({
  page,
  host,
}) => {
  const box = page.getByPlaceholder(/^Paste the item text here/);
  const hint = page.getByText("To read a picture, turn on");

  await pastePicture(box);
  await expect(hint).toBeVisible();
  expect(host.pictures).toEqual([]);

  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "Experimental screen OCR fallback" })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await pastePicture(box);
  await expect.poll(() => host.pictures).toEqual([ONE_PIXEL_PNG]);
  await expect(hint).toBeHidden();

  // what main sends once it has read the picture
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });
  await expect(page.getByText("Category: Bow")).toBeVisible();
});
