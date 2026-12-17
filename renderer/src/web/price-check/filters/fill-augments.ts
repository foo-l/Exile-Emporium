import { ITEM_BY_REF } from "@/assets/data";

export function getAugmentNameByRef(ref: string) {
  const rune = ITEM_BY_REF("ITEM", ref);
  if (!rune) return "error";
  return rune[0].name;
}
