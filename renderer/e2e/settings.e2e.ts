import { test, expect, type FakeHost, type Page } from "./fake-host";
import { MAGIC_MAUL } from "./items";

function lastPayload(host: FakeHost, name: string): Record<string, unknown> {
  const event = host.received.findLast((received) => received.name === name);
  return event?.payload as Record<string, unknown>;
}

async function openGeneralSettings(page: Page): Promise<void> {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
}

const OCR_TOGGLE = "Experimental screen OCR fallback";

test("screen OCR stays off until it is enabled and saved in settings", async ({
  page,
  host,
}) => {
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    screenOcrEnabled: false,
  });

  await openGeneralSettings(page);
  await expect(page.getByText("OCR language")).toBeHidden();
  await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();
  await expect(page.getByText("OCR language")).toBeVisible();
  // Save writes the config file itself, without waiting for the overlay to
  // lose focus to the game
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({ screenOcrEnabled: true, screenOcrLanguage: "en" });
  await expect
    .poll(() => {
      const saved = lastPayload(host, "CLIENT->MAIN::save-config");
      return saved && JSON.parse(saved.contents as string).screenOcrEnabled;
    })
    .toBe(true);
});

test("cancelling settings discards the change", async ({ page, host }) => {
  await openGeneralSettings(page);
  await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  await openGeneralSettings(page);
  await expect(page.getByText("OCR language")).toBeHidden();
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    screenOcrEnabled: false,
  });
});

test("every app language can be chosen as the OCR language", async ({
  page,
}) => {
  await openGeneralSettings(page);
  await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();

  const values = (select: string) =>
    page
      .locator(select)
      .locator("option")
      .evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
  const appLanguages = await values('select:has(option[value="en"]) >> nth=0');
  const ocrLanguages = await values('select:has(option[value="auto"])');
  expect(appLanguages).toContain("th");
  expect(ocrLanguages).toEqual(["auto", ...appLanguages]);
});

test("the clipboard read delay is kept within its bounds and sent to the host", async ({
  page,
  host,
}) => {
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    clipboardReadDelay: 150,
  });
  expect(
    lastPayload(host, "CLIENT->MAIN::update-host-config"),
  ).not.toHaveProperty("restoreClipboard");

  await openGeneralSettings(page);
  await expect(page.getByText("Restore clipboard")).toBeHidden();
  await expect(page.getByText("50 to 1000 ms, default 150.")).toBeVisible();
  const delay = page
    .getByText("Clipboard read delay", { exact: true })
    .locator("xpath=following-sibling::*[1]//input");
  await delay.fill("5");
  await delay.blur();
  await expect(delay).toHaveValue("50");
  await delay.fill("300");
  await delay.blur();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({ clipboardReadDelay: 300 });
});

test("the preferred trade site select is wide enough for its value", async ({
  page,
}) => {
  await openGeneralSettings(page);
  await page
    .locator('select:has(option[value="en"]) >> nth=0')
    .selectOption("de");
  const site = page.locator('select:has(option[value="www"])');
  await expect(site).toBeVisible();

  const { selectWidth, textWidth } = await site.evaluate((el) => {
    const select = el as HTMLSelectElement;
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = getComputedStyle(select).font;
    return {
      selectWidth: select.getBoundingClientRect().width,
      textWidth: ctx.measureText(select.options[0].text).width,
    };
  });
  expect(selectWidth).toBeGreaterThan(textWidth);
});

test("a focused hotkey field asks for a key and an empty optional field is not red", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Hotkeys", exact: true }).click();

  await expect(
    page.getByText(
      "* cannot be cleared: it opens the overlay and these settings",
    ),
  ).toBeVisible();
  await expect(page.getByText("Map check / Item info")).toBeVisible();

  const unset = page.getByPlaceholder("Not Set").first();
  await expect(unset).not.toHaveClass(/placeholder-red-400/);
  await unset.focus();
  await expect(page.getByPlaceholder("Press a key")).toBeFocused();
});

test("a font size of 0 is kept within 10 to 30 px and the app stays usable", async ({
  page,
}) => {
  await openGeneralSettings(page);
  const size = page
    .getByText("Font size", { exact: true })
    .locator("xpath=following-sibling::*[1]//input");
  await size.fill("0");
  await size.blur();
  await expect(size).toHaveValue("10");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.fontSize))
    .toBe("10px");
  await openGeneralSettings(page);
  await expect(page.getByText("Font size", { exact: true })).toBeVisible();
});

test("a font size typed digit by digit is kept once the field is left", async ({
  page,
}) => {
  await openGeneralSettings(page);
  const size = page
    .getByText("Font size", { exact: true })
    .locator("xpath=following-sibling::*[1]//input");
  await size.fill("");
  await size.pressSequentially("14");
  await size.press("Tab");
  await expect(size).toHaveValue("14");
});

test("the font size field shows the kept value, also when it did not change", async ({
  page,
}) => {
  await openGeneralSettings(page);
  const size = page
    .getByText("Font size", { exact: true })
    .locator("xpath=following-sibling::*[1]//input");
  await size.fill("");
  await size.press("Tab");
  await expect(size).toHaveValue("16");
  for (const typed of ["99", "99"]) {
    await size.fill(typed);
    await size.press("Tab");
    await expect(size).toHaveValue("30");
  }
});

test("the Heist gem hotkey says it needs screen OCR until OCR is enabled", async ({
  page,
}) => {
  // the item search widget's menu button has only a search icon
  await page.getByRole("button", { name: /^Item search #\d+$/ }).click();
  const search = page.getByPlaceholder("Search by name…");
  const widget = search.locator(
    "xpath=ancestor::div[.//button[normalize-space()='edit']][1]",
  );
  const openItemSearchSettings = async () => {
    // the widget's actions show on hover
    await widget.hover();
    await widget.getByRole("button", { name: "edit", exact: true }).click();
    await expect(
      page.getByText("Perform an OCR for a Skill Gem"),
    ).toBeVisible();
  };
  const note = page.getByText("This hotkey reads the screen.");

  await openItemSearchSettings();
  await expect(note).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();

  await openGeneralSettings(page);
  await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await openItemSearchSettings();
  await expect(note).toBeHidden();
});

test("the key that opens chat in game can be changed", async ({
  page,
  host,
}) => {
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    chatKey: "Enter",
  });

  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Chat", exact: true }).click();
  const chatKey = page
    .getByText("Key that opens chat in game")
    .locator("xpath=following-sibling::*[1]");
  await chatKey.click();
  await page.keyboard.press("F2");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({ chatKey: "F2" });
});

test('a magic item opens on the "Base item" filter when that is the default', async ({
  page,
  host,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  await page
    .getByRole("checkbox", { name: 'Default to "Base item" filter' })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.copyItem(MAGIC_MAUL);
  await expect(page.getByRole("button", { name: "Base item" })).toHaveClass(
    /active/,
  );
});

test("the price check settings do not offer the price prediction, which does nothing", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: 'Default to "Base item" filter' }),
  ).toBeVisible();
  await expect(page.getByText("Show price prediction")).toBeHidden();
});

test("entering a private league explains that the trade site needs a sign-in", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  const hint = page.getByText("Private leagues need you to sign in");
  await expect(hint).toBeHidden();

  await page.getByPlaceholder("My League (PL12345)").fill("My League (PL1)");

  await expect(hint).toBeVisible();
});

for (const [what, contents] of [
  ["is cut short", '{"configVersion":42,"lang'],
  ["is empty JSON", "{}"],
  ["has no widgets", '{"configVersion":42,"language":"en"}'],
] as const) {
  test(`the overlay starts with the defaults when the saved config ${what}`, async ({
    page,
    host,
  }) => {
    host.config = contents;
    await host.restart(page);

    await openGeneralSettings(page);
    await page.getByRole("checkbox", { name: OCR_TOGGLE }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));

    // saved beside the file that could not be used, which is kept
    await expect
      .poll(() => lastPayload(host, "CLIENT->MAIN::save-config"))
      .toMatchObject({ isTemporary: true });
  });
}

test("the About page names the app and credits the upstream projects", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "About", exact: true }).click();

  await expect(page.getByText("Settings - Exile Emporium")).toBeVisible();
  await expect(page.getByText("Exile Emporium", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Exiled Exchange 2" }),
  ).toHaveAttribute("href", "https://github.com/Kvan7/Exiled-Exchange-2");
  await expect(
    page.getByRole("link", { name: "Awakened PoE Trade" }),
  ).toHaveAttribute("href", "https://github.com/SnosMe/awakened-poe-trade");
  await expect(page.getByText("used under the MIT licence")).toBeVisible();
  await expect(
    page.getByText("isn't affiliated with or endorsed by Grinding Gear Games"),
  ).toBeVisible();
});

test("a checkbox reports its state and a focused button shows an outline", async ({
  page,
}) => {
  await openGeneralSettings(page);
  const ocr = page.getByRole("checkbox", { name: OCR_TOGGLE });
  await expect(ocr).toHaveAttribute("aria-checked", "false");
  await ocr.click();
  await expect(ocr).toHaveAttribute("aria-checked", "true");

  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(save).toBeFocused();
  await expect(save).toHaveCSS("outline-style", "solid");
});

async function runningAnimations(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.getAnimations().filter((a) => a.playState === "running").length,
  );
}

test.describe("with the system set to reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the settings window has no running animation", async ({ page }) => {
    await openGeneralSettings(page);
    await expect(page.getByText("OCR language")).toBeHidden();
    expect(await runningAnimations(page)).toBe(0);
  });
});

test("the settings window slides in for 0.2 s", async ({ page }) => {
  await openGeneralSettings(page);
  const durations = await page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .map((el) => getComputedStyle(el))
      .filter((style) => style.animationName === "slideInDown")
      .map((style) => style.animationDuration),
  );
  expect(durations.length).toBeGreaterThan(0);
  expect(durations.every((d) => d === "0.2s")).toBe(true);
});

test("the Help page steps through the tips and leaves out the dropped ones", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Help", exact: true }).click();

  const header = page.getByText(/^Tip #\d+$/);
  const next = header.locator("xpath=../following-sibling::button");
  const previous = header.locator("xpath=../preceding-sibling::button");
  await expect(header).toHaveText("Tip #1");

  // tip 5 described a setting the app no longer has
  for (const number of [2, 3, 4, 6]) {
    await next.click();
    await expect(header).toHaveText(`Tip #${number}`);
  }
  for (const number of [4, 3, 2, 1, 29]) {
    await previous.click();
    await expect(header).toHaveText(`Tip #${number}`);
  }
});
