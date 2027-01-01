import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import {
  conqueredSockets,
  orderSockets,
  timelessJewelOf,
  validTimeless,
  type TimelessData,
} from "@/web/price-check/timeless-jewel/timeless";
import { TinyMt } from "@/web/price-check/timeless-jewel/tiny-mt";
import { createTestCreateOptions } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { HEROIC_TRAGEDY, UNDYING_HATE } from "../../../../e2e/items";

const data = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "../../../../public/data/timeless.json"),
    "utf8",
  ),
) as TimelessData;

const parse = (text: string) => parseClipboard(text)._unsafeUnwrap();
const socketsOf = (text: string, wanted?: string) =>
  conqueredSockets(data, timelessJewelOf(parse(text))!, wanted)!;
const changes = (text: string, id: number) =>
  Object.fromEntries(
    socketsOf(text)
      .find((socket) => socket.id === id)!
      .notables.map(({ from, to }) => [from, to]),
  );

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("TinyMt", () => {
  it("gives the first word of the published example", () => {
    expect(new TinyMt([6790, 6, 1, 20, 0]).word()).toBe(0xa308c62a);
  });
});

describe("conqueredSockets", () => {
  it("gives the published example of Heroic Tragedy 6790", () => {
    expect(changes(HEROIC_TRAGEDY, 21984)).toEqual({
      "Crypt Keeper": "Survival Plan",
      "Touch of the Grave": "Sensible Precautions",
      "Bone Spike": "Steel Bastion",
      "Bone Armour": "Spider's Lesson",
      "Turn the Clock Back": "Born of Middengard",
      "Forthcoming": "Firedancer",
    });
  });

  // ExileDB's calculator, another implementation, on 2026-12-31 for 5000
  it.each([
    [
      "Conservative Casting",
      {
        "Conservative Casting": "Cruel Strength",
        "Moment of Truth": "Ambivalent Command",
        "Chakra of Breathing": "Gluttonous Presence",
        "Dizzying Sweep": "Quickened Corpses",
        "Finesse": "Abyssal Conduit",
        "Concussive Attack": "Unfiltered Brutality",
        "Shattering": "Disciple of Darkness",
        "Spell Haste": "Unfiltered Brutality",
      },
    ],
    [
      "Price of Freedom",
      {
        "Price of Freedom": "Fast Rot",
        "Burning Strikes": "Disciple of Darkness",
        "Barbaric Strength": "Mystic Brew",
        "Tukohama's Fury": "Dreadful Fortitude",
        "Vulgar Methods": "Worthy Tithes",
        "Stand Ground": "Creature of Death",
        "Blood Rush": "Unreal Potential",
        "Impact Force": "Expedited Horrors",
        "Tides of Change": "Quickened Corpses",
      },
    ],
    [
      "Ichlotl's Inferno",
      {
        "Ichlotl's Inferno": "Hollow Bones",
        "Heavy Contact": "Abyssal Conduit",
        "Blazing Arms": "Mystic Brew",
        "Sudden Infuriation": "Disciple of Darkness",
        "Prolonged Fury": "Hollow Bones",
        "The Molten One's Gift": "Arcane Ascension",
        "Voracious": "Boneshedder",
        "Heavy Drinker": "Derogatory Gaze",
        "Blade Catcher": "Domineering Commands",
        "Hale Heart": "Boneshedder",
      },
    ],
  ])(
    "agrees with another calculator on Undying Hate 5000 by %s",
    (name, expected) => {
      const socket = socketsOf(UNDYING_HATE).find((s) => s.name === name)!;
      // it leaves out the notables only the Oracle has, and those that other
      // passives unlock
      const notables = socket.notables.filter(
        ({ oracle, from }) =>
          !oracle &&
          from !== "Teachings of the Brotherhood" &&
          from !== "Commandments of Silence",
      );
      expect(
        Object.fromEntries(notables.map(({ from, to }) => [from, to])),
      ).toEqual(expected);
    },
  );

  it("names the keystones in the ring and the one the jewel's name gives", () => {
    expect(
      socketsOf(UNDYING_HATE).find((s) => s.name === "Harness the Elements")!
        .keystones,
    ).toEqual(["Arcane Archery"]);
    expect(timelessJewelOf(parse(UNDYING_HATE))!.conqueror.keystone).toBe(
      "Sacrifice of Loyalty",
    );
  });

  it("gives every socket a name of its own", () => {
    const names = socketsOf(HEROIC_TRAGEDY).map((socket) => socket.name);
    expect(names).toHaveLength(60);
    expect(new Set(names).size).toBe(60);
  });

  it("gives nothing for a number the jewel cannot have", () => {
    const jewel = timelessJewelOf(parse(HEROIC_TRAGEDY))!;
    expect(conqueredSockets(data, { ...jewel, seed: 99 })).toBeUndefined();
    expect(conqueredSockets(data, { ...jewel, seed: 8001 })).toBeUndefined();
  });

  it("reads the number and the name of the advanced text", () => {
    const advanced = HEROIC_TRAGEDY.replace(
      "Remembrancing 6790 songworthy deeds by the line of Vorana",
      "{ Unique Modifier }\nRemembrancing 6790(100-8000) songworthy deeds by the line of Medved(Vorana-Olroth)",
    );
    const jewel = timelessJewelOf(parse(advanced))!;
    expect(jewel.seed).toBe(6790);
    expect(jewel.conqueror.name).toBe("Medved");
  });

  it("is not for another item", () => {
    const ring = HEROIC_TRAGEDY.replace(/Remembrancing[\s\S]*$/, "");
    expect(timelessJewelOf(parse(ring))).toBeUndefined();
  });
});

describe("orderSockets", () => {
  it("puts pinned sockets first, then the ones with most of what is wanted", () => {
    const sockets = socketsOf(HEROIC_TRAGEDY, "firedancer, Cold Resistance");
    const last = sockets.filter((socket) => !socket.hits).at(-1)!;

    const ordered = orderSockets(sockets, [last.id], true);

    expect(ordered[0].id).toBe(last.id);
    expect(ordered[1].hits).toBe(2);
    expect(ordered.slice(1).every((socket) => socket.hits > 0)).toBe(true);
    expect(ordered.length).toBeLessThan(sockets.length);
    // "Firedancer" by its name, "Born of Middengard" by its stat
    const wanted = ordered[1].notables.filter((n) => n.wanted);
    expect(wanted.map((n) => n.to)).toContain("Firedancer");
  });
});

describe("the wanted words", () => {
  it("do not count the notable that is lost", () => {
    // "Cold Nature" becomes "Unfiltered Brutality", which has nothing of cold
    expect(socketsOf(UNDYING_HATE, "cold").every((s) => s.hits === 0)).toBe(
      true,
    );
    const [socket] = orderSockets(
      socketsOf(UNDYING_HATE, "heavy drinker"),
      [],
      true,
    );
    expect(socket).toMatchObject({
      name: "Ichlotl's Inferno",
      hits: 0,
      located: true,
    });
    expect(socket.notables.some((n) => n.wanted)).toBe(false);
  });
});

describe("validTimeless", () => {
  it("keeps what is usable of a hand-edited config", () => {
    expect(validTimeless(null, null)).toEqual({
      timelessSockets: [],
      timelessWanted: "",
    });
    expect(validTimeless([1, "x", 2], "a")).toEqual({
      timelessSockets: [1, 2],
      timelessWanted: "a",
    });
  });
});

describe("the search of a Timeless Jewel", () => {
  function queryOf(text: string) {
    const item = parse(text);
    const { active, presets } = createPresets(item, createTestCreateOptions());
    const preset = presets.find(({ id }) => id === active)!;
    return createTradeRequest(preset.filters, preset.stats, item).query;
  }

  it("asks for the number under any name of the same jewel", () => {
    const value = { min: 5000, max: 5000 };
    expect(queryOf(UNDYING_HATE).stats).toContainEqual(
      expect.objectContaining({
        type: "count",
        value: { min: 1 },
        filters: [25, 24, 26, 27, 28].map((option) =>
          expect.objectContaining({
            id: `explicit.stat_3418580811|${option}`,
            value,
          }),
        ),
      }),
    );
    expect(
      queryOf(HEROIC_TRAGEDY).stats.find(({ type }) => type === "count")!
        .filters,
    ).toHaveLength(3);
  });
});
