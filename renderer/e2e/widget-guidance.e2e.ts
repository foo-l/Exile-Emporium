import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW, WAYSTONE } from "./items";

const WINDOWS_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0";
const MAC_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/130.0";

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

test.describe("item info buttons", () => {
  test("name where each button goes", async ({ page, host }) => {
    host.copyItem(RARE_BOW, { target: "item-check" });

    for (const [text, title] of [
      ["wiki", "Open item on wiki"],
      ["poedb", "Open item on PoEDB"],
      ["FilterBlade", "Open item on FilterBlade"],
    ]) {
      await expect(
        page.getByRole("button", { name: text, exact: true }),
      ).toHaveAttribute("title", title);
    }
  });

  test("say that $ searches by the price note, and by the name when set", async ({
    page,
    host,
  }) => {
    host.copyItem(`${RARE_BOW}--------\nNote: ~b/o 10 divine\n`, {
      target: "item-check",
    });

    await expect(
      page.getByRole("button", {
        name: "Find in Stash by price note, or by price note and name",
      }),
    ).toBeVisible();
  });

  test("add the key of an action that has one", async ({ page, host }) => {
    await restartWith(page, host, "item-check", {
      wikiKey: "Ctrl + W",
      stashSearchKey: "Ctrl + S",
      samePricedKey: "Ctrl + P",
    });
    host.copyItem(`${RARE_BOW}--------\nNote: ~b/o 10 divine\n`, {
      target: "item-check",
    });

    await expect(
      page.getByRole("button", { name: "wiki", exact: true }),
    ).toHaveAttribute("title", "Open item on wiki (Ctrl + W)");
    await expect(
      page.getByRole("button", { name: "poedb", exact: true }),
    ).toHaveAttribute("title", "Open item on PoEDB");
    await expect(
      page.getByRole("button", { name: "Find in Stash", exact: true }),
    ).toHaveAttribute("title", /\(Ctrl \+ S\)$/);
    await expect(
      page.getByRole("button", { name: /^Find in Stash by .*\(Ctrl \+ P\)$/ }),
    ).toHaveAttribute("title", /\(Ctrl \+ P\)$/);
  });
});

test("the item check of text that is no item shows the parse error", async ({
  page,
  host,
}) => {
  host.copyItem("this is not an item", { target: "item-check" });

  await expect(
    page.getByText("This text could not be read as an item"),
  ).toBeVisible();
  await expect(page.getByText("Press the item hotkey again")).toBeVisible();
  // nothing was sent to the game
  expect(
    host.received.filter((e) => e.name === "CLIENT->MAIN::user-action"),
  ).toEqual([]);
});

test.describe("map check", () => {
  test("says on each modifier how a click marks it", async ({ page, host }) => {
    host.copyItem(WAYSTONE, { target: "item-check" });

    await expect(
      page.getByRole("button", { name: "28% increased Monster Damage" }),
    ).toHaveAttribute(
      "title",
      "Click to cycle the mark: danger, warning, good, seen",
    );
  });

  test("the hint does not make the widget wider", async ({ page, host }) => {
    host.copyItem(WAYSTONE, { target: "item-check" });
    const modifier = page.getByRole("button", {
      name: "28% increased Monster Damage",
    });
    const widget = modifier.locator(
      "xpath=ancestor::div[contains(@class,'flex-col')][1]",
    );
    await expect(page.getByText("Modifiers: 3")).toBeVisible();
    const without = (await widget.boundingBox())!.width;

    await page.getByRole("button", { name: "II", exact: true }).click();
    await expect(
      page.getByText("Click to cycle the mark: danger, warning, good, seen", {
        exact: true,
      }),
    ).toBeVisible();
    const withHint = (await widget.boundingBox())!.width;

    expect(Math.abs(withHint - without)).toBeLessThanOrEqual(1);
  });

  test("tells once, in profile II, that no modifier is marked", async ({
    page,
    host,
  }) => {
    host.copyItem(WAYSTONE, { target: "item-check" });
    const hint = page.getByText(
      "Click to cycle the mark: danger, warning, good, seen",
      { exact: true },
    );

    // the default config marks a modifier in profile I
    await expect(page.getByText("Modifiers: 3")).toBeVisible();
    await expect(hint).toBeHidden();

    await page.getByRole("button", { name: "II", exact: true }).click();
    await expect(hint).toBeVisible();

    await page
      .getByRole("button", { name: "28% increased Monster Damage" })
      .click();
    await expect(hint).toBeHidden();
  });
});

test.describe("XP tracker while Client.txt is not read", () => {
  const open = async (page: Page) => {
    await page.getByRole("button", { name: "XP", exact: true }).click();
  };

  test("explains the frozen numbers and opens the settings", async ({
    page,
  }) => {
    await open(page);

    await expect(
      page.getByText(
        "Type the area level, or turn on reading of Client.txt in Settings > General",
      ),
    ).toBeVisible();
    await expect(page.getByText("Exp:")).toBeVisible();
    await expect(page.getByText("100.0%")).toHaveClass(/text-gray-500/);
    await expect(
      page.getByTitle(/^Your level, the experience you get in this area/),
    ).toBeVisible();
    await expect(
      page.getByRole("spinbutton", { name: "Your character level" }),
    ).toHaveAttribute("title", "Your character level");

    await page.getByRole("button", { name: "Open Settings > General" }).click();
    await expect(
      page.getByText("Allow reading of Client.txt file"),
    ).toBeVisible();
  });

  test("keeps the hint inside the frame of the widget", async ({ page }) => {
    await open(page);

    const frame = page
      .getByRole("spinbutton", { name: "Your character level" })
      .locator("xpath=ancestor::div[2]");
    const hint = page.getByText("Type the area level");
    const [frameBox, hintBox] = [
      await frame.boundingBox(),
      await hint.boundingBox(),
    ];
    expect(frameBox).not.toBeNull();
    expect(hintBox).not.toBeNull();
    expect(hintBox!.x).toBeGreaterThanOrEqual(frameBox!.x - 1);
    expect(hintBox!.y).toBeGreaterThanOrEqual(frameBox!.y - 1);
    expect(hintBox!.x + hintBox!.width).toBeLessThanOrEqual(
      frameBox!.x + frameBox!.width + 1,
    );
    expect(hintBox!.y + hintBox!.height).toBeLessThanOrEqual(
      frameBox!.y + frameBox!.height + 1,
    );
  });

  test("the hint does not make the widget wider", async ({ page, host }) => {
    const hint = page.getByText("Type the area level");
    const frameWidth = async (readClientLog: boolean) => {
      host.config = JSON.stringify({ ...config, readClientLog });
      await host.restart(page);
      await open(page);
      await expect(page.getByText("Exp:")).toBeVisible();
      const frame = page
        .getByRole("spinbutton", { name: "Your character level" })
        .locator("xpath=ancestor::div[2]");
      return (await frame.boundingBox())!.width;
    };
    await restartWith(page, host, "experience-tracker", {});
    const config = JSON.parse(host.config!);

    const without = await frameWidth(true);
    await expect(hint).toBeHidden();
    const withHint = await frameWidth(false);
    await expect(hint).toBeVisible();

    expect(Math.abs(withHint - without)).toBeLessThanOrEqual(1);
  });

  test("shows the numbers in colour and no hint once it is read", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, "experience-tracker", {});
    const config = JSON.parse(host.config!);
    config.readClientLog = true;
    host.config = JSON.stringify(config);
    await host.restart(page);
    await open(page);

    await expect(page.getByText("Exp:")).toBeVisible();
    await expect(page.getByText("100.0%")).toHaveClass(/text-green-400/);
    await expect(page.getByText("Type the area level")).toBeHidden();
  });

  test("a typed area level hides the hint and gives the numbers", async ({
    page,
  }) => {
    await open(page);
    const area = page.getByRole("spinbutton", { name: /^Area level\./ });
    await expect(area).toBeVisible();
    await expect(area).toHaveAttribute("title", /^Area level\. Waystone tiers/);

    // level 1, area 5: safe zone 0 + 3 = 3, over = 3 - (5 - 1) = -1, diff 4 - 3 = 1, (6 / 7) ** 1.3 = 81.8%
    await area.fill("5");

    await expect(page.getByText("Type the area level")).toBeHidden();
    await expect(page.getByText("81.8%")).toHaveClass(/text-red-400/);
    await expect(page.getByText("-1", { exact: true })).toHaveClass(
      /text-red-400/,
    );
  });
});

test.describe("paste box of the widget menu", () => {
  test.describe("on Windows", () => {
    test.use({ userAgent: WINDOWS_AGENT });

    test("names Ctrl + V", async ({ page }) => {
      await expect(
        page.getByPlaceholder("Paste the item text here (Ctrl + V)"),
      ).toBeVisible();
    });
  });

  test.describe("on macOS", () => {
    test.use({ userAgent: MAC_AGENT });

    test("names Cmd + V", async ({ page }) => {
      await expect(
        page.getByPlaceholder("Paste the item text here (Cmd + V)"),
      ).toBeVisible();
    });
  });
});

test.describe("XP tracker while Client.txt is read", () => {
  const line = (text: string) =>
    `2025/09/11 18:24:17 167845515 2caa1afc [INFO Client 438888] ${text}`;
  const zone = (level: number, name: string) =>
    line(`Generating level ${level} area "${name}" with seed 3515667606`);
  const levelUp = (level: number) =>
    line(`: Kvan_seven_abyss (Mercenary) is now level ${level}`);

  /** What the page told the host about the lines of the log. */
  const logged = (host: FakeHost) =>
    host.received.flatMap((event) =>
      event.name === "CLIENT->MAIN::write-data" &&
      event.payload.action === "client-log-event"
        ? [event.payload.data]
        : [],
    );

  test("the widget is hidden while the log shows the login server, until an area is entered", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, "experience-tracker", {});
    const config = JSON.parse(host.config!);
    config.readClientLog = true;
    host.config = JSON.stringify(config);
    await host.restart(page);
    await page.getByRole("button", { name: "XP", exact: true }).click();
    const area = page.getByRole("spinbutton", { name: /^Area level\./ });
    await expect(area).toBeVisible();

    const log = (text: string) =>
      host.emit({
        name: "MAIN->CLIENT::game-log",
        payload: { lines: [line(text)] },
      });
    log("Connected to tor.login.pathofexile2.com in 0ms.");
    await expect(area).toBeHidden();

    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: { lines: [zone(5, "G1_2")] },
    });
    await expect(area).toBeVisible();
  });

  test("game log lines move the numbers and are passed on to the host", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, "experience-tracker", {});
    const config = JSON.parse(host.config!);
    config.readClientLog = true;
    host.config = JSON.stringify(config);
    await host.restart(page);
    await page.getByRole("button", { name: "XP", exact: true }).click();
    const area = page.getByRole("spinbutton", { name: /^Area level\./ });
    const character = page.getByRole("spinbutton", {
      name: "Your character level",
    });
    await expect(area).toHaveValue("1");
    await expect(character).toHaveValue("1");

    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: {
        lines: [line("Doodad hash: 1705339803"), zone(5, "G1_2"), levelUp(3)],
      },
    });
    await expect(area).toHaveValue("5");
    await expect(character).toHaveValue("3");
    // level 3, area 5: the safe zone is 3 and the monsters are 2 levels up
    await expect(page.getByText("1", { exact: true })).toHaveClass(
      /text-green-400/,
    );
    await expect
      .poll(() => logged(host))
      .toMatchObject([
        { type: "load-zone", zone: "g1_2", areaLevel: 5 },
        { type: "level-up", level: 3, charName: "Kvan_seven_abyss" },
      ]);

    // a town does not change the area level, though the host hears of it
    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: { lines: [zone(1, "G1_town")] },
    });
    await expect.poll(() => logged(host).length).toBe(3);
    await expect(area).toHaveValue("5");

    // a typed area level stays only until the next zone
    await area.fill("9");
    await expect(area).toHaveValue("9");
    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: { lines: [zone(6, "G1_3")] },
    });
    await expect(area).toHaveValue("6");
  });

  test("permanent bonuses of the log are listed, ticked, and can be cleared", async ({
    page,
    host,
  }) => {
    await restartWith(page, host, "campaign-rewards", {});
    const config = JSON.parse(host.config!);
    config.readClientLog = true;
    host.config = JSON.stringify(config);
    await host.restart(page);
    await page.getByRole("button", { name: /^Campaign rewards/ }).click();

    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: {
        lines: [
          line(
            ": Kvan_seven_abyss has received +10% to [Resistances|Cold Resistance].",
          ),
          line(": You have received 2 Weapon Set Passive Skill Points."),
        ],
      },
    });
    const bonus = page.getByRole("checkbox", {
      name: /^\+10% to Cold Resistance\./,
    });
    await expect(bonus).toBeChecked();
    await expect(
      page.getByRole("checkbox", {
        name: /^2 weapon set passive skill points/,
      }),
    ).toBeChecked();
    await bonus.uncheck();
    await expect(bonus).not.toBeChecked();

    // the first click only asks
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page
      .getByRole("button", { name: "Click again to clear the list" })
      .click();
    await expect(page.getByRole("checkbox", { name: /^\+10%/ })).toBeHidden();
    await expect(page.getByText("Bonuses appear here")).toBeVisible();
  });
});
