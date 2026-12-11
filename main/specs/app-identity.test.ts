import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const root = path.join(__dirname, "..", "..");
const read = (file: string) => fs.readFileSync(path.join(root, file), "utf8");
const readJson = (file: string) =>
  JSON.parse(read(file)) as Record<string, unknown>;

// An upstream sync can bring upstream's name back.
describe("app identity", () => {
  it("names the main package exile-emporium, without a productName", () => {
    const pkg = readJson("main/package.json");
    expect(pkg.name).toBe("exile-emporium");
    expect(pkg).not.toHaveProperty("productName");
  });

  it("names the renderer package exile-emporium", () => {
    expect(readJson("renderer/package.json").name).toBe("exile-emporium");
  });

  it("packages as Exile Emporium with its own app id and update feed", () => {
    const builder = read("main/electron-builder.yml");
    expect(builder).toContain("appId: io.github.foo-l.exile-emporium");
    expect(builder).toContain('productName: "Exile Emporium"');
    expect(builder).toContain("repo: Exile-Emporium");
  });

  // An upstream sync can bring `identity: null` back; then macOS cannot match the Accessibility permission to the app.
  it("signs the macOS app as a whole bundle and re-signs it with its requirement", () => {
    const builder = read("main/electron-builder.yml");
    expect(builder).toContain('identity: "-"');
    expect(builder).toContain('afterSign: "build/mac-requirement.mjs"');
  });

  it("names every release file itself, without a space", () => {
    const names = [
      ...read("main/electron-builder.yml").matchAll(/artifactName: "([^"]+)"/g),
    ].map((match) => match[1]);
    expect(names).toHaveLength(5);
    for (const name of names) expect(name).toMatch(/^Exile-Emporium-\S+$/);
  });

  it("shows no upstream name in the tray, the dialogs or the log", () => {
    for (const file of [
      "AppTray.ts",
      "main.ts",
      "windowing/OverlayWindow.ts",
    ]) {
      expect(read(`main/src/${file}`)).not.toMatch(/Exiled Exchange|\bEE2\b/);
    }
  });

  it("keeps upstream's settings folder as the legacy folder, apart from its own", () => {
    const legacy = /LEGACY_DATA_DIR = \["([^"]+)"/.exec(
      read("main/src/host-files/ConfigStore.ts"),
    )?.[1];
    expect(legacy).toBe("exiled-exchange-2");
    expect(legacy).not.toBe(readJson("main/package.json").name);
  });
});
