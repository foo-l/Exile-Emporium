import { describe, expect, it } from "vitest";
import {
  AFTER_RESTART_FLAG,
  hasRestartMark,
  markedRelaunchArgs,
  plainRelaunchArgs,
} from "../src/platform/restartMark";

describe("restart mark", () => {
  it("is found only when present", () => {
    expect(hasRestartMark(["app", "--no-updates"])).toBe(false);
    expect(hasRestartMark(["app", AFTER_RESTART_FLAG])).toBe(true);
  });

  it("is added once to the other arguments, without the program name", () => {
    expect(markedRelaunchArgs(["app", "--no-updates"])).toEqual([
      "--no-updates",
      AFTER_RESTART_FLAG,
    ]);
    expect(markedRelaunchArgs(["app", AFTER_RESTART_FLAG])).toEqual([
      AFTER_RESTART_FLAG,
    ]);
  });

  it("is dropped by a plain restart so it cannot stick", () => {
    expect(
      plainRelaunchArgs(["app", "--no-updates", AFTER_RESTART_FLAG]),
    ).toEqual(["--no-updates"]);
  });
});
