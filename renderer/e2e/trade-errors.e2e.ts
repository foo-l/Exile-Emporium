import type { Page, Route } from "@playwright/test";
import { test, expect, turnBulkListingsOn } from "./fake-host";
import { ALCHEMY_STACK, RARE_BOW } from "./items";

const WEB_PAGE = {
  contentType: "text/html",
  body: "<html>Just a moment...</html>",
};

const answer = (route: Route, status: number, headers = {}) =>
  route.fulfill({ status, headers, ...WEB_PAGE });

const search = (page: Page) =>
  page.getByRole("button", { name: "Search", exact: true });

test("a web page instead of search results says what happened and what to press", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) => answer(route, 200));
  host.copyItem(RARE_BOW);
  await search(page).click();

  await expect(page.getByText("Trade site request failed")).toBeVisible();
  await expect(
    page.getByText(
      "The trade site sent a web page instead of data. It may be down, in maintenance, or showing a check.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      'Press "Open in browser", complete any check shown there, then press "Retry".',
    ),
  ).toBeVisible();
  await expect(page.getByText(/valid JSON|Unexpected token/)).toBeHidden();
  await expect(page.getByRole("button", { name: "Retry" })).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Open in browser" }),
  ).toBeEnabled();
});

test("a status that is not OK names the status", async ({ page, host }) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) => answer(route, 503));
  host.copyItem(RARE_BOW);
  await search(page).click();

  await expect(
    page.getByText(/^The trade site answered with status 503\./),
  ).toBeVisible();
  await expect(page.getByText(/^Try again later with "Retry"/)).toBeVisible();
  await expect(page.getByText(/valid JSON|Unexpected token/)).toBeHidden();
});

test("a 429 without a wait time says there were too many requests", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) => answer(route, 429));
  host.copyItem(RARE_BOW);
  await search(page).click();

  await expect(
    page.getByText(
      "The trade site refused the search because of too many requests (status 429).",
    ),
  ).toBeVisible();
  await expect(
    page.getByText('Wait a while before you search again, then press "Retry".'),
  ).toBeVisible();
  // not the countdown box: the site named no wait
  await expect(page.getByText("Search limit reached")).toBeHidden();
});

test("a bulk search answered with a web page shows the same box", async ({
  page,
  host,
}) => {
  await turnBulkListingsOn(page, host);
  host.onProxy(/\/api\/trade2\/exchange\//, (route) => answer(route, 200));
  host.copyItem(ALCHEMY_STACK);

  await expect(
    page.getByText(/^The trade site sent a web page instead of data\./),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeEnabled();
  // a check counts for the app only in its own browser
  await page.getByRole("button", { name: "Open in browser" }).click();
  await expect(page.locator("webview")).toBeAttached();
});

test("the app does not search again by itself, and Retry sends one search", async ({
  page,
  host,
}) => {
  await page.clock.install();
  let failing = true;
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    failing
      ? answer(route, 503)
      : route.fulfill({ json: { id: "query1", result: [], total: 0 } }),
  );
  host.copyItem(RARE_BOW);
  await search(page).click();
  await expect(
    page.getByText(/^The trade site answered with status/),
  ).toBeVisible();

  const requests = host.proxied.length;
  await page.clock.runFor(10 * 60_000);
  expect(host.proxied).toHaveLength(requests);
  await expect(
    page.getByText(/^The trade site answered with status/),
  ).toBeVisible();

  failing = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Matched:")).toBeVisible();
  expect(
    host.proxied.filter((r) => /trade2\/search\//.test(r.url)),
  ).toHaveLength(2);
});

test("a failed league list says what it is needed for and offers Retry", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) => answer(route, 503));
  // the list is asked for once, at start
  await host.restart(page);
  host.copyItem(RARE_BOW);

  await expect(page.getByText("Failed to load leagues")).toBeVisible();
  await expect(
    page.getByText(
      'The league list is needed to choose a league for searches. Press "Retry" to load the list again.',
    ),
  ).toBeVisible();
  await expect(page.getByText(/serviceWorker|"retry-after"/)).toBeHidden();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

const webviewSrc = (page: Page) =>
  page.locator("webview").evaluate((el) => (el as HTMLIFrameElement).src);

test("a failed league list loads again with Retry, and Browser opens the trade site inside the window", async ({
  page,
  host,
}) => {
  let loads = 0;
  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) =>
    ++loads === 1
      ? answer(route, 503)
      : route.fulfill({
          json: {
            result: [{ id: "Standard", realm: "poe2", text: "Standard" }],
          },
        }),
  );
  await host.restart(page);
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Failed to load leagues")).toBeVisible();
  await expect(search(page)).toBeHidden();

  await page.getByRole("button", { name: "Retry" }).click();

  await expect(page.getByText("Failed to load leagues")).toBeHidden();
  await expect(search(page)).toBeVisible();
  expect(loads).toBe(2);

  // the same failure again, now with the browser
  host.onProxy(/\/api\/trade2\/data\/leagues$/, (route) => answer(route, 503));
  await host.restart(page);
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Browser" }).click();

  await expect(page.locator("webview")).toBeAttached();
  expect(await webviewSrc(page)).toBe(
    "https://www.pathofexile.com/api/trade2/data/leagues",
  );
  await expect(
    page.getByText("to switch between browser and game."),
  ).toBeVisible();
  await expect(page.getByText("Shift + Space")).toBeVisible();
});

test("a league list that is never answered shows that it is loading", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/data\/leagues$/, () => new Promise(() => {}));
  await host.restart(page);
  host.copyItem(RARE_BOW);

  await expect(page.getByText("Loading leagues…")).toBeVisible();
  await expect(search(page)).toBeHidden();
});

test("Open in browser on a trade error shows the trade site in the window with the switch hint", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) => answer(route, 503));
  host.copyItem(RARE_BOW);
  await search(page).click();
  await expect(
    page.getByText(/^The trade site answered with status 503\./),
  ).toBeVisible();
  const requests = host.proxied.length;

  await page.getByRole("button", { name: "Open in browser" }).click();

  await expect(page.locator("webview")).toBeAttached();
  expect(await webviewSrc(page)).toMatch(
    /^https:\/\/www\.pathofexile\.com\/trade2\/search\/poe2\/Standard\?q=\{.*"stats"/,
  );
  await expect(
    page.getByText("to switch between browser and game."),
  ).toBeVisible();
  // the window keeps the filters beside the browser and sends nothing more
  const filters = page.getByRole("button", { name: "Item Level:" });
  await expect(filters).toBeVisible();
  expect(host.proxied).toHaveLength(requests);

  await page.locator("#price-window").getByTitle("Close").click();
  await expect(page.locator("webview")).toBeHidden();
  await expect(filters).toBeHidden();
});
