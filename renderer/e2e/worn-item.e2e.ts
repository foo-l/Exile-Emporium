import { test, expect } from "./fake-host";
import { RARE_BOW } from "./items";
import { POB_BUILD, pobCode } from "./pob";

test("a kept item is compared with the next item of its slot and its listings", async ({
  page,
  host,
}) => {
  Object.assign(host.listings[0].item, {
    explicitMods: [
      {
        description: "+58 to [Accuracy] Rating",
        hash: "stat.explicit.stat_691932474",
      },
    ],
  });

  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "I wear this" }).click();
  await expect(
    page.getByRole("button", { name: "You wear this" }),
  ).toBeDisabled();
  const comparison = page.getByRole("region", {
    name: "Against what you wear: Rider Bow",
  });
  await expect(comparison).toBeHidden();

  host.copyItem(
    RARE_BOW.replace("+57(41-60)", "+60(41-60)").replace(
      "15% increased Light Radius\n",
      "",
    ),
  );
  await expect(comparison.getByText("+3 to Accuracy Rating")).toBeVisible();
  await expect(
    comparison.getByText("-15% increased Light Radius"),
  ).toBeVisible();
  await expect(comparison.getByText("lost", { exact: true })).toBeVisible();

  // the search starts when the pointer moves from the filters onto Search
  await page.getByRole("switch", { name: "Mods" }).hover();
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect(
    page.getByTitle("Against your item: 0 better, 0 equal, 1 worse"),
  ).toBeVisible();

  const tradeRequests = () =>
    host.proxied.filter((r) => r.url.includes("/api/trade2/")).length;
  const before = tradeRequests();
  await page.getByRole("button", { name: "vs. this item" }).click();
  await expect(
    page.getByTitle("Against what you wear: 1 better, 0 equal, 0 worse"),
  ).toBeVisible();
  expect(tradeRequests()).toBe(before);
});

test("the worn gear is imported from a Path of Building code", async ({
  page,
  host,
}) => {
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "Price check", exact: true }).click();
  const code = page.getByRole("textbox", {
    name: "Worn gear from Path of Building",
  });
  const importButton = page.getByRole("button", {
    name: "Import",
    exact: true,
  });

  await code.fill("https://pobb.in/abc123");
  await importButton.click();
  await expect(page.getByText("This is a link.")).toBeVisible();

  await code.fill(pobCode(POB_BUILD));
  await importButton.click();
  await expect(page.getByText("This is a link.")).toBeHidden();
  // in the list of kept items and in the result of the import
  await expect(page.getByText("Rider Bow", { exact: true })).toHaveCount(2);
  await expect(page.getByText("The app does not know this item")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();

  // the bow of the code has +57 to Accuracy Rating
  host.copyItem(RARE_BOW.replace("+57(41-60)", "+60(41-60)"));
  await expect(
    page
      .getByRole("region", { name: "Against what you wear: Rider Bow" })
      .getByText("+3 to Accuracy Rating"),
  ).toBeVisible();
});
