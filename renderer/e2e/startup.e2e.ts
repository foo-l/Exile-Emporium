import { test, expect } from "./fake-host";

// bug: a failed /config leaves a blank window, because the start-up in main.ts (initConfig, getConfig in IPC.ts) has no catch
test.fail(
  "the app shows something when the config cannot be fetched at start",
  async ({ page }) => {
    await page.route("**/config", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );
    await page.reload();

    await expect(
      page.getByPlaceholder(/^Paste the item text here/),
    ).toBeVisible({ timeout: 3000 });
  },
);
