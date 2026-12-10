import { test, expect } from "./fake-host";
import { GERMAN_ITEM, OCR_WINDOW_TEXT, RARE_BOW } from "./items";

test("price check of a rare item searches the trade site and lists the results", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByText("Total DPS: 173").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("5 exalted")).toBeVisible();
  await expect(page.getByText("1 divine")).toBeVisible();

  const search = host.proxied.find((request) => request.method === "POST");
  expect(search?.url).toBe("www.pathofexile.com/api/trade2/search/Standard");
  // a rare is searched by category and total damage, not by its base type
  expect(search?.body).toMatchObject({
    query: {
      filters: {
        type_filters: { filters: { category: { option: "weapon.bow" } } },
        equipment_filters: { filters: { dps: { min: 155 } } },
      },
    },
  });
  expect(host.proxied.at(-1)?.url).toBe(
    "www.pathofexile.com/api/trade2/fetch/r1,r2?query=query1",
  );
});

test("an error from the trade site is shown instead of results", async ({
  page,
  host,
}) => {
  host.onProxy(/\/api\/trade2\/search\//, (route) =>
    route.fulfill({
      json: { error: { code: 2, message: "Invalid query" } },
    }),
  );
  host.copyItem(RARE_BOW);
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByText("Invalid query")).toBeVisible();
});

test("an item copied in another game language is explained", async ({
  page,
  host,
}) => {
  host.copyItem(GERMAN_ITEM);

  await expect(
    page.getByText(
      "POE2 is set to Deutsch but EE2 is currently set to English",
    ),
  ).toBeVisible();
});

test("text recognized from the screen is reviewed, then price checked", async ({
  page,
  host,
}) => {
  host.copyItem(OCR_WINDOW_TEXT, { ocrDraft: true });

  await expect(page.getByText("OCR is experimental")).toBeVisible();
  const draft = page.locator("textarea:visible");
  // only the tooltip is kept, not the interface text around it
  await expect(draft).toHaveValue(/^OBLIVION STRIKE\nRider Bow\n/);
  await expect(draft).not.toHaveValue(/Clearfell|@From/);

  await page.getByRole("button", { name: "Continue to price check" }).click();

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "57 to Accuracy Rating" }),
  ).toBeVisible();
  await expect(page.getByText("Not recognized modifier").first()).toBeVisible();
});

test("item text typed into the widget menu is price checked", async ({
  page,
}) => {
  await page.getByPlaceholder("Price check (Ctrl + V)").fill(RARE_BOW);
  await page.getByRole("button", { name: "Price check (Ctrl + V)" }).click();

  await expect(page.getByText("Category: Bow")).toBeVisible();
  await expect(page.getByPlaceholder("Price check (Ctrl + V)")).toHaveValue("");
});
