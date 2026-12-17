/**
 * TradeData: the trade site's item and stat lists behind "Reload fallback data".
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";

const items = (...types: string[]) => ({
  result: [{ id: "armour", entries: types.map((type) => ({ type })) }],
});
const stats = (...texts: string[]) => ({
  result: [
    {
      id: "explicit",
      entries: texts.map((text, i) => ({ id: `explicit.stat_${i}`, text })),
    },
  ],
});

const reply = (body: unknown, status = 200) =>
  ({
    ok: status < 300,
    status,
    text: async () => JSON.stringify(body),
  }) as unknown as Response;

/** Answers the two list requests; a missing answer fails that download. */
function answer(lists: { items?: unknown; stats?: unknown }) {
  vi.mocked(Host.proxy).mockImplementation((url) => {
    const body = String(url).endsWith("/items") ? lists.items : lists.stats;
    return body
      ? Promise.resolve(reply(body))
      : Promise.reject(new Error("offline"));
  });
}

async function start() {
  vi.resetModules();
  const { useTradeData } = await import("@/web/background/TradeData");
  return useTradeData();
}

beforeEach(() => {
  // TradeData.ts reloads on an interval; keep it from running.
  vi.useFakeTimers({ toFake: ["setInterval"] });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.mocked(Host.proxy).mockReset();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("useTradeData().load", () => {
  it("counts and keeps the items and stats of the first download", async () => {
    answer({ items: items("Rusted Cuirass"), stats: stats("# to Strength") });
    const data = await start();

    expect(await data.load(true)).toEqual({ foundItems: 1, foundStats: 1 });
    expect(data.tradeItemData.value.has("Rusted Cuirass")).toBe(true);
    expect(data.tradeStatDataSet.value.has("explicit.stat_0")).toBe(true);
  });

  it("keeps new items when no stat is new", async () => {
    answer({ items: items("Rusted Cuirass"), stats: stats("# to Strength") });
    const data = await start();
    await data.load(true);

    answer({
      items: items("Rusted Cuirass", "New League Cuirass"),
      stats: stats("# to Strength"),
    });
    expect(await data.load(true)).toEqual({ foundItems: 1, foundStats: 0 });
    expect(data.tradeItemData.value.has("New League Cuirass")).toBe(true);
  });

  it("does not replace the lists with shorter ones", async () => {
    answer({
      items: items("Rusted Cuirass", "Fur Plate"),
      stats: stats("# to Strength"),
    });
    const data = await start();
    await data.load(true);

    answer({ items: items("Rusted Cuirass"), stats: stats("# to Strength") });
    // nothing was taken, so nothing is reported as found
    expect(await data.load(true)).toEqual({ foundItems: 0, foundStats: 0 });
    expect(data.tradeItemData.value.has("Fur Plate")).toBe(true);
  });

  it("returns nothing and sets the error when a download fails", async () => {
    answer({ items: items("Rusted Cuirass") });
    const data = await start();

    expect(await data.load(true)).toBeUndefined();
    expect(data.error.value).toBe("offline");
    expect(data.isLoading.value).toBe(false);
  });

  it("names the refused list and its HTTP status", async () => {
    vi.mocked(Host.proxy).mockImplementation(async (url) =>
      String(url).endsWith("/items")
        ? reply(items("Rusted Cuirass"))
        : reply({ error: { code: 3, message: "Rate limit" } }, 429),
    );
    const data = await start();

    expect(await data.load(true)).toBeUndefined();
    expect(data.error.value).toBe("data/stats: HTTP 429");
  });
});
