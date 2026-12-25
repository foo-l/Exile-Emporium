/**
 * usePoeninja: when prices are downloaded, the exchange rate, price lookups
 * and the price math.
 */
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { Host } from "@/web/background/IPC";
import type { CurrencyValue } from "@/web/background/Prices";
import type { PriceCheckWidget } from "@/web/overlay/widgets";

// Leagues.ts calls poeWebApi(), which the shared Config mock does not export.
vi.unmock("@/web/Config");

const MIN = 60_000;
const NINJA = "api.exiledexchange2.dev/proxy/";
const RATES = { exalted: 300, chaos: 40 };
const SCHEMA = {
  schemaVersion: 1,
  map: [
    { ns: "ITEM", cx: true, url: "currency", type: "Currency" },
    { ns: "UNIQUE", cx: false, url: "unique-accessories", type: "Accessory" },
  ],
};
// Prices in divines. Lookups search this text, so the key order matters.
const line = (name: string, primaryValue: number, variant?: string) => ({
  name,
  ...(variant && { variant }),
  primaryValue,
  detailsId: name.toLowerCase().replaceAll(" ", "-"),
  sparkline: { totalChange: 0, data: [0] },
});
const overview = (rates: Record<string, number>) =>
  JSON.stringify({
    core: { rates, primary: "divine", secondary: "chaos" },
    itemOverviews: [
      {
        type: "Currency",
        lines: [
          line("Perfect Exalted Orb", 0.5),
          line("Exalted Orb", 0.004),
          line("Orb of Alchemy", 0.25),
        ],
      },
      {
        type: "Accessory",
        lines: [
          line("Ventor's Gamble", 2, "Gold Ring"),
          line("Ventor's Gamble", 1, "Ruby Ring"),
        ],
      },
    ],
  });
const leagues = (...ids: string[]) => ({
  result: ids.map((id) => ({ id, realm: "poe2", text: id })),
});

const reply = (body: unknown, status = 200) =>
  ({
    ok: status < 300,
    status,
    headers: new Headers(),
    json: async () => body,
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
  }) as unknown as Response;

let answerOverview: () => Promise<Response>;
const ok = (rates: Record<string, number>) => async () =>
  reply(overview(rates));

/** A fresh Prices.ts, Leagues.ts and Config.ts; the overview is answered by `answerOverview`. */
async function start(saved: object = {}, coreCurrency = "exalted") {
  vi.resetModules();
  vi.mocked(Host.proxy).mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith("/leagues"))
      return reply(leagues("Standard", "Hardcore", "HC Dawn of the Hunt"));
    if (url === `${NINJA}data/item-drop.json`) return reply([]);
    if (url === `${NINJA}data/namespaceMap.json`) return reply(SCHEMA);
    if (url.endsWith("/overviewData.json")) return answerOverview();
    return new Promise(() => {}); // the trade site lists: not needed here
  });
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  const config = await import("@/web/Config");
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
  config.updateConfig({
    ...config.defaultConfig(),
    leagueId: "Standard",
    ...saved,
  });
  config.AppConfig<PriceCheckWidget>("price-check")!.coreCurrency =
    coreCurrency as PriceCheckWidget["coreCurrency"];
  await (await import("@/assets/data")).init("en");
  const { usePoeninja } = await import("@/web/background/Prices");
  const { useLeagues } = await import("@/web/background/Leagues");
  return { prices: usePoeninja(), leagues: useLeagues() };
}

/** Starts and loads the league list, which loads the prices. */
async function loaded(saved: object = {}, coreCurrency = "exalted") {
  const started = await start(saved, coreCurrency);
  await started.leagues.load();
  await settle();
  return started;
}

// Promise callbacks run before the next real timer.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const ninjaCalls = () =>
  vi
    .mocked(Host.proxy)
    .mock.calls.map(([url, init]) => [String(url), init] as const)
    .filter(([url]) => url.startsWith(NINJA));
const overviewCalls = () =>
  ninjaCalls().filter(([url]) => url.endsWith("/overviewData.json"));
const value = (min: number, max: number, currency: string) => ({
  min,
  max,
  currency,
});

beforeAll(async () => {
  setupTests();
  // The first import of Config.ts loads every widget and takes about 10 s.
  await start();
}, 60_000);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  vi.spyOn(console, "warn").mockImplementation(() => {}); // failed downloads
  answerOverview = ok(RATES);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.mocked(Host.proxy).mockReset();
  vi.unstubAllGlobals();
});

describe("downloads", () => {
  it("loads item-drop, the namespace map and the league's overview", async () => {
    await loaded();
    expect(ninjaCalls().map(([url]) => url)).toEqual([
      `${NINJA}data/item-drop.json`,
      `${NINJA}data/namespaceMap.json`,
      `${NINJA}standard/overviewData.json`,
    ]);
  });

  it.each([
    ["exalted", 300],
    ["chaos", 40],
  ])("core currency %s gets the rate %d", async (core, rate) => {
    const { prices } = await loaded({}, core);
    expect(prices.xchgRate.value).toBe(rate);
    expect(prices.xchgRateCurrency.value?.id).toBe(core);
  });

  it.each(["exalted", "chaos"])(
    "core currency %s works when divine and chaos are the overview's own currencies",
    async (core) => {
      answerOverview = ok({ exalted: 2132, chaos: 4.56 });
      const { prices } = await loaded({}, core);
      expect(prices.xchgRate.value).toBe(2132);
      expect(prices.xchgRateCurrency.value?.id).toBe("exalted");
      expect(prices.autoCurrency(0.5)).toEqual(value(1066, 1066, "exalted"));
    },
  );

  it("a saved chaos core currency downloads the prices once", async () => {
    const { prices } = await loaded({}, "chaos");
    expect(ninjaCalls()).toHaveLength(3);
    expect(prices.xchgRateCurrency.value?.id).toBe("chaos");
  });

  it("a core currency change after the load downloads again", async () => {
    const { prices } = await loaded();
    const config = await import("@/web/Config");
    config.AppConfig<PriceCheckWidget>("price-check")!.coreCurrency = "chaos";
    await settle();
    expect(overviewCalls()).toHaveLength(2);
    expect(prices.xchgRate.value).toBe(40);
  });

  it("a core currency change during a refresh that fails leaves no rate of the old currency", async () => {
    const { prices } = await loaded();
    expect(prices.xchgRate.value).toBe(300);
    let fail!: (error: Error) => void;
    answerOverview = () =>
      new Promise((_resolve, reject) => {
        fail = reject;
      });
    await vi.advanceTimersByTimeAsync(31 * MIN);
    prices.queuePricesFetch();
    await settle();
    expect(overviewCalls()).toHaveLength(2);

    const config = await import("@/web/Config");
    config.AppConfig<PriceCheckWidget>("price-check")!.coreCurrency = "chaos";
    await settle();
    expect(overviewCalls()).toHaveLength(2); // the running refresh is not restarted
    fail(new Error("offline"));
    await settle();

    expect(prices.xchgRate.value).toBeUndefined();
  });

  it.each([
    ["rejected", () => Promise.reject(new Error("offline"))],
    ["404 page", async () => reply("<html>Not Found</html>", 404)],
  ])(
    "a %s overview leaves no rate, and the next retry tick loads",
    async (_, failure) => {
      answerOverview = failure;
      const { prices, leagues } = await start();
      prices.queuePricesFetch(); // interest, before the league is known
      await leagues.load();
      await settle();
      expect(overviewCalls()).toHaveLength(1);
      expect(prices.initialLoading()).toBe(false);
      expect(prices.xchgRate.value).toBeUndefined();

      answerOverview = ok(RATES);
      await vi.advanceTimersByTimeAsync(4 * MIN);
      await settle();
      expect(overviewCalls()).toHaveLength(2);
      expect(prices.xchgRate.value).toBe(300);
    },
  );

  it.each([
    ["the private league Foo (PL123)", { leagueId: "Foo (PL123)" }],
    ["the pc-garena realm", { realm: "pc-garena" }],
  ])("%s downloads nothing", async (_, saved) => {
    const { prices } = await loaded(saved);
    prices.queuePricesFetch();
    await settle();
    expect(ninjaCalls()).toEqual([]);
  });

  it("reloads after 31 minutes, only for a price check in the last 20", async () => {
    const { prices } = await loaded();
    // asked at 10 minutes: too soon after the load at 0
    await vi.advanceTimersByTimeAsync(10 * MIN);
    prices.queuePricesFetch();
    await settle();
    // retry ticks at 32, 36 and 40: prices are old, but asked 22+ minutes ago
    await vi.advanceTimersByTimeAsync(30 * MIN);
    expect(overviewCalls()).toHaveLength(1);
    prices.queuePricesFetch();
    await settle();
    expect(overviewCalls()).toHaveLength(2);

    // asked at 55: too soon; the tick at 68 is too soon, the tick at 72 loads
    await vi.advanceTimersByTimeAsync(15 * MIN);
    prices.queuePricesFetch();
    await vi.advanceTimersByTimeAsync(16 * MIN);
    await settle();
    expect(overviewCalls()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1 * MIN);
    await settle();
    expect(overviewCalls()).toHaveLength(3);
  });

  it("a league switch aborts the running download", async () => {
    answerOverview = () => new Promise(() => {});
    const { leagues } = await loaded();
    leagues.selectedId.value = "Hardcore";
    await settle();
    const calls = overviewCalls();
    expect(calls.map(([url]) => url)).toEqual([
      `${NINJA}standard/overviewData.json`,
      `${NINJA}hardcore/overviewData.json`,
    ]);
    expect(calls.map(([, init]) => init?.signal?.aborted)).toEqual([
      true,
      false,
    ]);
  });
});

describe("core currency names", () => {
  it("are the game's names in the language of the item data, also after a language change without a new price load", async () => {
    const { prices } = await loaded();
    const { coreCurrencyName } = await import("@/web/background/Prices");
    const [exalted, chaos] = prices.availableCoreCurrencies.value;
    expect(coreCurrencyName(exalted)).toBe("Exalted Orb");

    await (await import("@/assets/data")).loadForLang("de");

    expect(coreCurrencyName(exalted)).toBe("Erhabene Sphäre");
    expect(coreCurrencyName(chaos)).toBe("Chaossphäre");
    expect(overviewCalls()).toHaveLength(1);
  });
});

describe("findPriceByQuery", () => {
  it("finds a name and variant exactly, in its namespace", async () => {
    const { prices } = await loaded();
    const find = prices.findPriceByQuery;
    expect(find({ ns: "ITEM", name: "Exalted Orb" })?.primaryValue).toBe(0.004);
    expect(find({ ns: "GEM", name: "Exalted Orb" })).toBeNull();
    const ring = { ns: "UNIQUE", name: "Ventor's Gamble" };
    expect(find({ ...ring, variant: "Ruby Ring" })?.primaryValue).toBe(1);
    expect(find({ ...ring, variant: "Gold Ring" })?.primaryValue).toBe(2);
    expect(find(ring)).toBeNull();
  });

  it("links to the league's page on poe.ninja", async () => {
    const { prices } = await loaded({ leagueId: "HC Dawn of the Hunt" });
    expect(overviewCalls()[0][0]).toBe(
      `${NINJA}HC Dawn of the Hunt/overviewData.json`,
    );
    expect(
      prices.findPriceByQuery({ ns: "ITEM", name: "Exalted Orb" }),
    ).toMatchObject({
      cx: true,
      url: "https://poe.ninja/poe2/economy/dawnofthehunthc/currency/exalted-orb",
    });
  });
});

describe("currency math at 300 exalted to the divine", () => {
  it("autoCurrency shows divines from 0.94 divine up", async () => {
    const { prices } = await loaded();
    const auto = prices.autoCurrency;
    expect(auto(0.5)).toEqual(value(150, 150, "exalted"));
    expect(auto(0.97)).toEqual(value(1, 1, "div"));
    expect(auto(2)).toEqual(value(2, 2, "div"));
    expect(auto(2, true)).toEqual(value(600, 600, "exalted"));
    expect(auto([0.5, 2])).toEqual(value(150, 600, "exalted"));
    expect(auto([1.5, 2])).toEqual(value(1.5, 2, "div"));
  });

  it("adds, subtracts and compares in divines", async () => {
    const { prices } = await loaded();
    const ex = (n: number) => value(n, n, "exalted") as CurrencyValue;
    const div = (min: number, max = min) =>
      value(min, max, "div") as CurrencyValue;
    expect(prices.addPrice(ex(150), div(1))).toEqual(div(1.5));
    expect(prices.subtractPrice(div(1, 2), div(0.25, 0.5))).toEqual(
      value(150, 525, "exalted"),
    );
    expect(prices.comparePrice(div(2, 3), ">", div(1, 2))).toBe(false);
    expect(prices.comparePrice(div(2, 3), ">", div(1, 1.5))).toBe(true);
    expect(() =>
      prices.comparePrice(value(40, 40, "chaos") as CurrencyValue, ">", div(1)),
    ).toThrow("Cannot convert chaos to div");
  });

  it("cachedCurrencyByQuery multiplies by count and is cleared by a reload", async () => {
    const { prices } = await loaded();
    const alch = { ns: "ITEM", name: "Orb of Alchemy" };
    const first = prices.cachedCurrencyByQuery(alch, 2);
    expect(first).toEqual(value(150, 150, "exalted"));
    expect(prices.cachedCurrencyByQuery(alch, 2)).toBe(first);

    answerOverview = ok({ exalted: 200, chaos: 40 });
    await vi.advanceTimersByTimeAsync(32 * MIN);
    prices.queuePricesFetch();
    await settle();
    expect(prices.cachedCurrencyByQuery(alch, 2)).toEqual(
      value(100, 100, "exalted"),
    );
  });
});

describe("rates and league switches", () => {
  it("labels a value with the currency of the rate used", async () => {
    answerOverview = ok({ exalted: 300 });
    const { prices } = await loaded({}, "chaos");
    expect(prices.xchgRateCurrency.value?.id).toBe("exalted");
    const price = prices.autoCurrency(0.1);
    expect(price).toEqual(value(30, 30, "exalted"));
    expect(() => prices.addPrice(price, price)).not.toThrow();
  });

  it("keeps a value in divines when no rate is usable", async () => {
    answerOverview = ok({ exalted: 8, chaos: 2 });
    const { prices } = await loaded();
    expect(prices.autoCurrency(0.5)).toEqual(value(0.5, 0.5, "div"));
  });

  it("has no cached price after a failed league switch", async () => {
    const { prices, leagues } = await loaded();
    const alch = { ns: "ITEM", name: "Orb of Alchemy" };
    expect(prices.cachedCurrencyByQuery(alch, 1)).toBeDefined();
    answerOverview = () => Promise.reject(new Error("offline"));
    leagues.selectedId.value = "Hardcore";
    await settle();
    expect(prices.findPriceByQuery(alch)).toBeNull();
    expect(prices.cachedCurrencyByQuery(alch, 1)).toBeUndefined();
  });
});

describe("noPriceData", () => {
  // what the service sends on a league's first day: no price lines at all
  const EMPTY = JSON.stringify({
    core: { rates: { chaos: null, exalted: null }, primary: "divine" },
    itemOverviews: [{ type: "Currency", lines: [] }],
  });

  it.each([
    ["a 404 page", true, async () => reply("<html>Not Found</html>", 404)],
    ["a file without price lines", true, async () => reply(EMPTY)],
    ["a file with price lines", false, ok(RATES)],
  ])("after %s it is %s", async (_, expected, answer) => {
    answerOverview = answer;
    const { prices } = await loaded();
    expect(prices.noPriceData.value).toBe(expected);
  });

  it("stays false when a refresh fails while older prices are held", async () => {
    const { prices } = await loaded();
    answerOverview = () => Promise.reject(new Error("offline"));
    await vi.advanceTimersByTimeAsync(32 * MIN);
    prices.queuePricesFetch();
    await settle();
    expect(prices.noPriceData.value).toBe(false);
  });

  it("goes back to false while a league switch loads", async () => {
    answerOverview = async () => reply("<html>Not Found</html>", 404);
    const { prices, leagues } = await loaded();
    expect(prices.noPriceData.value).toBe(true);
    let release = () => {};
    answerOverview = () =>
      new Promise(
        (resolve) => (release = () => resolve(reply(overview(RATES)))),
      );
    leagues.selectedId.value = "Hardcore";
    await settle();
    expect(prices.noPriceData.value).toBe(false);
    release();
    await settle();
    expect(prices.noPriceData.value).toBe(false);
  });

  it("stays false when a pending load ends after a switch to a league without prices", async () => {
    let release = () => {};
    answerOverview = () =>
      new Promise(
        (resolve) =>
          (release = () => resolve(reply("<html>Not Found</html>", 404))),
      );
    const { prices, leagues } = await loaded();
    // a private league: no prices are loaded for it
    leagues.selectedId.value = "Mine (PL123)";
    await settle();
    release();
    await settle();
    expect(prices.noPriceData.value).toBe(false);
  });
});
