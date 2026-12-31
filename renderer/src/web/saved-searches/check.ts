import { AppConfig } from "@/web/Config";
import { usePoeninja } from "@/web/background/Prices";
import { searchCheapestFirst } from "@/web/price-check/trade/cheapest-first";
import {
  requestResults,
  requestTradeResultList,
} from "@/web/price-check/trade/pathofexile-trade";
import { priceIn, useCurrencyWorth } from "@/web/price-check/trade/price-units";
import { checkFrom, type SavedSearch, type SearchCheck } from "./saved-search";

/**
 * The search as the price check makes it, with its first page, never from the
 * cache: the player asked for today's price. It is one search, and up to
 * three more for a result the trade site sorted only in part.
 */
export async function checkSavedSearch(
  entry: SavedSearch,
): Promise<SearchCheck> {
  const rates = usePoeninja().divineRates.value;
  const worthOf = useCurrencyWorth();
  const page = (id: string, ids: string[]) =>
    requestResults(id, ids, {
      accountName: AppConfig().accountName,
      fresh: true,
    });
  const { search, listings } = await searchCheapestFirst(
    entry.request,
    {
      search: (request) =>
        requestTradeResultList(request, entry.league, undefined, true),
      listings: page,
      // an uncorrected price would be shown as a change against the corrected one before
      failed: (error) => {
        throw error;
      },
    },
    (unit, amount, currency) => priceIn(unit, amount, currency, rates, worthOf),
  );
  const results =
    listings ??
    (search.result.length
      ? await page(search.id, search.result.slice(0, 10))
      : []);
  return checkFrom(search, results, rates, Date.now(), worthOf);
}
