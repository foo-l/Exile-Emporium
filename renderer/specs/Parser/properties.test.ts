/**
 * Property tests: whatever text arrives, from the clipboard or from the
 * screen, the parser answers with an item or an error and never throws.
 */

import fc from "fast-check";
import { beforeAll, describe, expect, it } from "vitest";
import { parseClipboard } from "@/parser";
import { createClipboardFromOcr, findItemInOcrText } from "@/parser/ocr-text";
import { init } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";
import * as samples from "./items";

const SAMPLE_TEXTS = Object.values(samples)
  .filter(
    (sample): sample is samples.TestItem => sample instanceof samples.TestItem,
  )
  .map((sample) => sample.rawText);

/** A real item with lines removed, repeated or replaced by other text. */
const damagedItem = fc
  .tuple(
    fc.constantFrom(...SAMPLE_TEXTS),
    fc.array(
      fc.tuple(
        fc.nat(),
        fc.oneof(
          fc.constant("remove" as const),
          fc.constant("repeat" as const),
          fc.string(),
        ),
      ),
      { maxLength: 6 },
    ),
  )
  .map(([text, edits]) => {
    const lines = text.split("\n");
    for (const [position, edit] of edits) {
      const at = position % lines.length;
      if (edit === "remove") lines.splice(at, 1);
      else if (edit === "repeat") lines.splice(at, 0, lines[at]);
      else lines.splice(at, 1, edit);
      if (!lines.length) lines.push("");
    }
    return lines.join("\n");
  });

describe("parser properties", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("has sample items to damage", () => {
    expect(SAMPLE_TEXTS.length).toBeGreaterThan(20);
  });

  it("answers any text with an item or an error", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        const result = parseClipboard(text);
        return result.isOk() || result.isErr();
      }),
    );
  });

  it("answers a damaged item with an item or an error", () => {
    fc.assert(
      fc.property(damagedItem, (text) => {
        const result = parseClipboard(text);
        return result.isOk() || result.isErr();
      }),
      { numRuns: 300 },
    );
  });

  it("reads any text from the screen without throwing", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), damagedItem), (text) => {
        const draft = findItemInOcrText(text);
        if (draft) createClipboardFromOcr(draft.text, draft.rarity);
        createClipboardFromOcr(text, undefined);
      }),
      { numRuns: 300 },
    );
  });
});
