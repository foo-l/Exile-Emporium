import { test, expect, type FakeHost, type Page } from "./fake-host";

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

const saves = (host: FakeHost) =>
  host.received.filter((event) => event.name === "CLIENT->MAIN::save-config");

const mapRollingWants = (host: FakeHost) => {
  const saved = saves(host).at(-1);
  if (saved?.name !== "CLIENT->MAIN::save-config") return undefined;
  return JSON.parse(saved.payload.contents).widgets.find(
    (widget: { wmTitle?: string }) => widget.wmTitle === "Map rolling",
  )?.wmWants;
};

test("a change made while the host is disconnected is saved once when it comes back", async ({
  page,
  host,
}) => {
  const menuEntry = page.getByRole("button", {
    name: "Map rolling",
    exact: true,
  });
  const shown = page.getByText('"Increased Pack Size"');
  await menuEntry.click();
  await expect(shown).toBeVisible();
  await loseFocus(page);
  await expect.poll(() => mapRollingWants(host)).toBe("show");
  const before = saves(host).length;

  // the page waits one second of its clock before it connects again
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  host.dropSocket();
  await shown.hover();
  await page.getByRole("button", { name: "hide", exact: true }).click();
  await expect(shown).toBeHidden();
  await loseFocus(page);
  expect(saves(host)).toHaveLength(before);

  await page.clock.runFor(1500);
  await expect.poll(() => mapRollingWants(host)).toBe("hide");
  await page.clock.runFor(10_000);
  expect(saves(host)).toHaveLength(before + 1);
});
