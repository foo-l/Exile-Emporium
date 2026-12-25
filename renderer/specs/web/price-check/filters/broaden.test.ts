import { parseClipboard } from "@/parser";
import { init } from "@/assets/data";
import {
  broaden,
  broadenedRoll,
  broadeningOf,
  canBroaden,
} from "@/web/price-check/filters/broaden";
import { createPresets } from "@/web/price-check/filters/create-presets";
import type {
  StatFilter,
  StatFilterRoll,
} from "@/web/price-check/filters/interfaces";
import { createTestCreateOptions, createTestStatFilter } from "@specs/helper";
import { RareItem } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";
import { RARE_BOW } from "../../../../e2e/items";

const ACCURACY = "# to Accuracy Rating";
const LIGHT_RADIUS = "#% increased Light Radius";
const SONGWORTHY = "Remembrancing # songworthy deeds by the line of Medved";

function row(
  roll?: Partial<StatFilterRoll>,
  more: Partial<StatFilter> = {},
): StatFilter {
  return {
    ...createTestStatFilter(),
    statRef: ACCURACY,
    roll: roll && {
      value: 50,
      min: undefined,
      max: undefined,
      default: { min: 45, max: 55 },
      dp: false,
      isNegated: false,
      ...roll,
    },
    ...more,
  };
}

function rowsOf(text: string): StatFilter[] {
  const item = parseClipboard(text)._unsafeUnwrap();
  return createPresets(item, createTestCreateOptions()).presets[0].stats;
}

describe("broadening a search", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("lowers the ticked minimums of an item, always from the exact values", () => {
    const stats = rowsOf(RARE_BOW);
    const accuracy = stats.find((s) => s.statRef === ACCURACY)!;
    accuracy.disabled = false;
    expect(accuracy.roll!.min).toBe(51);

    broaden(stats, 10);
    expect(accuracy.roll!.min).toBe(45);
    broaden(stats, 10);
    expect(accuracy.roll!.min).toBe(45);
    broaden(stats, 20);
    expect(accuracy.roll!.min).toBe(40);
    broaden(stats, 0);
    expect(accuracy.roll!.min).toBe(51);
    expect(broadeningOf(stats)).toEqual({ percent: 0, mins: 0, maxs: 0 });
  });

  it("leaves the number of empty modifiers alone: it is what the player asks for", () => {
    const empty = row(
      { value: 2, min: 2 },
      { statRef: "# Empty Modifier", tradeId: ["item.has_empty_modifier"] },
    );
    expect(broadenedRoll(empty, 10)!.min).toBe(2);
    expect(canBroaden([empty])).toBe(false);
  });

  it("rounds to the looser side and keeps the decimals of a decimal stat", () => {
    const min = (value: number, dp = false) =>
      broadenedRoll(row({ min: value, dp }), 10)!.min;
    expect(min(3)).toBe(2);
    expect(min(50)).toBe(45);
    expect(min(-15)).toBe(-17);
    expect(min(0)).toBe(0);
    expect(min(1.2, true)).toBe(1.08);
  });

  it("raises the maximum only where lower is better", () => {
    // "at most 11% reduced": the stat is better high, its reduced wording low
    const text = RareItem.rawText.replace(
      "15% increased Light Radius",
      "10(8-12)% reduced Light Radius",
    );
    const reduced = rowsOf(text).find((s) => s.statRef === LIGHT_RADIUS)!;
    reduced.disabled = false;
    expect(reduced.roll!.max).toBe(11);
    expect(broadenedRoll(reduced, 10)!.max).toBe(13);

    const reload = row(
      { max: 0.93, dp: true },
      { tradeId: ["item.reload_time"], statRef: "Reload Time: #" },
    );
    expect(broadenedRoll(reload, 10)!.max).toBe(1.03);

    expect(broadenedRoll(row({ min: 40, max: 60 }), 10)).toMatchObject({
      min: 36,
      max: 60,
    });
  });

  it("stays inside the known bounds, and never tightens a value outside them", () => {
    const bounds = { min: 48, max: 60 };
    expect(broadenedRoll(row({ min: 50, bounds }), 10)!.min).toBe(48);
    expect(broadenedRoll(row({ min: 40, bounds }), 10)!.min).toBe(40);
  });

  it("leaves unticked rows, rows without numbers and excluded stats alone", () => {
    const stats = [
      row({ min: 50 }, { disabled: true }),
      row(),
      row({ min: "", max: undefined }),
      row({ min: 50 }, { not: true }),
    ];
    const before = structuredClone(stats);
    expect(canBroaden(stats)).toBe(false);
    broaden(stats, 20);
    expect(stats).toEqual(before);
  });

  it("leaves a number that names a variant alone", () => {
    const seed = row({ min: 1234, max: 1234 }, { statRef: SONGWORTHY });
    expect(broadenedRoll(seed, 10)).toMatchObject({ min: 1234, max: 1234 });
  });

  it("takes a value typed after a broadening as the new exact one", () => {
    const stats = [row({ min: 50 }), row({ min: 100 })];
    broaden(stats, 10);
    stats[0].roll!.min = 30;
    expect(broadeningOf(stats)).toEqual({ percent: 10, mins: 1, maxs: 0 });
    broaden(stats, 20);
    expect(stats.map((s) => s.roll!.min)).toEqual([24, 80]);
    broaden(stats, 0);
    expect(stats.map((s) => s.roll!.min)).toEqual([30, 100]);
  });

  it("puts a row unticked after a broadening back to its exact value", () => {
    const stats = [row({ min: 50 })];
    broaden(stats, 10);
    stats[0].disabled = true;
    broaden(stats, 20);
    expect(stats[0].roll!.min).toBe(50);
  });

  it("counts what was loosened", () => {
    const stats = [
      row({ min: 50 }),
      row({ min: 10 }),
      row({ max: 0.6, dp: true }, { tradeId: ["item.reload_time"] }),
    ];
    expect(canBroaden(stats)).toBe(true);
    broaden(stats, 20);
    expect(broadeningOf(stats)).toEqual({ percent: 20, mins: 2, maxs: 1 });
  });
});
