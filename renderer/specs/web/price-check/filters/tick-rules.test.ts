import { init } from "@/assets/data";
import { ItemCategory, parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import {
  FilterTag,
  type StatFilter,
} from "@/web/price-check/filters/interfaces";
import {
  MAX_TICK_RULES,
  addTickRule,
  applyTickRules,
  forgetTickRules,
  takesTickRule,
  tickRuleOf,
  validTickRules,
  type TickRule,
} from "@/web/price-check/filters/tick-rules";
import { createTestCreateOptions } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";
import { RARE_BOW } from "../../../../e2e/items";

const ACCURACY = "# to Accuracy Rating";
const { Bow, Wand } = ItemCategory;

const rule = (
  action: TickRule["action"],
  category: TickRule["category"] = null,
  stat = ACCURACY,
): TickRule => ({ stat, action, category });

describe("applying the rules to a checked item", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function check(
    rules: TickRule[],
    disabled: boolean,
    change: Partial<StatFilter> = {},
  ) {
    const item = parseClipboard(RARE_BOW)._unsafeUnwrap();
    const { presets } = createPresets(item, createTestCreateOptions());
    const rows = presets.map((preset) =>
      preset.stats.find((f) => f.statRef === ACCURACY)!,
    );
    for (const row of rows) Object.assign(row, { disabled, ...change });
    const others = () =>
      JSON.stringify(
        presets.map((p) => p.stats.filter((f) => f.statRef !== ACCURACY)),
      );
    const before = others();
    applyTickRules(presets, item, rules);
    expect(others()).toBe(before);
    return rows.map((row) => !row.disabled);
  }

  it("ticks or unticks the row of the stat in every preset", () => {
    expect(new Set(check([rule("tick")], true))).toEqual(new Set([true]));
    expect(new Set(check([rule("untick")], false))).toEqual(new Set([false]));
  });

  it("a rule for a category holds for that category only", () => {
    expect(check([rule("tick", Bow)], true)).toContain(true);
    expect(check([rule("tick", Wand)], true)).not.toContain(true);
  });

  it("untick wins when both match, in any order", () => {
    const both = [rule("tick", Bow), rule("untick")];
    expect(check(both, false)).not.toContain(true);
    expect(check([...both].reverse(), false)).not.toContain(true);
  });

  it("leaves hidden rows and rows that exclude the stat alone", () => {
    expect(check([rule("tick")], true, { hidden: "x" })).not.toContain(true);
    expect(check([rule("untick")], false, { hidden: "x" })).not.toContain(
      false,
    );
    expect(check([rule("tick")], true, { tag: FilterTag.Not })).not.toContain(
      true,
    );
  });

  it("a stat the item lacks and an unknown category change nothing", () => {
    const rules = [
      rule("tick", null, "no such stat"),
      rule("tick", "No such category" as ItemCategory),
    ];
    expect(check(rules, true)).not.toContain(true);
  });
});

describe("the list of rules", () => {
  it("a new rule replaces the ones of that stat that hold for the item", () => {
    const wand = rule("tick", Wand);
    const other = rule("untick", null, "other");
    const rules = [rule("untick"), wand, other, rule("tick", Bow)];

    expect(addTickRule(rules, rule("tick", Bow), Bow)).toEqual([
      wand,
      other,
      rule("tick", Bow),
    ]);
    expect(forgetTickRules(rules, ACCURACY, Bow)).toEqual([wand, other]);
    expect(rules).toHaveLength(4);
  });

  it("holds the newest rules up to the maximum", () => {
    let rules: TickRule[] = [];
    for (let i = 0; i <= MAX_TICK_RULES; i++) {
      rules = addTickRule(rules, rule("tick", null, `stat ${i}`), Bow);
    }
    expect(rules).toHaveLength(MAX_TICK_RULES);
    expect(rules[0].stat).toBe("stat 1");
  });

  it("names the rule that decides a stat", () => {
    const rules = [rule("tick"), rule("untick", Bow)];
    expect(tickRuleOf(rules, ACCURACY, Bow)).toEqual(rules[1]);
    expect(tickRuleOf(rules, ACCURACY, Wand)).toEqual(rules[0]);
    expect(tickRuleOf(rules, ACCURACY, undefined)).toEqual(rules[0]);
    expect(tickRuleOf(rules, "other", Bow)).toBeUndefined();
  });

  it("a hidden row takes no rule", () => {
    const row = { tag: FilterTag.Explicit } as StatFilter;
    expect(takesTickRule(row)).toBe(true);
    expect(takesTickRule({ ...row, hidden: "x" })).toBe(false);
  });

  it("loses unusable entries of a hand-edited config and keeps unknown names", () => {
    for (const value of [undefined, null, "oops", 5, { stat: "a" }]) {
      expect(validTickRules(value)).toEqual([]);
    }
    const unknown = rule("tick", "Later" as ItemCategory, "later stat");
    expect(
      validTickRules([
        null,
        7,
        { stat: 5, action: "tick", category: null },
        { stat: "a", action: "other", category: null },
        { stat: "a", action: "tick" },
        unknown,
      ]),
    ).toEqual([unknown]);
    const many = Array.from({ length: MAX_TICK_RULES + 5 }, (_, i) =>
      rule("tick", null, `stat ${i}`),
    );
    expect(validTickRules(many)).toEqual(many.slice(5));
  });
});
