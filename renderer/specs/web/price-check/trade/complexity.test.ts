import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  COMPLEXITY_LIMIT,
  estimateComplexity,
} from "@/web/price-check/trade/complexity";
import type { TradeRequest } from "@/web/price-check/trade/pathofexile-trade";

// searches sent to the trade site on 2026-12-31 without a login, with the
// complexity it answered, or its refusal
const measured = JSON.parse(
  fs.readFileSync(path.join(__dirname, "complexity-measured.json"), "utf8"),
) as Array<{ complexity: number | null; refused: boolean; body: TradeRequest }>;

describe("estimateComplexity", () => {
  it("gives the complexity the trade site answered", () => {
    const answered = measured.filter((search) => !search.refused);
    expect(answered).toHaveLength(11);
    for (const search of answered) {
      expect(estimateComplexity(search.body)).toBe(search.complexity);
    }
  });

  it("is above the limit for the searches the site refused", () => {
    const refused = measured.filter((search) => search.refused);
    expect(refused).toHaveLength(2);
    for (const search of refused) {
      expect(estimateComplexity(search.body)).toBeGreaterThan(COMPLEXITY_LIMIT);
    }
  });

  it("does not count a stat that is not ticked", () => {
    const [{ body }] = measured;
    const unticked: TradeRequest = JSON.parse(JSON.stringify(body));
    unticked.query.stats[0].filters[0].disabled = true;
    expect(estimateComplexity(unticked)).toBe(estimateComplexity(body) - 5);
  });

  it("counts a saved search that has no stat list", () => {
    expect(
      estimateComplexity({ query: {}, sort: { price: "asc" } } as TradeRequest),
    ).toBe(0);
  });

  it("counts a saved search whose stat group has no list", () => {
    expect(
      estimateComplexity({
        query: { stats: [{ type: "and" }] },
        sort: { price: "asc" },
      } as unknown as TradeRequest),
    ).toBe(0);
  });

  it("counts nothing for a search without filters", () => {
    expect(
      estimateComplexity({
        query: { status: { option: "available" }, stats: [], filters: {} },
        sort: { price: "asc" },
      } as TradeRequest),
    ).toBe(0);
  });
});
