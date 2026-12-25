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

test("the console stream setting reaches the host and changes the OCR hint", async ({
  page,
  host,
}) => {
  expect(lastPayload(host, "CLIENT->MAIN::update-host-config")).toMatchObject({
    consoleStream: false,
  });

  await openGeneralSettings(page);
  await page
    .getByRole("checkbox", { name: "The game window is a console stream" })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect
    .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
    .toMatchObject({ consoleStream: true, screenOcrEnabled: false });

  // what main sends for a press on a console stream while OCR is off
  host.emit({
    name: "MAIN->CLIENT::item-text",
    payload: {
      target: "price-check",
      clipboard: "",
      ocrSuggestion: true,
      position: { x: 800, y: 450 },
      focusOverlay: true,
    },
  });
  await expect(
    page.getByText("A console has no item text to copy."),
  ).toBeVisible();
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
  await page.getByRole("button", { name: "Item search", exact: true }).click();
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

test("the currency names of the price check settings follow a language change at once", async ({
  page,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  // the names are shown once the prices are loaded
  await expect(
    page.getByRole("radio", { name: "Exalted Orb", exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "General", exact: true }).click();
  await page
    .locator('select:has(option[value="en"]) >> nth=0')
    .selectOption("de");
  await page.getByRole("button", { name: "Preisprüfung", exact: true }).click();

  await expect(
    page.getByRole("radio", { name: "Erhabene Sphäre", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("radio", { name: "Chaossphäre", exact: true }),
  ).toBeVisible();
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
  for (const number of [4, 3, 2, 1, 30]) {
    await previous.click();
    await expect(header).toHaveText(`Tip #${number}`);
  }
});

test.describe("the settings as text", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  const LOCAL_FIELDS = [
    "clientLog",
    "gameConfig",
    "lootFilterPath",
    "accountName",
    "windowTitle",
    "consoleStream",
    "logKeys",
    "screenOcrEnabled",
    "readClientLog",
  ];
  const ALWAYS_CLOSE = "Always fully close the overlay instead of hiding it";
  const saves = (host: FakeHost) =>
    host.received.filter((e) => e.name === "CLIENT->MAIN::save-config").length;

  // the text box of the General page (the menu has another one)
  const box = (page: Page) => page.locator("textarea[rows='8']");
  // a button with an icon has the glyph in its name: exact would not find it
  const button = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: name !== "Copy" });

  test("Export fills the box with text that parses, has no local field and is selected", async ({
    page,
  }) => {
    await openGeneralSettings(page);
    await expect(box(page)).toHaveAttribute("aria-label", "Settings as text");
    await expect(button(page, "Copy")).toBeDisabled();
    await expect(button(page, "Import")).toBeDisabled();
    await button(page, "Export").click();

    const exported = JSON.parse(await box(page).inputValue());
    expect(exported.configVersion).toEqual(expect.any(Number));
    for (const field of LOCAL_FIELDS)
      expect(exported).not.toHaveProperty(field);
    const selection = await box(page).evaluate((el) => {
      const area = el as HTMLTextAreaElement;
      return [area.selectionStart, area.selectionEnd, area.value.length];
    });
    expect(selection).toEqual([0, selection[2], selection[2]]);
  });

  test("Copy puts the box on the clipboard and shows the check mark", async ({
    page,
  }) => {
    await openGeneralSettings(page);
    await button(page, "Export").click();
    const copy = button(page, "Copy");
    await copy.click();
    await expect(copy.locator("i.fa-check")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await box(page).inputValue(),
    );
  });

  test("Import changes the window's copy only: an unsaved change, nothing sent until Save", async ({
    page,
    host,
  }) => {
    await openGeneralSettings(page);
    const closeBox = page.getByRole("checkbox", { name: ALWAYS_CLOSE });
    await expect(closeBox).not.toBeChecked();
    await button(page, "Export").click();
    const edited = JSON.parse(await box(page).inputValue());
    edited.overlayAlwaysClose = true;
    await box(page).fill(JSON.stringify(edited));
    const savesBefore = saves(host);
    const hostConfigsBefore = host.received.filter(
      (e) => e.name === "CLIENT->MAIN::update-host-config",
    ).length;

    await button(page, "Import").click();
    await expect(closeBox).toBeChecked();
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expect(
      page.getByText("The settings were loaded into this window."),
    ).toBeVisible();
    expect(saves(host)).toBe(savesBefore);
    expect(
      host.received.filter(
        (e) => e.name === "CLIENT->MAIN::update-host-config",
      ),
    ).toHaveLength(hostConfigsBefore);

    // Cancel drops it
    await button(page, "Cancel").click();
    await openGeneralSettings(page);
    await expect(closeBox).not.toBeChecked();
    expect(saves(host)).toBe(savesBefore);

    // Save keeps it
    await button(page, "Export").click();
    await box(page).fill(JSON.stringify(edited));
    await button(page, "Import").click();
    await button(page, "Save").click();
    await expect
      .poll(() => {
        const saved = lastPayload(host, "CLIENT->MAIN::save-config");
        return saved && JSON.parse(saved.contents as string).overlayAlwaysClose;
      })
      .toBe(true);
  });

  test("an import leaves the local fields of the computer as they are", async ({
    page,
    host,
  }) => {
    await openGeneralSettings(page);
    await button(page, "Export").click();
    const edited = JSON.parse(await box(page).inputValue());
    Object.assign(edited, {
      clientLog: "/theirs/Client.txt",
      windowTitle: "Theirs",
      screenOcrEnabled: true,
      readClientLog: true,
    });
    await box(page).fill(JSON.stringify(edited));
    await button(page, "Import").click();
    await expect(
      page.getByText("The settings were loaded into this window."),
    ).toBeVisible();
    await expect(
      page.getByRole("checkbox", { name: OCR_TOGGLE }),
    ).not.toBeChecked();
    await expect(page.getByPlaceholder("Client.txt")).toHaveValue("");
    await button(page, "Save").click();
    await expect
      .poll(() => lastPayload(host, "CLIENT->MAIN::update-host-config"))
      .toMatchObject({ screenOcrEnabled: false, readClientLog: false });
  });

  test("a saved import starts the app: the overlay, the settings and the price check open", async ({
    page,
    host,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openGeneralSettings(page);
    await button(page, "Export").click();
    const edited = JSON.parse(await box(page).inputValue());
    edited.overlayAlwaysClose = true;
    edited.widgets.push(
      {
        wmId: 90,
        wmType: "timer",
        wmTitle: "<b>Run</b>",
        wmWants: "show",
        wmZorder: 5,
        wmFlags: ["invisible-on-blur"],
        anchor: { pos: "cc", x: 50, y: 50 },
        toggleKey: "F7",
        resetKey: null,
      },
      {
        wmId: 91,
        wmType: "stash-search",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["uninitialized"],
      },
    );
    await box(page).fill(JSON.stringify(edited));
    await button(page, "Import").click();
    await button(page, "Save").click();
    await expect
      .poll(() => lastPayload(host, "CLIENT->MAIN::save-config"))
      .toBeTruthy();

    host.config = lastPayload(host, "CLIENT->MAIN::save-config")
      .contents as string;
    await host.restart(page);
    expect(
      lastPayload(host, "CLIENT->MAIN::update-host-config").shortcuts,
    ).toContainEqual(expect.objectContaining({ shortcut: "F7" }));

    await openGeneralSettings(page);
    await expect(
      page.getByRole("checkbox", { name: ALWAYS_CLOSE }),
    ).toBeChecked();
    await button(page, "Cancel").click();
    host.copyItem(MAGIC_MAUL);
    await expect(
      page.getByRole("button", { name: "Category: Two-Handed Mace" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test.describe("a text that is refused", () => {
    const REFUSALS = [
      ["not JSON", "this is not settings", "This is not valid settings text."],
      [
        "from a newer version",
        JSON.stringify({ configVersion: 100000 }),
        "This text comes from a newer version of the app.",
      ],
      ["too long", "x".repeat(1_000_001), "This text is too long."],
    ];
    for (const [name, text, line] of REFUSALS) {
      test(`${name} shows its reason and changes nothing`, async ({
        page,
        host,
      }) => {
        await openGeneralSettings(page);
        const savesBefore = saves(host);
        await box(page).fill(text);
        await button(page, "Import").click();
        const reason = page.getByText(line);
        await expect(reason).toBeVisible();
        await expect(reason).toHaveClass(/text-red-500/);
        await expect(page.getByText("Unsaved changes")).toBeHidden();
        expect(saves(host)).toBe(savesBefore);
      });
    }
  });

  const LANGUAGES = [
    ["de", "Exportieren", "Kopieren", "Importieren"],
    ["ru", "Экспорт", "Копировать", "Импорт"],
    ["th", "ส่งออก", "คัดลอก", "นำเข้า"],
  ];
  for (const [language, ...names] of LANGUAGES) {
    test(`the section fits the window in ${language}: no cut-off button, one row`, async ({
      page,
    }) => {
      await openGeneralSettings(page);
      await page
        .locator('select:has(option[value="en"]) >> nth=0')
        .selectOption(language);
      const [exportButton, copyButton, importButton] = names.map((name) =>
        page.getByRole("button", { name }),
      );
      await expect(exportButton).toBeVisible();
      await box(page).scrollIntoViewIfNeeded();
      await exportButton.click();
      await importButton.click();
      // the longest line: the success line of the language
      await expect(
        page.locator("div.text-gray-500.italic").last(),
      ).toBeVisible();

      const rects = await Promise.all(
        [box(page), exportButton, copyButton, importButton].map((l) =>
          l.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return {
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
            };
          }),
        ),
      );
      const [area, ...buttons] = rects;
      for (const r of buttons) {
        expect(r.right).toBeLessThanOrEqual(area.right + 1);
        expect(r.left).toBeGreaterThanOrEqual(area.left - 1);
        // the row does not wrap
        expect(r.top).toBeCloseTo(buttons[0].top, 0);
      }
      // the buttons do not overlap
      expect(buttons[0].right).toBeLessThanOrEqual(buttons[1].left);
      expect(buttons[1].right).toBeLessThanOrEqual(buttons[2].left);
      // the text of every button fits inside it
      for (const l of [exportButton, copyButton, importButton]) {
        const fits = await l.evaluate((el) => el.scrollWidth <= el.clientWidth);
        expect(fits).toBe(true);
      }
    });
  }
});
