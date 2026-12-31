import { ItemRarity, parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import {
  loadTiers,
  mayHaveLadder,
  tierLadder,
  type TierData,
} from "@/web/price-check/filters/tier-ladder";
import { createTestCreateOptions } from "@specs/helper";
import { RARE_BOW } from "../../../../e2e/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it, vi } from "vitest";

const HEADER = RARE_BOW.slice(0, RARE_BOW.indexOf("{ Prefix"));
const ACCURACY =
  '{ Prefix Modifier "Test" (Tier: 2) }\n+500(451-550) to Accuracy Rating\n';
const LIGHTNING =
  '{ Prefix Modifier "Test" (Tier: 1) }\nAdds 5(1-12) to 210(202-234) Lightning Damage\n';

const DATA: TierData = {
  version: "1.2.3",
  unsure: [[]],
  implicits: {},
  bases: { "Rider Bow": 0 },
  groups: [
    {
      "prefix local_accuracy_rating": 0,
      "prefix local_minimum_added_lightning_damage": 1,
    },
  ],
  ladders: [
    [
      [82, [[551, 650]]],
      [76, [[451, 550]]],
      [8, [[15, 15]]],
    ],
    [
      [
        81,
        [
          [1, 12],
          [202, 234],
        ],
      ],
      [
        1,
        [
          [1, 1],
          [4, 6],
        ],
      ],
    ],
  ],
};

function row(mods: string, statRef: string) {
  const item = parseClipboard(HEADER + mods)._unsafeUnwrap();
  const filter = createPresets(item, createTestCreateOptions())
    .presets.flatMap((preset) => preset.stats)
    .find((f) => f.statRef === statRef);
  if (!filter) throw new Error(`no row ${statRef}`);
  return { item, filter };
}

describe("tier ladder of a stat row", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("lists every tier, marks the item's own and what its level cannot roll", () => {
    const { item, filter } = row(ACCURACY, "# to Accuracy Rating");

    expect(item.itemLevel).toBe(80);
    expect(mayHaveLadder(filter, item)).toBe(true);
    expect(tierLadder(DATA, filter, item)).toEqual([
      { tier: 1, text: "551–650", level: 82, own: false, reachable: false },
      { tier: 2, text: "451–550", level: 76, own: true, reachable: true },
      { tier: 3, text: "15", level: 8, own: false, reachable: true },
    ]);
  });

  it("a stat with two values shows both ranges", () => {
    const { item, filter } = row(LIGHTNING, "Adds # to # Lightning Damage");

    expect(tierLadder(DATA, filter, item)?.map((tier) => tier.text)).toEqual([
      "1–12 / 202–234",
      "1 / 4–6",
    ]);
  });

  it("gives nothing when the item's range is not the one of its tier", () => {
    const old = ACCURACY.replace("(451-550)", "(441-550)");
    const { item, filter } = row(old, "# to Accuracy Rating");

    expect(mayHaveLadder(filter, item)).toBe(true);
    expect(tierLadder(DATA, filter, item)).toBeUndefined();
  });

  it("gives nothing for a tier, a stat or a base the data does not have", () => {
    const { item, filter } = row(
      ACCURACY.replace("Tier: 2", "Tier: 9"),
      "# to Accuracy Rating",
    );
    expect(tierLadder(DATA, filter, item)).toBeUndefined();

    const known = row(ACCURACY, "# to Accuracy Rating");
    expect(
      tierLadder({ ...DATA, groups: [{}] }, known.filter, known.item),
    ).toBeUndefined();
    expect(
      tierLadder({ ...DATA, bases: {} }, known.filter, known.item),
    ).toBeUndefined();
  });

  it("a hybrid modifier, a unique and a plain copy have none", () => {
    const hybrid = row(
      ACCURACY + "15% increased Light Radius\n",
      "# to Accuracy Rating",
    );
    expect(mayHaveLadder(hybrid.filter, hybrid.item)).toBe(false);

    const { item, filter } = row(ACCURACY, "# to Accuracy Rating");
    expect(mayHaveLadder(filter, { ...item, rarity: ItemRarity.Unique })).toBe(
      false,
    );

    const plain = row("+500 to Accuracy Rating\n", "# to Accuracy Rating");
    expect(mayHaveLadder(plain.filter, plain.item)).toBe(false);
  });

  it("rows that ask at once share one request; a failed one is tried again", async () => {
    vi.resetModules();
    const fresh = await import("@/web/price-check/filters/tier-ladder");
    // setupTests() has replaced fetch with one that reads public/data
    const request = vi.mocked(globalThis.fetch);
    const real = request.getMockImplementation()!;
    let requests = 0;
    request.mockImplementation(async (url, init) => {
      if (!String(url).endsWith("tiers.json")) return real(url, init);
      requests += 1;
      if (requests === 1) throw new Error("offline");
      return real(url, init);
    });
    try {
      const failed = [fresh.loadTiers(), fresh.loadTiers()];
      expect(await Promise.allSettled(failed)).toMatchObject([
        { status: "rejected" },
        { status: "rejected" },
      ]);
      expect(requests).toBe(1);

      await Promise.all([fresh.loadTiers(), fresh.loadTiers()]);
      expect(requests).toBe(2);
      expect(fresh.tierData.value?.version).toBeDefined();
    } finally {
      request.mockImplementation(real);
    }
  });

  it("finds the tiers in the shipped data", async () => {
    const data = await loadTiers();
    const [level, [range]] =
      data.ladders[
        data.groups[data.bases["Rider Bow"]]["prefix local_accuracy_rating"]
      ][1];
    const { item, filter } = row(
      ACCURACY.replace("500(451-550)", `${range[0]}(${range.join("-")})`),
      "# to Accuracy Rating",
    );

    expect(tierLadder(data, filter, item)?.[1]).toMatchObject({
      level,
      own: true,
    });
  });
});
