import { AppConfig } from "@/web/Config";
import { usePoeninja } from "@/web/background/Prices";
import {
  requestResults,
  requestTradeResultList,
} from "@/web/price-check/trade/pathofexile-trade";
import { useCurrencyWorth } from "@/web/price-check/trade/price-units";
import { checkFrom, type SavedSearch, type SearchCheck } from "./saved-search";

/** One search and one fetch page, never from the cache: the player asked for today's price. */
export async function checkSavedSearch(
  entry: SavedSearch,
): Promise<SearchCheck> {
  const search = await requestTradeResultList(
    entry.request,
    entry.league,
    undefined,
    true,
  );
  const results = search.result.length
    ? await requestResults(search.id, search.result.slice(0, 10), {
        accountName: AppConfig().accountName,
        fresh: true,
      })
    : [];
  return checkFrom(
    search,
    results,
    usePoeninja().divineRates.value,
    Date.now(),
    useCurrencyWorth(),
  );
}
