import fc from "fast-check";
import {
  __testExports,
  displayRounding,
  NinjaSchema,
} from "@/web/background/Prices";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

describe("useTradeApi", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
    vi.clearAllMocks();
  });

  it("parseXchg", () => {
    const blob =
      '{"core":{"rates":{"exalted":2312,"chaos":76.2},"primary":"divine","secondary":"chaos"},"itemOverviews":[{"type":"Currency","lines":[{"name":"Orb of Alchemy","detailsId":"orb-of-alchemy","id":"alch","primaryValue":0.00003575,"volumePrimaryValue":0.4008,"maxVolumeCurrency":"exalted",';
    const expected = {
      rates: {
        exalted: 2312,
        chaos: 76.2,
      },
      primary: "divine",
      secondary: "chaos",
    };
    const result = __testExports.parseXchg(blob);

    expect(result).toEqual(expected);
  });

  describe("hasPriceLine", () => {
    // the 543 byte file the service sends on a league's first day
    const EMPTY_OVERVIEW =
      '{"core":{"rates":{"chaos":null,"exalted":null},"primary":"divine","secondary":"exalted"},"itemOverviews":[{"type":"Currency","lines":[]},{"type":"Ritual","lines":[]},{"type":"Fragments","lines":[]},{"type":"Abyss","lines":[]},{"type":"UncutGems","lines":[]},{"type":"LineageSupportGems","lines":[]},{"type":"Essences","lines":[]},{"type":"Ultimatum","lines":[]},{"type":"Idols","lines":[]},{"type":"Runes","lines":[]},{"type":"Expedition","lines":[]},{"type":"Delirium","lines":[]},{"type":"Breach","lines":[]},{"type":"Verisium","lines":[]}]}';
    const schema: NinjaSchema = {
      schemaVersion: 1,
      map: [{ ns: "ITEM", cx: true, url: "currency", type: "Currency" }],
    };

    it("is false for a file without prices", () => {
      const db = __testExports.splitJsonBlob(EMPTY_OVERVIEW, schema);
      expect(db).toHaveLength(1);
      expect(__testExports.hasPriceLine(db)).toBe(false);
      expect(__testExports.hasPriceLine([])).toBe(false);
    });

    it("is true for a file with one price line", () => {
      const blob =
        '{"itemOverviews":[{"type":"Currency","lines":[{"name":"Orb of Alchemy","primaryValue":0.1}]}]}';
      const db = __testExports.splitJsonBlob(blob, schema);
      expect(__testExports.hasPriceLine(db)).toBe(true);
    });
  });

  it("splitJsonBlob", () => {
    const blobSchema: NinjaSchema = {
      schemaVersion: 1,
      map: [
        {
          ns: "ITEM",
          cx: true,
          url: "my-url",
          type: "Currency",
        },
      ],
    };
    const blob =
      'chaos"},"itemOverviews":[{"type":"Currency","lines":[{"name":"Orb of Alchemy","detailsId":"orb-of-alchemy","id":"alch","primaryValue":0.00003575,"volumePrimaryValue":0.4008,"maxVolumeCurrency":"exalted","maxVolumeRate":12.05,"sparkline":{"totalChange":-40.89,"data":[-9.56,-69.14,-70.07,-20.05,-14.13,18.75,-40.89]}},{"name":"Exalted Orb","detailsId":"exalted-orb","id":"exalted","primaryValue":0.0004308,"volumePrimaryValue":449.7,"maxVolumeCurrency":"divine","maxVolumeRate":2321,"sparkline":{"totalChange":-20.32,"data":[-5.22,-15.82,-13.6,-15.2,-15.99,-21.78,-20.32]}}]}]';

    const result = __testExports.splitJsonBlob(blob, blobSchema);
    expect(result).toHaveLength(1);
  });
});

describe("displayRounding", () => {
  const thin = (text: string) => text.replaceAll(" ", "\u200A");

  it("rounds for display", () => {
    expect(displayRounding(4.7)).toBe(thin("4 . 7"));
    expect(displayRounding(12.6)).toBe("13");
    expect(displayRounding(0.25, true)).toBe(thin("1 / 4"));
    expect(displayRounding(0.97, true)).toBe("1");
    expect(displayRounding(12324, false, true)).toBe(thin("12 . 3k"));
    expect(displayRounding(1_500_000, false, true)).toBe(thin("1 . 5m"));
    expect(displayRounding(-12324, false, true)).toBe(thin("-12 . 3k"));
  });

  const SUFFIX: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };
  const parse = (text: string) => {
    const plain = text.replaceAll("\u200A", "");
    const unit = SUFFIX[plain.slice(-1)];
    return unit ? Number(plain.slice(0, -1)) * unit : Number(plain);
  };

  it("stays within 5% from 10 up, and within 0.05 below 10", () => {
    fc.assert(
      fc.property(fc.double({ min: 10, max: 1e15, noNaN: true }), (v) => {
        expect(
          Math.abs(parse(displayRounding(v, false, true)) - v),
        ).toBeLessThanOrEqual(v * 0.05);
      }),
    );
    fc.assert(
      fc.property(fc.double({ min: 0, max: 9.99, noNaN: true }), (v) => {
        expect(Math.abs(parse(displayRounding(v)) - v)).toBeLessThanOrEqual(
          0.05 + 1e-9,
        );
      }),
    );
  });
});
