import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeServer } from "./fake-server";

// The default config paths are built from this at import; nothing exists there.
vi.mock("electron", () => ({
  app: { getPath: () => "/ee2-test-no-such-dir" },
}));

import { GameConfig } from "../src/host-files/GameConfig";
import { guessFileLocation } from "../src/host-files/utils";

let dir: string;

async function writeIni(name: string, showMods: string) {
  const file = path.join(dir, name);
  await fs.writeFile(
    file,
    `﻿[ACTION_KEYS]\nshow_advanced_item_descriptions=${showMods}\n`,
  );
  return file;
}

function createConfig() {
  const { server, logger } = createFakeServer();
  return { config: new GameConfig(server, logger), logger };
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-game-config-"));
});

afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

describe("GameConfig", () => {
  it.each([
    ["18", "Alt"],
    ["17", "Ctrl"],
    ["16", "Shift"],
    ["65 2", "Ctrl + A"],
  ])("reads show-mods key %s as %s", async (code, key) => {
    const file = await writeIni("poe2_production_Config.ini", code);
    const { config } = createConfig();
    await config.readConfig(file);

    expect(config.showModsKeyNullable).toBe(key);
    expect(config.actualPath).toBe(file);
  });

  it.each([
    ["18 9", "Failed to read modifier key: 18 9."],
    ["999", "Failed to read key: 999."],
  ])("rejects key %s, logs it and falls back to Alt", async (code, message) => {
    const file = await writeIni("poe2_production_Config.ini", code);
    const { config, logger } = createConfig();
    await config.readConfig(file);

    expect(config.showModsKeyNullable).toBeNull();
    expect(config.showModsKey).toBe("Alt");
    expect(logger.history).toContain(`error [GameConfig] ${message}`);
  });

  it("logs a missing file and keeps actualPath null", async () => {
    const { config, logger } = createConfig();
    await config.readConfig(path.join(dir, "missing.ini"));

    expect(config.actualPath).toBeNull();
    expect(logger.history).toContain(
      "error [GameConfig] Failed to read game configuration file.",
    );
  });

  it("logs when no default config file exists", async () => {
    const { config, logger } = createConfig();
    await config.readConfig("");

    expect(config.actualPath).toBeNull();
    expect(logger.history).toContain(
      "Failed to find game configuration file in the default location.",
    );
  });

  it("does not read the same path again, so a rebound key needs a restart", async () => {
    const file = await writeIni("poe2_production_Config.ini", "18");
    const { config } = createConfig();
    await config.readConfig(file);
    await writeIni("poe2_production_Config.ini", "17");
    await config.readConfig(file);

    expect(config.showModsKey).toBe("Alt");
  });
});

describe("guessFileLocation", () => {
  it("returns the one readable candidate, null for two and undefined for none", async () => {
    const a = await writeIni("a.ini", "18");
    const b = await writeIni("b.ini", "18");
    const missing = path.join(dir, "missing.ini");

    await expect(guessFileLocation([missing, a])).resolves.toBe(a);
    await expect(guessFileLocation([a, missing, b])).resolves.toBeNull();
    await expect(guessFileLocation([missing])).resolves.toBeUndefined();
  });
});
