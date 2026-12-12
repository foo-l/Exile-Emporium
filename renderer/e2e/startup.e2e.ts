import { test, expect } from "./fake-host";

const MESSAGE =
  "Exile Emporium could not start. Restart the app. If this message stays, report it with this detail: ";

test("a start that cannot fetch the config shows a message instead of a blank window", async ({
  page,
}) => {
  await page.route("**/config", (route) =>
    route.fulfill({ status: 500, body: "Internal Server Error" }),
  );
  await page.reload();

  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByText("status 500")).toBeVisible();
  await expect(page.getByPlaceholder(/^Paste the item text here/)).toHaveCount(
    0,
  );
});

test("a config answer that is not JSON shows the same message", async ({
  page,
}) => {
  await page.route("**/config", (route) =>
    route.fulfill({ status: 200, body: "<html>not json</html>" }),
  );
  await page.reload();

  await expect(page.getByText(MESSAGE)).toBeVisible();
  await expect(page.getByPlaceholder(/^Paste the item text here/)).toHaveCount(
    0,
  );
});
