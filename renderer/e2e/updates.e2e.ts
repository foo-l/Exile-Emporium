import { test, expect, recordOpenedPages, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

const openAbout = async (page: Page) => {
  // the price check covers the widget menu: close it first
  const priceCheck = page.locator("#price-window");
  if (await priceCheck.isVisible()) {
    await priceCheck.getByTitle("Close").click();
    await expect(priceCheck).toBeHidden();
  }
  await page.locator("button:has(i.fa-cog)").first().click();
  await page.getByRole("button", { name: "About", exact: true }).click();
};

test("an update announced by the host is shown in the price check and can be installed from About", async ({
  page,
  host,
}) => {
  host.emit({
    name: "MAIN->CLIENT::updater-state",
    payload: { state: "update-downloaded", version: "9.9.9" },
  });
  host.copyItem(RARE_BOW);

  await expect(page.getByText("Update available: 9.9.9")).toBeVisible();
  await expect(
    page.getByText("It will be installed automatically on exit"),
  ).toBeVisible();

  await openAbout(page);
  // the closed price check stays in the page, hidden
  await expect(
    page.locator("p:visible", { hasText: "Update available: 9.9.9" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Install now" }).click();
  await expect
    .poll(() => host.received.at(-1))
    .toEqual({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "update-and-restart" },
    });
});

test("an update that cannot be downloaded points to GitHub, and one that downloads shows no banner", async ({
  page,
  host,
}) => {
  const opened = await recordOpenedPages(page);
  host.emit({
    name: "MAIN->CLIENT::updater-state",
    payload: {
      state: "update-available",
      version: "9.9.9",
      noDownloadReason: "not-supported",
    },
  });
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Update available: 9.9.9")).toBeVisible();
  await expect(page.getByText("You can download it from GitHub")).toBeVisible();

  await openAbout(page);
  await page.getByRole("button", { name: "Open the Downloads page" }).click();
  expect(await opened()).toEqual([
    "https://github.com/foo-l/Exile-Emporium/releases",
  ]);

  // the host downloads it by itself: nothing to do, nothing in the price check
  host.emit({
    name: "MAIN->CLIENT::updater-state",
    payload: {
      state: "update-available",
      version: "9.9.9",
      noDownloadReason: null,
    },
  });
  await expect(page.getByText("Downloading…")).toBeVisible();
  host.copyItem(RARE_BOW);
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Update available: 9.9.9")).toBeHidden();
});

test("About asks for an update check, and says when the app is up to date", async ({
  page,
  host,
}) => {
  await openAbout(page);
  await expect(page.getByText("Last checked: never")).toBeVisible();
  await page.getByRole("button", { name: "Check now" }).click();
  await expect
    .poll(() => host.received.at(-1))
    .toEqual({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "check-for-update" },
    });

  host.emit({
    name: "MAIN->CLIENT::updater-state",
    payload: { state: "update-not-available", checkedAt: Date.now() },
  });
  await expect(page.getByText("You have the latest version")).toBeVisible();
  await expect(page.getByText("Last checked:")).toContainText("ago");
});
