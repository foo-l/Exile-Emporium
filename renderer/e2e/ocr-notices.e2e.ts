import { test, expect, type FakeHost, type Page } from "./fake-host";
import { OCR_WINDOW_TEXT } from "./items";

const OCR_TOGGLE = "Experimental screen OCR fallback";
const QUIET_BOX = "div.rounded.bg-gray-900.px-2.py-1";

function hint(host: FakeHost, platform: "windows" | "macos" | "linux") {
  host.emit({
    name: "MAIN->CLIENT::item-text",
    payload: {
      target: "price-check",
      clipboard: "",
      ocrSuggestion: true,
      hostEnvironment: { platform },
      position: { x: 800, y: 450 },
      focusOverlay: true,
    },
  });
}

function failure(
  host: FakeHost,
  ocrError: "capture-failed" | "reader-failed" | "no-text",
) {
  host.emit({
    name: "MAIN->CLIENT::item-text",
    payload: {
      target: "price-check",
      clipboard: "",
      ocrDraft: true,
      ocrError,
      position: { x: 800, y: 450 },
      focusOverlay: true,
    },
  });
}

async function expectSettingsOnGeneral(page: Page) {
  await expect(page.getByRole("checkbox", { name: OCR_TOGGLE })).toBeVisible();
}

test("the copy-failed hint is a quiet box that tells what to do", async ({
  page,
  host,
}) => {
  hint(host, "windows");

  const box = page.locator(QUIET_BOX, { hasText: "No item text was copied" });
  await expect(box).toContainText(
    `Point at an item and press again. If it keeps failing, turn on "${OCR_TOGGLE}" in Settings > General, then press the same hotkey again.`,
  );
  await expect(box.locator("i.fa-info-circle")).toBeVisible();
  await expect(box).not.toContainText("Screen Recording");
});

test("the hint adds the permission note of the platform", async ({
  page,
  host,
}) => {
  hint(host, "macos");
  await expect(page.getByText("allow Screen Recording")).toBeVisible();
  hint(host, "linux");
  await expect(page.getByText("desktop session")).toBeVisible();
  await expect(page.getByText("allow Screen Recording")).toBeHidden();
});

test("the hint's Settings button only opens the settings on General", async ({
  page,
  host,
}) => {
  hint(host, "windows");
  await page
    .locator(QUIET_BOX, { hasText: "No item text was copied" })
    .getByRole("button", { name: "Settings", exact: true })
    .click();

  await expectSettingsOnGeneral(page);
  // it never turns OCR on
  await expect(
    page.getByRole("checkbox", { name: OCR_TOGGLE }),
  ).toHaveAttribute("aria-checked", "false");
});

test("the GeForce NOW hint is short and has the Settings button", async ({
  page,
  host,
}) => {
  host.emit({
    name: "MAIN->CLIENT::item-text",
    payload: {
      target: "price-check",
      clipboard: "",
      ocrSuggestion: true,
      hostEnvironment: { platform: "macos", cloudProvider: "geforce-now" },
      position: { x: 800, y: 450 },
      focusOverlay: true,
    },
  });

  const box = page.locator(QUIET_BOX, { hasText: "GeForce NOW may not copy" });
  await expect(box).toContainText(
    `Turn on "${OCR_TOGGLE}" in Settings > General, then press the same hotkey again.`,
  );
  await expect(box).not.toContainText("Detection");
  await expect(
    box.getByRole("button", { name: "Settings", exact: true }),
  ).toBeVisible();
});

test("press again is a quiet box and reading shows a spinner", async ({
  page,
  host,
}) => {
  host.copyItem("", { ocrNotice: "press-again" });
  const again = page.locator(QUIET_BOX, {
    hasText: "Press the same hotkey again within 15 seconds",
  });
  await expect(again).toContainText("No item text was copied.");
  await expect(again.locator("i.fa-info-circle")).toBeVisible();
  await expect(again.getByRole("button")).toHaveCount(0);

  host.copyItem("", { ocrNotice: "reading" });
  const reading = page.locator(QUIET_BOX, {
    hasText: "Reading the item from the screen",
  });
  await expect(reading.locator("i.fa-spin")).toBeVisible();
  await expect(again).toBeHidden();
});

for (const [error, text] of [
  ["capture-failed", "Could not capture or recognize the game window"],
  ["reader-failed", "The text reader could not start"],
  ["no-text", "No item text was recognized"],
] as const) {
  test(`OCR error ${error} is shown in the error box without a review hint`, async ({
    page,
    host,
  }) => {
    failure(host, error);

    const heading = page.getByRole("heading", { name: new RegExp(text) });
    await expect(heading).toBeVisible();
    await expect(heading.locator("..")).toHaveClass(/border-red-400|box/);
    await expect(page.getByText("OCR is experimental")).toHaveCount(0);
  });
}

test("the review hint is shown with a draft only", async ({ page, host }) => {
  host.copyItem("Clearfell Encampment\nsome words", { ocrDraft: true });
  await expect(page.getByText("OCR is experimental")).toBeVisible();
  await expect(page.getByRole("heading")).toHaveCount(0);
});

test("a read item hides Update item data on unknown modifiers", async ({
  page,
  host,
}) => {
  // a misread line between two stats stays listed; the lines below the last stat do not
  host.copyItem(
    OCR_WINDOW_TEXT.replace(
      "Adds 9 to 13 Cold Damage",
      "Adds 9 to 13 Cqld Domoge",
    ),
    { ocrDraft: true },
  );
  await expect(page.getByText("Not recognized modifier")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Review text" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Update item data" }),
  ).toHaveCount(0);
});
