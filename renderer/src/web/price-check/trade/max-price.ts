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
export function maxPriceUnit(currency: string | null): "ex" | "chaos" | "div" {
  if (currency === "chaos") return "chaos";
  return currency === "divine" ? "div" : "ex";
}
