import { useI18n } from "vue-i18n";
import { usePoeninja } from "@/web/background/Prices";
import type { DivineRates } from "@/web/currency-rates/rows";
import { getCurrencyDetailsId } from "../trends/getDetailsId";
import type { CurrencyWorth } from "./listing-summary";

/** As in the texts `online_filter.unit_*`. */
export type PriceUnit = "ex" | "chaos" | "div";

/** The trade site's id of each currency the app knows a rate of. */
const UNITS: Record<string, PriceUnit> = {
  divine: "div",
  exalted: "ex",
  chaos: "chaos",
};

/** The same worth in another currency; null when a rate is unknown. */
export function convertPrice(
  amount: number,
  from: PriceUnit,
  to: PriceUnit,
  rates: DivineRates,
): number | null {
  if (from === to) return amount;
  const perDivine = { div: 1, ex: rates.exalted, chaos: rates.chaos };
  const worth = (amount / perDivine[from]!) * perDivine[to]!;
  return Number.isFinite(worth) && worth > 0 ? worth : null;
}

/** The price in the other core currencies; empty for a currency of unknown worth. */
export function otherPrices(
  amount: number,
  currency: string,
  rates: DivineRates,
  worthOf: CurrencyWorth = () => undefined,
): Array<{ amount: number; unit: PriceUnit }> {
  const from: PriceUnit | undefined = UNITS[currency];
  if (!from) {
    const worth = worthOf(currency);
    if (!worth) return [];
    return [
      { amount: Number((amount * worth).toPrecision(3)), unit: "div" },
      ...otherPrices(amount * worth, "divine", rates),
    ];
  }
  return Object.values(UNITS).flatMap((unit) => {
    const other =
      unit === from ? null : convertPrice(amount, from, unit, rates);
    return other === null
      ? []
      : [{ amount: Number(other.toPrecision(3)), unit }];
  });
}

/** A listing's price in one unit, not rounded; undefined for a currency of unknown worth. */
export function priceIn(
  unit: PriceUnit,
  amount: number,
  currency: string,
  rates: DivineRates,
  worthOf: CurrencyWorth = () => undefined,
): number | undefined {
  const from: PriceUnit | undefined = UNITS[currency];
  if (from) return convertPrice(amount, from, unit, rates) ?? undefined;
  // the price data gives a currency's worth in Divine Orbs
  const worth = worthOf(currency);
  return worth
    ? (convertPrice(amount * worth, "div", unit, rates) ?? undefined)
    : undefined;
}

/** The worth of a listing's currency by the price data; also knows the short names, "G. regal". */
export function useCurrencyWorth(): CurrencyWorth {
  const { findPriceByQuery } = usePoeninja();
  return (currency) =>
    findPriceByQuery(getCurrencyDetailsId(currency))?.primaryValue;
}

/** A price in the other core currencies as a text, "≈ 0.0333 div, 1.33 chaos". */
export function useOtherPrices() {
  const { t } = useI18n();
  const { divineRates } = usePoeninja();
  const worthOf = useCurrencyWorth();
  return (amount: number, currency: string): string | undefined => {
    const prices = otherPrices(
      amount,
      currency,
      divineRates.value,
      worthOf,
    ).map(
      (price) => `${price.amount} ${t(`online_filter.unit_${price.unit}`)}`,
    );
    return prices.length ? `≈ ${prices.join(", ")}` : undefined;
  };
}
