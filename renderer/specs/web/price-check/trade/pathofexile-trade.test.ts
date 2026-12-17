import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { init } from "@/assets/data";
import { ItemCategory, parseClipboard } from "@/parser";
import { createFilters } from "@/web/price-check/filters/create-item-filters";
import { createPresets } from "@/web/price-check/filters/create-presets";
import type {
  ItemFilters,
  StatFilter,
  StatFilterRoll,
} from "@/web/price-check/filters/interfaces";
import {
  __testExports,
  createTradeRequest,
  DisplayItemLine,
} from "@/web/price-check/trade/pathofexile-trade";
import {
  createTestCreateOptions,
  createTestItem,
  createTestStatFilter,
} from "@specs/helper";
import {
  HeartOfTheWell,
  HighDamageRareItem,
  RareItem,
} from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";

function getFetchResult(idPrefix: string) {
  const filePath = path.resolve(__dirname, "../../../docs/fetchResponses.json");
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return data.result.find((result: { id: string }) =>
    result.id.startsWith(idPrefix),
  );
}
function getTiers(lines: DisplayItemLine[] | undefined) {
  return lines?.map((line) => line.tier);
}

describe("pathofexile-trade tooltip parsing", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("preserves affix tiers for listing tooltip modifiers", () => {
    const displayItem = __testExports.parseFetchResult(
      getFetchResult("65c7c4e8"),
    );
    const tiers = getTiers(displayItem!.explicitMods);

    expect(tiers).toEqual(["P2", "S3"]);
  });

  it("reuses the same affix tier for hybrid modifier lines", () => {
    const displayItem = __testExports.parseFetchResult(
      getFetchResult("ece06af2"),
    );
    const tiers = getTiers(displayItem!.explicitMods);

    expect(tiers).toEqual(["P7", "P7", "P5", "S5", "S6"]);
  });

  it("can do many tiers to one mod", () => {
    const displayItem = __testExports.parseFetchResult(
      getFetchResult("2fa2f1ee"),
    );
    const tiers = getTiers(displayItem!.explicitMods);

    expect(tiers).toEqual(["P2 + P5", "P6", "P5", "S4", "S4", "S4"]);
  });

  it("can do many mods from one tier", () => {
    const displayItem = __testExports.parseFetchResult(
      getFetchResult("91c9f13"),
    );
    const tiers = getTiers(displayItem!.explicitMods);

    expect(tiers).toEqual(["P19", "S1", "S1", "S1"]);
  });
});

describe("unrevealed mods count", () => {
  const HEART_OF_THE_WELL = `Item Class: Jewels
Rarity: Unique
Heart of the Well
Diamond
--------
Limited to: 1
--------
Item Level: 73
--------
{ Prefix Modifier "Veiled" }
Desecrated Prefix
{ Prefix Modifier "Veiled" }
Desecrated Prefix
{ Suffix Modifier "Veiled" }
Desecrated Suffix
{ Suffix Modifier "Veiled" }
Desecrated Suffix
--------
Countless souls scream in agonising harmony,
forever sinking under the weight of the newly dead.
--------
Place into an allocated Jewel Socket on the Passive Skill Tree. Right click to remove from the Socket.`;

  function unrevealedFilter(
    body: ReturnType<typeof createTradeRequest>,
    kind: "" | "prefix_" | "suffix_" = "",
  ) {
    return body.query.stats[0].filters.find(
      (f) => f.id === `pseudo.pseudo_number_of_unrevealed_${kind}mods`,
    );
  }

  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("uses the count shown in the filter", () => {
    const item = parseClipboard(HEART_OF_THE_WELL)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());
    expect(filters.veiled?.value).toBe(4);
    expect(filters.veiled?.disabled).toBe(false);

    filters.veiled!.value = 2;
    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)?.value).toEqual({ min: 2 });
    expect(body.query.filters.misc_filters?.filters.veiled?.option).toBe(
      "true",
    );
  });

  it("drops the count when it is 0", () => {
    const item = parseClipboard(HEART_OF_THE_WELL)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());

    filters.veiled!.value = 0;
    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)).toBeUndefined();
    expect(body.query.filters.misc_filters?.filters.veiled?.option).toBe(
      "true",
    );
  });

  it("sends how many of them are prefixes and suffixes", () => {
    const item = parseClipboard(HEART_OF_THE_WELL)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());

    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)?.value).toEqual({ min: 4 });
    expect(unrevealedFilter(body, "prefix_")?.value).toEqual({ min: 2 });
    expect(unrevealedFilter(body, "suffix_")?.value).toEqual({ min: 2 });
  });

  it("counts two prefixes and three suffixes as five", () => {
    const item = parseClipboard(HeartOfTheWell.rawText)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());

    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)?.value).toEqual({ min: 5 });
    expect(unrevealedFilter(body, "prefix_")?.value).toEqual({ min: 2 });
    expect(unrevealedFilter(body, "suffix_")?.value).toEqual({ min: 3 });
  });

  it("leaves out a side that has none", () => {
    const item = parseClipboard(
      HEART_OF_THE_WELL.replaceAll(
        '{ Prefix Modifier "Veiled" }\nDesecrated Prefix\n',
        "",
      ),
    )._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());

    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)?.value).toEqual({ min: 2 });
    expect(unrevealedFilter(body, "prefix_")).toBeUndefined();
    expect(unrevealedFilter(body, "suffix_")?.value).toEqual({ min: 2 });
  });

  it("sends only the total once the count is edited", () => {
    const item = parseClipboard(HEART_OF_THE_WELL)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());

    filters.veiled!.value = 3;
    const body = createTradeRequest(filters, [], item);
    expect(unrevealedFilter(body)?.value).toEqual({ min: 3 });
    expect(unrevealedFilter(body, "prefix_")).toBeUndefined();
    expect(unrevealedFilter(body, "suffix_")).toBeUndefined();
  });
});

describe("createTradeRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function filters(
    trade: Partial<ItemFilters["trade"]> = {},
    searchExact: ItemFilters["searchExact"] = {},
  ): ItemFilters {
    return {
      searchExact,
      trade: {
        offline: false,
        onlineInLeague: false,
        listingType: "available",
        listed: null,
        currency: null,
        league: "Standard",
        collapseListings: "app",
        ...trade,
      },
    };
  }
  function stat(
    tradeId: string[],
    roll: Partial<StatFilterRoll>,
    disabled = false,
  ): StatFilter {
    const full = { value: 0, min: undefined, max: undefined, ...roll };
    return {
      ...createTestStatFilter(),
      tradeId,
      disabled,
      roll: {
        default: { min: 0, max: 0 },
        dp: false,
        isNegated: false,
        ...full,
      },
    };
  }

  describe("max price", () => {
    const price = (trade: Partial<ItemFilters["trade"]>) =>
      createTradeRequest(filters(trade), [], createTestItem()).query.filters
        ?.trade_filters?.filters.price;

    it("sends the limit with the currency", () => {
      expect(price({ maxPrice: 20, currency: "divine" })).toEqual({
        max: 20,
        option: "divine",
      });
    });
    it("sends the limit alone without a currency", () => {
      expect(price({ maxPrice: 1.5 })).toEqual({ max: 1.5 });
    });
    it.each([[0], [-3], [null], [undefined], [NaN], [Infinity]])(
      "sends no limit for %s",
      (maxPrice) => {
        expect(price({ maxPrice })).toBeUndefined();
        expect(price({ maxPrice, currency: "chaos" })).toEqual({
          option: "chaos",
        });
      },
    );
  });

  it("sends an inverted roll negated, with min and max swapped", () => {
    const roll = { min: 10, max: 20, tradeInvert: true };
    const body = createTradeRequest(
      filters(),
      [stat(["explicit.stat_1"], roll)],
      createTestItem(),
    );

    expect(body.query.stats[0].filters).toEqual([
      { id: "explicit.stat_1", value: { min: -20, max: -10 }, disabled: false },
    ]);
  });

  it("puts a stat with several trade ids in a count group and keeps a disabled stat", () => {
    const body = createTradeRequest(
      filters(),
      [
        stat(["explicit.stat_1", "implicit.stat_1"], { min: 5 }),
        stat(["explicit.stat_2"], { min: 1 }, true),
      ],
      createTestItem(),
    );

    expect(body.query.stats).toEqual([
      {
        type: "and",
        filters: [{ id: "explicit.stat_2", value: { min: 1 }, disabled: true }],
      },
      {
        type: "count",
        value: { min: 1 },
        disabled: false,
        filters: [
          { id: "explicit.stat_1", value: { min: 5 }, disabled: false },
          { id: "implicit.stat_1", value: { min: 5 }, disabled: false },
        ],
      },
    ]);
  });

  it("searches online-in-league listings as securable", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const input = filters({ listingType: "onlineleague" });

    const body = createTradeRequest(input, [], createTestItem());

    expect(body.query.status.option).toBe("securable");
    // flag: the caller's filters are changed too
    expect(input.trade.listingType).toBe("securable");
  });

  it("sends the price currency and refuses a category without a trade id", () => {
    const body = createTradeRequest(
      filters({ currency: "exalted" }),
      [],
      createTestItem(),
    );
    expect(body.query.filters.trade_filters?.filters.price).toEqual({
      option: "exalted",
    });

    const unknown = filters({}, { category: ItemCategory.Unknown });
    expect(() => createTradeRequest(unknown, [], createTestItem())).toThrow(
      "Invalid category: Unknown",
    );
  });
});

describe("crossbows", () => {
  it("asks for crossbows that are not cannons, in every preset", async () => {
    setupTests();
    await init("en");
    const item = parseClipboard(HighDamageRareItem.rawText)._unsafeUnwrap();
    const { presets } = createPresets(item, createTestCreateOptions());

    for (const { filters, stats } of presets) {
      const groups = createTradeRequest(filters, stats, item).query.stats;
      expect(groups.filter((group) => group.type === "not")).toEqual([
        {
          type: "not",
          disabled: false,
          filters: [
            expect.objectContaining({
              id: expect.stringMatching(/^implicit\.stat_\d+$/),
              disabled: false,
            }),
          ],
        },
      ]);
    }
  });
});

describe("corruption options", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function misc(statusLines: string[], edit?: (f: ItemFilters) => void) {
    const text = statusLines.map((line) => `--------\n${line}\n`).join("");
    const item = parseClipboard(`${RareItem.rawText}${text}`)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());
    edit?.(filters);
    return createTradeRequest(filters, [], item).query.filters.misc_filters
      ?.filters;
  }

  it("not corrupted: asks for uncorrupted items", () => {
    const f = misc([]);
    expect(f?.corrupted?.option).toBe("false");
    expect(f?.twice_corrupted).toBeUndefined();
  });

  it("corrupted once: leaves out twice corrupted items", () => {
    const f = misc(["Corrupted"]);
    expect(f?.twice_corrupted?.option).toBe("false");
    expect(f?.corrupted).toBeUndefined();
  });

  it("twice corrupted: sends no corruption option", () => {
    const f = misc(["Twice Corrupted"]);
    expect(f?.corrupted).toBeUndefined();
    expect(f?.twice_corrupted).toBeUndefined();
  });

  it("twice corrupted toggled to Not Corrupted: asks for uncorrupted items", () => {
    const f = misc(["Twice Corrupted"], (filters) => {
      filters.corrupted!.value = false;
    });
    expect(f?.corrupted?.option).toBe("false");
    expect(f?.twice_corrupted).toBeUndefined();
  });

  it("corrupted and sanctified: no corruption option", () => {
    const f = misc(["Corrupted", "Sanctified"]);
    expect(f?.corrupted).toBeUndefined();
    expect(f?.twice_corrupted).toBeUndefined();
    expect(f?.sanctified).toBeUndefined();
  });
});
