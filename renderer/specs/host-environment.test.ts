import { describe, expect, it } from "vitest";
import {
  detectHostEnvironment,
  detectHostEnvironmentFromSources,
} from "@ipc/HostEnvironment";

describe("host environment detection", () => {
  it.each([
    ["win32", "windows"],
    ["darwin", "macos"],
    ["linux", "linux"],
    ["freebsd", "other"],
  ] as const)("maps %s to %s", (platform, expected) => {
    expect(detectHostEnvironment(platform, []).platform).toBe(expected);
  });

  it.each(["GeForce NOW", "Path of Exile 2 - NVIDIA Games Streaming", "GFN"])(
    "recognizes GFN window title %s",
    (title) => {
      expect(detectHostEnvironment("darwin", [title]).cloudProvider).toBe(
        "geforce-now",
      );
    },
  );

  it("does not infer a provider from a game-only title", () => {
    expect(
      detectHostEnvironment("win32", ["Path of Exile 2"]).cloudProvider,
    ).toBeUndefined();
  });

  it("detects GFN from a host window title alongside the configured game title", () => {
    expect(
      detectHostEnvironmentFromSources("win32", "Path of Exile 2", [
        "GeForce NOW",
      ]),
    ).toEqual({ platform: "windows", cloudProvider: "geforce-now" });
  });
});
