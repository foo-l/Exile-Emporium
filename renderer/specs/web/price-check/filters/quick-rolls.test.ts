import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { calculatedStatToFilter } from "@/web/price-check/filters/create-stat-filters";
import { StatBetter } from "@/assets/data";
import { ModifierType } from "@/parser/modifiers";
import {
  MAX_REMEMBERED_STATS,
  applyRemembered,
  forget,
  pickChoice,
  quickChoices,
  recall,
  remember,
  type StatRollChoices,
} from "@/web/price-check/filters/quick-rolls";
import { tierRange } from "@/web/price-check/filters/tier-detail";
import type { StatFilter } from "@/web/price-check/filters/interfaces";
import { createTestCreateOptions } from "@specs/helper";
import * as specItems from "@specs/Parser/items";
import * as e2eItems from "../../../../e2e/items";
import {
  TestItem,
  ArmourHighValueRareItem,
  HighCritWeapon,
  TwoImplicitItem,
  UniqueItem,
} from "@specs/Parser/items";
import { RARE_BOW } from "../../../../e2e/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const ACCURACY = "# to Accuracy Rating";
const LIGHT_RADIUS = "#% increased Light Radius";
const BLEEDING = "#% increased Duration of Bleeding on You";

// What the game copies without the advanced description.
function plain(text: string) {
  return text
    .split("\n")
    .filter((line) => !line.startsWith("{"))
    .join("\n")
    .replace(/\(\d+(\.\d+)?-\d+(\.\d+)?\)/g, "");
}

function build(text: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  const { presets } = createPresets(item, createTestCreateOptions());
  return { item, presets };
}

function rowOf(text: string, statRef: string) {
  const { item, presets } = build(text);
  const filter = presets[0].stats.find((f) => f.statRef === statRef);
  if (!filter) throw new Error(`no row ${statRef}`);
  return { item, filter, presets };
}

const values = (filter: StatFilter, item: Parameters<typeof quickChoices>[1]) =>
  quickChoices(filter, item, {}).map((choice) => choice.value);

describe("quick values of a stat row", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("an advanced row offers the tier's worst roll and the value", () => {
    const { item, filter } = rowOf(RARE_BOW, ACCURACY);

    expect(filter.roll?.quick?.side).toBe("min");
    expect(quickChoices(filter, item, {})).toEqual([
      { kind: "tier", value: 41, lit: false },
      { kind: "exact", value: 57, lit: false },
    ]);
  });

  it("a plain row offers only the value", () => {
    const { item, filter } = rowOf(plain(RARE_BOW), ACCURACY);

    expect(filter.roll?.min).toBe(51);
    expect(values(filter, item)).toEqual([57]);
  });

  it("a fixed roll offers nothing", () => {
    const { item, filter } = rowOf(RARE_BOW, LIGHT_RADIUS);

    expect(filter.roll?.default.min).toBe(15);
    expect(values(filter, item)).toEqual([]);
  });

  it("a negated stat offers on its own side, without the tier value the fill already is", () => {
    const { item, filter } = rowOf(ArmourHighValueRareItem.rawText, BLEEDING);

    expect(filter.roll?.quick).toEqual({ side: "min", exact: 48 });
    // step 47 prints "46–50"; the advanced fill is clamped to 46 already
    expect(tierRange(filter, item)?.text).toBe("46–50");
    expect(filter.roll?.default.min).toBe(46);
    expect(values(filter, item)).toEqual([48]);
  });

  it("a tier value the fill is not offers its end of the range", () => {
    const { item, filter } = rowOf(
      ArmourHighValueRareItem.rawText.replace(
        "48(50-46)% reduced Duration of Bleeding on You",
        "48(46-50)% increased Duration of Bleeding on You",
      ),
      BLEEDING,
    );

    expect(filter.roll?.quick?.side).toBe("max");
    expect(filter.roll?.default.max).toBe(50);
    expect(values(filter, item)).toEqual([48]);

    filter.roll!.default = { min: 46, max: 52 };
    expect(quickChoices(filter, item, {})).toEqual([
      { kind: "exact", value: 48, lit: false },
      { kind: "tier", value: 50, lit: false },
    ]);
  });

  it("a decimal on the max side is ceiled, never below the value", () => {
    const text = ArmourHighValueRareItem.rawText.replace(
      "48(50-46)% reduced Duration of Bleeding on You",
      "4.95(4.4-5.5)% increased Duration of Bleeding on You",
    );
    const { filter } = rowOf(text, BLEEDING);
    const { quick, dp, value } = filter.roll!;

    expect(dp).toBe(true);
    expect(quick?.side).toBe("max");
    expect(quick!.exact).toBeGreaterThanOrEqual(value);
    // what "Exact value" (percent 0) fills on that side
    const item = parseClipboard(text)._unsafeUnwrap();
    const { presets } = createPresets(item, {
      ...createTestCreateOptions(),
      searchStatRange: 0,
    });
    const exactRow = presets[0].stats.find((f) => f.statRef === BLEEDING)!;
    expect(quick!.exact).toBe(exactRow.roll!.max);
  });

  it("two modifiers give no tier", () => {
    const { item, filter } = rowOf(
      TwoImplicitItem.rawText,
      "+# total maximum Life",
    );

    expect(filter.sources.length).toBe(2);
    expect(
      quickChoices(filter, item, {}).every((c) => c.kind === "exact"),
    ).toBe(true);
  });

  it("a property row gives no tier", () => {
    const { item, filter } = rowOf(
      HighCritWeapon.rawText,
      "Critical Hit Chance: #%",
    );

    expect(
      quickChoices(filter, item, {}).every((c) => c.kind === "exact"),
    ).toBe(true);
  });

  it("a unique offers nothing", () => {
    const { item, presets } = build(UniqueItem.rawText);
    const sliders = presets[0].stats.filter((f) => f.roll?.bounds);

    expect(sliders.length).toBeGreaterThan(0);
    for (const filter of presets[0].stats) {
      expect(quickChoices(filter, item, {})).toEqual([]);
    }
  });

  it("a remembered value changes no row of a unique, not even a fixed one", () => {
    for (const text of [UniqueItem.rawText, plain(UniqueItem.rawText)]) {
      const { item, presets } = build(text);
      const choices = Object.fromEntries(
        presets[0].stats.map((f) => [f.statRef, "exact"]),
      ) as StatRollChoices;
      const before = JSON.stringify(presets);

      applyRemembered(presets, item, choices, false);

      expect(JSON.stringify(presets)).toBe(before);
    }
  });

  it("a tier value equal to the item's value is shown once, as the value", () => {
    const { item, filter } = rowOf(
      RARE_BOW.replace(
        "+57(41-60) to Accuracy Rating",
        "+41(41-60) to Accuracy Rating",
      ),
      ACCURACY,
    );
    filter.roll!.default = { min: 30, max: 50 };

    expect(quickChoices(filter, item, {})).toEqual([
      { kind: "exact", value: 41, lit: false },
    ]);
  });

  it("every row offers what Exact value fills, and a row that fills both boxes offers nothing", () => {
    const fixtures = [
      ...Object.values(specItems).flatMap((v) =>
        v instanceof TestItem ? [v.rawText] : [],
      ),
      ...Object.values(e2eItems).filter((v) => typeof v === "string"),
    ];
    let checked = 0;
    for (const raw of fixtures) {
      for (const text of [raw, plain(raw)]) {
        const parsed = parseClipboard(text);
        if (parsed.isErr()) continue;
        const item = parsed.value;
        const { presets } = createPresets(item, createTestCreateOptions());
        const exact = createPresets(item, {
          ...createTestCreateOptions(),
          searchStatRange: 0,
        }).presets;
        presets.forEach((preset, p) =>
          preset.stats.forEach((filter, f) => {
            const roll = filter.roll;
            if (typeof roll?.min === "number" && typeof roll.max === "number") {
              expect(roll.quick, filter.statRef).toBeUndefined();
            }
            if (!roll?.quick) return;
            checked++;
            expect(roll.quick.exact, filter.statRef).toBe(
              exact[p].stats[f].roll![roll.quick.side],
            );
          }),
        );
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it("a stat that is neither better high nor low offers nothing", () => {
    const { item, filter } = rowOf(RARE_BOW, ACCURACY);
    const row = calculatedStatToFilter(
      {
        stat: {
          ...filter.sources[0].stat.stat,
          better: StatBetter.NotComparable,
        },
        type: ModifierType.Explicit,
        sources: filter.sources,
      },
      10,
      item,
    );

    expect(row.roll?.min).toBe(57);
    expect(row.roll?.quick).toBeUndefined();
  });

  it("a pick fills the box, checks the row and never reverses the range", () => {
    const { item, filter } = rowOf(RARE_BOW, ACCURACY);
    filter.roll!.max = 50;
    filter.disabled = true;

    const [, exact] = quickChoices(filter, item, {});
    const next = pickChoice(filter, exact, {});

    expect(filter.roll?.min).toBe(57);
    expect(filter.roll?.max).toBe("");
    expect(filter.disabled).toBe(false);
    expect(next).toEqual({ [ACCURACY]: "exact" });
  });

  it("the lit value goes back to the fill and is forgotten", () => {
    const { item, filter } = rowOf(RARE_BOW, ACCURACY);
    const choices = pickChoice(filter, quickChoices(filter, item, {})[1], {});

    const lit = quickChoices(filter, item, choices);
    expect(lit.map((c) => c.lit)).toEqual([false, true]);

    // typing another number unlights it
    filter.roll!.min = 58;
    expect(quickChoices(filter, item, choices).every((c) => !c.lit)).toBe(true);
    filter.roll!.min = 57;

    const after = pickChoice(filter, lit[1], choices);
    expect(filter.roll?.min).toBe(filter.roll?.default.min);
    expect(after).toEqual({});
  });

  it("a remembered tier does nothing on a plain copy", () => {
    const { item, presets } = build(plain(RARE_BOW));
    const before = JSON.stringify(presets);

    applyRemembered(presets, item, { [ACCURACY]: "tier" }, false);

    expect(JSON.stringify(presets)).toBe(before);
  });

  it("a remembered value fills the box and leaves the checkbox", () => {
    const { item, presets } = build(RARE_BOW);
    const row = presets[0].stats.find((f) => f.statRef === ACCURACY)!;
    expect(row.disabled).toBe(true);

    applyRemembered(presets, item, { [ACCURACY]: "exact" }, false);

    expect(row.roll?.min).toBe(57);
    expect(row.disabled).toBe(true);
  });
});

describe("an item searched at once", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("gets no remembered value, so nothing is sent that the player has not seen", () => {
    const { item, presets } = build(RARE_BOW);
    const row = presets[0].stats.find((f) => f.statRef === ACCURACY)!;

    applyRemembered(presets, item, { [ACCURACY]: "exact" }, true);

    expect(row.roll?.min).toBe(51);
  });
});

describe("the remembered choices", () => {
  it("keep the 200 newest refs, and a re-pick moves a ref to the end", () => {
    let choices: StatRollChoices = {};
    for (let i = 0; i < MAX_REMEMBERED_STATS + 5; i++) {
      choices = remember(choices, `stat ${i}`, "exact");
    }
    expect(Object.keys(choices).length).toBe(MAX_REMEMBERED_STATS);
    expect(Object.keys(choices)[0]).toBe("stat 5");

    choices = remember(choices, "stat 100", "tier");
    expect(Object.keys(choices).at(-1)).toBe("stat 100");
    expect(choices["stat 100"]).toBe("tier");
    // a re-pick pushes nobody out
    expect(Object.keys(choices)[0]).toBe("stat 5");
    expect(Object.keys(choices).length).toBe(MAX_REMEMBERED_STATS);
  });

  it("ignore unknown values and inherited keys", () => {
    const choices = {
      a: "exact",
      b: "other",
      c: 5,
    } as unknown as StatRollChoices;

    expect(recall(choices, "a")).toBe("exact");
    expect(recall(choices, "b")).toBeUndefined();
    expect(recall(choices, "c")).toBeUndefined();
    expect(recall(choices, "toString")).toBeUndefined();
    expect(recall(null as unknown as StatRollChoices, "a")).toBeUndefined();
  });

  it("from a hand-edited config neither throw nor change a fill", async () => {
    setupTests();
    await init("en");
    const hostile: unknown[] = [
      { [ACCURACY]: 5 },
      { [ACCURACY]: ["exact"] },
      { [ACCURACY]: { kind: "exact" } },
      { [ACCURACY]: null },
      JSON.parse(
        `{"__proto__": "exact", "constructor": "tier", "toString": "exact"}`,
      ),
      ["exact"],
      null,
      "exact",
    ];
    for (const choices of hostile as StatRollChoices[]) {
      const { item, presets } = build(RARE_BOW);
      const before = JSON.stringify(presets);

      applyRemembered(presets, item, choices, false);

      expect(JSON.stringify(presets)).toBe(before);
      const row = presets[0].stats.find((f) => f.statRef === ACCURACY)!;
      expect(quickChoices(row, item, choices).some((c) => c.lit)).toBe(false);
      expect(recall(remember(choices, ACCURACY, "tier"), ACCURACY)).toBe(
        "tier",
      );
    }
    expect(Object.getPrototypeOf({})).toBe(Object.prototype);
  });

  it("forget one ref and keep the others", () => {
    expect(forget({ a: "exact", b: "tier" }, "a")).toEqual({ b: "tier" });
  });
});
