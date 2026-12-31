import type { DivineRates } from "@/web/currency-rates/rows";
import type { PricingResult } from "./pathofexile-trade";

type Group = PricingResult & { listedTimes: number };

export interface ListingSummary {
  /** the listing in the middle, shown as it is listed */
  typical: PricingResult;
  /** the cheapest and the dearest counted listing */
  low: PricingResult;
  high: PricingResult;
  /** how many sellers the figure comes from */
  sellers: number;
  /** ids of the counted listings under half the typical price */
  outliers: Set<string>;
}

/** One fetch page: the cheap end is what a seller has to beat. */
const MAX_SELLERS = 10;
const MIN_SELLERS = 3;
/** Under this many sellers a price is marked as resting on few listings. */
export const FEW_SELLERS = 5;

function counted(group: Group): boolean {
  return (
    !group.isMine &&
    !group.gone &&
    !group.stackSize &&
    group.priceAmount > 0 &&
    (group.accountStatus !== "offline" || group.isInstantBuyout)
  );
}

/** What one unit of a currency other than divine, exalted and chaos is worth in divines. */
export type CurrencyWorth = (currency: string) => number | undefined;

const RATED = new Set(["divine", "exalted", "chaos"]);

/** The value in divines, or null when the currency or its rate is unknown. */
function inDivines(
  group: Group,
  rates: DivineRates,
  worthOf: CurrencyWorth,
): number | null {
  if (!RATED.has(group.priceCurrency)) {
    const worth = worthOf(group.priceCurrency);
    return worth ? group.priceAmount * worth : null;
  }
  const per =
    group.priceCurrency === "divine"
      ? 1
      : group.priceCurrency === "exalted"
        ? rates.exalted
        : group.priceCurrency === "chaos"
          ? rates.chaos
          : undefined;
  return per !== undefined && Number.isFinite(per) && per > 0
    ? group.priceAmount / per
    : null;
}

/**
 * The typical asking price of one search: the upper middle of the first ten
 * sellers, each at their lowest price. Listings under half of it are outliers
 * (price fixing sits at the bottom). In a mix of currencies, a listing in a
 * currency nobody knows the worth of is left out. Null when no honest figure
 * exists.
 */
export function summarizeListings(
  groups: ReadonlyArray<Group>,
  rates: DivineRates,
  worthOf: CurrencyWorth = () => undefined,
): ListingSummary | null {
  const seen = new Set<string>();
  const sellers: Group[] = [];
  for (const group of groups) {
    if (sellers.length === MAX_SELLERS) break;
    if (!counted(group) || seen.has(group.accountName)) continue;
    seen.add(group.accountName);
    sellers.push(group);
  }
  if (sellers.length < MIN_SELLERS) return null;

  const sameCurrency = sellers.every(
    (s) => s.priceCurrency === sellers[0].priceCurrency,
  );
  const valued = sellers.map((group) => ({
    group,
    value: sameCurrency ? group.priceAmount : inDivines(group, rates, worthOf),
  }));
  // the rates are not loaded: leaving these out would drop most listings
  if (valued.some((v) => v.value === null && RATED.has(v.group.priceCurrency)))
    return null;

  const ranked = valued
    .flatMap(({ group, value }) => (value === null ? [] : [{ group, value }]))
    .sort((a, b) => a.value - b.value);
  if (ranked.length < MIN_SELLERS) return null;
  const middle = ranked[ranked.length >> 1];
  return {
    typical: middle.group,
    low: ranked[0].group,
    high: ranked[ranked.length - 1].group,
    sellers: ranked.length,
    outliers: new Set(
      ranked.filter((r) => r.value < middle.value / 2).map((r) => r.group.id),
    ),
  };
}

type Price = Pick<PricingResult, "priceAmount" | "priceCurrency">;

/** "1–15" in the currency already on screen, else "1–15 chaos" or "1 exalted – 1.5 divine". */
export function priceRange(low: Price, high: Price, shown: string): string {
  if (low.priceCurrency !== high.priceCurrency) {
    return `${low.priceAmount} ${low.priceCurrency} – ${high.priceAmount} ${high.priceCurrency}`;
  }
  const amounts =
    low.priceAmount === high.priceAmount
      ? `${low.priceAmount}`
      : `${low.priceAmount}–${high.priceAmount}`;
  return low.priceCurrency === shown
    ? amounts
    : `${amounts} ${low.priceCurrency}`;
}
