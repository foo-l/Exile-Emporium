import { expect, test } from "./fake-host";

// only the overlay window polls the controller: the page takes itself for it by this user agent
test.use({ userAgent: "Mozilla/5.0 Chrome/130.0.0.0 Electron/33.0.0" });

test("a controller button does one price check per press", async ({
  page,
  host,
}) => {
  await page.addInitScript(() => {
    const down = new Set<number>();
    const test = window as unknown as { padDown: Set<number>; polls: number };
    test.padDown = down;
    test.polls = 0;
    navigator.getGamepads = () => {
      test.polls += 1;
      const buttons = Array.from({ length: 17 }, (_, i) => ({
        pressed: down.has(i),
      }));
      return [{ buttons } as unknown as Gamepad];
    };
  });
  const presses = () =>
    host.received.filter(
      (event) => event.name === "OVERLAY->MAIN::gamepad-price-check",
    ).length;
  const setButton = (pressed: boolean) =>
    page.evaluate((pressed) => {
      const { padDown } = window as unknown as { padDown: Set<number> };
      if (pressed) padDown.add(3);
      else padDown.delete(3);
    }, pressed);
  const morePolls = async () => {
    const read = () =>
      page.evaluate(() => (window as unknown as { polls: number }).polls);
    const before = await read();
    await expect.poll(read).toBeGreaterThan(before + 3);
  };

  // first run, with no button chosen: the controller is never read
  await host.restart(page);
  await setButton(true);
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(() => (window as unknown as { polls: number }).polls),
  ).toBe(0);
  expect(presses()).toBe(0);

  // the saved settings as the app writes them, with a button chosen
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect
    .poll(() =>
      host.received.some((e) => e.name === "CLIENT->MAIN::save-config"),
    )
    .toBe(true);
  const saved = host.received.findLast(
    (e) => e.name === "CLIENT->MAIN::save-config",
  )!;
  if (saved.name !== "CLIENT->MAIN::save-config") throw new Error("no save");
  host.config = JSON.stringify({
    ...JSON.parse(saved.payload.contents),
    gamepadPriceCheck: [3],
  });
  await host.restart(page);
  await morePolls();

  await setButton(true);
  await expect.poll(presses).toBe(1);
  await morePolls();
  expect(presses()).toBe(1);

  await setButton(false);
  await morePolls();
  await setButton(true);
  await expect.poll(presses).toBe(2);
});
