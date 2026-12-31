import type { DivineRates } from "@/web/currency-rates/rows";
import type { ItemFilters } from "../filters/interfaces";
import { convertPrice, type PriceUnit } from "./price-units";

/** A finite number above 0, or null: what the trade request may carry as the price limit. */
export function validMaxPrice(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

/** The text of the field as a limit; an empty or invalid text is no limit. */
export function parseMaxPrice(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  return trimmed === "" ? null : validMaxPrice(Number(trimmed));
}

/** The currency the limit is in; the site compares "any" and "ex/div" in Exalted Orbs. */
export function maxPriceUnit(currency: string | null): PriceUnit {
  if (currency === "chaos") return "chaos";
  return currency === "divine" ? "div" : "ex";
}

/** Sets the limit to the text the player typed, in the unit of the chosen currency. */
export function setMaxPrice(trade: ItemFilters["trade"], text: string) {
  const amount = parseMaxPrice(text);
  // any write to the filters searches again
  if (amount === trade.maxPrice) return;
  trade.maxPrice = amount;
  trade.typedMaxPrice =
    amount === null
      ? undefined
      : { amount, unit: maxPriceUnit(trade.currency) };
}

/** To three digits, up: a listing at exactly the worth of the limit stays in it. */
export function roundLimit(amount: number): number {
  const step = 10 ** (Math.floor(Math.log10(amount)) - 2);
  // the small number takes off the noise of the division
  return Number((Math.ceil(amount / step - 1e-9) * step).toPrecision(3));
}

/** Changes the currency; "up to 20 divine" stays the same worth, not the same number. */
export function setCurrency(
  trade: ItemFilters["trade"],
  currency: string | null,
  rates: DivineRates,
) {
  trade.currency = currency;
  if (!trade.typedMaxPrice) return;
  const { amount, unit } = trade.typedMaxPrice;
  const to = maxPriceUnit(currency);
  const worth = convertPrice(amount, unit, to, rates);
  // the typed number itself is never rounded
  trade.maxPrice = worth === null || to === unit ? worth : roundLimit(worth);
}
