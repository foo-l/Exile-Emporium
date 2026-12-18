import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

// by this user agent the page takes itself for the overlay window; only then it obeys MAIN->OVERLAY::* events
const ELECTRON_AGENT = "Mozilla/5.0 Chrome/130.0.0.0 Electron/33.0.0";

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** Starts the app again with the last saved config, after `change` has edited it. */
async function restartWith(
  page: Page,
  host: FakeHost,
  change: (config: Record<string, unknown>) => void,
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
  change(config);
  host.config = JSON.stringify(config);
  await host.restart(page);
}

const count = (host: FakeHost, name: string) =>
  host.received.filter((event) => event.name === name).length;
const focusGames = (host: FakeHost) => count(host, "OVERLAY->MAIN::focus-game");
const saves = (host: FakeHost) => count(host, "CLIENT->MAIN::save-config");

/**
 * Waits until the host has received everything the page sent before this call.
 * The page tells the host it was used when its window gets the focus, and the
 * socket keeps the order of what it sends.
 */
async function sentSoFar(page: Page, host: FakeHost) {
  const before = count(host, "CLIENT->MAIN::used-recently");
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect
    .poll(() => count(host, "CLIENT->MAIN::used-recently"))
    .toBeGreaterThan(before);
}

const close = (page: Page) => page.locator("#price-window").getByTitle("Close");
const bowCheck = (page: Page) => page.getByText("Category: Bow");
// the bottom right corner: the price check is drawn at the left (a browser) or in the middle (the game), and no widget is drawn there
const clickBackground = (page: Page) => {
  const { width, height } = page.viewportSize()!;
  return page.mouse.click(width - 5, height - 5);
};

test("closing the price check in a browser hides it, by the Close button and by a click on the background", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await expect(bowCheck(page)).toBeVisible();
  await close(page).click();
  await expect(bowCheck(page)).toBeHidden();

  host.copyItem(RARE_BOW);
  await expect(bowCheck(page)).toBeVisible();
  await clickBackground(page);
  await expect(bowCheck(page)).toBeHidden();

  // a browser has no game to give the focus back to
  await sentSoFar(page, host);
  expect(focusGames(host)).toBe(0);
});

test.describe("in the overlay window", () => {
  test.use({ userAgent: ELECTRON_AGENT });

  test("the Close button and a click on the background give the focus back to the game and leave the window to it", async ({
    page,
    host,
  }) => {
    host.copyItem(RARE_BOW);
    await expect(bowCheck(page)).toBeVisible();

    await close(page).click();
    await expect.poll(() => focusGames(host)).toBe(1);
    // the game's focus change, not the click, hides the window
    await expect(bowCheck(page)).toBeVisible();

    // "Close when clicking on the background" is on in the default config
    await clickBackground(page);
    await expect.poll(() => focusGames(host)).toBe(2);
    await expect(bowCheck(page)).toBeVisible();
  });

  test("a click on the background gives the focus back only with the background close setting on", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, (config) => {
      config.overlayBackgroundClose = false;
    });
    host.copyItem(RARE_BOW);
    await expect(bowCheck(page)).toBeVisible();

    await clickBackground(page);
    await sentSoFar(page, host);
    expect(focusGames(host)).toBe(0);

    await restartWith(page, host, (config) => {
      config.overlayBackgroundClose = true;
    });
    host.copyItem(RARE_BOW);
    await expect(bowCheck(page)).toBeVisible();
    await clickBackground(page);
    await expect.poll(() => focusGames(host)).toBe(1);
  });

  test("with the always close setting on, Close and a click on the background both give the focus back, whatever the background setting", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, (config) => {
      config.overlayAlwaysClose = true;
      config.overlayBackgroundClose = false;
    });
    host.copyItem(RARE_BOW);
    await expect(bowCheck(page)).toBeVisible();

    await close(page).click();
    await expect.poll(() => focusGames(host)).toBe(1);
    await clickBackground(page);
    await expect.poll(() => focusGames(host)).toBe(2);
    await expect(bowCheck(page)).toBeVisible();
  });

  test("a price check opened over the game is hidden when the game takes the focus back", async ({
    page,
    host,
  }) => {
    host.copyItem(RARE_BOW);
    host.emit({
      name: "MAIN->OVERLAY::focus-change",
      payload: { overlay: true, game: false, usingHotkey: true },
    });
    await expect(bowCheck(page)).toBeVisible();

    host.emit({
      name: "MAIN->OVERLAY::focus-change",
      payload: { overlay: false, game: true, usingHotkey: false },
    });
    await expect(bowCheck(page)).toBeHidden();
  });
});

test("closing the price check saves the config without waiting for a blur, and closing the settings does not", async ({
  page,
  host,
}) => {
  const menuButton = (name: string) =>
    page.getByRole("button", { name, exact: true });
  // an unsaved change: a shown widget
  await menuButton("Map rolling").click();
  await expect(
    page.getByRole("button", { name: "Pack Size", exact: true }),
  ).toBeVisible();
  const before = saves(host);

  await page.getByRole("button", { name: "Settings - Exile Emporium" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await sentSoFar(page, host);
  expect(saves(host)).toBe(before);

  host.copyItem(RARE_BOW);
  await expect(bowCheck(page)).toBeVisible();
  await sentSoFar(page, host);
  expect(saves(host)).toBe(before);

  await close(page).click();
  await expect(bowCheck(page)).toBeHidden();
  await expect.poll(() => saves(host)).toBe(before + 1);
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") throw new Error("no save");
  const widgets: Array<{ wmTitle: string; wmWants: string }> = JSON.parse(
    saved.payload.contents,
  ).widgets;
  expect(widgets.find((w) => w.wmTitle === "Map rolling")?.wmWants).toBe(
    "show",
  );
});

test("a config saved by another window closes the settings and is applied", async ({
  page,
  host,
}) => {
  await restartWith(page, host, () => {});
  const saved = JSON.parse(host.config!);
  const settings = page.getByRole("button", { name: "Save", exact: true });
  const german = JSON.stringify({ ...saved, language: "de" });

  await page.getByRole("button", { name: "Settings - Exile Emporium" }).click();
  await expect(settings).toBeVisible();
  host.emit({
    name: "MAIN->CLIENT::config-changed",
    payload: { contents: german },
  });
  await expect(settings).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Einstellungen - Exile Emporium" }),
  ).toBeVisible();
});

test.describe("in the overlay window, with the game", () => {
  test.use({ userAgent: ELECTRON_AGENT });

  test("widgets hide when the game takes the focus or hides its interface, and a running stopwatch stays", async ({
    page,
    host,
  }) => {
    const windowShown = () =>
      host.received.findLast(
        (event) => event.name === "OVERLAY->MAIN::render-state",
      )?.payload;
    const focus = (overlay: boolean, game: boolean) =>
      host.emit({
        name: "MAIN->OVERLAY::focus-change",
        payload: { overlay, game, usingHotkey: false },
      });
    host.emit({
      name: "MAIN->OVERLAY::focus-change",
      payload: { overlay: true, game: false, usingHotkey: true },
    });
    const menu = page.getByPlaceholder(/^Paste the item text here/);
    await expect(menu).toBeVisible();

    // a notepad and a started stopwatch
    const add = async (name: string) => {
      await page.locator("button:has(i.fa-ellipsis-h)").hover();
      await page.getByRole("button", { name, exact: true }).click();
      await page.mouse.move(0, 0);
      await expect(page.getByText("add widget…")).toBeHidden();
      return page.locator('[id^="widget-"]').last();
    };
    const notepad = page.getByPlaceholder("Type your notes here…");
    await add("Notepad");
    const stopwatch = await add("Stopwatch");
    // by its hotkey: the notepad may be drawn over the stopwatch's buttons
    const wmId = (await stopwatch.getAttribute("id"))!.slice("widget-".length);
    host.emit({
      name: "MAIN->CLIENT::widget-action",
      payload: { target: `stopwatch-start-stop:${wmId}` },
    });
    await expect(stopwatch.getByText("paused")).toBeHidden();
    const face = stopwatch.getByText(/^\d\d:\d\d:\d\d$/);
    await expect(notepad).toBeVisible();
    await expect(face).toBeVisible();

    focus(false, true);
    await expect(menu).toBeHidden();
    await expect(notepad).toBeHidden();
    await expect(face).toBeVisible();
    await expect.poll(windowShown).toEqual({ shouldShow: true });

    // the game hides its interface: even the stopwatch goes
    host.emit({
      name: "MAIN->OVERLAY::visibility",
      payload: { isVisible: false },
    });
    await expect(face).toBeHidden();
    await expect.poll(windowShown).toEqual({ shouldShow: false });

    host.emit({
      name: "MAIN->OVERLAY::visibility",
      payload: { isVisible: true },
    });
    await expect(face).toBeVisible();
    focus(true, false);
    await expect(menu).toBeVisible();
    await expect(notepad).toBeVisible();
  });
});

test("a config saved by another window is applied whole: an open price check is closed, as the saved config has it hidden", async ({
  page,
  host,
}) => {
  await restartWith(page, host, () => {});
  host.copyItem(RARE_BOW);
  await expect(bowCheck(page)).toBeVisible();

  host.emit({
    name: "MAIN->CLIENT::config-changed",
    payload: {
      contents: JSON.stringify({ ...JSON.parse(host.config!), language: "de" }),
    },
  });
  await expect(
    page.getByPlaceholder(/^Füge den Gegenstandstext/),
  ).toBeAttached();
  await expect(page.locator("#price-window")).toBeHidden();
});

test.describe("the XP tracker in the overlay window", () => {
  test.use({ userAgent: ELECTRON_AGENT });

  test("its hotkey shows and hides it, and its buttons show only while the overlay is open", async ({
    page,
    host,
  }) => {
    const area = page.getByRole("spinbutton", { name: /^Area level\./ });
    const move = page.getByRole("button", { name: "move", exact: true });
    const menu = page.getByPlaceholder(/^Paste the item text here/);
    const hotkey = () =>
      host.emit({
        name: "MAIN->CLIENT::widget-action",
        payload: { target: "experience-tracker" },
      });
    const focus = (overlay: boolean) =>
      host.emit({
        name: "MAIN->OVERLAY::focus-change",
        payload: { overlay, game: !overlay, usingHotkey: false },
      });
    focus(true);
    await expect(menu).toBeVisible();
    await expect(area).toBeHidden();

    hotkey();
    await expect(area).toBeVisible();
    await area.hover();
    await expect(move).toBeVisible();

    // the game has the focus: a click would go to the game, so no buttons
    focus(false);
    await expect(menu).toBeHidden();
    await expect(area).toBeVisible();
    await area.hover();
    await expect(move).toBeHidden();

    // the hotkey works without the overlay
    hotkey();
    await expect(area).toBeHidden();
    hotkey();
    await expect(area).toBeVisible();
  });
});
