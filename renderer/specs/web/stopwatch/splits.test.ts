import { describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { useClientLog } from "@/web/client-log/client-log";
import {
  MAX_BEST_ZONES,
  addSplit,
  bestsAfterSettingsSave,
  formatDiff,
  nameLastSplit,
  validBests,
  withBest,
  type Split,
} from "@/web/stopwatch/splits";

describe("addSplit", () => {
  it("records a zone once per run", () => {
    const first = addSplit([], {}, "g1_2", 10_000);
    expect(first).toEqual([{ zone: "g1_2", ms: 10_000, act: 1 }]);
    expect(addSplit(first, {}, "g1_2", 20_000)).toBe(first);
  });

  it("does not record a hideout", () => {
    expect(addSplit([], {}, "hideoutsummit", 10_000)).toEqual([]);
  });

  it.each([
    [8_000, -2],
    [10_200, 0],
    [15_000, 5],
  ])("%i ms against a best of 10 s is %i s", (ms, diff) => {
    expect(addSplit([], { g1_2: 10_000 }, "g1_2", ms)[0].diff).toBe(diff);
  });

  it("marks only the first zone of an act, and no act without a number in the id", () => {
    let splits: Split[] = [];
    for (const zone of ["g1_1", "abyss_hub", "g1_2", "g2_1", "g1_3"]) {
      splits = addSplit(splits, {}, zone, 1000);
    }
    expect(splits.map((s) => s.act)).toEqual([
      1,
      undefined,
      undefined,
      2,
      undefined,
    ]);
  });
});

describe("nameLastSplit", () => {
  const split: Split = { zone: "g1_2", ms: 1 };

  it("takes the first scene that is not a loading screen or the main menu", () => {
    expect(nameLastSplit([split], "(null)")).toEqual([split]);
    expect(nameLastSplit([split], "(unknown)")).toEqual([split]);
    const named = nameLastSplit([split], "Clearfell");
    expect(named).toEqual([{ ...split, name: "Clearfell" }]);
    // the map opened later
    expect(nameLastSplit(named, "Act 1")).toBe(named);
    expect(nameLastSplit([], "Clearfell")).toEqual([]);
  });
});

describe("best times", () => {
  it("only a faster time replaces a best", () => {
    const bests = withBest({}, "g1_2", 10_000);
    expect(bests).toEqual({ g1_2: 10_000 });
    expect(withBest(bests, "g1_2", 11_000)).toBe(bests);
    expect(withBest(bests, "g1_2", 9000)).toEqual({ g1_2: 9000 });
  });

  it("the zone added first goes when the list is full", () => {
    let bests = {};
    for (let i = 0; i <= MAX_BEST_ZONES; i++) {
      bests = withBest(bests, `zone_${i}`, 1000);
    }
    expect(Object.keys(bests)).toHaveLength(MAX_BEST_ZONES);
    expect(bests).not.toHaveProperty("zone_0");
  });

  it.each([[undefined], [null], [7], [[1, 2]], ["text"]])(
    "a saved value of %j is an empty record",
    (value) => {
      expect(validBests(value)).toEqual({});
    },
  );

  it("drops unusable entries of a record edited by hand, and those over the limit", () => {
    expect(
      validBests({ g1_1: 5, g1_2: "5", g1_3: null, g1_4: -1, g1_5: NaN }),
    ).toEqual({ g1_1: 5 });
    const many = Object.fromEntries(
      Array.from({ length: MAX_BEST_ZONES + 5 }, (_, i) => [`zone_${i}`, 1]),
    );
    expect(Object.keys(validBests(many))).toHaveLength(MAX_BEST_ZONES);
  });

  it("saving the settings keeps the live times unless they were cleared there", () => {
    expect(bestsAfterSettingsSave({ a: 1, b: 2 }, { a: 1 })).toEqual({
      a: 1,
      b: 2,
    });
    // empty since the window opened is not cleared: a run since then counts
    expect(bestsAfterSettingsSave({ a: 1 }, {})).toEqual({ a: 1 });
    expect(bestsAfterSettingsSave({ a: 1 }, null)).toEqual({});
    expect(bestsAfterSettingsSave(undefined, { a: 1 })).toEqual({ a: 1 });
    // an imported text can hold a stopwatch without its fields
    expect(bestsAfterSettingsSave({ a: 1 }, undefined)).toEqual({ a: 1 });
    expect(bestsAfterSettingsSave(undefined, undefined)).toEqual({});
  });
});

it.each([
  [-65, "-1:05"],
  [0, "0:00"],
  [5, "+0:05"],
  [3725, "+62:05"],
])("a difference of %i s reads %s", (seconds, text) => {
  expect(formatDiff(seconds)).toBe(text);
});

it("a whole campaign log gives a named split for each zone and marks the six acts", async () => {
  vi.clearAllMocks();
  setupTests();
  await init("en");
  const { handleLine, onEvent } = useClientLog();
  let splits: Split[] = [];
  const { off } = onEvent((e) => {
    if (e.type === "load-zone") splits = addSplit(splits, {}, e.zone, e.ms);
    if (e.type === "map-nav") splits = nameLastSplit(splits, e.mapName);
  });
  const log = path.join(__dirname, "../FullCampaign.txt");
  for (const line of fs.readFileSync(log, "utf-8").split(/\r?\n/)) {
    handleLine(line);
  }
  off();

  expect(splits.slice(0, 3).map((s) => s.name)).toEqual([
    "The Riverbank",
    "Clearfell Encampment",
    "Clearfell",
  ]);
  expect(splits.filter((s) => !s.name)).toEqual([]);
  expect(splits.flatMap((s) => (s.act ? [s.act] : []))).toEqual([
    1, 2, 3, 4, 5, 6,
  ]);
  expect(splits.length).toBeLessThan(MAX_BEST_ZONES);
});
