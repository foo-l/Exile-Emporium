import { test, expect } from "./fake-host";
import { RARE_BOW } from "./items";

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
