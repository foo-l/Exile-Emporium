import { ItemCategory } from "@/parser";
import {
  keepWorn,
  removeWorn,
  slotOf,
  validWornItems,
  wornAfterSettingsSave,
  type WornItem,
} from "@/web/price-check/worn-item/worn-items";
import { describe, expect, it } from "vitest";

const entry = (text: string, time = 1): WornItem => ({
  text,
  name: text,
  time,
});

describe("slotOf", () => {
  it.each([
    [ItemCategory.Helmet, "helmet"],
    [ItemCategory.BodyArmour, "body"],
    [ItemCategory.Gloves, "gloves"],
    [ItemCategory.Boots, "boots"],
    [ItemCategory.Belt, "belt"],
    [ItemCategory.Amulet, "amulet"],
    [ItemCategory.Ring, "ring"],
    [ItemCategory.Bow, "weapon"],
    [ItemCategory.Staff, "weapon"],
    [ItemCategory.Talisman, "weapon"],
    [ItemCategory.Quiver, "offhand"],
    [ItemCategory.Focus, "offhand"],
    [ItemCategory.Buckler, "offhand"],
    [ItemCategory.CrestShield, "offhand"],
  ])("%s goes into the slot %s", (category, slot) => {
    expect(slotOf({ category, isUnidentified: false })).toBe(slot);
  });

  it.each([
    ItemCategory.Currency,
    ItemCategory.Waystone,
    ItemCategory.SkillGem,
    ItemCategory.Jewel,
    ItemCategory.Flask,
    undefined,
  ])("%s has no slot", (category) => {
    expect(slotOf({ category, isUnidentified: false })).toBeUndefined();
  });

  it("an unidentified item has nothing to compare", () => {
    expect(
      slotOf({ category: ItemCategory.Ring, isUnidentified: true }),
    ).toBeUndefined();
  });
});

describe("keepWorn", () => {
  it("replaces the kept item and leaves the other slots", () => {
    const before = { helmet: [entry("a")], belt: [entry("b")] };
    expect(keepWorn(before, "helmet", entry("c"))).toEqual({
      helmet: [entry("c")],
      belt: [entry("b")],
    });
    expect(before.helmet).toEqual([entry("a")]);
  });

  it("keeps two rings and replaces the older one", () => {
    let worn = keepWorn({}, "ring", entry("a", 1));
    worn = keepWorn(worn, "ring", entry("b", 2));
    worn = keepWorn(worn, "ring", entry("c", 3));
    expect(worn.ring).toEqual([entry("c", 3), entry("b", 2)]);
  });

  it("a ring kept again with a changed text replaces its older copy, not the other ring", () => {
    const worn = { ring: [entry("a", 2), entry("b", 1)] };
    const again = { ...entry("a ~b/o 1 exalted", 3), name: entry("a").name };
    expect(keepWorn(worn, "ring", again).ring).toEqual([again, entry("b", 1)]);
  });

  it("does not keep the same ring twice", () => {
    const worn = keepWorn({ ring: [entry("a", 1)] }, "ring", entry("a", 2));
    expect(worn.ring).toEqual([entry("a", 2)]);
  });
});

describe("wornAfterSettingsSave", () => {
  it("removes what was deleted in the settings and keeps what was kept meanwhile", () => {
    const edited = removeWorn(
      { ring: [entry("a"), entry("b")], belt: [entry("c")] },
      "ring",
      "a",
    );
    const live = {
      ring: [entry("d"), entry("a")],
      belt: [entry("c")],
      boots: [entry("e")],
    };
    expect(wornAfterSettingsSave(live, edited)).toEqual({
      ring: [entry("d")],
      belt: [entry("c")],
      boots: [entry("e")],
    });
  });

  it("drops a slot that is empty", () => {
    const live = { belt: [entry("c")] };
    expect(wornAfterSettingsSave(live, removeWorn(live, "belt", "c"))).toEqual(
      {},
    );
  });
});

describe("validWornItems", () => {
  it.each([undefined, null, "oops", 7, []])("%j is no kept item", (value) => {
    expect(validWornItems(value)).toEqual({});
  });

  it("drops damaged entries, unknown slots and what a slot has no room for", () => {
    expect(
      validWornItems({
        tail: [entry("x")],
        belt: "oops",
        boots: [null, { text: "a" }],
        helmet: [entry("a"), entry("b")],
        ring: [7, entry("a"), entry("b"), entry("c")],
      }),
    ).toEqual({ helmet: [entry("a")], ring: [entry("a"), entry("b")] });
  });
});
