import fs from "fs";
import path from "path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TIP_IDS, randomTip } from "@/web/help/tips";

const DATA = path.resolve(__dirname, "../../public/data");

function tipKeys(lang: string): string[] {
  const file = JSON.parse(
    fs.readFileSync(`${DATA}/${lang}/app_i18n.json`, "utf8"),
  ) as { tips?: Record<string, string> };
  return Object.keys(file.tips ?? {});
}

describe("tips", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lists exactly the tips the English file has", () => {
    expect(tipKeys("en").sort()).toEqual(
      TIP_IDS.map((id) => `tip_${id}`).sort(),
    );
  });

  it("has dropped the tips about controls the app no longer has", () => {
    // 5: tier numbering setting, 9: "Fill Iron" button, 14: weighted "Pseudo" search
    expect(TIP_IDS).not.toContain(5);
    expect(TIP_IDS).not.toContain(9);
    expect(TIP_IDS).not.toContain(14);
  });

  it("keeps no text of a dropped tip in any language", () => {
    const known = new Set(TIP_IDS.map((id) => `tip_${id}`));
    for (const entry of fs.readdirSync(DATA, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (!fs.existsSync(`${DATA}/${entry.name}/app_i18n.json`)) continue;
      const extra = tipKeys(entry.name).filter((key) => !known.has(key));
      expect(extra, entry.name).toEqual([]);
    }
  });

  it.each([0, 0.5, 0.999999])("picks a listed tip (random %s)", (value) => {
    vi.spyOn(Math, "random").mockReturnValue(value);
    expect(TIP_IDS).toContain(randomTip());
  });
});
