import { test, expect, type Locator, type Page } from "./fake-host";

/** Counts the intervals of the page that are set and not yet cleared, from now on. */
async function watchIntervals(page: Page) {
  await page.evaluate(() => {
    const live = new Set<unknown>();
    const w = window as unknown as {
      __liveIntervals: () => number;
      setInterval: typeof setInterval;
      clearInterval: typeof clearInterval;
    };
    const set = w.setInterval.bind(window);
    const clear = w.clearInterval.bind(window);
    w.setInterval = ((...args: Parameters<typeof setInterval>) => {
      const id = set(...args);
      live.add(id);
      return id;
    }) as typeof setInterval;
    w.clearInterval = ((id?: Parameters<typeof clearInterval>[0]) => {
      live.delete(id);
      clear(id);
    }) as typeof clearInterval;
    w.__liveIntervals = () => live.size;
  });
  return () =>
    page.evaluate(() =>
      (
        window as unknown as { __liveIntervals: () => number }
      ).__liveIntervals(),
    );
}

const pointAt = (widget: Locator) =>
  widget.locator(":scope > div").first().hover();

test("a stopwatch has an interval only while it runs", async ({ page }) => {
  const live = await watchIntervals(page);
  const before = await live();

  await page.locator("button:has(i.fa-ellipsis-h)").hover();
  await page.getByRole("button", { name: "Stopwatch", exact: true }).click();
  await page.mouse.move(0, 0);
  // found again by its id: `.last()` would name another widget once this one is deleted
  const id = await page.locator('[id^="widget-"]').last().getAttribute("id");
  const stopwatch = page.locator(`[id="${id}"]`);
  await expect(stopwatch.getByText("paused")).toBeVisible();
  expect(await live()).toBe(before);

  const press = async (icon: "play" | "pause" | "redo") => {
    await pointAt(stopwatch);
    await stopwatch.locator(`button:has(i.fa-${icon})`).click();
  };
  await press("play");
  await expect(stopwatch.getByText("paused")).toBeHidden();
  expect(await live()).toBe(before + 1);

  await press("redo"); // a reset keeps a running stopwatch running
  expect(await live()).toBe(before + 1);

  await press("pause");
  await expect(stopwatch.getByText("paused")).toBeVisible();
  expect(await live()).toBe(before);

  await press("play");
  expect(await live()).toBe(before + 1);
  await pointAt(stopwatch);
  await stopwatch.getByRole("button", { name: "hold to delete" }).hover();
  await page.mouse.down();
  await expect(stopwatch).toHaveCount(0);
  await page.mouse.up();
  expect(await live()).toBe(before);
});
