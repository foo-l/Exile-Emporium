import { test, expect, type FakeHost } from "./fake-host";
import { RARE_BOW } from "./items";

const asked = (host: FakeHost) =>
  host.received.filter((e) => e.name === "CLIENT->MAIN::read-loot-filter")
    .length;

test("a price check names the loot filter rule of the item and shows its text", async ({
  page,
  host,
}) => {
  const row = page.getByRole("region", { name: "Loot filter" });

  // without a path nothing is asked for
  host.copyItem(RARE_BOW);
  await expect(page.getByRole("switch", { name: "Mods" })).toBeVisible();
  await expect(row).toBeHidden();
  expect(asked(host)).toBe(0);
  await page.locator("#price-window").getByTitle("Close").click();

  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "General", exact: true }).click();
  await page.getByLabel("Loot filter file").fill("/poe2/my.filter");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  host.lootFilter = `# <b>mine</b>
Hide
  Class "Rings"

Hide
  AreaLevel >= 65
  Rarity Rare

Show # <i>bows</i>
  BaseType "Rider Bow"
  SetFontSize 45
`;
  host.copyItem(RARE_BOW);
  const rule = row.getByRole("button", { name: "Shown by the rule at line 9" });
  await expect(rule).toBeVisible();
  await expect(
    row.getByRole("button", { name: "line 5 (AreaLevel)" }),
  ).toBeVisible();

  await rule.click();
  await expect(row.locator("pre")).toHaveText(
    'Show # <i>bows</i>\n  BaseType "Rider Bow"\n  SetFontSize 45',
  );
  await rule.click();
  await expect(row.locator("pre")).toBeHidden();
});
