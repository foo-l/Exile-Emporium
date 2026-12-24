import { describe, expect, it } from "vitest";
import {
  detectHostEnvironment,
  detectHostEnvironmentFromSources,
  resolveGameWindowTarget,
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

  it.each(["GeForce NOW", "Path of Exile 2 - NVIDIA Games Streaming"])(
    "recognizes GFN window title %s",
    (title) => {
      expect(detectHostEnvironment("darwin", [title]).cloudProvider).toBe(
        "geforce-now",
      );
    },
  );

  it.each(["GFN Thursday: new games - Google Chrome", "r/GFN - Reddit"])(
    "does not take an unrelated window that says GFN for GeForce NOW: %s",
    (title) => {
      expect(
        detectHostEnvironment("darwin", [title]).cloudProvider,
      ).toBeUndefined();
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

  it("auto-selects a single Path of Exile 1 or 2 window", () => {
    expect(resolveGameWindowTarget("", ["Path of Exile"]).gameVersion).toBe(
      "poe1",
    );
    expect(resolveGameWindowTarget("", ["Path of Exile 2"]).gameVersion).toBe(
      "poe2",
    );
  });

  it("does not take a browser tab about the game for the game window", () => {
    const tab = "The Only Path Of Exile 2 Video You Need To See - YouTube";

    expect(resolveGameWindowTarget("", [tab])).toMatchObject({
      title: "Path of Exile 2",
      resolution: "fallback",
    });
    expect(resolveGameWindowTarget("", [tab, "Path of Exile 2"])).toMatchObject(
      { title: "Path of Exile 2", gameVersion: "poe2", resolution: "detected" },
    );
  });

  it.each([[["GeForce NOW"]], [["GeForce NOW", "GeForce NOW - Settings"]]])(
    "waits for the game when only GeForce NOW launcher windows are open: %j",
    (titles) => {
      expect(resolveGameWindowTarget("", titles)).toEqual({
        title: "Path of Exile 2",
        gameVersion: "unknown",
        cloudProvider: "geforce-now",
        resolution: "fallback",
      });
    },
  );

  it("keeps the game window as target and detects GFN from the source list", () => {
    expect(
      resolveGameWindowTarget("", [
        "Path of Exile 2 - NVIDIA Games Streaming",
        "GeForce NOW",
      ]),
    ).toMatchObject({
      title: "Path of Exile 2 - NVIDIA Games Streaming",
      gameVersion: "poe2",
      cloudProvider: "geforce-now",
      resolution: "detected",
    });
  });

  it("preserves a configured window title as a manual override", () => {
    expect(
      resolveGameWindowTarget("My custom game window", ["Path of Exile"]),
    ).toMatchObject({
      title: "My custom game window",
      resolution: "manual",
    });
  });

  it("does not silently choose when both game versions are visible", () => {
    expect(
      resolveGameWindowTarget("", ["Path of Exile", "Path of Exile 2"]),
    ).toMatchObject({
      title: "Path of Exile 2",
      gameVersion: "unknown",
      resolution: "ambiguous",
    });
  });

  it("uses the PoE 2 default when no supported host window is visible", () => {
    expect(resolveGameWindowTarget("", ["Steam"])).toMatchObject({
      title: "Path of Exile 2",
      gameVersion: "unknown",
      resolution: "fallback",
    });
  });

  it.each(["permission-required", "unavailable"] as const)(
    "does not report missing windows when detection is %s",
    (status) => {
      expect(resolveGameWindowTarget("", [], status)).toMatchObject({
        title: "Path of Exile 2",
        gameVersion: "unknown",
        resolution: status,
      });
    },
  );

  it("targets the GeForce NOW game window when its client runs and window titles cannot be read", () => {
    expect(
      resolveGameWindowTarget("", [], "permission-required", true),
    ).toEqual({
      title: "Path of Exile 2 on GeForce NOW",
      gameVersion: "poe2",
      cloudProvider: "geforce-now",
      resolution: "permission-required",
    });
  });

  it("keeps a configured window title when the GeForce NOW client runs", () => {
    expect(
      resolveGameWindowTarget("My Game", [], "permission-required", true),
    ).toMatchObject({ title: "My Game", resolution: "manual" });
  });

  it("reads window titles, when it can, instead of trusting a running GeForce NOW client", () => {
    expect(
      resolveGameWindowTarget("", ["Path of Exile 2"], "available", true),
    ).toMatchObject({ title: "Path of Exile 2", resolution: "detected" });
  });
});
