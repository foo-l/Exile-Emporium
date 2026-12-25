import { beforeEach, describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import {
  compareListing,
  formatGold,
  isComparable,
  listingStat,
  searchedAgainst,
  tallyListing,
  snapshotSearchedStats,
  type SearchedStat,
} from "@/web/price-check/trade/listing-comparison";
import {
  __testExports,
  type DisplayItemLine,
} from "@/web/price-check/trade/pathofexile-trade";
import type { StatFilter } from "@/web/price-check/filters/interfaces";
import { createTestStatFilter } from "@specs/helper";
import {
  ArmourHighValueRareItem,
  NewExplicitTypeDefinitions,
  RareItem,
} from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";

type FetchResult = Parameters<typeof __testExports.parseFetchResult>[0];

const FIRE = "explicit.stat_709508406";
const COLD = "explicit.stat_1037193709";
const LIGHT = "explicit.stat_1263695895";
const ATTR = "explicit.stat_3639275092";

function fixture(index: number): FetchResult {
  const file = path.resolve(__dirname, "../../../docs/fetchResponses2.json");
  return JSON.parse(fs.readFileSync(file, "utf8"))[index];
}

function filter(
  statRef: string,
  tradeId: string,
  value?: number,
  extra: Partial<StatFilter> = {},
): StatFilter {
  return {
    ...createTestStatFilter(),
    statRef,
    tradeId: [tradeId],
    text: statRef,
    roll:
      value === undefined
        ? undefined
        : {
            value,
            min: value,
            max: undefined,
            default: { min: value, max: value },
            dp: false,
            isNegated: false,
          },
    ...extra,
  };
}

const COLD_REF = "Adds # to # Cold Damage";
const FIRE_REF = "Adds # to # Fire Damage";
const LIGHT_REF = "#% increased Light Radius";
const ATTR_REF = "#% increased Attribute Requirements";

function displayOf(result: FetchResult) {
  return __testExports.parseFetchResult(result)!;
}

describe("listingStat", () => {
  it("reads the stat id and one number", () => {
    expect(
      listingStat(
        "stat.explicit.stat_1263695895",
        "15% increased Light Radius",
      ),
    ).toEqual({ id: LIGHT, roll: 15 });
  });

  it("averages a two-number stat like the parser", () => {
    expect(
      listingStat(
        "stat.fractured.stat_709508406",
        "Adds 111 to 169 Fire Damage",
      ),
    ).toEqual({ id: "fractured.stat_709508406", roll: 140 });
  });

  it("keeps the sign and the decimals", () => {
    expect(listingStat("stat.explicit.stat_1", "-5 to Life")?.roll).toBe(-5);
    expect(
      listingStat("stat.explicit.stat_1", "19.5 Life per second")?.roll,
    ).toBe(19.5);
  });

  it("gives no number when the count is not one, two or four", () => {
    expect(listingStat("stat.explicit.stat_1", "1 to 2 and 3")).toEqual({
      id: "explicit.stat_1",
      roll: undefined,
    });
    expect(listingStat("stat.explicit.stat_1", "Has no number")?.roll).toBe(
      undefined,
    );
  });

  it("gives nothing for a hash that is not a numbered stat", () => {
    expect(listingStat("stat.pseudo.pseudo_total_life", "+10")).toBeUndefined();
    expect(listingStat(undefined, "+10")).toBeUndefined();
  });
});

describe("snapshotSearchedStats", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("keeps ticked numbered stats and not the others", () => {
    const stats = [
      filter(FIRE_REF, FIRE, 140),
      filter(COLD_REF, COLD, 72, { disabled: true }),
      filter("", "pseudo.pseudo_total_life", 10),
      filter("", "item.armour", 10),
    ];
    expect(snapshotSearchedStats(stats).map((s) => s.ids)).toEqual([[FIRE]]);
  });

  it("leaves out a stat the listings must not have", () => {
    const stat = { ...filter(FIRE_REF, FIRE, 140), not: true as const };
    expect(snapshotSearchedStats([stat])).toEqual([]);
  });

  it("is a copy: editing the filter later changes nothing", () => {
    const stat = filter(FIRE_REF, FIRE, 140);
    const [frozen] = snapshotSearchedStats([stat]);
    stat.roll!.value = 1;
    stat.tradeId.push("x");
    expect(frozen.value).toBe(140);
    expect(frozen.ids).toEqual([FIRE]);
  });

  it("higher is better follows the stat and the negated wording", () => {
    const negated = filter(ATTR_REF, ATTR, 15);
    negated.roll!.isNegated = true;
    const lightNegated = filter(LIGHT_REF, LIGHT, 10);
    lightNegated.roll!.isNegated = true;
    const better = snapshotSearchedStats([
      filter(LIGHT_REF, LIGHT, 15),
      filter(ATTR_REF, ATTR, 15),
      negated,
      lightNegated,
      filter("unknown stat", "explicit.stat_9", 3),
    ]).map((s) => s.higherBetter);
    // lower is better for plain attribute requirements; reduced flips it
    expect(better).toEqual([true, false, true, false, undefined]);
  });

  it("a stat that is a group of the same direction is judged", () => {
    expect(
      snapshotSearchedStats([
        filter("# to Accuracy Rating", "explicit.stat_691932474", 5),
      ])[0].higherBetter,
    ).toBe(true);
  });

  it("an option stat has no value to compare", () => {
    const stat = filter(LIGHT_REF, LIGHT, 5, { option: { value: 2 } });
    expect(snapshotSearchedStats([stat])[0]).toMatchObject({
      value: undefined,
      option: true,
    });
  });
});

describe("compareListing on a real listing", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const searched = (
    ids: string[],
    value: number | undefined,
    higherBetter: boolean | "unknown" = true,
  ): SearchedStat => ({
    ids,
    text: ids[0],
    value,
    rolls: ids[0] === LIGHT || ids[0] === ATTR ? 1 : 2,
    opposite: [],
    negated: false,
    higherBetter: higherBetter === "unknown" ? undefined : higherBetter,
    option: false,
  });

  function markOf(
    marks: Map<DisplayItemLine, unknown>,
    lines: DisplayItemLine[] | undefined,
    text: string,
  ) {
    return marks.get(lines!.find((l) => l.text.includes(text))!);
  }

  it("counts how many searched stats are better, equal and worse", () => {
    const item = displayOf(fixture(0));
    expect(
      tallyListing(
        [
          searched([FIRE], 100), // listing 140
          searched([COLD], 72), // listing 72
          searched([LIGHT], 20), // listing 15
        ],
        item,
      ),
    ).toEqual({ better: 1, equal: 1, worse: 1 });
  });

  it("counts nothing that cannot be judged", () => {
    const item = displayOf(fixture(0));
    const unjudged = [
      searched([FIRE], 100, "unknown"),
      searched([COLD], undefined),
      searched(["explicit.stat_1"], 5),
    ];
    expect(tallyListing(unjudged, item)).toBeNull();
    expect(unjudged.map(isComparable)).toEqual([false, false, true]);
  });

  it("marks the line and shows a better, equal and worse difference", () => {
    const item = displayOf(fixture(0));
    const { marks, missing } = compareListing(
      [
        searched([FIRE], 100), // listing 140
        searched([COLD], 72), // listing 72
        searched([LIGHT], 20), // listing 15
      ],
      item,
    );
    const lines = item.explicitMods;
    expect(markOf(marks, lines, "Fire")).toEqual({ delta: 40 });
    expect(markOf(marks, lines, "Cold")).toEqual({ delta: 0 });
    expect(markOf(marks, lines, "Light Radius")).toEqual({ delta: -5 });
    expect(markOf(marks, lines, "Accuracy")).toBeUndefined();
    expect(missing).toEqual([]);
  });

  it("lower is better flips the sign of the difference", () => {
    const item = displayOf(fixture(0));
    const { marks } = compareListing([searched([ATTR], 15, false)], item);
    // listing shows 35 reduced, number 35: higher is better is false here
    expect(markOf(marks, item.explicitMods, "Attribute")).toEqual({
      delta: -20,
    });
  });

  it("marks without a difference when the value or the direction is unknown", () => {
    const item = displayOf(fixture(0));
    const { marks } = compareListing(
      [searched([FIRE], undefined), searched([LIGHT], 10, "unknown")],
      item,
    );
    expect(markOf(marks, item.explicitMods, "Fire")).toEqual({});
    expect(markOf(marks, item.explicitMods, "Light Radius")).toEqual({});
  });

  it("lists a ticked stat the listing lacks", () => {
    const item = displayOf(fixture(0));
    const lacking: SearchedStat = {
      ...searched(["explicit.stat_42"], 3),
      text: "+# to Nothing",
    };
    expect(compareListing([lacking], item).missing).toEqual(["+# to Nothing"]);
  });

  it("lists nothing as missing for a stat that may match any of several ids", () => {
    const item = displayOf(fixture(0));
    expect(
      compareListing([searched(["explicit.stat_42", COLD], 3)], item).missing,
    ).toEqual([]);
    expect(
      compareListing(
        [searched(["explicit.stat_42", "fractured.stat_43"], 3)],
        item,
      ).missing,
    ).toEqual(["explicit.stat_42"]);
  });

  it("lists nothing as missing when the listing's lines are not all known", () => {
    const old = fixture(0);
    delete old.item.extended!.hashes!.implicit;
    const item = displayOf(old);
    const lacking = searched(["explicit.stat_42"], 3);
    expect(compareListing([lacking], item).missing).toEqual([]);
  });

  it("an old plain-string listing has no marks", () => {
    const old = fixture(0);
    old.item.explicitMods = ["+47 to Accuracy Rating"];
    old.item.fracturedMods = undefined;
    old.item.desecratedMods = undefined;
    old.item.craftedMods = undefined;
    old.item.implicitMods = [];
    const item = displayOf(old);
    const result = compareListing([searched([FIRE], 1)], item);
    expect(result.marks.size).toBe(0);
    expect(result.missing).toEqual([]);
  });
});

describe("compareListing sums lines of one stat", () => {
  it("shows the difference once, on the first line", () => {
    const item = {
      title: [],
      rarity: "Rare",
      sockets: [],
      fracturedMods: [
        {
          text: "+10 to Life",
          color: 0,
          stat: { id: "fractured.stat_7", roll: 10 },
        },
      ],
      explicitMods: [
        {
          text: "+5 to Life",
          color: 0,
          stat: { id: "explicit.stat_7", roll: 5 },
        },
      ],
    } as unknown as Parameters<typeof compareListing>[1];
    const { marks } = compareListing(
      [
        {
          ids: ["explicit.stat_7"],
          text: "life",
          value: 12,
          rolls: 1,
          opposite: [],
          negated: false,
          higherBetter: true,
          option: false,
        },
      ],
      item,
    );
    const [first] = item.fracturedMods!;
    const [second] = item.explicitMods!;
    expect(marks.get(first)).toEqual({ delta: 3 });
    expect(marks.get(second)).toEqual({});
  });
});

describe("compareListing reads only what the search asked for", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  type Item = Parameters<typeof compareListing>[1];
  const line = (hash: string, text: string) => ({
    text,
    color: 0,
    stat: listingStat(`stat.${hash}`, text),
  });
  const listing = (blocks: Partial<Record<keyof Item, unknown>>) =>
    ({ title: [], rarity: "Rare", sockets: [], ...blocks }) as unknown as Item;

  it("an implicit line is not added to an explicit stat", () => {
    const ref = "#% to Cold Resistance";
    const item = listing({
      implicitMods: [
        line("implicit.stat_4220027924", "+20% to Cold Resistance"),
      ],
      explicitMods: [
        line("explicit.stat_4220027924", "+30% to Cold Resistance"),
      ],
    });
    const searched = snapshotSearchedStats([
      filter(ref, "explicit.stat_4220027924", 30),
    ]);
    const { marks } = compareListing(searched, item);
    expect(marks.get(item.implicitMods![0])).toBeUndefined();
    expect(marks.get(item.explicitMods![0])).toEqual({ delta: 0 });
  });

  it("an explicit stat that only the implicit has is missing", () => {
    const item = listing({
      implicitMods: [
        line("implicit.stat_4220027924", "+20% to Cold Resistance"),
      ],
    });
    const searched = snapshotSearchedStats([
      filter("#% to Cold Resistance", "explicit.stat_4220027924", 30),
    ]);
    expect(compareListing(searched, item).missing).toHaveLength(1);
  });

  it("a fixed number in the text is not averaged into the roll", () => {
    const item = listing({
      explicitMods: [
        line(
          "explicit.stat_1",
          "15% chance for Spell Skills to fire 2 additional Projectiles",
        ),
      ],
    });
    const searched = snapshotSearchedStats([
      filter(
        "#% chance for Spell Skills to fire 2 additional Projectiles",
        "explicit.stat_1",
        15,
      ),
    ]);
    expect(
      compareListing(searched, item).marks.get(item.explicitMods![0]),
    ).toEqual({});
  });

  it("increased against reduced is counted across zero", () => {
    const item = listing({
      explicitMods: [line(ATTR, "10% increased Attribute Requirements")],
    });
    const reduced = filter(ATTR_REF, ATTR, 35, {
      text: "#% reduced Attribute Requirements",
    });
    reduced.roll!.isNegated = true;
    expect(
      compareListing(snapshotSearchedStats([reduced]), item).marks.get(
        item.explicitMods![0],
      ),
    ).toEqual({ delta: -45 });
  });

  it("a lower attribute requirement is better", () => {
    const item = listing({
      explicitMods: [
        line("explicit.stat_2833226514", "+30 Strength Requirement"),
      ],
    });
    const searched = snapshotSearchedStats([
      filter("# Strength Requirement", "explicit.stat_2833226514", 40),
    ]);
    expect(
      compareListing(searched, item).marks.get(item.explicitMods![0]),
    ).toEqual({ delta: 10 });
  });
});

describe("formatGold", () => {
  it("groups digits by the app language", () => {
    expect(formatGold(1234, "en")).toBe("1,234");
    expect(formatGold(1234567, "de")).toBe("1.234.567");
  });
});

describe("searchedAgainst puts the worn item in place of the checked one", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const ACCURACY = "# to Accuracy Rating";
  const BLEEDING = "#% increased Duration of Bleeding on You";
  const worn = (text: string) => parseClipboard(text)._unsafeUnwrap();

  it("takes the worn item's value, and 0 for a stat it lacks", () => {
    const searched = snapshotSearchedStats([
      filter(ACCURACY, "explicit.stat_691932474", 20),
      filter(LIGHT_REF, LIGHT, 5),
      filter("# to Strength", "explicit.stat_4080418644", 8),
    ]);
    const against = searchedAgainst(searched, worn(RareItem.rawText));
    expect(against.map((s) => s.value)).toEqual([57, 15, 0]);
    expect(searched.map((s) => s.value)).toEqual([20, 5, 8]);
  });

  it("keeps the sign the searched text prints", () => {
    const reduced = filter(BLEEDING, "explicit.stat_1692879867", 40);
    reduced.roll!.isNegated = true;
    const [stat] = searchedAgainst(
      snapshotSearchedStats([reduced]),
      worn(ArmourHighValueRareItem.rawText),
    );
    expect(stat.value).toBe(48);
  });

  it("does not take an implicit for an explicit, and leaves a stat without a value", () => {
    const text = NewExplicitTypeDefinitions.rawText;
    const RARITY = "#% increased Rarity of Items found";
    const against = searchedAgainst(
      snapshotSearchedStats([
        filter(RARITY, "explicit.stat_3917489142", 10),
        filter(RARITY, "implicit.stat_3917489142", 10),
        filter(RARITY, "implicit.stat_3917489142"),
      ]),
      worn(text),
    );
    expect(against.map((s) => s.value)).toEqual([0, 18, undefined]);
  });
});
