import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ParsedItem } from "@/parser";
import { Host } from "@/web/background/IPC";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import type { ItemFilters } from "@/web/price-check/filters/interfaces";
import { useBulkApi } from "@/web/price-check/trade/bulk-api";
import {
  createTestItem,
  exchangeResponse,
  jsonResponse,
  setupTradeRequests,
} from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

const proxy = () => vi.mocked(Host.proxy);
const sent = () =>
  proxy().mock.calls.map(([, init]) => JSON.parse(init!.body as string).query);
const filters = {
  searchExact: {},
  trade: { listingType: "online", league: "Standard" },
} as ItemFilters;

function currency(refName: string, tradeTag: string): ParsedItem {
  const item = createTestItem();
  return { ...item, info: { ...item.info, refName, tradeTag } };
}

// Reads a lazy tab, which starts its request, then waits for the answer.
async function openTab(
  tab: ReturnType<typeof useBulkApi>["result"]["value"] & {},
  key: "xchgExalted" | "xchgStable",
  calls: number,
) {
  await vi.advanceTimersByTimeAsync(5_000);
  expect(tab[key].listedLazy.value).toEqual([]);
  await vi.waitFor(() => expect(proxy()).toHaveBeenCalledTimes(calls));
  await vi.waitFor(() => expect(tab[key].listedLazy.value).not.toEqual([]));
}

beforeAll(() => {
  setupTests({
    widgets: [
      { wmType: "price-check", apiLatencySeconds: 2 } as PriceCheckWidget,
    ],
  });
});

setupTradeRequests();

describe("useBulkApi", () => {
  it.each([
    ["Exalted Orb", "exalted", ["divine", "chaos"]],
    ["Chaos Orb", "chaos", ["divine", "exalted"]],
    ["Divine Orb", "divine", ["exalted", "chaos"]],
    ["Orb of Alchemy", "alch", ["divine", "exalted", "chaos"]],
  ])("pays for %s (%s) with %j", async (refName, tradeTag, have) => {
    proxy().mockResolvedValueOnce(exchangeResponse([]));

    await useBulkApi().search(currency(refName, tradeTag), filters);

    expect(sent().map((query) => query.have)).toEqual([have]);
  });

  it("keeps only the latest search when an earlier one answers late", async () => {
    let answerFirst!: (response: Response) => void;
    proxy()
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce(exchangeResponse([["divine", 2]]));
    const { search, result } = useBulkApi();

    const first = search(currency("Orb of Alchemy", "alch"), filters);
    await vi.advanceTimersByTimeAsync(5_000);
    await search(currency("Chaos Orb", "chaos"), filters);
    answerFirst(exchangeResponse([["divine", 9]]));
    await first;

    const listed = result.value!.xchgStable.listed.value!.listed;
    expect(listed.map((r) => r.exchangeAmount)).toEqual([2]);
  });

  it("keeps the latest search's results when an earlier one fails late", async () => {
    let answerFirst!: (response: Response) => void;
    proxy()
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce(exchangeResponse([["divine", 2]]));
    const { search, result, error } = useBulkApi();

    const first = search(currency("Orb of Alchemy", "alch"), filters);
    await vi.advanceTimersByTimeAsync(5_000);
    await search(currency("Chaos Orb", "chaos"), filters);
    answerFirst(
      jsonResponse({ error: { code: 2, message: "Invalid query" } }, 400),
    );
    await first;

    expect(error.value).toBeNull();
    expect(result.value).not.toBeNull();
  });

  it("ignores a failed deferred tab of an earlier search", async () => {
    proxy()
      .mockResolvedValueOnce(exchangeResponse([["divine", 1]], 150))
      .mockResolvedValueOnce(exchangeResponse([["divine", 2]]))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: 2, message: "Invalid query" } }, 400),
      );
    const { search, result, error } = useBulkApi();
    await search(currency("Orb of Alchemy", "alch"), filters);
    const oldTabs = result.value!;
    await vi.advanceTimersByTimeAsync(5_000);
    await search(currency("Chaos Orb", "chaos"), filters);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(oldTabs.xchgExalted.listedLazy.value).toEqual([]);
    await vi.waitFor(() => expect(proxy()).toHaveBeenCalledTimes(3));
    await vi.advanceTimersByTimeAsync(1_000);

    expect(error.value).toBeNull();
  });

  it("shows the trade site's error and no result", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse({ error: { code: 2, message: "Invalid query" } }, 400),
    );
    const { search, result, error } = useBulkApi();

    await search(currency("Orb of Alchemy", "alch"), filters);

    expect(error.value).toBe("Invalid query");
    expect(result.value).toBeNull();
  });

  it("loads deferred exalted offers on first read and takes them off the divine total", async () => {
    proxy()
      .mockResolvedValueOnce(
        exchangeResponse(
          [
            ["divine", 1, 10],
            ["divine", 1, 9],
          ],
          150,
        ),
      )
      .mockResolvedValueOnce(exchangeResponse([["exalted", 5]], 40));
    const { search, result } = useBulkApi();
    await search(currency("Orb of Alchemy", "alch"), filters);
    const tabs = result.value!;
    expect(tabs.xchgExalted.listed.value).toBeNull();
    expect(tabs.xchgStable.listed.value!.total).toBe(150);

    await openTab(tabs, "xchgExalted", 2);

    expect(tabs.xchgExalted.listedLazy.value).toHaveLength(1);
    expect(sent()[1].have).toEqual(["exalted"]);
    expect(tabs.xchgStable.listed.value!.total).toBe(110);
  });

  it("asks for Exalted Orbs paid in Exalted Orbs on an Exalted Orb's exalted tab", async () => {
    // flag: a request that cannot find an offer
    proxy()
      .mockResolvedValueOnce(exchangeResponse([]))
      .mockResolvedValueOnce(exchangeResponse([["exalted", 1]]));
    const { search, result } = useBulkApi();
    await search(currency("Exalted Orb", "exalted"), filters);

    await openTab(result.value!, "xchgExalted", 2);

    expect(sent()[1]).toMatchObject({ have: ["exalted"], want: ["exalted"] });
  });

  it("opens the deferred exalted tab of a Divine Orb without an error", async () => {
    proxy()
      .mockResolvedValueOnce(exchangeResponse([["chaos", 30]], 150))
      .mockResolvedValueOnce(exchangeResponse([["exalted", 5]], 40));
    const { search, result, error } = useBulkApi();
    await search(currency("Divine Orb", "divine"), filters);
    expect(result.value!.xchgExalted.listed.value).toBeNull();

    await openTab(result.value!, "xchgExalted", 2);

    expect(error.value).toBeNull();
  });
});
