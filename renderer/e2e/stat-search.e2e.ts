import { test, expect } from "./fake-host";
import type { FakeHost } from "./fake-host";
import { RARE_BOW } from "./items";

const LIFE = "explicit.stat_3299347043";

function searchedStats(host: FakeHost) {
  const search = host.proxied.findLast((request) => request.method === "POST");
  const body = search?.body as {
    query: { stats: Array<{ filters: Array<Record<string, unknown>> }> };
  };
  return body.query.stats[0].filters;
}

test("a stat the item does not have is added from a search and sent with the typed minimum", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();

  await page.getByRole("button", { name: "Add a stat" }).click();
  const box = page.getByRole("combobox", { name: "Add a stat" });
  await expect(box).toBeFocused();

  // no words, no list; words in any order and case find the stat once per kind,
  // the kinds in the trade site's order
  await expect(page.getByRole("listbox")).toBeHidden();
  await box.fill("LIFE maximum");
  const options = page.getByRole("option");
  await expect(options.first()).toHaveText(/pseudo$/);
  await expect(
    options.filter({ hasText: /^# to maximum Life\s*explicit$/ }),
  ).toHaveCount(1);
  // the list is cut at 50 lines: the start of a kind's name narrows it to that kind
  await expect(options).toHaveCount(50);
  await box.fill("LIFE maximum impl");
  await expect(options.first()).toHaveText(/^# to maximum Life\s*implicit$/);
  await expect(options.filter({ hasNotText: /implicit$/ })).toHaveCount(0);

  await box.fill("zzzz");
  await expect(page.getByText("No stat has these words")).toBeVisible();

  // Enter takes the first line; the search field is gone and MIN has the focus
  await box.fill("maximum life expl");
  await expect(options.first()).toHaveText(/^# to maximum Life\s*explicit$/);
  await box.press("Enter");
  await expect(box).toBeHidden();
  const row = page.getByRole("button", { name: "# to maximum Life" });
  await expect(row).toBeVisible();
  await expect(page.getByRole("button", { name: "Add a stat" })).toBeVisible();
  // adding a stat alone asks the trade site nothing
  expect(host.proxied.some((request) => request.method === "POST")).toBe(false);

  await expect(page.locator("input:focus")).toHaveAttribute(
    "placeholder",
    "min",
  );
  await page.keyboard.type("80");
  await page.keyboard.press("Enter");

  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(searchedStats(host)).toContainEqual({
    id: LIFE,
    value: { min: 80 },
    disabled: false,
  });

  // the list has the stat now, so the search does not offer it again
  await page.getByRole("button", { name: "Add a stat" }).click();
  await page.getByRole("combobox", { name: "Add a stat" }).fill("maximum life");
  await expect(
    page
      .getByRole("option")
      .filter({ hasText: /^# to maximum Life\s*explicit$/ }),
  ).toHaveCount(0);
});

test("a row's stat is changed only through its own button, and keeps its number", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  await expect(accuracy).toBeVisible();

  // a click on the stat's text only unticks and ticks it, as before
  await expect(accuracy.locator("i")).toHaveClass(/fa-check-square/);
  await accuracy.click();
  await expect(page.getByRole("combobox")).toBeHidden();
  await expect(accuracy.locator("i")).toHaveClass(/fa-square/);
  await accuracy.click();
  await expect(accuracy.locator("i")).toHaveClass(/fa-check-square/);

  // Escape, or a click elsewhere, leaves the row as it was
  await accuracy.hover();
  await page.getByRole("button", { name: "Change this stat" }).first().click();
  const box = page.getByRole("combobox", { name: "Change this stat" });
  await expect(box).toBeFocused();
  await box.fill("maximum mana");
  // the tier and the range describe the stat that is being replaced
  await expect(page.getByTitle("Tier 1", { exact: true })).toBeHidden();
  await box.press("Escape");
  await expect(box).toBeHidden();
  await expect(accuracy).toBeVisible();
  await expect(page.getByTitle("Tier 1", { exact: true })).toBeVisible();

  await accuracy.hover();
  await page.getByRole("button", { name: "Change this stat" }).first().click();
  await box.fill("to maximum mana");
  // the row's own kind comes first
  await expect(page.getByRole("option").first()).toHaveText(
    /^# to maximum Mana\s*explicit$/,
  );
  await page
    .getByRole("option")
    .filter({ hasText: /^# to maximum Mana\s*explicit$/ })
    .click();

  await expect(accuracy).toBeHidden();
  const mana = page.getByRole("button", { name: "57 to maximum Mana" });
  await expect(mana).toBeVisible();
  await expect(mana.locator("i")).toHaveClass(/fa-check-square/);

  // moving the pointer from the filters to the Search area starts the search
  // (the button is gone at once, so there is no hit target to wait for)
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  const stats = searchedStats(host);
  expect(stats).toContainEqual(
    expect.objectContaining({
      id: "explicit.stat_1050105434",
      disabled: false,
    }),
  );
  expect(stats.some((stat) => String(stat.id).includes("stat_691932474"))).toBe(
    false,
  );
});

test("two stats with the same text and kind are told apart, and each has its own row", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const rows = page.getByRole("button", { name: "to Accuracy Rating" });
  await expect(rows).toHaveCount(1);

  // the bow's accuracy is the weapon's own. Changed to the character's stat of
  // the same text, the row keeps its number and the search field closes
  await rows.hover();
  await page.getByRole("button", { name: "Change this stat" }).first().click();
  const box = page.getByRole("combobox", { name: "Change this stat" });
  await box.fill("to accuracy rating");
  await expect(page.getByRole("option").first()).toHaveText(
    /^# to Accuracy Rating\s*explicit$/,
  );
  await box.press("Enter");
  await expect(box).toBeHidden();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeFocused();

  // the weapon's own stat is offered again, marked, and gets a row of its own
  await page.getByRole("button", { name: "Add a stat" }).click();
  await page
    .getByRole("combobox", { name: "Add a stat" })
    .fill("to accuracy rating expl");
  await page
    .getByRole("option")
    .filter({ hasText: /^# to Accuracy Rating\s*local explicit$/ })
    .click();
  await expect(rows).toHaveCount(2);

  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();
  const ids = searchedStats(host).map((stat) => stat.id);
  expect(ids).toContain("explicit.stat_803737631");
  expect(ids).toContain("explicit.stat_691932474");
});

test("Escape gives the focus back to what opened the search", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const add = page.getByRole("button", { name: "Add a stat" });
  await add.click();
  await page.getByRole("combobox", { name: "Add a stat" }).press("Escape");
  await expect(add).toBeFocused();

  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  await accuracy.hover();
  await page.getByRole("button", { name: "Change this stat" }).first().click();
  await page
    .getByRole("combobox", { name: "Change this stat" })
    .press("Escape");
  await expect(accuracy).toBeFocused();
});

test("an added stat can be removed again, and only an added one", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const add = page.getByRole("button", { name: "Add a stat" });
  await add.click();
  const box = page.getByRole("combobox", { name: "Add a stat" });
  await box.fill("maximum life expl");
  await box.press("Enter");
  const life = page.getByRole("button", { name: "# to maximum Life" });
  await expect(life).toBeVisible();

  const remove = page.getByRole("button", { name: "Remove this stat" });
  await expect(remove).toHaveCount(1);
  await remove.click();
  await expect(life).toBeHidden();
  await expect(add).toBeFocused();
  await expect(
    page.getByRole("button", { name: "6 of 8 stats" }),
  ).toBeVisible();
  expect(host.proxied.some((request) => request.method === "POST")).toBe(false);
});

test("Space ticks a stat and Enter starts the search", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  await expect(accuracy).toHaveAttribute("aria-pressed", "true");

  await accuracy.press("Space");
  await expect(accuracy).toHaveAttribute("aria-pressed", "false");
  await accuracy.press("Space");
  await expect(accuracy).toHaveAttribute("aria-pressed", "true");
  expect(host.proxied.some((request) => request.method === "POST")).toBe(false);

  await accuracy.press("Enter");
  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(accuracy).toHaveAttribute("aria-pressed", "true");
});

test("the row below stays where it is while a stat is being changed", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  const below = page.getByRole("button", {
    name: "15% increased Light Radius",
  });
  const top = async () => (await below.boundingBox())!.y;
  const before = await top();

  const accuracy = page.getByRole("button", { name: "57 to Accuracy Rating" });
  await accuracy.hover();
  await page.getByRole("button", { name: "Change this stat" }).first().click();
  await expect(page.getByRole("combobox")).toBeFocused();
  // a press on the row below closes the search: if the row moved now, the press would miss it
  expect(await top()).toBe(before);
});

test("the results of Add a stat are not hidden behind the Search row of a small window", async ({
  page,
  host,
}) => {
  await page.setViewportSize({ width: 1600, height: 560 });
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Add a stat" }).click();
  await page.getByRole("combobox", { name: "Add a stat" }).fill("maximum life");

  const list = (await page.getByRole("listbox").boundingBox())!;
  const search = (await page
    .getByRole("button", { name: "Search", exact: true })
    .boundingBox())!;
  expect(list.y + list.height).toBeLessThanOrEqual(search.y);
});
