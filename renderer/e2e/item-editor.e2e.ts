import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

// The socket button in the filters header changes its icon once the item has a rune.
const editorButton = (page: Page) =>
  page
    .locator(
      'img[src="/images/augments/empty-socket.png"], img[src="/images/augments/rune.png"]',
    )
    .first();

const editorSockets = (page: Page) =>
  page.locator(".tippy-content .grid.grid-cols-6 img");

async function openEditor(page: Page) {
  // a popover opens on entering its target, so leave it first
  await page.mouse.move(0, 0);
  await editorButton(page).hover();
  await expect(
    page.locator(".tippy-content").getByRole("button", {
      name: "Clear Saved",
      exact: true,
    }),
  ).toBeVisible();
}

/** The saved augments of the price-check widget in the last config the page sent. */
function savedAugments(host: FakeHost) {
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") return undefined;
  const config = JSON.parse(saved.payload.contents);
  return config.widgets.find(
    (widget: { wmType: string }) => widget.wmType === "price-check",
  )?.savedAugments;
}

/** Closes the price check so the page saves its config on a focus change. */
async function saveConfig(page: Page) {
  await page.locator("#price-window").getByTitle("Close").click();
  await expect(page.getByText("Category: Bow")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
}

/** Starts the app again from a config with the given augments saved. */
async function restartWithAugments(
  page: Page,
  host: FakeHost,
  augments: Record<string, Array<string | null>>,
) {
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect
    .poll(() =>
      host.received.some((event) => event.name === "CLIENT->MAIN::save-config"),
    )
    .toBe(true);
  const saved = host.received.findLast(
    (event) => event.name === "CLIENT->MAIN::save-config",
  );
  if (saved?.name !== "CLIENT->MAIN::save-config") throw new Error("no config");
  const config = JSON.parse(saved.payload.contents);
  Object.assign(
    config.widgets.find(
      (widget: { wmType: string }) => widget.wmType === "price-check",
    ),
    { savedAugments: augments },
  );
  host.config = JSON.stringify(config);
  await host.restart(page);
}

test("the item editor applies a rune and saves it for the item class", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();

  await openEditor(page);
  await expect(editorSockets(page)).toHaveCount(2);
  await editorSockets(page).first().click();

  await expect(
    page.locator('.tippy-content img[title="Greater Iron Rune"]'),
  ).toBeVisible();
  await expect(editorButton(page)).toHaveAttribute(
    "src",
    "/images/augments/rune.png",
  );

  await page
    .locator(".tippy-content")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await saveConfig(page);

  await expect
    .poll(() => savedAugments(host))
    .toEqual({
      Bow: ["Greater Iron Rune", null],
    });
});

test("saved augments are applied to a new item and Clear Saved removes them", async ({
  page,
  host,
}) => {
  await restartWithAugments(page, host, {
    Bow: ["Greater Iron Rune", null],
  });

  host.copyItem(RARE_BOW);
  await expect(page.getByText("Category: Bow")).toBeVisible();
  await openEditor(page);
  await expect(
    page.locator('.tippy-content img[title="Greater Iron Rune"]'),
  ).toBeVisible();

  await page
    .locator(".tippy-content")
    .getByRole("button", { name: "Clear Saved", exact: true })
    .click();

  await expect(
    page.locator('.tippy-content img[title="Greater Iron Rune"]'),
  ).toHaveCount(0);
  await expect(editorButton(page)).toHaveAttribute(
    "src",
    "/images/augments/empty-socket.png",
  );

  await saveConfig(page);
  await expect.poll(() => savedAugments(host)).toEqual({ Bow: [] });
});

test("an augment saved as default applies to a class with no saved augments", async ({
  page,
  host,
}) => {
  host.copyItem(RARE_BOW);
  await openEditor(page);

  await page
    .locator(".tippy-content")
    .getByRole("button", { name: "Lesser" })
    .click();
  await page
    .locator(".tippy-content")
    .getByText("Lesser Iron Rune", { exact: true })
    .click();
  await editorSockets(page).first().click();
  await expect(
    page.locator('.tippy-content img[title="Lesser Iron Rune"]'),
  ).toBeVisible();

  await page.locator(".tippy-content select").selectOption("all");
  await page
    .locator(".tippy-content")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await saveConfig(page);
  await expect
    .poll(() => savedAugments(host))
    .toEqual({
      all: ["Lesser Iron Rune", null],
    });

  await restartWithAugments(page, host, { all: ["Lesser Iron Rune", null] });
  host.copyItem(RARE_BOW);
  await openEditor(page);
  await expect(
    page.locator('.tippy-content img[title="Lesser Iron Rune"]'),
  ).toBeVisible();
});
