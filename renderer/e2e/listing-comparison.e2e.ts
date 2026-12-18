import { test, expect } from "./fake-host";
import { RARE_BOW } from "./items";

test("a listing shows what the search asked for and the buyout fee", async ({
  page,
  host,
}) => {
  const [first] = host.listings;
  Object.assign(first.item, {
    explicitMods: [
      {
        description: "Adds 5 to 100 [Lightning] Damage",
        hash: "stat.explicit.stat_3336890334",
      },
      {
        description: "+60 to [Accuracy] Rating",
        hash: "stat.explicit.stat_691932474",
      },
    ],
  });
  Object.assign(first.listing, { fee: 1234 });

  host.copyItem(RARE_BOW);
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  // the search starts when the pointer moves from the filters onto Search
  await page.getByRole("switch", { name: "Mods" }).hover();
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(page.getByText("5 exalted")).toBeVisible();

  // the row sums it up without the tooltip
  await expect(
    page.getByTitle("Against your item: 1 better, 0 equal, 0 worse"),
  ).toHaveText("1");

  // the tooltip shows while Shift is held
  await page.getByText("5 exalted").hover();
  await page.keyboard.down("Shift");
  const tooltip = page.locator(".tippy-box");
  await expect(
    tooltip.getByText("Instant buyout fee: 1,234 gold"),
  ).toBeVisible();
  await expect(tooltip.locator("i.fa-check").first()).toBeVisible();
  await expect(tooltip.getByText("+3", { exact: true })).toBeVisible();
  await expect(
    page.getByTitle("Instant buyout, fee: 1,234 gold"),
  ).toBeVisible();
});
