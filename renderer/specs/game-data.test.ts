import {
  init,
  loadForLang,
  tradeDataLoaded,
  ITEM_BY_TRANSLATED,
} from "@/assets/data";
import fnv1a from "@sindresorhus/fnv1a";
import { Host } from "@/web/background/IPC";
import { setupTests } from "@specs/vitest.setup";
import { describe, expect, it, vi } from "vitest";

// items.ndjson, stats.ndjson, their two index files each, patrons.json
const START_UP_FILES = 7;

function tradeListRequests() {
  return vi
    .mocked(Host.proxy)
    .mock.calls.filter(([url]) => String(url).includes("api/trade2/data/"))
    .length;
}

describe("game data start-up", () => {
  it("requests its files together, without the unused item-drop.json", async () => {
    setupTests();
    const serve = vi.mocked(global.fetch).getMockImplementation()!;
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    const fetch = vi.fn(async (url: string, request?: RequestInit) => {
      await released;
      return await serve(url, request);
    });
    global.fetch = fetch as unknown as typeof global.fetch;

    const started = init("en");
    await vi.waitFor(() =>
      expect(fetch.mock.calls.length).toBeGreaterThanOrEqual(START_UP_FILES),
    );
    release();
    await started;

    const urls = fetch.mock.calls.map(([url]) => url);
    expect(urls.filter((url) => url.endsWith("item-drop.json"))).toEqual([]);
  });

  it("does not load the trade site's lists again on a language switch", async () => {
    setupTests();
    await init("en");
    await tradeDataLoaded;
    const before = tradeListRequests();

    await loadForLang("en");

    expect(before).toBeGreaterThan(0);
    expect(tradeListRequests()).toBe(before);
  });
});

describe("item lookup", () => {
  // a name that is no item but has the same 32-bit hash as one
  const COLLIDING = "Collision xq2m";
  const ITEM = "Essence of Electricity";

  it("finds nothing for a name whose hash is another item's", async () => {
    setupTests();
    await init("en");
    const hash = (name: string) => fnv1a(`ITEM::${name}`, { size: 32 });
    expect(hash(COLLIDING)).toBe(hash(ITEM));
    expect(ITEM_BY_TRANSLATED("ITEM", ITEM)?.[0].name).toBe(ITEM);

    expect(ITEM_BY_TRANSLATED("ITEM", COLLIDING)).toBeUndefined();
  });
});
