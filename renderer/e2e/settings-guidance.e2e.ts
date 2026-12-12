import { test, expect, type FakeHost, type Page } from "./fake-host";

const NOTE = "Unsaved changes";
const OCR_TOGGLE = "Experimental screen OCR fallback";

const openSettings = (page: Page) =>
  page.locator("button:has(i.fa-cog)").first().click();
const openPage = async (page: Page, name: string) => {
  await openSettings(page);
  await page.getByRole("button", { name, exact: true }).click();
};
const press = (page: Page, key: string) => page.keyboard.press(key);

function lastPayload(host: FakeHost, name: string): Record<string, unknown> {
  const event = host.received.findLast((received) => received.name === name);
  return event?.payload as Record<string, unknown>;
}

test.describe("the settings footer", () => {
  test("Save is the main action and the x is named", async ({ page }) => {
    await openSettings(page);
    await expect(
      page.getByRole("button", { name: "Save", exact: true }),
    ).toHaveClass(/btn-primary/);
    await expect(
      page.getByRole("button", { name: "Cancel", exact: true }),
    ).not.toHaveClass(/btn-primary/);
    const close = page.getByRole("button", { name: "Close" });
    await expect(close).toHaveAttribute("aria-label", "Close");
  });

  test("there is no note after opening and closing", async ({ page }) => {
    await openSettings(page);
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
    await expect(page.getByText(NOTE)).toBeHidden();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await openSettings(page);
    await expect(page.getByText(NOTE)).toBeHidden();
  });

  test("there is no note on any page that was only opened", async ({
    page,
  }) => {
    await openSettings(page);
    for (const name of [
      "Hotkeys",
      "Chat",
      "General",
      "Price check",
      "Map check",
      "Item info",
      "Leveling",
      "Help",
      "Debug",
      "About",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByText(NOTE), name).toBeHidden();
    }
  });

  test("a change shows the note, undoing it hides it, and a new window starts clean", async ({
    page,
  }) => {
    await openPage(page, "General");
    const toggle = page.getByRole("checkbox", { name: OCR_TOGGLE });
    await toggle.click();
    await expect(page.getByText(NOTE)).toBeVisible();
    await toggle.click();
    await expect(page.getByText(NOTE)).toBeHidden();
    await toggle.click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await openPage(page, "General");
    await expect(page.getByText(NOTE)).toBeHidden();
  });

  test("changing the language is not an unsaved change: it is applied at once", async ({
    page,
  }) => {
    await openPage(page, "General");
    await page
      .locator('select:has(option[value="en"]) >> nth=0')
      .selectOption("de");
    // wait for the German interface: the English note cannot be seen after that
    await expect(
      page.getByRole("button", { name: "Allgemein", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/Unsaved changes|Ungespeicherte Änderungen/),
    ).toBeHidden();
  });

  test("opening General with an alpha feature on is not a change", async ({
    page,
    host,
  }) => {
    // save a config, then restart with experimental features set up in it
    await openPage(page, "General");
    await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect
      .poll(() => lastPayload(host, "CLIENT->MAIN::save-config"))
      .toBeTruthy();
    const saved = JSON.parse(
      lastPayload(host, "CLIENT->MAIN::save-config").contents as string,
    );
    for (const enabled of [true, false]) {
      host.config = JSON.stringify({
        ...saved,
        enableAlphas: enabled,
        alphas: ["library", "beta-coe"],
      });
      await host.restart(page);
      await openPage(page, "General");
      await expect(
        page.getByText("Enable experimental features"),
      ).toBeVisible();
      await expect(
        page.getByText(NOTE),
        `enableAlphas ${enabled}`,
      ).toBeHidden();
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
    }
  });
});

test.describe("hotkey fields", () => {
  test("a key used twice is red with a title, and is still saved", async ({
    page,
    host,
  }) => {
    await openPage(page, "Hotkeys");
    const delve = page
      .getByText("Grid for Delve Chart")
      .locator("xpath=following-sibling::*[1]");
    await delve.click();
    await press(page, "Shift+Space");
    const twice = page.getByTitle("Also used by another action");
    await expect(twice).toHaveCount(2);
    await expect(twice.first()).toHaveClass(/placeholder-red-400/);
    await expect(twice.first()).toHaveAttribute(
      "aria-label",
      "Shift + Space, Also used by another action",
    );

    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect
      .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
      .toMatchObject({ overlayKey: "Shift + Space" });

    await openPage(page, "Hotkeys");
    await expect(twice).toHaveCount(2);
    await delve.click();
    await press(page, "Backspace");
    await expect(twice).toHaveCount(0);
  });

  test("the price check key counts together with its hold key", async ({
    page,
  }) => {
    await openPage(page, "Hotkeys");
    const delve = page
      .getByText("Grid for Delve Chart")
      .locator("xpath=following-sibling::*[1]");
    await delve.click();
    await press(page, "Control+KeyQ");
    const priceCheck = page
      .getByText("Auto-hide Mode", { exact: true })
      .locator("xpath=following-sibling::*[1]//input");
    await priceCheck.click();
    await press(page, "KeyQ");
    await expect(page.getByTitle("Also used by another action")).toHaveCount(2);
    await page
      .getByText("Auto-hide Mode", { exact: true })
      .locator("xpath=following-sibling::*[1]")
      .getByRole("button", { name: "Alt", exact: true })
      .click();
    await expect(page.getByTitle("Also used by another action")).toHaveCount(0);
  });

  test("the field beside the hold keys takes the key without its modifiers", async ({
    page,
  }) => {
    await openPage(page, "Hotkeys");
    const key = page
      .getByText("Auto-hide Mode", { exact: true })
      .locator("xpath=following-sibling::*[1]//input");
    await key.click();
    await press(page, "Control+Shift+KeyQ");
    await key.blur();
    await expect(key).toHaveAttribute("placeholder", "Q");
  });

  test("a key the field refuses says why until the next key press", async ({
    page,
  }) => {
    await openPage(page, "Hotkeys");
    const delve = page
      .getByText("Grid for Delve Chart")
      .locator("xpath=following-sibling::*[1]");
    await delve.click();
    await press(page, "F12");
    await expect(page.getByPlaceholder("F12 cannot be used")).toBeFocused();
    // a key that is not stored (a bare modifier) takes the message away
    await press(page, "Shift");
    await expect(page.getByPlaceholder("Press a key")).toBeFocused();
    await delve.blur();
    await delve.focus();
    await expect(page.getByPlaceholder("Press a key")).toBeFocused();
  });
});

test("the hotkeys page explains the price check and the item check keys", async ({
  page,
}) => {
  await openPage(page, "Hotkeys");
  await expect(
    page.getByText(
      "Point at an item in the game and press. In auto-hide mode the window closes when you move the pointer away. To use it, hold Ctrl and move the pointer onto the window.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Point at an item and press: waystones and other map-like items open Map check, anything else opens Item info.",
    ),
  ).toBeVisible();
  await page
    .getByText("Auto-hide Mode", { exact: true })
    .locator("xpath=following-sibling::*[1]")
    .getByRole("button", { name: "Alt", exact: true })
    .click();
  await expect(page.getByText("hold Alt and move the pointer")).toBeVisible();
});

test.describe("the debug page", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("explains the log and copies it with a confirmation", async ({
    page,
    host,
  }) => {
    await openPage(page, "Debug");
    await expect(
      page.getByText(
        "The log says why a hotkey was not registered. Paste it into a bug report (About > Report a bug on GitHub).",
      ),
    ).toBeVisible();
    const copy = page.getByRole("button", { name: "Copy log" });
    await expect(copy).toBeDisabled();

    host.emit({
      name: "MAIN->CLIENT::log-entry",
      payload: { message: "error [Shortcuts] test\n" },
    });
    await expect(copy).toBeEnabled();
    await copy.click();
    await expect(copy.locator("i.fa-check")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "error [Shortcuts] test\n",
    );
  });

  test("a copy the browser refuses shows no confirmation and no error", async ({
    page,
    host,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openPage(page, "Debug");
    host.emit({
      name: "MAIN->CLIENT::log-entry",
      payload: { message: "x\n" },
    });
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => {
        (window as unknown as { refused: boolean }).refused = true;
        return Promise.reject(new Error("denied"));
      };
    });
    const copy = page.getByRole("button", { name: "Copy log" });
    await copy.click();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { refused?: boolean }).refused,
        ),
      )
      .toBe(true);
    await expect(copy.locator("i.fa-check")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
