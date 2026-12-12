import { test, expect, type FakeHost, type Page } from "./fake-host";
import { RARE_BOW } from "./items";

/** The overlay window loses the focus to the game, which is when the config is saved. */
const loseFocus = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("blur")));

/** Starts the app again with the library alpha switched on and its widget shown. */
async function restartWithLibrary(page: Page, host: FakeHost) {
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
  const config = JSON.parse(saved.payload.contents);
  config.enableAlphas = true;
  config.alphas = ["library"];
  config.widgets.find(
    (widget: { wmType: string }) => widget.wmType === "library",
  ).wmWants = "show";
  host.config = JSON.stringify(config);
  await host.restart(page);
}

/**
 * Waits until the host has received everything the page sent before this call.
 * The page tells the host it was used when its window gets the focus, and the
 * socket keeps the order of what it sends.
 */
async function sentSoFar(page: Page, host: FakeHost) {
  const used = () =>
    host.received.filter(
      (event) => event.name === "CLIENT->MAIN::used-recently",
    ).length;
  const before = used();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect.poll(used).toBeGreaterThan(before);
}

/** What the page asked the host to write for the library. */
const written = (host: FakeHost) =>
  host.received.flatMap((event) =>
    event.name === "CLIENT->MAIN::write-data" &&
    event.payload.action !== "client-log-event"
      ? [event.payload]
      : [],
  );

test("the Library records a session and sends each logged item to the host", async ({
  page,
  host,
}) => {
  await restartWithLibrary(page, host);
  const library = page
    .locator('[id^="widget-"]')
    .filter({ has: page.getByText("Session Rolls:") });
  const name = library.getByRole("textbox");
  const count = library.getByText("Session Rolls:").locator("..");
  await expect(name).toHaveValue("mySession");

  await name.fill("bow rolls");
  await page.locator("button:has(i.fa-play)").click();
  await expect
    .poll(() => written(host))
    .toEqual([
      {
        action: "session",
        start: true,
        name: "bow rolls",
        header: "base,ilvl,rarity,sockets,mods,addedMods,removedMods",
      },
    ]);
  await expect(count).toContainText("0");

  host.copyItem(RARE_BOW, { target: "log-item" });
  await expect(count).toContainText("1");
  await expect(page.getByText("Shocking")).toBeVisible();
  await expect
    .poll(() => written(host).slice(1))
    .toMatchObject([
      {
        action: "log-item",
        text: expect.stringMatching(/^Rider Bow,80,Rare,0,/),
      },
    ]);

  // one suffix changed: the new one is shown as added
  host.copyItem(
    RARE_BOW.replace(
      '{ Suffix Modifier "of Radiance" (Tier: 1) — Attack }\n+57(41-60) to Accuracy Rating',
      '{ Suffix Modifier "of the Brute" (Tier: 8) — Attribute }\n+8(5-8) to Strength',
    ),
    { target: "log-item" },
  );
  await expect(count).toContainText("2");
  await expect(page.getByText("of the Brute")).toBeVisible();
  await expect.poll(() => written(host)).toHaveLength(3);

  host.copyItem("nonsense", { target: "log-item" });
  const error = page.locator(".bg-orange-700");
  await expect(error).toBeVisible();
  await sentSoFar(page, host);
  expect(written(host)).toHaveLength(3);
  await error.getByRole("button").click();
  await expect(error).toBeHidden();

  await page.locator("button:has(i.fa-stop)").click();
  await expect
    .poll(() => written(host).at(-1))
    .toEqual({ action: "session", start: false });
});
