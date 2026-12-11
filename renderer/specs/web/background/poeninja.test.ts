/**
 * usePoeninja: when prices are downloaded, and the exchange rate they give.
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
  vi.stubGlobal("document", { documentElement: { style: {} } });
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
