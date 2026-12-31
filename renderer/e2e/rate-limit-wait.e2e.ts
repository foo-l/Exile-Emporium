import {
  test,
  expect,
  recordOpenedPages,
  turnBulkListingsOn,
} from "./fake-host";
import { ALCHEMY_STACK, RARE_BOW } from "./items";

// one search allowed in 60 s, and one already used
const ONE_SEARCH_USED = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "1:60:60",
  "x-rate-limit-ip-state": "1:60:0",
};

test("a refused search shows a neutral box that counts down, and Retry waits for zero", async ({
  page,
  host,
}) => {
  await page.clock.install();
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      headers: ONE_SEARCH_USED,
      json: { id: "query1", result: [], total: 0 },
    }),
  );
  host.copyItem(RARE_BOW);
  const search = page.getByRole("button", { name: "Search", exact: true });
  await search.click();
  await expect(page.getByText("Matched:")).toBeVisible();

  // a changed filter searches again: the app's own limit refuses it without asking the site
  await page.getByRole("button", { name: "57 to Accuracy Rating" }).click();
  // forced: the page rebuilds the button while Playwright checks what is under it
  await search.click({ force: true });

  const box = page.getByText("Search limit reached");
  await expect(box).toBeVisible();
  await expect(page.getByText("Trade site request failed")).toBeHidden();
  await expect(
    page.getByText(/The trade site limits how many searches/),
  ).toBeVisible();
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeDisabled();
  // nothing to sign in to or to check: the player's own browser, unless the built-in one is on
  const opened = await recordOpenedPages(page);
  await page.getByRole("button", { name: "Open in browser" }).click();
  expect(await opened()).toHaveLength(1);
  await expect(page.locator("webview")).toBeHidden();

  await page.clock.pauseAt(Date.now() + 1000);
  const countdown = page.getByText(/You can search again in \d+ s/);
  const secondsLeft = async () =>
    Number((await countdown.textContent())!.match(/\d+/)![0]);
  const before = await secondsLeft();
  const requests = host.proxied.length;
  await page.clock.runFor(10_000);
  expect(await secondsLeft()).toBe(before - 10);
  await expect(retry).toBeDisabled();
  // counting sends nothing, to the site or anywhere else
  expect(host.proxied).toHaveLength(requests);

  // one second before zero Retry is still off, at zero it is on
  await page.clock.runFor((before - 11) * 1000);
  expect(await secondsLeft()).toBe(1);
  await expect(retry).toBeDisabled();
  await page.clock.runFor(1000);
  await expect(page.getByText("You can search again now.")).toBeVisible();
  await expect(retry).toBeEnabled();
  expect(host.proxied).toHaveLength(requests);

  await retry.click();
  await expect(page.getByText("Search limit reached")).toBeHidden();
  expect(host.proxied.length).toBeGreaterThan(requests);
});

test("a 429 with a Retry-After shows the same box in the bulk view", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  await page.clock.install();
  host.onProxy(/\/api\/trade2\/exchange\//, (route) =>
    route.fulfill({
      status: 429,
      headers: { "retry-after": "30" },
      json: { error: { code: 3, message: "Rate limit exceeded" } },
    }),
  );
  host.copyItem(ALCHEMY_STACK);

  await expect(page.getByText("Search limit reached")).toBeVisible();
  await expect(page.getByText("Rate limit exceeded")).toBeHidden();
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeDisabled();

  await page.clock.pauseAt(Date.now() + 1000);
  const requests = host.proxied.length;
  await page.clock.runFor(31_000);
  await expect(retry).toBeEnabled();
  expect(host.proxied).toHaveLength(requests);
});
