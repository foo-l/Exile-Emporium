import { FilterTag, StatFilter } from "@/web/price-check/filters/interfaces";
import {
  canChangeStat,
  pickedFilter,
  searchStats,
} from "@/web/price-check/filters/stat-search";
import { stashTextOf } from "@/web/price-check/filters/stash-text";
import { snapshotSearchedStats } from "@/web/price-check/trade/listing-comparison";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeAll, describe, expect, it } from "vitest";

const LIFE = "explicit.stat_3299347043";

const row = (overrides: Partial<StatFilter> = {}): StatFilter => ({
  tradeId: ["explicit.stat_1"],
  statRef: "+# to maximum Mana",
  text: "+# to maximum Mana",
  tag: FilterTag.Explicit,
  sources: [],
  disabled: true,
  ...overrides,
});

const life = () =>
  searchStats("maximum life", { limit: 500 }).find(
    (choice) => choice.tradeId[0] === LIFE,
  )!;

describe("the stat search of the price check", () => {
  setupTests();
  beforeAll(async () => {
    await init("en");
  });

  it("finds a stat by its words in any order, once per kind of modifier", () => {
    const found = searchStats("life maximum", { limit: 500 });

    expect(found.every((choice) => /maximum/i.test(choice.text))).toBe(true);
    expect(found.every((choice) => /life/i.test(choice.text))).toBe(true);
    const plain = found.filter((choice) => choice.text === "# to maximum Life");
    expect(plain.map((choice) => choice.type)).toEqual(
      expect.arrayContaining(["explicit", "implicit", "fractured", "rune"]),
    );
    expect(plain.find((choice) => choice.type === "explicit")?.tradeId).toEqual(
      [LIFE],
    );
  });

  it("ignores case, accents and punctuation", () => {
    const found = searchStats("  TO   máximum, LIFE ", { limit: 500 });

    expect(found.map((choice) => choice.text)).toContain("# to maximum Life");
  });

  it("lists the kinds in the trade site's order, and in a kind the shortest text first", () => {
    const found = searchStats("maximum", { limit: 100_000 });

    const kinds = [...new Set(found.map((choice) => choice.type))];
    expect(kinds.slice(0, 3)).toEqual(["pseudo", "explicit", "implicit"]);
    const explicit = found
      .filter((choice) => choice.type === "explicit")
      .map((choice) => choice.text.length);
    expect(explicit).toEqual([...explicit].sort((a, b) => a - b));
  });

  it("lists the kind of the row that changes before the others", () => {
    const found = searchStats("to maximum life", { first: "implicit" });

    expect(found[0]).toMatchObject({
      text: "# to maximum Life",
      type: "implicit",
    });
    expect(found.some((choice) => choice.type === "explicit")).toBe(true);
  });

  it("takes the start of a kind's name, as the interface shows it, for a word", () => {
    const labels = { implicit: "implicit", rune: "Augment" };

    const augments = searchStats("maximum life aug", { labels, limit: 500 });
    expect(augments.length).toBeGreaterThan(0);
    expect(augments.every((choice) => choice.type === "rune")).toBe(true);
    // without the names the word is only looked for in the texts
    expect(searchStats("maximum life aug", { limit: 500 })).toEqual([]);
  });

  it("gives nothing for an empty text and no more than the limit", () => {
    expect(searchStats("   ")).toEqual([]);
    expect(searchStats("%", { limit: 500 }).length).toBeGreaterThan(7);
    expect(searchStats("%", { limit: 7 })).toHaveLength(7);
  });

  it("leaves out the stats the list already has", () => {
    const found = searchStats("maximum life", {
      taken: new Set([LIFE]),
      limit: 500,
    });

    expect(found.some((choice) => choice.tradeId[0] === LIFE)).toBe(false);
    expect(found.some((choice) => choice.type === "implicit")).toBe(true);
  });

  it("offers no stat that needs an option or has no id on the trade site", () => {
    const all = searchStats("a", { limit: 100_000 });

    expect(all.length).toBeGreaterThan(1000);
    expect(all.every((choice) => choice.tradeId.length > 0)).toBe(true);
    expect(all.some((choice) => choice.stat.trade.option)).toBe(false);
  });

  it("adds a stat as a ticked row without a value, which the stash text leaves out", () => {
    const added = pickedFilter(life());

    expect(added).toMatchObject({
      tradeId: [LIFE],
      statRef: "# to maximum Life",
      text: "# to maximum Life",
      tag: FilterTag.Explicit,
      sources: [],
      disabled: false,
      picked: true,
    });
    expect(added.roll).toMatchObject({ min: undefined, max: undefined });
    expect(added.roll?.value).toBeNaN();
    // the item does not have the stat: nothing to compare a listing with
    expect(snapshotSearchedStats([added])[0].value).toBeUndefined();
    expect(stashTextOf([added]).text).toBe("");
  });

  it("gives a stat without a number no min and max", () => {
    const flag = searchStats("cannot be", { limit: 500 }).find(
      (choice) => !choice.text.includes("#"),
    )!;

    expect(pickedFilter(flag).roll).toBeUndefined();
  });

  it("changes a row's stat and keeps its number, its limits and its tick", () => {
    const old = row({
      roll: {
        value: 35,
        min: 30,
        max: undefined,
        default: { min: 31, max: 39 },
        bounds: { min: 20, max: 40 },
        quick: { side: "min", exact: 35 },
        goodness: 0.5,
        dp: false,
        isNegated: false,
      },
    });

    const changed = pickedFilter(life(), old);

    expect(changed).toMatchObject({ tradeId: [LIFE], disabled: true });
    expect(changed.picked).toBeUndefined();
    expect(changed.roll).toEqual({
      value: 35,
      min: 30,
      max: undefined,
      default: { min: 31, max: 39 },
      dp: false,
      isNegated: false,
      tradeInvert: undefined,
    });
    // it stands for a line of the item, so the stash search can look for it
    expect(stashTextOf([{ ...changed, disabled: false }]).text).toBe(
      '"to maximum Life"',
    );
  });

  it("does not carry a number whose sign the old row turned around", () => {
    const old = row({
      roll: {
        value: 10,
        min: 10,
        max: undefined,
        default: { min: 10, max: 10 },
        dp: false,
        isNegated: true,
      },
    });

    expect(pickedFilter(life(), old).roll?.value).toBeNaN();
  });

  it("keeps what 'Broaden the search' remembered of the exact value", () => {
    const broadened = { percent: 10, min: { from: 100, to: 90 } };
    const old = row({
      roll: {
        value: 100,
        min: 90,
        max: undefined,
        default: { min: 90, max: 110 },
        dp: false,
        isNegated: false,
        broadened,
      },
    });

    expect(pickedFilter(life(), old).roll?.broadened).toEqual(broadened);
  });

  it("keeps a row that is no line of the item out of the stash text after a change", () => {
    const added = pickedFilter(life());
    const mana = searchStats("to maximum mana", { limit: 500 })[0];

    // an added stat changed to another is still a stat the item lacks
    expect(pickedFilter(mana, added).picked).toBe(true);
    // a sum of several lines is no line either
    expect(pickedFilter(mana, row({ tag: FilterTag.Pseudo })).picked).toBe(
      true,
    );
  });

  it("marks the local one of two stats with the same text and kind", () => {
    const twins = searchStats("to accuracy rating", { limit: 500 }).filter(
      (choice) =>
        choice.type === "explicit" && choice.text === "# to Accuracy Rating",
    );

    expect(twins).toHaveLength(2);
    expect(new Set(twins.map((choice) => choice.tradeId[0])).size).toBe(2);
    expect(twins.filter((choice) => choice.local)).toHaveLength(1);
    // a stat without such a twin has no mark, local or not
    expect(
      searchStats("maximum life", { limit: 500 }).some(
        (choice) => choice.local,
      ),
    ).toBe(false);
  });

  it("lets only a plain modifier row change its stat", () => {
    expect(canChangeStat(row({ hidden: "filters.hide_const_roll" }))).toBe(
      false,
    );
    expect(canChangeStat(row())).toBe(true);
    expect(canChangeStat(row({ tag: FilterTag.Property }))).toBe(false);
    expect(canChangeStat(row({ tradeId: ["item.total_dps"] }))).toBe(false);
    expect(canChangeStat(row({ option: { value: 1 } }))).toBe(false);
    expect(canChangeStat(row({ oils: ["Clear Oil"] }))).toBe(false);
    expect(canChangeStat(row({ tag: FilterTag.Not, not: true }))).toBe(false);
  });
});
