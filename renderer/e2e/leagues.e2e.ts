import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** Starts the app again with the saved config changed in its top level fields. */
async function restartWithConfig(
  page: Page,
  host: FakeHost,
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
  host.config = JSON.stringify({
    ...JSON.parse(saved.payload.contents),
    ...fields,
  });
  await host.restart(page);
}

const searchRequests = (host: FakeHost) =>
  host.proxied.filter((r) => /\/api\/trade2\/search\//.test(r.url));

test("a saved league that has ended is replaced by the challenge league", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) =>
    route.fulfill({
      json: {
        result: ["Standard", "Hardcore", "Dawn", "HC Dawn"].map((id) => ({
          id,
          realm: "poe2",
          text: id,
        })),
      },
    }),
  );
  await restartWithConfig(page, host, { leagueId: "Old League" });

  host.copyItem(RARE_BOW);
  await expect(
    page.getByRole("button", { name: "Dawn, Change league" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();

  expect(searchRequests(host).map((r) => r.url)).toEqual([
    "www.pathofexile.com/api/trade2/search/Dawn",
  ]);
  // the prices of that league are the ones loaded
  expect(
    host.proxied.some(
      (r) => r.url === "api.exiledexchange2.dev/proxy/Dawn/overviewData.json",
    ),
  ).toBe(true);
  expect(host.proxied.some((r) => r.url.includes("Old League"))).toBe(false);
});

test("a saved private league stays selected when the trade site does not list it", async ({
  page,
  host,
}) => {
  await restartWithConfig(page, host, { leagueId: "My League (PL1234)" });

  host.copyItem(RARE_BOW);
  await expect(
    page.getByRole("button", { name: "My League (PL1234), Change league" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("5 exalted")).toBeVisible();

  expect(searchRequests(host).map((r) => r.url)).toEqual([
    "www.pathofexile.com/api/trade2/search/My%20League%20(PL1234)",
  ]);
});
