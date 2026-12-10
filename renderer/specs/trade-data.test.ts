import { init, tradeDataLoaded, TRADE_STAT_BY_STAT_ID } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import { setupTests } from "@specs/vitest.setup";
import { describe, expect, it, vi } from "vitest";

// a stat of the trade site's list in specs/data/stats.json
const TRADE_STAT = "pseudo.pseudo_total_cold_resistance";

describe("trade site lists", () => {
  it("do not hold up start-up and are used once they arrive", async () => {
    setupTests();
    const proxy = vi.mocked(Host.proxy);
    const answerNow = proxy.getMockImplementation()!;
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => (answer = resolve));
    proxy.mockImplementation(async (url, request) => {
      await answered;
      return await answerNow(url, request);
    });

    try {
      await init("en");
      expect(TRADE_STAT_BY_STAT_ID(TRADE_STAT)).toBe(false);

      answer();
      await tradeDataLoaded;
      expect(TRADE_STAT_BY_STAT_ID(TRADE_STAT)).toBe(true);
    } finally {
      proxy.mockImplementation(answerNow);
    }
  });
});
