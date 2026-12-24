import { test, expect, recordOpenedPages, type Page } from "./fake-host";
import { RARE_BOW, WAYSTONE } from "./items";

const mark = (page: Page, modifier: string) =>
  page.getByRole("button", { name: modifier }).locator("i");

test("the item check of a waystone lists its modifiers with the default mark", async ({
  page,
  host,
}) => {
  host.copyItem(WAYSTONE, { target: "item-check" });

  await expect(page.getByText("Profile")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "28% increased Monster Damage" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Monsters fire 2 additional Projectiles",
    }),
  ).toBeVisible();
  // the default config warns about this modifier in profile 1
  await expect(mark(page, "-10% maximum Player Resistances")).toHaveClass(
    /fa-exclamation-triangle/,
  );
});

test("the item check of a waystone counts its modifiers above the list", async ({
  page,
  host,
}) => {
  host.copyItem(WAYSTONE, { target: "item-check" });

  await expect(page.getByText("Modifiers: 3")).toBeVisible();
});

test("the map check sums up the marks and totals and lists marked lines first", async ({
  page,
  host,
}) => {
  host.copyItem(WAYSTONE, { target: "item-check" });

  await expect(page.getByText("Warning: 1")).toBeVisible();
  await expect(page.getByText("Unmarked: 2")).toBeVisible();
  await expect(page.getByText("Waystone Drop Chance: +75%")).toBeVisible();
  const first = page.getByTitle("Click to cycle the mark").first();
  await expect(first).toContainText("maximum Player Resistances");

  // a click changes the counts but leaves the line where it is
  await first.click();
  await expect(page.getByText("Good: 1")).toBeVisible();
  await expect(first).toContainText("maximum Player Resistances");
});

test("a long modifier of a waystone wraps instead of being cut", async ({
  page,
  host,
}) => {
  const LONG =
    "Abyssal Monsters have 30% increased Effectiveness for each closed Pit, up to 100%";
  host.copyItem(
    WAYSTONE.replace(
      "Monsters fire 2 additional Projectiles",
      `Monsters fire 2 additional Projectiles\n{ Prefix Modifier "Abyssal" (Tier: 1) }\n${"{LONG}"}`,
    ).replace("{LONG}", LONG),
    { target: "item-check" },
  );

  // the modifier text is the second child of the button, after the mark
  const text = page
    .getByRole("button", { name: LONG })
    .locator("> :nth-child(2)");
  await expect(text).toBeVisible();
  const { scrollWidth, clientWidth } = await text.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test("a modifier marked as dangerous is kept per profile and saved when the check closes", async ({
  page,
  host,
}) => {
  host.copyItem(WAYSTONE, { target: "item-check" });
  const damage = page.getByRole("button", {
    name: "28% increased Monster Damage",
  });

  await damage.click();
  await expect(mark(page, "28% increased Monster Damage")).toHaveClass(
    /fa-skull-crossbones/,
  );

  // profile II has its own marks
  await page.getByRole("button", { name: "II", exact: true }).click();
  await expect(mark(page, "28% increased Monster Damage")).not.toHaveClass(
    /fa-skull-crossbones/,
  );

  // in a browser the widget has a hide button; in the game the check closes when the game takes the focus back
  await page.getByRole("button", { name: "hide" }).click();
  await expect(damage).toBeHidden();
  // the config is saved when the overlay window loses the focus
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));

  await expect
    .poll(() => {
      const saved = host.received.findLast(
        (event) => event.name === "CLIENT->MAIN::save-config",
      );
      if (saved?.name !== "CLIENT->MAIN::save-config") return undefined;
      const config = JSON.parse(saved.payload.contents);
      return config.widgets.find(
        (widget: { wmType: string }) => widget.wmType === "item-check",
      ).maps;
    })
    .toMatchObject({
      profile: 2,
      selectedStats: [
        { matcher: "#% maximum Player Resistances", decision: "w--" },
        { matcher: "#% increased Monster Damage", decision: "d--" },
      ],
    });
});

test("the item check of a weapon shows its damage and searches the stash for its name", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW, { target: "item-check" });

  await expect(page.getByText("Rider Bow")).toBeVisible();
  // (36 + 61) / 2 physical and 86 elemental damage per attack, 1.2 attacks per second
  await expect(page.getByText("Physical DPS").locator("..")).toHaveText(
    "Physical DPS: 58Elemental DPS: 103Total DPS: 161",
  );

  await page.getByRole("button", { name: "Find in Stash" }).click();

  expect(host.received.at(-1)).toEqual({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "stash-search", text: '"Rider Bow"' },
  });
});

test("the wiki and poedb buttons of the item check open the item's pages", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  host.copyItem(RARE_BOW, { target: "item-check" });

  await page.getByRole("button", { name: "wiki" }).click();
  await page.getByRole("button", { name: "poedb" }).click();

  expect(await opened()).toEqual([
    "https://www.poe2wiki.net/wiki/Rider Bow",
    "https://poe2db.tw/us/Bows#ModifiersCalc",
  ]);
});

test("the wiki hotkey opens the page without showing the item check", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  host.copyItem(RARE_BOW, { target: "open-wiki" });

  await expect
    .poll(opened)
    .toEqual(["https://www.poe2wiki.net/wiki/Rider Bow"]);
  await expect(page.getByRole("button", { name: "wiki" })).toBeHidden();
});
