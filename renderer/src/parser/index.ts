export type { ParsedItem } from "./ParsedItem";
export { ItemRarity, ItemInfluence, itemIsModifiable } from "./ParsedItem";
export { parseClipboard } from "./Parser";
export {
  createClipboardFromOcr,
  findItemInOcrText,
  ITEM_CLASS_PLACEHOLDER,
  nearestModifiers,
} from "./ocr-text";
export { markLines, misreadLines, replaceLines } from "./ocr-marks";
export type { LineMark } from "./ocr-marks";
export { formatOcrText, missingModifiers } from "./ocr-review";
export { ItemCategory } from "./meta";
