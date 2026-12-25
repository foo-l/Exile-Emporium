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

/** Adds a stopwatch from the menu and gives it, found again by its id, with that id. */
async function addStopwatch(page: Page) {
  await page.locator("button:has(i.fa-ellipsis-h)").hover();
  await page.getByRole("button", { name: "Stopwatch", exact: true }).click();
  await page.mouse.move(0, 0);
  await expect(page.getByText("add widget…")).toBeHidden();
  const id = (await page.locator('[id^="widget-"]').last().getAttribute("id"))!;
  return {
    widget: page.locator(`[id="${id}"]`),
    wmId: id.slice("widget-".length),
  };
}

test("the stopwatch keys set in its settings are registered, and the reset key resets it", async ({
  page,
  host,
}) => {
  await page.clock.install();
  const registered = () => {
    const pushed = host.received.findLast(
      (event) => event.name === "CLIENT->MAIN::update-host-config",
    );
    if (pushed?.name !== "CLIENT->MAIN::update-host-config") return [];
    return pushed.payload.shortcuts;
  };
  const { widget: stopwatch, wmId } = await addStopwatch(page);
  const face = stopwatch.getByText(/^\d\d:\d\d:\d\d$/);
  const paused = stopwatch.getByText("paused");

  await pointAt(stopwatch);
  await stopwatch.getByRole("button", { name: "edit", exact: true }).click();
  await page.getByPlaceholder("Not Set").first().click();
  await page.keyboard.press("F6");
  await page.getByPlaceholder("Not Set").first().click();
  await page.keyboard.press("F7");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect
    .poll(() =>
      registered().filter(
        (shortcut) => shortcut.action.type === "trigger-event",
      ),
    )
    .toEqual(
      expect.arrayContaining([
        {
          shortcut: "F6",
          keepModKeys: true,
          action: {
            type: "trigger-event",
            target: `stopwatch-start-stop:${wmId}`,
          },
        },
        {
          shortcut: "F7",
          keepModKeys: true,
          action: { type: "trigger-event", target: `stopwatch-reset:${wmId}` },
        },
      ]),
    );

  // added after the settings: a new stopwatch may be drawn over the first one's buttons
  const other = await addStopwatch(page);
  await page.clock.pauseAt(Date.now() + 1000);
  host.emit({
    name: "MAIN->CLIENT::widget-action",
    payload: { target: `stopwatch-start-stop:${wmId}` },
  });
  await expect(paused).toBeHidden();
  await page.clock.runFor(5000);
  await expect(face).toHaveText(/^00:00:0[45]$/);

  // a reset keeps a running stopwatch running, one second in
  host.emit({
    name: "MAIN->CLIENT::widget-action",
    payload: { target: `stopwatch-reset:${wmId}` },
  });
  await expect(face).toHaveText("00:00:01");
  await expect(paused).toBeHidden();

  // the other stopwatch has its own id and did not move
  await expect(other.widget.getByText("paused")).toBeVisible();
  await expect(other.widget.getByText(/^\d\d:\d\d:\d\d$/)).toHaveText(
    "00:00:00",
  );
});

test("splits from the game log show the difference to the best time until they are reset", async ({
  page,
  host,
}) => {
  await page.clock.install();
  const { widget: stopwatch, wmId } = await addStopwatch(page);
  const openSettings = async () => {
    await pointAt(stopwatch);
    await stopwatch.getByRole("button", { name: "edit", exact: true }).click();
  };
  await openSettings();
  await expect(page.getByText(/^Needs "Allow reading of/)).toBeVisible();
  const clear = page.getByRole("button", { name: "Clear best times" });
  await expect(clear).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "Record splits from the game log" })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(clear).toBeHidden();

  await page.clock.pauseAt(Date.now() + 1000);
  const act = (action: "start-stop" | "reset") =>
    host.emit({
      name: "MAIN->CLIENT::widget-action",
      payload: { target: `stopwatch-${action}:${wmId}` },
    });
  const enter = (zone: string, name: string) => {
    const line = (text: string) =>
      `2025/09/11 18:24:17 167845515 2caa1afc [INFO Client 438888] ${text}`;
    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: {
        lines: [
          line(`Generating level 2 area "${zone}" with seed 3515667606`),
          line("[SCENE] Set Source [(null)]"),
          line(`[SCENE] Set Source [${name}]`),
        ],
      },
    });
  };
  const rows = stopwatch.getByRole("row");

  act("start-stop");
  await expect(stopwatch.getByText("paused")).toBeHidden();
  await page.clock.runFor(10_000);
  enter("G1_2", "Clearfell");
  await expect(rows).toHaveText(/Act 1\s*Clearfell\s*00:00:(09|10)\s*$/);
  // the second visit of the run is no split
  enter("G1_2", "Clearfell");
  enter("G1_4", "The Grelwood");
  await expect(rows).toHaveCount(2);

  act("reset");
  await expect(rows).toHaveCount(0);
  await page.clock.runFor(20_000);
  enter("G1_2", "Clearfell");
  await expect(rows).toHaveCount(1);
  await expect(rows.getByText(/^\+0:1[0-2]$/)).toHaveClass(/text-red-400/);

  // faster than the first run
  act("reset");
  await expect(rows).toHaveCount(0);
  enter("G1_2", "Clearfell");
  await expect(rows.getByText(/^-0:0[89]$/)).toHaveClass(/text-green-400/);

  act("start-stop");
  await expect(stopwatch.getByText("paused")).toBeVisible();
  await page.clock.resume();
  await openSettings();
  await clear.click();
  await expect(clear).toBeDisabled();
});

test("the map session line counts maps and deaths from the game log", async ({
  page,
  host,
}) => {
  await page.clock.install();
  const { widget: stopwatch, wmId } = await addStopwatch(page);
  await pointAt(stopwatch);
  await stopwatch.getByRole("button", { name: "edit", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "Show the map session line" })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // the whole line: the text found is its first part
  const session = stopwatch.getByText(/^This map/).locator("xpath=..");
  await expect(session).toHaveText(
    /^This map –\s*Maps 0\s*Per hour 0\.0\s*Deaths 0$/,
  );

  await page.clock.pauseAt(Date.now() + 1000);
  const log = (text: string) =>
    host.emit({
      name: "MAIN->CLIENT::game-log",
      payload: {
        lines: [
          `2025/09/11 18:24:17 167845515 2caa1afc [INFO Client 438888] ${text}`,
        ],
      },
    });
  host.emit({
    name: "MAIN->CLIENT::widget-action",
    payload: { target: `stopwatch-start-stop:${wmId}` },
  });
  await expect(stopwatch.getByText("paused")).toBeHidden();
  log('Generating level 65 area "MapRiverside" with seed 3771665551');
  await expect(session).toHaveText(/^This map 00:00:00/);
  await page.clock.runFor(360_000);
  log(": Kvan_seven_abyss has been slain.");
  await expect(session).toHaveText(
    /^This map 00:0(5:59|6:00)\s*Maps 0\s*Per hour 0\.0\s*Deaths 1$/,
  );
  log('Generating level 65 area "G_Endgame_Town" with seed 1');
  await expect(session).toHaveText(
    /^This map 00:0(5:59|6:00)\s*Maps 1\s*Per hour 10\.0\s*Deaths 1$/,
  );

  host.emit({
    name: "MAIN->CLIENT::widget-action",
    payload: { target: `stopwatch-reset:${wmId}` },
  });
  await expect(session).toHaveText(
    /^This map –\s*Maps 0\s*Per hour 0\.0\s*Deaths 0$/,
  );
});
