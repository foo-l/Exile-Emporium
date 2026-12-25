import { describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { useClientLog } from "@/web/client-log/client-log";
import {
  addDeath,
  enterArea,
  mapTime,
  mapsPerHour,
  newSession,
  resetSession,
  type MapSession,
} from "@/web/stopwatch/map-session";

const TOWN = { zone: "g_endgame_town", seed: 1 };
const WOODS = { zone: "mapspiderwoods", seed: 11 };
const RIVER = { zone: "mapriverside", seed: 22 };

/** Enters each area at its stopwatch time. */
const play = (
  steps: Array<[{ zone: string; seed: number }, number]>,
  start = newSession(),
) => steps.reduce((s, [area, ms]) => enterArea(s, area, ms), start);

describe("the map session", () => {
  it("counts a map when it is left, once however often it is entered", () => {
    const inside = play([
      [TOWN, 0],
      [WOODS, 1000],
    ]);
    expect(inside.done).toHaveLength(0);
    const left = enterArea(inside, TOWN, 5000);
    expect(left.done).toHaveLength(1);
    const twice = play(
      [
        [WOODS, 6000],
        [TOWN, 9000],
      ],
      left,
    );
    expect(twice.done).toHaveLength(1);
  });

  it("the same map with another seed is another map", () => {
    const session = play([
      [WOODS, 0],
      [TOWN, 1000],
      [{ ...WOODS, seed: 12 }, 2000],
      [RIVER, 3000],
    ]);
    expect(session.done).toHaveLength(2);
  });

  it("the time in a map stands still in town and goes on in the same map", () => {
    const left = play([
      [WOODS, 1000],
      [TOWN, 5000],
    ]);
    expect(mapTime(left, 9000)).toBe(4000);
    const back = enterArea(left, WOODS, 10_000);
    expect(mapTime(back, 12_000)).toBe(6000);
    expect(mapTime(enterArea(back, RIVER, 12_000), 12_500)).toBe(500);
  });

  it("a map entered again after a death inside it is not left", () => {
    const session = play([
      [WOODS, 1000],
      [WOODS, 4000],
    ]);
    expect(session.done).toHaveLength(0);
    expect(mapTime(session, 6000)).toBe(5000);
  });

  it("a map in which the stopwatch did not run does not count", () => {
    expect(
      play([
        [WOODS, 1000],
        [TOWN, 1000],
      ]).done,
    ).toHaveLength(0);
  });

  it("campaign zones, towns and hideouts are no maps", () => {
    const session = play([
      [{ zone: "g1_2", seed: 5 }, 1000],
      [{ zone: "hideoutsummit", seed: 1 }, 2000],
      [TOWN, 3000],
    ]);
    expect(session).toEqual(newSession());
    expect(mapTime(session, 4000)).toBeUndefined();
  });

  it("a reset empties the numbers and keeps the map the character is in", () => {
    const session = addDeath(
      play([
        [WOODS, 1000],
        [TOWN, 2000],
        [RIVER, 3000],
      ]),
    );
    expect(session.deaths).toBe(1);
    const reset = resetSession(session, 0);
    expect(reset).toMatchObject({ done: [], deaths: 0 });
    expect(mapTime(reset, 500)).toBe(500);
    expect(enterArea(reset, TOWN, 700).done).toHaveLength(1);
    // in town there is no map to keep
    expect(resetSession(enterArea(session, TOWN, 4000), 0)).toEqual(
      newSession(),
    );
  });

  it("maps per hour", () => {
    const session: MapSession = { ...newSession(), done: ["a", "b", "c"] };
    expect(mapsPerHour(session, 30 * 60_000)).toBe(6);
    expect(mapsPerHour(session, 0)).toBe(0);
  });
});

it("in a real log only the endgame maps are maps", async () => {
  vi.clearAllMocks();
  setupTests();
  await init("en");
  const { handleLine, onEvent } = useClientLog();
  let session = newSession();
  const { off } = onEvent((e) => {
    if (e.type === "load-zone") session = enterArea(session, e, e.ms);
    if (e.type === "player-death") session = addDeath(session);
  });
  const log = path.join(__dirname, "../FullCampaign.txt");
  for (const line of fs.readFileSync(log, "utf-8").split(/\r?\n/)) {
    handleLine(line);
  }
  off();

  expect(session.done).toEqual(["mapriverside/3771665551"]);
  expect(session.deaths).toBe(22);
  // from entering Riverside to the town after it
  expect(mapTime(session, 0)).toBe(3304273984 - 3304009312);
});
