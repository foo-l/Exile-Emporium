import fs from "fs";
import path from "path";
import { expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import {
  CATALYST_TO_TAG,
  init,
  ITEM_BY_REF,
  STAT_BY_REF_V2,
} from "@/assets/data";

const LANGUAGES = fs
  .readdirSync(path.resolve(__dirname, "../../public/data"), {
    withFileTypes: true,
  })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

it.each(LANGUAGES)("init loads the %s data", async (lang) => {
  setupTests();
  await init(lang);

  expect(ITEM_BY_REF("ITEM", "Exalted Orb")).toEqual([
    expect.objectContaining({ refName: "Exalted Orb" }),
  ]);
  expect(STAT_BY_REF_V2("# to maximum Life")).toMatchObject({
    ref: "# to maximum Life",
  });
  expect(
    Object.entries(CATALYST_TO_TAG).filter(([, tags]) =>
      tags.some((tag) => typeof tag !== "string" || tag === ""),
    ),
  ).toEqual([]);
});
