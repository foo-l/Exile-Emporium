import { test, expect } from "./fake-host";
import { HEROIC_TRAGEDY, RARE_RING } from "./items";

const LIMITS = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "100:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

test("a Timeless Jewel shows what it changes at each socket, wanted notables and pinned sockets first", async ({
  page,
  host,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  host.copyItem(HEROIC_TRAGEDY);

  const card = page.getByRole("region", { name: "What this jewel changes" });
  await expect(card).toContainText("6790, Vorana");
  const sockets = card.locator("ul > li:has(> div)");
  await expect(sockets).toHaveCount(60);
  await expect(
    sockets.filter({ hasText: "By Touch of the Grave" }),
  ).toContainText("Bone Spike → Steel Bastion");
  await expect(card.getByText("Black Scythe Training").first()).toBeAttached();
  await expect(card.getByRole("link", { name: "FrZRyZe" })).toHaveAttribute(
    "href",
    "https://github.com/FrZRyZe/poe2-timeless-jewels",
  );

  // the sockets that give what is wanted stay, the others go
  const wanted = card.getByRole("textbox", { name: /^Wanted notables/ });
  await wanted.fill("firedancer, steel bastion");
  await expect(sockets.first()).toContainText("Firedancer");
  await expect(sockets.first()).toContainText("Steel Bastion");
  expect(await sockets.count()).toBeLessThan(60);
  await wanted.fill("no such notable");
  await expect(card.getByText("No socket gives any of these")).toBeVisible();
  // a notable of the tree finds its socket
  await wanted.fill("bone spike");
  await expect(sockets).toHaveCount(1);
  await expect(sockets).toContainText("By Touch of the Grave");

  // a pinned socket stays at the top, for the next jewel too
  await wanted.fill("");
  await card
    .getByRole("button", {
      name: "Keep the socket by Touch of the Grave at the top",
    })
    .click();
  await expect(sockets.first()).toContainText("By Touch of the Grave");
  host.copyItem(HEROIC_TRAGEDY.replace("6790", "6791"));
  await expect(card).toContainText("6791, Vorana");
  await expect(sockets.first()).toContainText("By Touch of the Grave");

  host.copyItem(HEROIC_TRAGEDY.replace("6790", "67900"));
  await expect(card.getByText("not one this jewel can have")).toBeVisible();

  host.copyItem(RARE_RING);
  await expect(card).toBeHidden();
});

test("the number of a Timeless Jewel is searched under any name, or only under its own", async ({
  page,
  host,
}) => {
  const names: string[][] = [];
  host.onProxy(/\/api\/trade2\/fetch\//, (route) =>
    route.fulfill({ headers: LIMITS, json: { result: host.listings } }),
  );
  host.onProxy(/\/api\/trade2\/search\//, (route) => {
    const { stats } = route.request().postDataJSON().query;
    names.push(
      stats
        .flatMap((group: { filters: Array<{ id: string }> }) => group.filters)
        .map(({ id }: { id: string }) => id)
        .filter((id: string) => id.includes("3418580811")),
    );
    return route.fulfill({
      headers: LIMITS,
      json: {
        id: "query1",
        result: host.listings.map(({ id }) => id),
        total: host.listings.length,
      },
    });
  });
  host.copyItem(HEROIC_TRAGEDY.replace("Vorana", "Medved"));

  await expect(page.getByText("5 exalted")).toBeVisible();
  expect(names.at(-1)).toHaveLength(3);
  await expect(page.getByRole("button", { name: "Any name" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Medved", exact: true }).click();
  // the pointer coming from the filters starts the search
  await page
    .getByRole("button", { name: "Search", exact: true })
    .hover({ force: true });
  await expect
    .poll(() => names.at(-1))
    .toEqual(["explicit.stat_3418580811|22"]);
});

test("the prices are in view after the first Timeless Jewel, whose data loads after the search starts", async ({
  page,
  host,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.route("**/data/timeless.json", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  host.copyItem(HEROIC_TRAGEDY);

  await expect(
    page.getByRole("textbox", { name: /^Wanted notables/ }),
  ).toBeAttached();
  await expect(page.getByText("5 exalted")).toBeInViewport();
});

test("data that did not load is asked for again with the next jewel", async ({
  page,
  host,
}) => {
  let answers = 0;
  await page.route("**/data/timeless.json", (route) => {
    answers += 1;
    return answers === 1 ? route.fulfill({ status: 500 }) : route.continue();
  });
  const card = page.getByRole("region", { name: "What this jewel changes" });
  host.copyItem(HEROIC_TRAGEDY);
  await expect(card).toContainText("could not be loaded");

  host.copyItem(HEROIC_TRAGEDY.replace("6790", "6791"));
  await expect(card.getByText("By Touch of the Grave")).toBeAttached();
});
